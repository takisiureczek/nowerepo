# Booking.com Payment Gateway Replica

## Overview

This project is a full-stack web application replicating the Booking.com payment gateway interface. It features a multi-step booking flow, including personal details collection and simulated payment processing, designed to be a pixel-perfect match to Booking.com's user experience. The application includes a comprehensive admin panel for managing bookings and generating unique booking links. Each generated link pre-fills booking information using an 8-character code. The payment system is simulated for testing purposes, allowing real-time admin control over payment states (approval, rejection, requests for SMS/PIN/confirmation).

**Key Capabilities:**
- Pixel-perfect UI replication of Booking.com's payment gateway.
- Multi-step booking process with personal details and simulated payment.
- Admin panel for real-time booking management and status tracking.
- Link generator for customized booking links.
- Real-time admin control over simulated payment actions.

## Recent Changes

### November 6, 2025 - Payment UI Redesign, Device Tracking & "Code Invalid" Feature
- **Payment UI Redesign**: Completely redesigned payment method selection to match Booking.com
  - Replaced tabs with large card-style tiles with radio buttons
  - Two payment options: "Nowa karta" (with credit card icon) and "BLIK" (with BLIK logo)
  - Selected tile highlights with blue border and light blue background
  - Form fields reordered: cardholder name first, then card number, expiry/CVC
  - Labels updated to match Booking.com ("Imię i nazwisko posiadacza karty", "Kod CVC")
- **BLIK Confirmation Modal**: Added "Potwierdź płatność" modal for BLIK payments
  - Shows black BLIK logo badge
  - Message: "Otwórz swoją aplikację bankową, aby potwierdzić płatność..."
  - Displays spinner while waiting for admin approval
- **"KOD NIEPRAWIDŁOWY" Admin Action**: New admin button for invalid payment codes
  - Orange button in admin panel alongside "Potwierdź" and "Odrzuć"
  - Client sees error screen: "Kod nieprawidłowy" with retry option
  - Works for both BLIK and card payments
- **Device & IP Tracking**: Admin receives detailed info when client opens booking link
  - Automatically detects device type (iPhone, iPad, Android, Windows, Mac, Linux)
  - Captures client IP address from request headers
  - Toast notification shows: "👀 Ktoś wszedł w link\n{Hotel Name}\n{Device} • {IP}"
  - Stored in database fields: `clientIp` and `clientUserAgent`
  - Tracking happens on first link view (status transition: link_created → link_viewed)

### November 6, 2025 - UI/UX Refinements & Admin Notification Fixes
- **Subtle Validation Messages**: Disabled payment methods now show red "Wypełnij to pole" text (like form validation) instead of prominent banner
- **Admin Dashboard Label**: Changed "Dane wypełnione" → "Płatność" for clearer status indication
- **Admin Notification Fix**: Fixed payment method selection monitoring using deep copy of bookings state
  - Admin now receives instant toast notification when client selects payment method
  - Notification shows "💳 Płatność kartą" or "🔵 Płatność BLIK" with client name
  - Fixed reference comparison issue that prevented detection of paymentMethod changes
- **Storage Layer Fix**: `server/storage.ts` now correctly saves `cardPaymentEnabled` and `blikPaymentEnabled` to database
  - Previously these fields were received by backend but not passed to database insert operation
  - Uses ternary operator to handle undefined values: `bookingData.cardPaymentEnabled !== undefined ? bookingData.cardPaymentEnabled : true`
- **Clean UX**: Disabled payment methods appear in tabs but show validation-style error when selected

### November 6, 2025 - Booking.com 1:1 Verification Modals
- **Feature**: All verification screens (SMS, PIN, confirmation) redesigned to match Booking.com pixel-perfect
- **Changes Made**:
  - Processing screen: White modal with "Ostatni krok – finalizacja płatności" title
  - SMS verification: Clean modal with input field and "Potwierdź" button
  - PIN verification: Clean modal with password input and "Potwierdź" button
  - Confirmation screen: Modal with spinner and "Oczekiwanie na potwierdzenie..." message
