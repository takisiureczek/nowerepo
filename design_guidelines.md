# Design Guidelines: Booking.com Payment Gateway Replica (1:1)

## Design Approach
**Reference-Based Approach: Exact Booking.com Replication**

This is a precise 1:1 replica of the Booking.com payment gateway interface. Every visual element, spacing, color, and interaction pattern must match the provided screenshots exactly.

## Typography
- **Primary Font**: System font stack matching Booking.com (Arial, Helvetica, sans-serif)
- **Headings**: Bold, 18-20px for section titles
- **Body Text**: Regular, 14px for form labels and descriptive text
- **Small Text**: 12px for helper text, VAT breakdowns, and disclaimers
- **Link Text**: Blue (#0071C2), underlined on hover

## Layout System
**Spacing Units**: Use Tailwind spacing - primarily 2, 3, 4, 6, 8 units
- Form field spacing: gap-4 between inputs
- Section spacing: py-6 to py-8
- Container padding: px-4 to px-6

**Two-Column Layout**:
- Left Column (60%): Booking summary card - sticky position, white background with shadow
- Right Column (40%): Main form content area
- Mobile: Stack to single column, booking summary at top

## Color Palette
**Booking.com Brand Colors** (match exactly):
- Primary Blue: #0071C2 (buttons, links, headers)
- Dark Blue: #003580 (navigation bar)
- Success Green: #008009 (checkmarks, success states)
- Border Gray: #E7E7E7
- Background Gray: #F5F5F5 (page background)
- Text Black: #333333
- Light Text: #6B6B6B

## Page 1: Personal Details Form

**Header**:
- Dark blue navigation bar (#003580) with "Booking.com" logo left-aligned
- Three-step progress indicator below header: "Twój wybór → **Twoje dane** → Finalizacja rezerwacji"
- Current step in bold with blue underline

**Booking Summary Card** (Left Column):
- Hotel image at top (rectangular, aspect ratio 3:2)
- Hotel name: "Noli Gdansk Old Town" (bold, 16px)
- Star rating + review score with "Znakomity" label
- Check-in/Check-out dates with calendar icons
- Room details and guest count
- Price breakdown table:
  - Subtotal with nights calculation
  - VAT (23%) breakdown
  - City tax breakdown
  - **Total price in bold, larger font**

**Form Fields** (Right Column):
- Section heading: "Wprowadź swoje dane"
- Required field indicator (* czerwona gwiazdka)
- Input fields with labels above:
  - Imię (First Name)
  - Nazwisko (Last Name)
  - Adres e-mail (Email)
  - Potwierdź adres e-mail
  - Numer telefonu (with country code dropdown)
  - Kraj/Region (searchable dropdown with flags)
- Radio buttons: "Rezerwuję dla kogoś innego" option
- Checkboxes: Marketing consent with blue checkmarks
- Blue button: "Dalej" (full-width, 48px height, rounded corners)

## Page 2: Payment Method Selection

**Payment Method Icons** (Horizontal row):
- Credit Card (default selected with blue border)
- BLIK logo
- Google Pay logo  
- PayPal logo
- Revolut Pay logo
- Each icon in rounded rectangle card, clickable

**Card Payment Form**:
- "Karta kredytowa lub debetowa" heading
- Accepted cards icons (Visa, Mastercard, Amex) displayed
- Input fields:
  - Imię i nazwisko posiadacza karty (Cardholder name)
  - Numer karty (Card number with card type icon)
  - Data ważności MM/RR (Expiry date - two separate inputs)
  - Kod CVC (with info icon tooltip)
- All fields with light gray borders, blue focus state
- Field height: 44px

**Security Badges**:
- SSL encryption notice with lock icon
- Payment security text below form

**Action Button**:
- "Zarezerwuj i zapłać" (full-width, primary blue, 52px height)
- Price displayed within button
- Loading state on click

## Component Specifications

**Form Inputs**:
- Border: 1px solid #D9D9D9
- Focus: 2px solid #0071C2
- Height: 44px
- Border radius: 3px
- Padding: 12px
- Error state: Red border with error message below

**Buttons**:
- Primary: #0071C2 background, white text, hover: #00509E
- Border radius: 3px
- Font weight: 600
- No shadow, flat design

**Cards/Containers**:
- Background: white
- Border: 1px solid #E7E7E7
- Border radius: 4px
- Shadow: 0 1px 3px rgba(0,0,0,0.1)

## Images
- **Hotel Photo**: Rectangular image (approximately 400x250px) showing hotel exterior/interior, placed at top of booking summary card

## Accessibility
- All form fields with proper labels
- Required fields marked with asterisk
- Error messages display below fields in red
- Focus states visible on all interactive elements
- Proper contrast ratios maintained

## Critical Implementation Notes
- Match exact pixel spacing from screenshots
- Use identical color values from Booking.com
- Replicate form validation behavior
- Maintain responsive breakpoint behavior
- Keep sticky positioning for booking summary on desktop