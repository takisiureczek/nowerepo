# Booking.com Payment Gateway Replica

## Overview

This is a 1:1 replica of the Booking.com payment gateway interface, built as a full-stack web application. The application implements a multi-step booking flow with personal details collection and payment processing, matching the exact visual design and user experience of Booking.com's reservation system. The project focuses on pixel-perfect UI replication including precise colors, spacing, typography, and interaction patterns.

**Access Control:**
- Homepage (`/`) - Informacyjna strona główna z instrukcją jak działa system
- `/?b=abc12345` - Generated payment links with 8-character code (formularz rezerwacji)
- `/admin` - Dashboard with bookings and real-time status tracking
- `/admin/generator` - Link generator for creating booking links

The application includes a comprehensive **admin panel** with two main sections:
- `/admin` - Dashboard showing all bookings with real-time status tracking
- `/admin/generator` - Link generator for creating unique booking links with customizable reservation data

Each generated link contains a short 8-character code (e.g., `?b=abc12345`) that pre-fills booking information when accessed.

## User Preferences

Preferred communication style: Simple, everyday language.

## Recent Changes

**November 5, 2025 - Critical Payment Security & UI Improvements:**
- **CRITICAL SECURITY FIX**: Made paymentIntentId required in schema to prevent bypassing Stripe verification
  - Backend now rejects all payment submissions without verified Stripe payment (HTTP 400)
  - Prevents fraudulent confirmation emails being sent without successful payment
  - Double verification: Frontend checks `paymentIntent.status === "succeeded"` AND backend verifies in Stripe API
- Improved payment error handling with retry capability
  - Clear error messages: "Płatność nie powiodła się - spróbuj ponownie"
  - Form remains active after errors, user can attempt payment again without refreshing
- **Polish grammar corrections**:
  - Fixed room/guest plural forms: "2 pokoje dla 4 osób" (was: "2 pokój dla 4 dorosłych")
  - Proper Polish inflection rules applied: pokój/pokoje/pokoi, osoby/osób
- **Dynamic property name in info box**:
  - Changed "studio" to "domek" throughout
  - Info box now displays actual property name from hotelName: "Rezerwujesz ostatni dostępny na naszej stronie domek w obiekcie {hotelName}"

**November 4, 2025 - Email Confirmation System & Bug Fixes:**
- Integrated Resend API for automated email confirmations after payment completion
- Created 1:1 Booking.com email template with proper styling (clean, minimalist design)
- Email includes: confirmation number, PIN, hotel details, pricing breakdown, payment info
- Fixed payment method display in emails (text-based labels, no emoji)
- Added checkInTime and checkOutTime fields to schema and admin generator
- **Fixed mobile booking bug**: Changed bookingId storage from sessionStorage-only to React state + sessionStorage
  - Resolved "400 - Brak identyfikatora rezerwacji" error on mobile devices
  - bookingId now reliably stored in component state and validated before form submission
  - More reliable across all devices, especially mobile browsers
- Server-side status validation enforced to prevent unauthorized transitions
- Status tracking: link_created → link_viewed → data_filled → paid
- Real-time notifications for admin dashboard (link viewed, data filled, payment completed)
- **Homepage rebranding to "Szczerba"**:
  - Created SzczerbaHeader component for homepage (displays "Szczerba" logo)
  - Homepage shows "Szczerba" branding throughout
  - Generated links (`/?b=xxx`) still use BookingHeader (Booking.com branding)
  - Added footer with NIP 6572615450 and "Właściciel: Szczerba"

## System Architecture

### Frontend Architecture

**Framework & Build System:**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server with HMR (Hot Module Replacement)
- Wouter for lightweight client-side routing (alternative to React Router)

**UI Component System:**
- Shadcn/ui components built on Radix UI primitives for accessible, headless components
- Tailwind CSS for utility-first styling with custom design tokens
- Custom CSS variables for theming (light/dark mode support via CSS variables)
- Component library follows "New York" style variant from Shadcn

**State Management:**
- React Hook Form with Zod resolvers for form validation and state management
- TanStack Query (React Query) for server state management, caching, and API communication
- Local component state with React hooks (useState, useEffect)

**Form Handling Strategy:**
- Schema-driven validation using Zod with type inference from database schemas
- Separation of concerns: personal details schema separate from payment schema
- Email confirmation validation on both client and server
- Progressive form validation with real-time feedback

