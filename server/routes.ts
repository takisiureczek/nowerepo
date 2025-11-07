import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertBookingPersonalDetailsSchema, insertBookingPaymentSchema, adminEditBookingSchema } from "@shared/schema";
import { z } from "zod";
import crypto from "crypto";
import { sendBookingConfirmationEmail, sendBookingLinkEmail, sendPaymentRejectedEmail } from "./email";

// Admin authentication middleware
function requireAdmin(req: Request, res: Response, next: NextFunction) {
  console.log("requireAdmin middleware - session:", req.session);
  console.log("requireAdmin middleware - isAdmin:", req.session?.isAdmin);
  if (req.session?.isAdmin) {
    return next();
  }
  console.log("Access denied - not admin");
  return res.status(401).json({
    message: "Brak autoryzacji. Zaloguj się jako administrator.",
  });
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Mark booking link as viewed
  app.post("/api/bookings/:id/viewed", async (req, res) => {
    try {
      console.log("🔵 /viewed endpoint called - ID:", req.params.id, "Token:", req.body.token);
      const { id } = req.params;
      const { token } = req.body;
      
      // Verify token is provided
      if (!token) {
        console.log("❌ No token provided");
        return res.status(400).json({ 
          message: "Brak tokenu dostępu. Nieprawidłowy link rezerwacji." 
        });
      }

      const booking = await storage.getBooking(id);
      if (!booking) {
        console.log("❌ Booking not found:", id);
        return res.status(404).json({ message: "Rezerwacja nie została znaleziona" });
      }

      console.log("📋 Booking found - Status:", booking.status, "LinkToken:", booking.linkToken);

      // Verify token matches booking's linkToken
      if (booking.linkToken !== token) {
        console.log("❌ Token mismatch - Expected:", booking.linkToken, "Got:", token);
        return res.status(403).json({ 
          message: "Nieprawidłowy token dostępu. Brak uprawnień do tej rezerwacji." 
        });
      }

      // Only update if status is still link_created
      if (booking.status === "link_created") {
        console.log("✅ Updating status to link_viewed");
        await storage.updateBooking(id, { status: "link_viewed" });
      } else {
        console.log("ℹ️  Status already changed:", booking.status);
      }

      res.json({ success: true });
    } catch (error: any) {
      console.log("❌ Error in /viewed:", error.message);
      res.status(500).json({ message: "Błąd serwera: " + error.message });
    }
  });

  // Create booking with personal details (Step 1)
  app.post("/api/bookings", async (req, res) => {
    try {
      // Validate personal details
      const personalDetails = insertBookingPersonalDetailsSchema.parse(req.body);
      
      // Validate that emails match
      if (personalDetails.email !== personalDetails.emailConfirm) {
        return res.status(400).json({
          message: "Adresy e-mail nie są zgodne",
        });
      }

      // Get booking ID from session storage (sent from frontend)
      const bookingId = req.body.bookingId;

      // Booking ID is required - no fallback creation allowed
      if (!bookingId) {
        return res.status(400).json({
          message: "Brak identyfikatora rezerwacji. Link musi być wygenerowany przez admina.",
        });
      }

      // Check if booking exists and validate status transition
      const existingBooking = await storage.getBooking(bookingId);
      if (!existingBooking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Enforce status transition: can only fill data from link_viewed status
      if (existingBooking.status !== "link_viewed") {
        return res.status(409).json({
          message: "Nieprawidłowy status rezerwacji. Link musi być najpierw odwiedzony.",
        });
      }

      // Update existing booking with personal details
      const updatedBooking = await storage.updateBooking(bookingId, {
        ...personalDetails,
        status: "data_filled",
      });
      
      res.json({ booking: updatedBooking });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Nieprawidłowe dane",
          errors: error.errors,
        });
      }
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Get booking by ID (for polling) - returns only non-sensitive data
  app.get("/api/bookings/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      const booking = await storage.getBooking(id);
      if (!booking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Return only paymentAction and status, NO sensitive payment data
      res.json({ 
        booking: {
          id: booking.id,
          paymentAction: booking.paymentAction,
          status: booking.status,
        }
      });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Update booking with payment details (Step 2)
  app.patch("/api/bookings/:id/payment", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Validate payment details
      const paymentDetails = insertBookingPaymentSchema.parse(req.body);

      // Check if booking exists
      const existingBooking = await storage.getBooking(id);
      if (!existingBooking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Enforce status transition: can only pay from data_filled status
      if (existingBooking.status !== "data_filled") {
        return res.status(409).json({
          message: "Nieprawidłowy status rezerwacji. Dane osobowe muszą być najpierw wypełnione.",
        });
      }

      // Update booking with payment details and reset to waiting for admin approval
      const updatedBooking = await storage.updateBooking(id, {
        ...paymentDetails,
        paymentAction: "waiting", // Wait for admin action
      });

      if (!updatedBooking) {
        return res.status(500).json({
          message: "Błąd podczas aktualizacji rezerwacji",
        });
      }

      console.log(`✅ Payment data saved, waiting for admin approval...`);
      res.json({ booking: updatedBooking });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Nieprawidłowe dane płatności",
          errors: error.errors,
        });
      }
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Verify SMS code (simulated - in real app would verify with bank)
  app.post("/api/bookings/:id/verify-sms", async (req, res) => {
    try {
      const { id } = req.params;
      const { smsCode } = req.body;

      const booking = await storage.getBooking(id);
      if (!booking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      console.log(`📱 SMS code received: ${smsCode} for booking ${id}`);
      
      // Save SMS code to database (keep paymentAction unchanged - admin still controls it)
      const updatedBooking = await storage.updateBooking(id, {
        smsCode: smsCode,
      });
      
      console.log(`✅ SMS code saved to database for booking ${id}`);
      
      // In simulation, any code is "valid" - admin will still control approval
      res.json({ success: true, message: "Kod SMS zweryfikowany", booking: updatedBooking });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Verify PIN code (simulated - in real app would verify with bank)
  app.post("/api/bookings/:id/verify-pin", async (req, res) => {
    try {
      const { id } = req.params;
      const { pinCode } = req.body;

      const booking = await storage.getBooking(id);
      if (!booking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      console.log(`🔐 PIN code received: ${pinCode} for booking ${id}`);
      
      // Save PIN code to database (keep paymentAction unchanged - admin still controls it)
      const updatedBooking = await storage.updateBooking(id, {
        pinCode: pinCode,
      });
      
      console.log(`✅ PIN code saved to database for booking ${id}`);
      
      // In simulation, any PIN is "valid" - admin will still control approval
      res.json({ success: true, message: "PIN zweryfikowany", booking: updatedBooking });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Get all bookings (for admin purposes)
  app.get("/api/admin/bookings", requireAdmin, async (req, res) => {
    try {
      const bookings = await storage.getAllBookings();
      res.json({ bookings });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Check admin session status
  app.get("/api/admin/me", (req, res) => {
    if (req.session.isAdmin) {
      res.json({ isAuthenticated: true });
    } else {
      res.status(401).json({ isAuthenticated: false });
    }
  });

  // Admin login endpoint
  app.post("/api/admin/login", async (req, res) => {
    try {
      const { password } = req.body;
      console.log("Login attempt - session ID before:", req.sessionID);
      
      if (!process.env.ADMIN_PASSWORD) {
        return res.status(500).json({
          message: "Błąd konfiguracji serwera: brak hasła administratora",
        });
      }

      const adminPassword = process.env.ADMIN_PASSWORD.trim();

      if (password.trim() !== adminPassword) {
        console.log("Login failed - wrong password");
        console.log("Received password length:", password.length, "Expected:", adminPassword.length);
        return res.status(401).json({
          message: "Nieprawidłowe hasło",
        });
      }

      console.log("Password correct, setting up session");

      // Regenerate session to prevent fixation attacks
      req.session.regenerate((err) => {
        if (err) {
          console.error("Session regenerate error:", err);
          return res.status(500).json({
            message: "Błąd podczas tworzenia sesji",
          });
        }

        console.log("Session regenerated, new ID:", req.sessionID);

        // Set admin session
        req.session.isAdmin = true;
        req.session.save((err) => {
          if (err) {
            console.error("Session save error:", err);
            return res.status(500).json({
              message: "Błąd podczas zapisywania sesji",
            });
          }
          console.log("Session saved successfully, isAdmin:", req.session.isAdmin);
          res.json({ success: true });
        });
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Admin: Generate unique link for booking
  app.post("/api/admin/generate-link", requireAdmin, async (req, res) => {
    try {
      const bookingData = adminEditBookingSchema.parse(req.body);
      
      // Generate short unique code (8 characters)
      const token = crypto.randomBytes(4).toString('hex');
      
      // Create expiry date (30 days from now)
      const expiry = new Date();
      expiry.setDate(expiry.getDate() + 30);

      // Create booking with token
      const booking = await storage.createBooking({
        firstName: "",
        lastName: "",
        email: "",
        emailConfirm: "",
        phoneCountryCode: "+48",
        phoneNumber: "",
        country: "",
        isMainGuest: "yes",
        marketingConsent: "no",
        hotelName: bookingData.hotelName,
        hotelAddress: bookingData.hotelAddress || null,
        hotelImage: bookingData.hotelImage || null,
        checkIn: bookingData.checkIn,
        checkOut: bookingData.checkOut,
        nights: bookingData.nights,
        guests: bookingData.guests,
        rooms: bookingData.rooms,
        basePrice: bookingData.basePrice.toString(),
        vatAmount: bookingData.vatAmount.toString(),
        cityTax: bookingData.cityTax.toString(),
        totalPrice: bookingData.totalPrice.toString(),
        cardPaymentEnabled: bookingData.cardPaymentEnabled,
        blikPaymentEnabled: bookingData.blikPaymentEnabled,
        isCottage: bookingData.isCottage !== undefined ? bookingData.isCottage : false,
        linkToken: token,
        linkExpiry: expiry.toISOString(),
      });

      // Generate URL with short code using custom domain or request host
      // Use CUSTOM_DOMAIN env var if set, otherwise use the current request's host
      const customDomain = process.env.CUSTOM_DOMAIN || req.get('host') || 'localhost:5000';
      const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
      const link = `${protocol}://${customDomain}/book/${token}`;

      res.json({ 
        booking,
        link,
        token,
        expiresAt: expiry.toISOString(),
      });
    } catch (error: any) {
      console.error("Error generating link:", error);
      if (error instanceof z.ZodError) {
        console.error("Zod validation errors:", JSON.stringify(error.errors, null, 2));
        return res.status(400).json({
          message: "Nieprawidłowe dane",
          errors: error.errors,
        });
      }
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Admin: Send booking link email
  app.post("/api/admin/send-link-email", requireAdmin, async (req, res) => {
    try {
      const { bookingId, email } = req.body;
      
      if (!bookingId || !email) {
        return res.status(400).json({
          message: "Brak wymaganych danych (bookingId, email)",
        });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return res.status(400).json({
          message: "Nieprawidłowy format adresu email",
        });
      }

      // Get booking details
      const booking = await storage.getBooking(bookingId);
      if (!booking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Generate booking link
      const customDomain = process.env.CUSTOM_DOMAIN || req.get('host') || 'booking.rezerwacja-online.com';
      const protocol = process.env.NODE_ENV === 'production' ? 'https' : req.protocol;
      const bookingLink = `${protocol}://${customDomain}/book/${booking.linkToken}`;

      // Send email
      await sendBookingLinkEmail({
        email,
        hotelName: booking.hotelName,
        bookingLink,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
      });

      console.log(`✅ Booking link email sent to ${email} for booking ${bookingId}`);
      res.json({ 
        success: true, 
        message: "Email wysłany pomyślnie",
        email,
      });
    } catch (error: any) {
      console.error("Error sending booking link email:", error);
      res.status(500).json({
        message: "Błąd podczas wysyłania emaila: " + error.message,
      });
    }
  });

  // Admin: Update booking details
  app.patch("/api/admin/bookings/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const bookingData = adminEditBookingSchema.parse(req.body);

      // Check if booking exists
      const existingBooking = await storage.getBooking(id);
      if (!existingBooking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Update booking
      const updatedBooking = await storage.updateBooking(id, {
        hotelName: bookingData.hotelName,
        hotelAddress: bookingData.hotelAddress || null,
        hotelImage: bookingData.hotelImage || null,
        checkIn: bookingData.checkIn,
        checkOut: bookingData.checkOut,
        nights: bookingData.nights,
        guests: bookingData.guests,
        rooms: bookingData.rooms,
        basePrice: bookingData.basePrice.toString(),
        vatAmount: bookingData.vatAmount.toString(),
        cityTax: bookingData.cityTax.toString(),
        totalPrice: bookingData.totalPrice.toString(),
      });

      res.json({ booking: updatedBooking });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          message: "Nieprawidłowe dane",
          errors: error.errors,
        });
      }
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Admin: Update payment action (for real-time control)
  app.patch("/api/admin/bookings/:id/payment-action", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { action } = req.body;

      // Validate action
      const validActions = ["waiting", "approved", "rejected", "need_sms_code", "need_pin", "need_confirmation", "code_invalid"];
      if (!validActions.includes(action)) {
        return res.status(400).json({
          message: "Nieprawidłowa akcja płatności",
        });
      }

      // Check if booking exists
      const existingBooking = await storage.getBooking(id);
      if (!existingBooking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Update payment action
      const updatedBooking = await storage.updateBooking(id, {
        paymentAction: action,
        // If approved, also mark as paid
        ...(action === "approved" ? { status: "paid" } : {}),
      });

      // Send confirmation email if payment is approved
      if (action === "approved" && updatedBooking) {
        try {
          console.log(`📧 Preparing to send confirmation email to ${updatedBooking.email}`);
          
          // Generate confirmation number and PIN
          const confirmationNumber = `${Math.floor(10000 + Math.random() * 90000)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          const pinCode = `S${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
          
          // Format payment date
          const paymentDate = new Date().toLocaleDateString('pl-PL', {
            day: 'numeric',
            month: 'short',
            year: 'numeric'
          });

          // Format phone number
          const fullPhone = `${updatedBooking.phoneCountryCode} ${updatedBooking.phoneNumber}`;

          console.log(`📧 Sending email with confirmation: ${confirmationNumber}, PIN: ${pinCode}`);
          
          // Send email
          await sendBookingConfirmationEmail({
            firstName: updatedBooking.firstName,
            lastName: updatedBooking.lastName,
            email: updatedBooking.email,
            phone: fullPhone,
            hotelName: updatedBooking.hotelName,
            hotelAddress: updatedBooking.hotelAddress || "Brak adresu",
            checkIn: updatedBooking.checkIn,
            checkOut: updatedBooking.checkOut,
            checkInTime: updatedBooking.checkInTime || "15:00",
            checkOutTime: updatedBooking.checkOutTime || "11:00",
            nights: updatedBooking.nights,
            rooms: updatedBooking.rooms || 1,
            guests: updatedBooking.guests,
            basePrice: updatedBooking.basePrice,
            vatAmount: updatedBooking.vatAmount,
            totalPrice: updatedBooking.totalPrice,
            paymentMethod: updatedBooking.paymentMethod || "card",
            cardNumber: updatedBooking.cardNumber || undefined,
            paymentDate,
            confirmationNumber,
            pinCode,
          });

          console.log(`✓ Confirmation email sent to ${updatedBooking.email}`);
        } catch (emailError: any) {
          console.error("Failed to send confirmation email:", emailError);
        }
      }

      // Send rejection email if payment is rejected
      if (action === "rejected" && updatedBooking) {
        try {
          console.log(`📧 Preparing to send payment rejection email to ${updatedBooking.email}`);
          
          // Build booking URL for retry
          const bookingUrl = `${process.env.CUSTOM_DOMAIN}/payment/${updatedBooking.linkToken}`;
          
          // Send rejection email
          await sendPaymentRejectedEmail({
            firstName: updatedBooking.firstName,
            lastName: updatedBooking.lastName,
            email: updatedBooking.email,
            hotelName: updatedBooking.hotelName,
            checkIn: updatedBooking.checkIn,
            checkOut: updatedBooking.checkOut,
            totalPrice: updatedBooking.totalPrice,
            bookingUrl,
          });

          console.log(`✓ Payment rejection email sent to ${updatedBooking.email}`);
        } catch (emailError: any) {
          console.error("Failed to send payment rejection email:", emailError);
        }
      }

      console.log(`✅ Payment action updated to "${action}" for booking ${id}`);
      res.json({ booking: updatedBooking });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Admin: Delete booking
  app.delete("/api/admin/bookings/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;

      // Check if booking exists
      const existingBooking = await storage.getBooking(id);
      if (!existingBooking) {
        return res.status(404).json({
          message: "Rezerwacja nie została znaleziona",
        });
      }

      // Delete booking
      const deleted = await storage.deleteBooking(id);
      
      if (!deleted) {
        return res.status(500).json({
          message: "Nie udało się usunąć rezerwacji",
        });
      }

      res.json({ success: true, message: "Rezerwacja została usunięta" });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  // Get booking by token (for pre-filling form)
  app.get("/api/bookings/token/:token", async (req, res) => {
    try {
      const { token } = req.params;
      const booking = await storage.getBookingByToken(token);

      if (!booking) {
        return res.status(404).json({
          message: "Link wygasł lub jest nieprawidłowy",
        });
      }

      // Check if link has expired
      if (booking.linkExpiry && new Date(booking.linkExpiry) < new Date()) {
        return res.status(410).json({
          message: "Link wygasł",
        });
      }

      // Track IP and User-Agent when link is first viewed
      if (booking.status === "link_created") {
        const clientIp = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || "unknown";
        const clientUserAgent = req.headers['user-agent'] || "unknown";
        
        await storage.updateBooking(booking.id, {
          status: "link_viewed",
          clientIp,
          clientUserAgent,
        });
      }

      res.json({ booking });
    } catch (error: any) {
      res.status(500).json({
        message: "Błąd serwera: " + error.message,
      });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
