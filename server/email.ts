import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

interface BookingEmailData {
  // Guest information
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  
  // Hotel information
  hotelName: string;
  hotelAddress: string;
  
  // Reservation details
  checkIn: string;
  checkOut: string;
  checkInTime: string;
  checkOutTime: string;
  nights: number;
  rooms: number;
  guests: number;
  
  // Pricing
  basePrice: string;
  vatAmount: string;
  totalPrice: string;
  
  // Payment details
  paymentMethod: string;
  cardNumber?: string;
  paymentDate: string;
  
  // Booking reference
  confirmationNumber: string;
  pinCode: string;
}

function getPaymentMethodDisplay(method: string, cardNumber?: string): { label: string; details: string } {
  const normalizedMethod = method.toLowerCase().replace(/_/g, '-');
  
  const paymentMethods: { [key: string]: string } = {
    "card": "Karta płatnicza",
    "blik": "BLIK",
    "google-pay": "Google Pay",
    "apple-pay": "Apple Pay",
    "paypal": "PayPal",
    "revolut": "Revolut"
  };
  
  const label = paymentMethods[normalizedMethod] || "Karta płatnicza";
  
  let details = "";
  if ((normalizedMethod === "card" || normalizedMethod === "apple-pay") && cardNumber && cardNumber.length >= 4) {
    details = `zakończona na ${cardNumber.slice(-4)}`;
  } else {
    details = label;
  }
  
  return { label, details };
}