**Design System:**
- Exact color matching to Booking.com brand colors (#0071C2 primary blue, #003580 dark blue, #008009 success green)
- Custom Tailwind configuration with precise border radius values (9px, 6px, 3px)
- System font stack (Arial, Helvetica, sans-serif) matching Booking.com
- Responsive two-column layout (60/40 split) with mobile stacking

### Backend Architecture

**Server Framework:**
- Express.js for HTTP server and API routing
- Custom middleware for request logging with response time tracking
- Raw body buffer preservation for webhook signature verification (Stripe compatibility)

**API Design:**
- RESTful API endpoints:
  - POST `/api/bookings` - Create booking with personal details
  - PATCH `/api/bookings/:id/payment` - Update booking with payment information
  - GET `/api/bookings/token/:token` - Retrieve booking by short code
  - POST `/api/admin/login` - Admin authentication with session management
  - POST `/api/admin/logout` - Admin logout with session cleanup
  - GET `/api/admin/bookings` - Fetch all bookings (protected)
  - POST `/api/admin/generate-link` - Generate unique booking link with 8-char token (protected)
  - PATCH `/api/admin/bookings/:id` - Update booking reservation data (protected)
  - DELETE `/api/admin/bookings/:id` - Delete booking (protected)
- Request/response logging middleware with truncation for readability
- Unified error handling with Zod validation error formatting

**Security Architecture:**
- Express-session for session-based admin authentication
- PostgreSQL session store (connect-pg-simple) for autoscale deployment persistence across multiple server instances
- Session table auto-created with columns: sid (session ID), sess (JSON data), expire (timestamp)
- Trust proxy configuration (`app.set("trust proxy", 1)`) for secure cookies behind Replit's reverse proxy
- Session regeneration on login to prevent fixation attacks
- httpOnly, secure cookies with 24-hour expiration
- Cookie settings: `sameSite: 'lax'` for same-domain deployment (works on custom domains and Replit subdomains)
- Required environment variables:
  - `SESSION_SECRET` - Cryptographic session secret (required in production)
  - `ADMIN_PASSWORD` - Admin panel password (required for login)
  - `DATABASE_URL` - PostgreSQL connection string (required for session persistence)
- RequireAdmin middleware protecting admin endpoints
- No hard-coded credentials in production

**Data Persistence Strategy:**
- PostgreSQL database for all data persistence using Drizzle ORM
- Session storage in PostgreSQL (not in-memory) to support autoscale deployments with multiple instances
- UUID-based booking identifiers
- Booking entity combines personal, payment, and reservation data in single record

**Development Architecture:**
- Vite middleware mode integration with Express for SSR-ready setup
- Custom error overlay plugin for development
- Separate client/server TypeScript compilation with shared types
- Path aliases for clean imports (@/, @shared/, @assets/)

### Database Schema

**ORM & Migration Strategy:**
- Drizzle ORM for type-safe database queries with PostgreSQL dialect
- Schema definition in TypeScript with automatic type inference
- Schema-to-Zod validation generation via drizzle-zod
- Migration files stored in `/migrations` directory

**Bookings Table Structure:**
- Personal details: firstName, lastName, email, emailConfirm, phone (country code + number), country
- Booking preferences: isMainGuest (yes/no), marketingConsent (yes/no)
- Payment details: paymentMethod, cardholderName, cardNumber, cardExpiry, cardCvc (nullable fields)
- Reservation data: hotelName, hotelAddress, hotelImage (URL or base64), checkIn, checkOut, checkInTime, checkOutTime, nights, rooms, guests
- Pricing: totalPrice (single field, VAT 8% and city tax 1% calculated automatically)
- Admin link generation: linkToken (8-character unique code), linkExpiry (optional expiration timestamp)
- Timestamps: createdAt, updatedAt (automatic tracking)
- UUID primary key with database-generated IDs

**Data Validation:**
- Zod schemas generated from Drizzle schema definitions
- Split validation: insertBookingPersonalDetailsSchema and insertBookingPaymentSchema
- Admin validation: adminEditBookingSchema with flexible image field (URL or base64)
- Partial schemas for incremental data collection across multi-step flow
- Email confirmation cross-field validation

### Admin Panel Features

**Authentication:**
- Session-based login at `/admin/generator` and `/admin`
- Password protection via `ADMIN_PASSWORD` environment variable
- Secure session cookies with regeneration on login
- Logout functionality with session cleanup
- Navigation between dashboard and generator

**Dashboard (`/admin`):**
- Real-time booking list with comprehensive information:
  - Hotel name and reservation dates
  - Guest details (name, email, phone)
  - Creation timestamp
  - Payment status (Link utworzony / Wypełnione dane / Opłacone)
  - Quick copy-to-clipboard for booking links
- Summary statistics:
  - Total bookings count
  - Paid bookings (green badge)
  - In-progress bookings (yellow badge)
- Responsive table layout with mobile optimization
- Color-coded status badges for quick visual identification

**Link Generator (`/admin/generator`):**
- Create unique booking links with pre-filled reservation data
- Short URL format: `https://booking.rezerwacja-online.com/?b=abc12345` (8 characters)
- Customizable fields:
  - Hotel name and address
  - Hotel image (file upload converted to base64 or URL)
  - Check-in/check-out dates and times
  - Number of nights, rooms, and guests
  - Total price (VAT 8% and city tax 1% calculated automatically)
- Generated links contain secure 8-character token for data retrieval
- Optional expiration timestamp for time-limited links
- Copy-to-clipboard functionality for generated links

**UX Improvements:**
- Unified navigation header across both admin pages
- File upload component for hotel images (converts to base64)
- Single total price input with automatic VAT and tax breakdown display
- Real-time price calculation (base: 91%, VAT: 8%, city tax: 1%)
- Responsive design for mobile and desktop access

### External Dependencies

**Third-Party UI Libraries:**
- Radix UI component primitives (19+ components: accordion, dialog, dropdown, select, etc.)
- Lucide React for iconography
- CMDK for command palette pattern
- Vaul for drawer/sheet components
- Recharts for potential data visualization

**Payment Integration (Prepared):**
- Stripe.js and Stripe React Elements for payment processing
- Webhook signature verification support (raw body middleware)
- Multiple payment method types: card, BLIK, Google Pay, PayPal, Revolut

**Database Driver:**
- @neondatabase/serverless for PostgreSQL connectivity
- Connect-pg-simple for session storage capability
- Drizzle ORM for query building and type safety

**Build & Development Tools:**
- ESBuild for server bundling (production builds)
- TSX for TypeScript execution in development
- PostCSS with Tailwind and Autoprefixer
- Replit-specific plugins for development banner, error modal, and cartographer

**Type Safety & Validation:**
- Zod for runtime type validation and schema definitions
- TypeScript strict mode enabled
- @hookform/resolvers for React Hook Form + Zod integration
- Shared types between client and server via `/shared` directory

**Utility Libraries:**
- date-fns for date formatting and manipulation
- clsx and tailwind-merge (via cn utility) for className composition
- class-variance-authority for component variant generation
- nanoid for unique ID generation