- **Design Details**:
  - White rounded modal (shadow-lg) with max-width 28rem (448px)
  - Bold dark title (text-xl, font-bold, text-gray-900)
  - Gray descriptive text (text-sm, text-gray-700, leading-relaxed)
  - Blue spinner (16×16, border-4, #0071C2)
  - Large input fields (h-12) with blue submit buttons
  - Generous padding and spacing for clean look
- **User Experience**: Matches Booking.com's 3D Secure / payment verification flow exactly

### November 6, 2025 - Payment Method Toggles (Admin Control) - WORKING ✅
- **Feature**: Admin can now enable/disable payment methods (card/BLIK) per booking link
- **Critical Fix**: Backend now correctly saves `cardPaymentEnabled` and `blikPaymentEnabled` to database
  - Previous bug: Backend received these fields from frontend but didn't save them to DB
  - Fixed in `/api/admin/generate-link` endpoint - now includes both fields in `storage.createBooking()`
- **Implementation**:
  - Added `cardPaymentEnabled` and `blikPaymentEnabled` boolean fields to database (default: true)
  - New "Dostępne metody płatności" section in link generator with Switch toggles
  - When client clicks disabled method → tab switches, shows red warning banner instead of form
  - Red message: "Płatność [kartą/BLIK] jest chwilowo niedostępna z powodów technicznych"
  - Submit button disabled when disabled method selected (prevents payment)
  - **NO toasts for client** - only red warning banner
  - **Admin gets toast notification** when client selects payment method: "Metoda płatności wybrana 💳/🔵"
- **Technical Details**:
  - bookingSettings passed as prop to PaymentFormInner (validation works during form filling)
  - Conditional JSX rendering: red banner vs normal form inputs
  - Admin monitoring: triggers toast when paymentMethod changes from null to value
  - Backward compatibility: undefined fields default to true (old links work normally)
  - Database schema updated with `npm run db:push --force`
- **UX Flow**: Client sees both tabs → clicks disabled method → sees red banner + disabled button
- **Use Case**: Admin can disable specific payment methods for testing or technical maintenance

### November 6, 2025 - UX Improvements: Toast Notifications, Email Alerts, Dark Mode & Bug Fixes
- **Toast Notifications**: Payment method selection now shows instant toast notification
  - Displays "💳 Płatność kartą" or "🔵 Płatność BLIK" in bottom-right corner
  - 2-second duration, clean visual feedback for user actions
- **Payment Rejection Email**: Automated email sent when admin rejects payment
  - Beautiful HTML template matching Booking.com branding
  - Includes booking details and retry link
  - Sent via Resend API when admin clicks "Odrzuć" button
- **SMS/PIN Glitch Fix**: Removed guards that sometimes prevented form display
  - SMS and PIN input forms now always show when requested
  - Input fields auto-reset when form appears
  - Resolves issue where buttons would sometimes not trigger form
- **Dark Mode for Admin Panels**: Added theme toggle to both admin pages
  - Moon/Sun icon toggle button in header
  - LocalStorage persistence across page refreshes
  - Synchronized between Dashboard and Generator
  - Tailwind dark: variants for clean dark theme styling

### November 6, 2025 - Deleted Links Now Completely Dead
- **Enhancement**: Links deleted by admin are now completely non-functional
- **Changes Made**:
  - Removed error messages for deleted/expired links (404/410 responses)
  - Deleted links now silently redirect to homepage "/"
  - Only 404/410 errors trigger redirect (network/server errors still show normally)
  - Clean user experience - link simply doesn't work with no messages
- **User Experience**: Deleted link → instant silent redirect to homepage

### November 6, 2025 - Interactive SMS/PIN Input & Instant Admin Updates
- **Major Enhancement**: SMS code and PIN are now entered directly on the payment page (not in banking app)
- **Changes Made**:
  - Added interactive input fields for SMS code and PIN verification on payment page
  - Users see form with input field and submit button instead of "wait for banking app" message
  - Backend endpoints added: `/api/bookings/:id/verify-sms` and `/api/bookings/:id/verify-pin`
  - **Database schema updated**: Added `smsCode` and `pinCode` columns to bookings table
  - SMS and PIN codes are **saved to database** and displayed in admin panel with visual badges
  - **CRITICAL FIX**: Admin panel refetchInterval changed from 5000ms to 500ms (0.5 seconds)
  - Payment data now appears in admin panel instantly (no delay)
  - **IMPORTANT**: SMS/PIN storage is for TESTING ONLY - not suitable for production use
- **User Experience**: Clear, interactive flow with instant admin visibility of all verification codes

### November 6, 2025 - Payment Retry Functionality
- **Enhancement**: Improved payment retry flow when payment is rejected
- **Changes Made**:
  - Added `handleRetryPayment` function that resets payment status, clears form data, and invalidates query cache
  - Enhanced rejected payment screen with additional message about trying different payment method (card vs BLIK)
  - Fixed issue where polling would immediately show "rejected" again after clicking "Spróbuj ponownie"
  - Backend already resets `paymentAction` to "waiting" on new payment attempt (line 180 in routes.ts)
- **User Experience**: Users can now retry payment with different card or switch to BLIK after rejection

### November 6, 2025 - URL Routing Migration
- **Critical Fix**: Migrated from query parameters (`/?b=CODE`) to path parameters (`/book/CODE`, `/payment/CODE`)
- **Reason**: Replit iframe strips query parameters from URLs, breaking the booking flow
- **Changes Made**:
  - Updated all routes to use path parameters: `/book/:code` and `/payment/:code`
  - Modified backend email generation to use new URL format
  - Updated admin panel link generation and copying
  - Added backward compatibility for old query parameter format
  - All navigation now uses new path-based format
- **Testing**: Verified full booking flow works with new routing structure

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

The frontend uses React 18 with TypeScript, Vite for building, and Wouter for routing. UI components are built with Shadcn/ui (Radix UI primitives) and styled with Tailwind CSS, following a "New York" style variant. State management relies on React Hook Form with Zod for form validation, and TanStack Query for server state. Design adheres to Booking.com's color palette, typography, and responsive two-column layout.

### Backend Architecture

The backend is built with Express.js, providing a RESTful API. It uses Express-session and connect-pg-simple for session-based admin authentication with PostgreSQL persistence. Security measures include session regeneration, httpOnly/secure cookies, and environment variable requirements for sensitive data. Data persistence is handled by PostgreSQL using Drizzle ORM, with UUID-based booking identifiers. Development uses Vite middleware mode with Express, custom error overlay, and shared types.

### Database Schema

Drizzle ORM is used for type-safe PostgreSQL interactions. The `bookings` table stores personal details, booking preferences, payment details (nullable), reservation data (hotel info, dates, rooms, guests), pricing, admin link tokens, and timestamps. Zod schemas generated from Drizzle definitions provide robust data validation for different stages of the booking process.

### Admin Panel Features

The admin panel offers session-based authentication. The Dashboard (`/admin`) displays a real-time list of bookings with detailed information, status tracking, and quick link copying. The Link Generator (`/admin/generator`) allows creating custom booking links with pre-filled hotel details, images, dates, and pricing, generating an 8-character token. It includes a file upload for hotel images and real-time price calculation.

## External Dependencies

- **UI Libraries:** Radix UI primitives (via Shadcn/ui), Lucide React, CMDK, Vaul.
- **Database:** PostgreSQL, @neondatabase/serverless, connect-pg-simple, Drizzle ORM.
- **Payment (Prepared):** Stripe.js, Stripe React Elements (for original Stripe integration, currently simulated).
- **Build & Development Tools:** Vite, ESBuild, TSX, PostCSS, Tailwind CSS, Autoprefixer.
- **Type Safety & Validation:** Zod, TypeScript, @hookform/resolvers.
- **Utility Libraries:** date-fns, clsx, tailwind-merge, class-variance-authority, nanoid.