function createBookingConfirmationHTML(data: BookingEmailData): string {
  const paymentDisplay = getPaymentMethodDisplay(data.paymentMethod, data.cardNumber);
  
  return `
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Potwierdzenie rezerwacji</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
      background-color: #f4f4f4;
      color: #333333;
      line-height: 1.6;
    }
    .container {
      max-width: 680px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background-color: #003580;
      padding: 20px 30px;
      text-align: left;
    }
    .logo {
      color: #ffffff;
      font-size: 24px;
      font-weight: bold;
      margin: 0;
    }
    .content {
      padding: 30px;
    }
    .title {
      color: #003580;
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 10px 0;
    }
    .subtitle {
      color: #262626;
      font-size: 16px;
      margin: 0 0 25px 0;
    }
    .confirmation-number {
      background-color: #f5f5f5;
      padding: 15px;
      margin: 20px 0;
      border-left: 3px solid #003580;
    }
    .confirmation-number p {
      margin: 5px 0;
      font-size: 14px;
      color: #262626;
    }
    .confirmation-number strong {
      color: #003580;
    }
    .section {
      margin: 30px 0;
      border-top: 1px solid #e0e0e0;
      padding-top: 20px;
    }
    .section-title {
      font-size: 18px;
      font-weight: 600;
      color: #262626;
      margin: 0 0 15px 0;
    }
    .info-row {
      display: flex;
      justify-content: space-between;
      padding: 10px 0;
      border-bottom: 1px solid #f0f0f0;
    }
    .info-row:last-child {
      border-bottom: none;
    }
    .info-label {
      color: #6b6b6b;
      font-size: 14px;
    }
    .info-value {
      color: #262626;
      font-size: 14px;
      font-weight: 500;
      text-align: right;
    }
    .hotel-name {
      font-size: 20px;
      font-weight: 600;
      color: #262626;
      margin: 0 0 10px 0;
    }
    .hotel-address {
      color: #6b6b6b;
      font-size: 14px;
      margin: 0 0 20px 0;
    }
    .price-section {
      background-color: #f9f9f9;
      padding: 20px;
      margin: 20px 0;
      border-radius: 4px;
    }
    .price-row {
      display: flex;
      justify-content: space-between;
      margin: 8px 0;
      font-size: 14px;
    }
    .price-total {
      display: flex;
      justify-content: space-between;
      margin-top: 15px;
      padding-top: 15px;
      border-top: 2px solid #e0e0e0;
      font-size: 18px;
      font-weight: 600;
      color: #262626;
    }
    .payment-info {
      background-color: #e7f4e7;
      padding: 20px;
      margin: 20px 0;
      border-radius: 4px;
      border-left: 3px solid #008009;
    }
    .payment-info p {
      margin: 5px 0;
      font-size: 14px;
      color: #262626;
    }
    .payment-confirmed {
      color: #008009;
      font-weight: 600;
      font-size: 16px;
      margin-bottom: 10px;
    }
    .button {
      display: inline-block;
      background-color: #0071c2;
      color: #ffffff !important;
      padding: 12px 30px;
      text-decoration: none;
      border-radius: 4px;
      font-size: 16px;
      font-weight: 600;
      margin: 20px 0;
      text-align: center;
    }
    .footer {
      background-color: #f4f4f4;
      padding: 30px;
      text-align: center;
      font-size: 12px;
      color: #6b6b6b;
    }
    .footer p {
      margin: 10px 0;
    }
    .footer a {
      color: #0071c2;
      text-decoration: none;
    }
    @media only screen and (max-width: 600px) {
      .content {
        padding: 20px;
      }
      .info-row {
        flex-direction: column;
      }
      .info-value {
        text-align: left;
        margin-top: 5px;
      }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="logo">Booking.com</h1>
    </div>
    
    <div class="content">
      <h2 class="title">Rezerwacja potwierdzona</h2>
      <p class="subtitle">Dziękujemy za rezerwację, ${data.firstName}! Twoja rezerwacja została potwierdzona.</p>
      
      <div class="confirmation-number">
        <p><strong>Numer rezerwacji:</strong> ${data.confirmationNumber}</p>
        <p><strong>PIN:</strong> ${data.pinCode}</p>
      </div>
      
      <div class="section">
        <h3 class="hotel-name">${data.hotelName}</h3>
        <p class="hotel-address">${data.hotelAddress}</p>
        
        <div class="info-row">
          <span class="info-label">Zameldowanie</span>
          <span class="info-value">${data.checkIn}, ${data.checkInTime}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Wymeldowanie</span>
          <span class="info-value">${data.checkOut}, ${data.checkOutTime}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Długość pobytu</span>
          <span class="info-value">${data.nights} ${data.nights === 1 ? 'noc' : data.nights < 5 ? 'noce' : 'nocy'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Gość (goście)</span>
          <span class="info-value">${data.firstName} ${data.lastName}</span>
        </div>
      </div>
      
      <div class="section">
        <h3 class="section-title">Szczegóły rezerwacji</h3>
        <div class="info-row">
          <span class="info-label">Rodzaj pokoju</span>
          <span class="info-value">Apartament z ${data.rooms} ${data.rooms === 1 ? 'sypialnią' : 'sypialniami'}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Liczba gości</span>
          <span class="info-value">${data.guests} ${data.guests === 1 ? 'dorosły' : 'dorosłych'}</span>
        </div>
      </div>
      
      <div class="price-section">
        <h3 class="section-title">Podsumowanie ceny</h3>
        <div class="price-row">
          <span>Cena za pobyt</span>
          <span>${parseFloat(data.basePrice).toFixed(2)} zł</span>
        </div>
        <div class="price-row">
          <span>VAT (8%)</span>
          <span>${parseFloat(data.vatAmount).toFixed(2)} zł</span>
        </div>
        <div class="price-total">
          <span>Całkowity koszt</span>
          <span>${parseFloat(data.totalPrice).toFixed(2)} zł</span>
        </div>
      </div>
      
      <div class="payment-info">
        <p class="payment-confirmed">✓ Płatność potwierdzona</p>
        <p>Zapłacono <strong>${parseFloat(data.totalPrice).toFixed(2)} zł</strong> w dniu ${data.paymentDate}</p>
        <p>Metoda płatności: ${paymentDisplay.details}</p>
      </div>
      
      <div class="section">
        <h3 class="section-title">Informacje kontaktowe</h3>
        <div class="info-row">
          <span class="info-label">Telefon kontaktowy</span>
          <span class="info-value">${data.phone}</span>
        </div>
        <div class="info-row">
          <span class="info-label">E-mail</span>
          <span class="info-value">${data.email}</span>
        </div>
      </div>
      
      <p style="margin-top: 30px; color: #6b6b6b; font-size: 14px;">
        Nie widzisz pełnej wersji tej wiadomości? Otwórz ją w przeglądarce internetowej.
      </p>
    </div>
    
    <div class="footer">
      <p>To wiadomość automatyczna. Nie odpowiadaj na nią.</p>
      <p>© ${new Date().getFullYear()} Booking.com™. Wszelkie prawa zastrzeżone.</p>
      <p style="margin-top: 20px;">
        Booking.com Transport Limited, 6-8 Bothwell Street, Edinburgh, EH7 5WJ, Wielka Brytania
      </p>
    </div>
  </div>
</body>
</html>
  `;
}

interface BookingLinkEmailData {
  email: string;
  hotelName: string;
  bookingLink: string;
  checkIn: string;
  checkOut: string;
  nights: number;
}

