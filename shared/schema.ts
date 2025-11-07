import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Booking/Reservation schema
export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  // Personal details
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  email: text("email").notNull(),
  emailConfirm: text("email_confirm").notNull(),
  phoneCountryCode: text("phone_country_code").notNull(),
  phoneNumber: text("phone_number").notNull(),
  country: text("country").notNull(),
  
  // Booking preferences
  isMainGuest: text("is_main_guest").notNull().default("yes"),
  marketingConsent: text("marketing_consent").notNull().default("no"),
  
  // Payment details
  paymentMethod: text("payment_method"), // "card", "blik", "google_pay", "paypal", "revolut"
  cardholderName: text("cardholder_name"),
  cardNumber: text("card_number"),
  cardExpiry: text("card_expiry"),
  cardCvc: text("card_cvc"),
  blikCode: text("blik_code"),
  smsCode: text("sms_code"),
  pinCode: text("pin_code"),
  paymentAction: text("payment_action").default("waiting"), // "waiting", "approved", "rejected", "need_sms_code", "need_pin", "need_confirmation", "code_invalid"
  
  // Payment method availability (admin-controlled per link)
  cardPaymentEnabled: boolean("card_payment_enabled").notNull().default(true),
  blikPaymentEnabled: boolean("blik_payment_enabled").notNull().default(true),
  
  // Property type (cottage vs hotel)
  isCottage: boolean("is_cottage").notNull().default(false),
  
  // Booking details
  hotelName: text("hotel_name").notNull(),
  hotelAddress: text("hotel_address"),
  hotelImage: text("hotel_image"),
  checkIn: text("check_in").notNull(),
  checkOut: text("check_out").notNull(),
  checkInTime: text("check_in_time").default("15:00"),
  checkOutTime: text("check_out_time").default("11:00"),
  nights: integer("nights").notNull(),
  guests: integer("guests").notNull(),
  rooms: integer("rooms").default(1),
  
  // Pricing
  basePrice: decimal("base_price", { precision: 10, scale: 2 }).notNull(),
  vatAmount: decimal("vat_amount", { precision: 10, scale: 2 }).notNull(),
  cityTax: decimal("city_tax", { precision: 10, scale: 2 }).notNull(),
  totalPrice: decimal("total_price", { precision: 10, scale: 2 }).notNull(),
  
  // Admin-generated link
  linkToken: text("link_token"),
  linkExpiry: text("link_expiry"),
  
  // Status tracking for notifications
  status: text("status").notNull().default("link_created"), // "link_created", "link_viewed", "data_filled", "paid"
  
  // Tracking info (IP, device)
  clientIp: text("client_ip"),
  clientUserAgent: text("client_user_agent"),
  
  // Timestamps
  createdAt: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
});

// Insert schemas
export const insertBookingPersonalDetailsSchema = createInsertSchema(bookings).pick({
  firstName: true,
  lastName: true,
  email: true,
  emailConfirm: true,
  phoneCountryCode: true,
  phoneNumber: true,
  country: true,
  isMainGuest: true,
  marketingConsent: true,
}).extend({
  email: z.string().email("Nieprawidłowy adres e-mail"),
  emailConfirm: z.string().email("Nieprawidłowy adres e-mail"),
  phoneNumber: z.string().min(6, "Numer telefonu jest wymagany"),
});

export const insertBookingPaymentSchema = z.object({
  paymentMethod: z.enum(["card", "blik"]),
  cardholderName: z.string().optional(),
  cardNumber: z.string().optional(),
  cardExpiry: z.string().optional(),
  cardCvc: z.string().optional(),
  blikCode: z.string().optional(),
}).refine((data) => {
  // If payment method is card, require card fields
  if (data.paymentMethod === "card") {
    return !!(data.cardNumber && data.cardExpiry && data.cardCvc && data.cardholderName);
  }
  // If payment method is BLIK, require BLIK code
  if (data.paymentMethod === "blik") {
    return !!data.blikCode;
  }
  return true;
}, {
  message: "Wypełnij wszystkie wymagane pola płatności",
});

// Admin schema for editing booking
export const adminEditBookingSchema = z.object({
  hotelName: z.string().min(1, "Nazwa hotelu jest wymagana"),
  hotelAddress: z.string().optional(),
  hotelImage: z.string().optional(), // Can be URL or base64 data URI
  checkIn: z.string().min(1, "Data check-in jest wymagana"),
  checkOut: z.string().min(1, "Data check-out jest wymagana"),
  checkInTime: z.string().optional(),
  checkOutTime: z.string().optional(),
  nights: z.number().min(1, "Liczba nocy musi być większa niż 0"),
  guests: z.number().min(1, "Liczba gości musi być większa niż 0"),
  rooms: z.number().min(1, "Liczba pokoi musi być większa niż 0"),
  basePrice: z.number().min(0, "Cena musi być większa lub równa 0"),
  vatAmount: z.number().min(0, "VAT musi być większy lub równy 0"),
  cityTax: z.number().min(0, "Podatek miejski musi być większy lub równy 0"),
  totalPrice: z.number().min(0, "Całkowita cena musi być większa lub równa 0"),
  cardPaymentEnabled: z.boolean().default(true),
  blikPaymentEnabled: z.boolean().default(true),
  isCottage: z.boolean().default(false),
});

export type InsertBookingPersonalDetails = z.infer<typeof insertBookingPersonalDetailsSchema>;
export type InsertBookingPayment = z.infer<typeof insertBookingPaymentSchema>;
export type AdminEditBooking = z.infer<typeof adminEditBookingSchema>;
export type Booking = typeof bookings.$inferSelect;

// Frontend-only type for booking summary
export type BookingSummary = {
  hotelName: string;
  hotelImage: string;
  rating: number;
  reviewScore: string;
  location: string;
  checkIn: string;
  checkOut: string;
  nights: number;
  guests: number;
  roomType: string;
  basePrice: number;
  vatAmount: number;
  cityTax: number;
  totalPrice: number;
  features: string[];
  isCottage?: boolean;
};
