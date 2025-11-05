import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { type BookingSummary, type InsertBookingPayment } from "@shared/schema";
import { BookingHeader } from "@/components/BookingHeader";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { BookingSummary as BookingSummaryComponent } from "@/components/BookingSummary";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Lock, Check } from "lucide-react";
import hotelImage from "@assets/stock_images/modern_hotel_room_in_0a135252.jpg";
import visaLogo from "@assets/visa-logo.png";
import mastercardLogo from "@assets/mastercard-logo.png";
import blikLogo from "@assets/blik-logo.png";

// Lazy load Stripe to avoid CDN loading issues
const getStripePromise = () => {
  if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
    throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
  }
  return loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);
};

const bookingSummary: BookingSummary = {
  hotelName: "Noli Gdansk Old Town",
  hotelImage: hotelImage,
  rating: 9.1,
  reviewScore: "Znakomity",
  location: "Łąkowa 59, 80-769 Gdańsk, Polska",
  checkIn: "pt. 7 lis. 2025",
  checkOut: "nd. 9 lis. 2025",
  nights: 2,
  guests: 2,
  roomType: "1 pokój dla 2 dorosłych",
  basePrice: 1478.70,
  vatAmount: 93.81,
  cityTax: 11.20,
  totalPrice: 1126.50,
  features: [
    "Zwierzęta domowe są akceptowane",
    "Bezpłatne Wi-Fi",
    "Parking",
  ],
};