function createBookingLinkHTML(data: BookingLinkEmailData): string {
  return `
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Twoja rezerwacja</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Helvetica Neue", Arial, sans-serif;
      background-color: #f4f4f4;
      color: #333333;
      line-height: 1.6;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
    }
    .header {
      background-color: #003580;
      padding: 20px 30px;
      text-align: left;
    }
    .logo {
      color: #ffffff;
      font-size: 24px;
      font-weight: bold;
      margin: 0;
    }
    .content {
      padding: 40px 30px;
    }
    .title {
      color: #262626;
      font-size: 24px;
      font-weight: 600;
      margin: 0 0 20px 0;
    }
    .text {
      color: #262626;
      font-size: 16px;
      margin: 0 0 30px 0;
      line-height: 1.5;
    }
    .button-container {
      text-align: center;
      margin: 30px 0;
    }
    .button {
      display: inline-block;
      background-color: #0071c2;
      color: #ffffff !important;
      padding: 14px 40px;
      text-decoration: none;
      border-radius: 4px;
      font-size: 16px;
      font-weight: 600;
    }
    .footer {
      background-color: #f4f4f4;
      padding: 30px;
      text-align: center;
      font-size: 12px;
      color: #6b6b6b;
    }
    .footer p {
      margin: 10px 0;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1 class="logo">Booking.com</h1>
    </div>
    
    <div class="content">
      <h2 class="title">Twoja rezerwacja</h2>
      <p class="text">Aby dokończyć rezerwację, kliknij poniższy przycisk:</p>
      
      <div class="button-container">
        <a href="${data.bookingLink}" class="button">Twoja rezerwacja</a>
      </div>
    </div>
    
    <div class="footer">
      <p>Ta wiadomość została wysłana automatycznie. Prosimy nie odpowiadać na ten e-mail.</p>
      <p>© ${new Date().getFullYear()} Booking.com™. Wszelkie prawa zastrzeżone.</p>
      <p style="margin-top: 20px;">
        Booking.com Transport Limited, 6-8 Bothwell Street, Edinburgh, EH7 5WJ, Wielka Brytania
      </p>
    </div>
  </div>
</body>
</html>
  `;
}

