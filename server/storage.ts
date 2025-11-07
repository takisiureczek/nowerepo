import { type Booking } from "@shared/schema";
import { bookings } from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

// Storage interface for booking operations
export interface IStorage {
  // Booking operations
  createBooking(booking: Partial<Booking>): Promise<Booking>;
  getBooking(id: string): Promise<Booking | undefined>;
  getBookingByToken(token: string): Promise<Booking | undefined>;
  updateBooking(id: string, data: Partial<Booking>): Promise<Booking | undefined>;
  getAllBookings(): Promise<Booking[]>;
  deleteBooking(id: string): Promise<boolean>;
}

export class DatabaseStorage implements IStorage {
  async createBooking(bookingData: Partial<Booking>): Promise<Booking> {
    const [booking] = await db
      .insert(bookings)
      .values({
        firstName: bookingData.firstName || "",
        lastName: bookingData.lastName || "",
        email: bookingData.email || "",
        emailConfirm: bookingData.emailConfirm || "",
        phoneCountryCode: bookingData.phoneCountryCode || "+48",
        phoneNumber: bookingData.phoneNumber || "",
        country: bookingData.country || "",
        isMainGuest: bookingData.isMainGuest || "yes",
        marketingConsent: bookingData.marketingConsent || "no",
        paymentMethod: bookingData.paymentMethod || null,
        cardholderName: bookingData.cardholderName || null,
        cardNumber: bookingData.cardNumber || null,
        cardExpiry: bookingData.cardExpiry || null,
        cardCvc: bookingData.cardCvc || null,
        blikCode: bookingData.blikCode || null,
        cardPaymentEnabled: bookingData.cardPaymentEnabled !== undefined ? bookingData.cardPaymentEnabled : true,
        blikPaymentEnabled: bookingData.blikPaymentEnabled !== undefined ? bookingData.blikPaymentEnabled : true,
        isCottage: bookingData.isCottage !== undefined ? bookingData.isCottage : false,
        hotelName: bookingData.hotelName || "Noli Gdansk Old Town",
        hotelAddress: bookingData.hotelAddress || null,
        hotelImage: bookingData.hotelImage || null,
        checkIn: bookingData.checkIn || "pt. 7 lis. 2025",
        checkOut: bookingData.checkOut || "nd. 9 lis. 2025",
        nights: bookingData.nights || 2,
        guests: bookingData.guests || 2,
        rooms: bookingData.rooms || 1,
        basePrice: bookingData.basePrice || "1478.70",
        vatAmount: bookingData.vatAmount || "93.81",
        cityTax: bookingData.cityTax || "11.20",
        totalPrice: bookingData.totalPrice || "1126.50",
        linkToken: bookingData.linkToken || null,
        linkExpiry: bookingData.linkExpiry || null,
      })
      .returning();
    return booking;
  }

  async getBooking(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking || undefined;
  }

  async getBookingByToken(token: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.linkToken, token));
    return booking || undefined;
  }

  async updateBooking(id: string, data: Partial<Booking>): Promise<Booking | undefined> {
    const [updated] = await db
      .update(bookings)
      .set({
        ...data,
        updatedAt: new Date().toISOString(),
      })
      .where(eq(bookings.id, id))
      .returning();
    return updated || undefined;
  }

  async getAllBookings(): Promise<Booking[]> {
    return await db.select().from(bookings);
  }

  async deleteBooking(id: string): Promise<boolean> {
    const result = await db.delete(bookings).where(eq(bookings.id, id));
    return result.rowCount ? result.rowCount > 0 : false;
  }
}

export const storage = new DatabaseStorage();