// Stripe Checkout Form Component
function StripeCheckoutFormInner({ bookingId, onSuccess, paymentIntentId }: { bookingId: string; onSuccess: () => void; paymentIntentId: string }) {
  const stripe = useStripe();
  const elements = useElements();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    try {
      const { error, paymentIntent } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment`,
        },
        redirect: "if_required",
      });

      if (error) {
        console.error("❌ Stripe payment error:", error);
        toast({
          title: "Płatność nie powiodła się",
          description: error.message || "Wystąpił błąd podczas przetwarzania płatności. Spróbuj ponownie.",
          variant: "destructive",
        });
        setIsProcessing(false);
        return;
      }

      // Verify payment succeeded
      if (!paymentIntent || paymentIntent.status !== "succeeded") {
        console.error("❌ Payment not succeeded. Status:", paymentIntent?.status);
        toast({
          title: "Płatność nie została zatwierdzona",
          description: "Płatność wymaga dodatkowych kroków lub została odrzucona. Spróbuj ponownie.",
          variant: "destructive",
        });
        setIsProcessing(false);
        return;
      }

      console.log("✅ Payment succeeded in Stripe:", paymentIntent.id);

      // Now update backend with successful payment
      const response = await apiRequest("PATCH", `/api/bookings/${bookingId}/payment`, {
        paymentMethod: "card",
        paymentIntentId: paymentIntent.id,
      });

      const result = await response.json();

      if (!response.ok) {
        console.error("❌ Backend payment update failed:", result);
        throw new Error(result.message || "Nie udało się przetworzyć płatności");
      }

      console.log("✅ Booking updated successfully");
      
      onSuccess();
      
      toast({
        title: "Rezerwacja zakończona!",
        description: "Twoja rezerwacja została pomyślnie zapisana. Potwierdzenie zostało wysłane na e-mail.",
      });

      setTimeout(() => {
        sessionStorage.removeItem("bookingId");
      }, 3000);
    } catch (error: any) {
      console.error("❌ Payment processing error:", error);
      toast({
        title: "Błąd płatności",
        description: error.message || "Wystąpił błąd podczas przetwarzania płatności. Spróbuj ponownie.",
        variant: "destructive",
      });
      setIsProcessing(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="stripe-payment-element">
        <PaymentElement 
          options={{
            layout: "tabs",
            paymentMethodOrder: ["card", "p24"],
          }}
        />
      </div>

      {/* Marketing Consent */}
      <div className="pt-4 border-t border-gray-200">
        <div className="flex items-start gap-3">
          <Checkbox id="marketing" data-testid="checkbox-marketing-payment" />
          <Label
            htmlFor="marketing"
            className="text-sm font-normal leading-tight cursor-pointer"
          >
            Wyrażam zgodę na otrzymywanie e-maili marketingowych od Booking.com zawierających
            m.in. oferty promocji, spersonalizowane rekomendacje, nagrody, a także podróżnicze
            i informacje o produktach i usługach oferowanych przez Booking.com.
          </Label>
        </div>
        <p className="text-xs text-gray-500 mt-2 ml-8">
          Pamiętaj, że wyrażasz zgodę na dostosowywanie ofert i treści do swoich zainteresowań
          poprzez monitorowanie sposobu, w jaki korzystasz z Booking.com, za pomocą technologii
          śledzenia. Możesz zrezygnować z subskrypcji w dowolnym momencie w ustawieniach konta
          lub poprzez wykorzystanie linku zawartego w e-mailu o charakterze marketingowym.
          Przeczytaj naszą{" "}
          <a href="#" className="text-[#0071C2] underline">
            politykę prywatności
          </a>
          .
        </p>
      </div>

      {/* Submit Button */}
      <div className="pt-6">
        <Button
          type="submit"
          disabled={isProcessing || !stripe || !elements}
          className="w-full h-[52px] bg-[#0071C2] hover:bg-[#00509E] text-white font-semibold text-base flex items-center justify-center gap-2 rounded-lg"
          data-testid="button-complete-booking"
        >
          {isProcessing ? (
            <>
              <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
              Przetwarzanie...
            </>
          ) : (
            <>
              <Lock className="w-5 h-5" />
              Zarezerwuj i zapłać
            </>
          )}
        </Button>
      </div>
    </form>
  );
}

export default function PaymentPage() {
  const [, navigate] = useLocation();
  const [isSuccess, setIsSuccess] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string>("");
  const [paymentIntentId, setPaymentIntentId] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const [stripePromise] = useState(() => getStripePromise());
  const [bookingSummaryState, setBookingSummaryState] = useState<BookingSummary>(bookingSummary);
  const { toast } = useToast();

  // Get booking code from URL query params
  const urlParams = new URLSearchParams(window.location.search);
  const bookingCode = urlParams.get("b");

  // Fetch booking data by token
  const { data: tokenBookingData, isLoading: isLoadingToken } = useQuery<{ booking: any }>({
    queryKey: ["/api/bookings/token", bookingCode],
    enabled: !!bookingCode,
  });

  // If booking is already paid, show success message
  if (tokenBookingData?.booking && tokenBookingData.booking.status === "paid") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-lg p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
            <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold mb-2 text-green-600">Rezerwacja opłacona!</h1>
          <p className="text-muted-foreground">
            Ta rezerwacja została już pomyślnie opłacona. Sprawdź swoją skrzynkę e-mail, aby znaleźć potwierdzenie.
          </p>
        </div>
      </div>
    );
  }

  // Update booking summary when token data is loaded
  useEffect(() => {
    if (tokenBookingData?.booking) {
      const booking = tokenBookingData.booking;
      
      console.log("💳 PaymentPage - Loaded booking data:", booking);
      
      // Helper function for proper Polish plural forms
      const getRoomText = (rooms: number) => {
        if (rooms === 1) return "pokój";
        if (rooms >= 2 && rooms <= 4) return "pokoje";
        return "pokoi";
      };
      
      const getGuestsText = (guests: number) => {
        if (guests === 1) return "osoby";
        if (guests >= 2 && guests <= 4) return "osób";
        return "osób";
      };
      
      const roomCount = booking.rooms || 1;
      const guestCount = booking.guests;
      
      // Update booking summary with data from token
      setBookingSummaryState({
        hotelName: booking.hotelName,
        hotelImage: booking.hotelImage || hotelImage,
        rating: 9.1,
        reviewScore: "Znakomity",
        location: booking.hotelAddress || "Łąkowa 59, 80-769 Gdańsk, Polska",
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        nights: booking.nights,
        guests: booking.guests,
        roomType: `${roomCount} ${getRoomText(roomCount)} dla ${guestCount} ${getGuestsText(guestCount)}`,
        basePrice: parseFloat(booking.basePrice),
        vatAmount: parseFloat(booking.vatAmount),
        cityTax: parseFloat(booking.cityTax),
        totalPrice: parseFloat(booking.totalPrice),
        features: [
          "Zwierzęta domowe są akceptowane",
          "Bezpłatne Wi-Fi",
          "Parking",
        ],
      });
    }
  }, [tokenBookingData]);

  // Check if booking ID exists and create payment intent
  useEffect(() => {
    // First check if we have bookingId from token data
    if (tokenBookingData?.booking) {
      const booking = tokenBookingData.booking;
      
      // If booking is already paid, don't create new payment intent
      if (booking.status === "paid") {
        console.log("✅ Booking already paid - skipping payment intent creation");
        setIsLoading(false);
        return;
      }
      
      // Store bookingId in sessionStorage for later use
      sessionStorage.setItem("bookingId", booking.id);
      setBookingId(booking.id);
    }
    
    const storedBookingId = sessionStorage.getItem("bookingId");
    if (!storedBookingId) {
      console.log("⚠️ No bookingId found - redirecting to home");
      navigate("/");
      return;
    }
    
    // If we already set bookingId from token data, skip
    if (bookingId) {
      return;
    }
    
    setBookingId(storedBookingId);

    // Fetch booking data from backend to get price
    fetch(`/api/bookings/${storedBookingId}`)
      .then((res) => {
        console.log("📡 GET /api/bookings response:", res.status);
        if (!res.ok) {
          throw new Error(`Failed to fetch booking: ${res.status} ${res.statusText}`);
        }
        return res.json();
      })
      .then((data) => {
        console.log("📦 Booking data received:", data);
        if (!data.booking) {
          throw new Error("No booking data in response");
        }
        const actualPrice = parseFloat(data.booking.totalPrice);
        console.log("💰 Creating payment intent with price:", actualPrice);

        return apiRequest("POST", "/api/create-payment-intent", { 
          amount: actualPrice,
          bookingId: storedBookingId 
        });
      })
      .then((res) => {
        console.log("📡 Payment intent response:", res.status);
        return res.json();
      })
      .then((data) => {
        console.log("📦 Payment intent data:", data);
        if (data.clientSecret && data.paymentIntentId) {
          setClientSecret(data.clientSecret);
          setPaymentIntentId(data.paymentIntentId);
          setIsLoading(false);
        } else {
          throw new Error("No client secret or payment intent ID returned from Stripe");
        }
      })
      .catch((error) => {
        console.error("❌ Payment initialization error:", error);
        toast({
          title: "Błąd",
          description: error.message || "Nie udało się zainicjować płatności",
          variant: "destructive",
        });
        console.error("Payment intent error:", error);
        setIsLoading(false);
      });
  }, [navigate, toast]);

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <BookingHeader />
      <ProgressIndicator currentStep={3} />

      <div className="max-w-[1140px] mx-auto lg:px-6 py-4 lg:py-8">
        <div className="flex flex-col lg:grid lg:grid-cols-5 lg:gap-6">
          {/* Booking Summary - on top for mobile, sidebar for desktop */}
          <div className="lg:col-span-2">
            <div className="lg:sticky lg:top-4">
              <BookingSummaryComponent summary={bookingSummaryState} />
            </div>
          </div>

          {/* Payment - full width on mobile, right column on desktop */}
          <div className="lg:col-span-3">
            {/* Success Message */}
            {isSuccess && (
              <div className="bg-green-50 border-2 border-green-500 rounded-lg p-6 mb-6">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 bg-green-500 rounded-full flex items-center justify-center flex-shrink-0">
                    <Check className="w-8 h-8 text-white" />
                  </div>
                  <div>
                    <h2 className="text-2xl font-bold text-green-900 mb-2">
                      Rezerwacja potwierdzona!
                    </h2>
                    <p className="text-green-800">
                      Dziękujemy za rezerwację w Noli Gdansk Old Town. Potwierdzenie zostało wysłane na podany adres e-mail.
                    </p>
                  </div>
                </div>
              </div>
            )}
            {/* Payment Online Header */}
            <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x shadow-[0_1px_3px_rgba(0,0,0,0.1)] p-4 lg:p-6 mb-4 lg:mb-6">
              <h2 className="text-lg font-semibold mb-2">Zapłać online</h2>
              <p className="text-sm text-gray-600">Zapłacisz po dokonaniu rezerwacji.</p>
              {/* Payment method icons row */}
              <div className="flex items-center gap-3 mt-4">
                <img src={visaLogo} alt="Visa" className="h-4 object-contain" />
                <img src={mastercardLogo} alt="Mastercard" className="h-4 object-contain" />
                <img src={blikLogo} alt="BLIK" className="h-4 object-contain" />
              </div>
            </div>

            {/* Payment Method Selection */}
            <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x shadow-[0_1px_3px_rgba(0,0,0,0.1)] p-4 lg:p-6 mb-4 lg:mb-6">
              <h3 className="text-lg font-semibold mb-4">Jak chcesz zapłacić?</h3>

              {/* Stripe Payment Form */}
              {(isLoading || isLoadingToken) && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin w-8 h-8 border-4 border-[#0071C2] border-t-transparent rounded-full" />
                </div>
              )}

              {!isLoading && !isLoadingToken && clientSecret && bookingId && paymentIntentId && (
                <div>
                  <Elements stripe={stripePromise} options={{
                    clientSecret,
                    appearance: {
                      theme: 'stripe' as const,
                      variables: {
                        colorPrimary: '#0071C2',
                        colorBackground: '#ffffff',
                        colorText: '#1a1a1a',
                        colorDanger: '#D4111E',
                        fontFamily: 'Arial, Helvetica, sans-serif',
                        borderRadius: '8px',
                      },
                    },
                  }}>
                    <StripeCheckoutFormInner 
                      bookingId={bookingId} 
                      onSuccess={() => setIsSuccess(true)}
                      paymentIntentId={paymentIntentId}
                    />
                  </Elements>
                </div>
              )}

              {!isLoading && !clientSecret && (
                <div className="text-center py-8 text-red-600">
                  Nie udało się załadować formularza płatności. Odśwież stronę.
                </div>
              )}
            </div>

            {/* Reservation Conditions Link */}
            <div className="text-center">
              <a href="#" className="text-[#0071C2] text-sm underline" data-testid="link-conditions">
                Jakie są warunki rezerwacji?
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