export async function sendBookingLinkEmail(data: BookingLinkEmailData): Promise<void> {
  console.log(`📧 sendBookingLinkEmail called for: ${data.email}`);
  
  if (!resend) {
    console.warn("⚠️ RESEND_API_KEY not configured - skipping email send");
    return;
  }

  try {
    console.log(`📧 Creating HTML content for booking link email...`);
    const htmlContent = createBookingLinkHTML(data);
    
    console.log(`📧 Sending booking link email via Resend to: ${data.email}`);
    const { data: result, error } = await resend.emails.send({
      from: "Booking.com <noreply@rezerwacja-online.com>",
      to: data.email,
      subject: `Twoja rezerwacja w ${data.hotelName}`,
      html: htmlContent,
    });

    if (error) {
      console.error("❌ Resend API error:", error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    console.log("✅ Booking link email sent successfully via Resend:", result);
  } catch (error: any) {
    console.error("❌ Failed to send booking link email:", error);
    throw error;
  }
}

export async function sendBookingConfirmationEmail(data: BookingEmailData): Promise<void> {
  console.log(`📧 sendBookingConfirmationEmail called for: ${data.email}`);
  
  if (!resend) {
    console.warn("⚠️ RESEND_API_KEY not configured - skipping email send");
    return;
  }

  try {
    console.log(`📧 Creating HTML content for booking confirmation...`);
    const htmlContent = createBookingConfirmationHTML(data);
    
    console.log(`📧 Sending email via Resend to: ${data.email}`);
    const { data: result, error } = await resend.emails.send({
      from: "Booking.com <noreply@rezerwacja-online.com>",
      to: data.email,
      subject: `Potwierdzenie rezerwacji w ${data.hotelName}`,
      html: htmlContent,
    });

    if (error) {
      console.error("❌ Resend API error:", error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    console.log("✅ Email sent successfully via Resend:", result);
  } catch (error: any) {
    console.error("❌ Failed to send booking confirmation email:", error);
    throw error;
  }
}

interface PaymentRejectedEmailData {
  firstName: string;
  lastName: string;
  email: string;
  hotelName: string;
  checkIn: string;
  checkOut: string;
  totalPrice: string;
  bookingUrl: string;
}

function createPaymentRejectedHTML(data: PaymentRejectedEmailData): string {
  return `
<!DOCTYPE html>
<html lang="pl">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Płatność nieudana</title>
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif; background-color: #f5f5f5;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
    <tr>
      <td align="center">
        <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background-color: #003580; padding: 30px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 600;">Booking.com</h1>
            </td>
          </tr>
          
          <!-- Content -->
          <tr>
            <td style="padding: 40px 30px;">
              <h2 style="margin: 0 0 20px 0; color: #d32f2f; font-size: 24px; font-weight: 600;">Płatność nieudana</h2>
              
              <p style="margin: 0 0 15px 0; color: #333333; font-size: 16px; line-height: 1.5;">
                Witaj ${data.firstName} ${data.lastName},
              </p>
              
              <p style="margin: 0 0 15px 0; color: #333333; font-size: 16px; line-height: 1.5;">
                Niestety, nie udało się przetworzyć Twojej płatności za rezerwację w <strong>${data.hotelName}</strong>.
              </p>
              
              <div style="background-color: #fff3cd; border-left: 4px solid: #ffc107; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; color: #856404; font-size: 14px; line-height: 1.5;">
                  <strong>Co się stało?</strong><br>
                  Twoja płatność została odrzucona przez bank. Środki zostaną zwrócone na Twoje konto w ciągu 1 dnia roboczego.
                </p>
              </div>
              
              <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 25px 0;">
                <h3 style="margin: 0 0 15px 0; color: #003580; font-size: 18px; font-weight: 600;">Szczegóły rezerwacji:</h3>
                <table width="100%" cellpadding="5" cellspacing="0">
                  <tr>
                    <td style="color: #666666; font-size: 14px; padding: 5px 0;">Hotel:</td>
                    <td style="color: #333333; font-size: 14px; font-weight: 600; text-align: right; padding: 5px 0;">${data.hotelName}</td>
                  </tr>
                  <tr>
                    <td style="color: #666666; font-size: 14px; padding: 5px 0;">Zameldowanie:</td>
                    <td style="color: #333333; font-size: 14px; font-weight: 600; text-align: right; padding: 5px 0;">${data.checkIn}</td>
                  </tr>
                  <tr>
                    <td style="color: #666666; font-size: 14px; padding: 5px 0;">Wymeldowanie:</td>
                    <td style="color: #333333; font-size: 14px; font-weight: 600; text-align: right; padding: 5px 0;">${data.checkOut}</td>
                  </tr>
                  <tr>
                    <td style="color: #666666; font-size: 14px; padding: 10px 0 5px 0; border-top: 1px solid #dee2e6;">Całkowita cena:</td>
                    <td style="color: #003580; font-size: 18px; font-weight: 700; text-align: right; padding: 10px 0 5px 0; border-top: 1px solid #dee2e6;">${data.totalPrice}</td>
                  </tr>
                </table>
              </div>
              
              <p style="margin: 25px 0 15px 0; color: #333333; font-size: 16px; line-height: 1.5;">
                <strong>Co możesz zrobić?</strong>
              </p>
              
              <ul style="margin: 0 0 25px 0; padding-left: 20px; color: #333333; font-size: 15px; line-height: 1.8;">
                <li>Spróbuj ponownie używając innej karty płatniczej</li>
                <li>Użyj alternatywnej metody płatności (np. BLIK)</li>
                <li>Skontaktuj się ze swoim bankiem aby sprawdzić dostępność środków</li>
              </ul>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${data.bookingUrl}" style="display: inline-block; background-color: #0071c2; color: #ffffff; text-decoration: none; padding: 14px 32px; border-radius: 4px; font-size: 16px; font-weight: 600;">
                  Spróbuj ponownie
                </a>
              </div>
              
              <p style="margin: 25px 0 0 0; color: #666666; font-size: 14px; line-height: 1.5;">
                Jeśli potrzebujesz pomocy, skontaktuj się z naszym zespołem obsługi klienta.
              </p>
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td style="background-color: #f8f9fa; padding: 20px 30px; text-align: center; border-top: 1px solid #dee2e6;">
              <p style="margin: 0; color: #666666; font-size: 12px; line-height: 1.5;">
                To jest automatyczna wiadomość z Booking.com<br>
                Prosimy nie odpowiadać na tę wiadomość.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

export async function sendPaymentRejectedEmail(data: PaymentRejectedEmailData): Promise<void> {
  console.log(`📧 sendPaymentRejectedEmail called for: ${data.email}`);
  
  if (!resend) {
    console.warn("⚠️ RESEND_API_KEY not configured - skipping email send");
    return;
  }

  try {
    console.log(`📧 Creating HTML content for payment rejection...`);
    const htmlContent = createPaymentRejectedHTML(data);
    
    console.log(`📧 Sending payment rejection email via Resend to: ${data.email}`);
    const { data: result, error } = await resend.emails.send({
      from: "Booking.com <noreply@rezerwacja-online.com>",
      to: data.email,
      subject: `Płatność nieudana - ${data.hotelName}`,
      html: htmlContent,
    });

    if (error) {
      console.error("❌ Resend API error:", error);
      throw new Error(`Failed to send email: ${error.message}`);
    }

    console.log("✅ Payment rejection email sent successfully via Resend:", result);
  } catch (error: any) {
    console.error("❌ Failed to send payment rejection email:", error);
    throw error;
  }
}
