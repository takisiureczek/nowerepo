import { useState, useEffect } from "react";
import { useLocation } from "wouter";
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
import blikLogoImage from "@assets/image_1762188351073.png";
import visaLogo from "@assets/visa-logo.png";
import mastercardLogo from "@assets/mastercard-logo.png";
import blikLogo from "@assets/blik-logo.png";
import visaLogo2 from "@assets/visa-logo2.png";
import mastercardLogo2 from "@assets/mastercard-logo2.png";
import amexLogo from "@assets/amex-card-logo.png";

if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error('Missing required Stripe key: VITE_STRIPE_PUBLIC_KEY');
}
const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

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

// Custom icon components
const NewCardIcon = () => (
  <svg className="w-12 h-12" viewBox="0 0 48 48" fill="none">
    <rect x="8" y="14" width="32" height="20" rx="2" fill="#0071C2" fillOpacity="0.1" stroke="#0071C2" strokeWidth="2"/>
    <line x1="8" y1="20" x2="40" y2="20" stroke="#0071C2" strokeWidth="2"/>
    <circle cx="36" cy="38" r="8" fill="#0071C2"/>
    <path d="M36 34v8M32 38h8" stroke="white" strokeWidth="2" strokeLinecap="round"/>
  </svg>
);

const BlikIcon = () => (
  <img src={blikLogoImage} alt="BLIK" className="h-8 object-contain" />
);

const paymentMethods = [
  {
    id: "card",
    name: "Nowa karta",
    icon: NewCardIcon,
    badge: null,
  },
  {
    id: "blik",
    name: "BLIK",
    icon: BlikIcon,
    badge: null,
  },
];

// Stripe Checkout Form Component
function StripeCheckoutFormInner({ bookingId, onSuccess }: { bookingId: string; onSuccess: () => void }) {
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
      const { error } = await stripe.confirmPayment({
        elements,
        confirmParams: {
          return_url: `${window.location.origin}/payment`,
        },
        redirect: "if_required",
      });

      if (error) {
        toast({
          title: "Błąd płatności",
          description: error.message || "Wystąpił błąd podczas przetwarzania płatności",
          variant: "destructive",
        });
        setIsProcessing(false);
      } else {
        const response = await apiRequest("PATCH", `/api/bookings/${bookingId}/payment`, {
          paymentMethod: "card",
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Nie udało się przetworzyć płatności");
        }

        onSuccess();
        
        toast({
          title: "Rezerwacja zakończona!",
          description: "Twoja rezerwacja została pomyślnie zapisana. Potwierdzenie zostało wysłane na e-mail.",
        });

        setTimeout(() => {
          sessionStorage.removeItem("bookingId");
        }, 3000);
      }
    } catch (error: any) {
      toast({
        title: "Błąd płatności",
        description: error.message || "Wystąpił błąd podczas przetwarzania płatności",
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
  const [selectedMethod, setSelectedMethod] = useState("card");
  const [isSuccess, setIsSuccess] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [clientSecret, setClientSecret] = useState<string>("");
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  // Check if booking ID exists and create payment intent
  useEffect(() => {
    const storedBookingId = sessionStorage.getItem("bookingId");
    if (!storedBookingId) {
      navigate("/");
      return;
    }
    setBookingId(storedBookingId);

    apiRequest("POST", "/api/create-payment-intent", { 
      amount: bookingSummary.totalPrice,
      bookingId: storedBookingId 
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.clientSecret) {
          setClientSecret(data.clientSecret);
          setIsLoading(false);
        } else {
          throw new Error("No client secret returned");
        }
      })
      .catch((error) => {
        toast({
          title: "Błąd",
          description: "Nie udało się zainicjować płatności",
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
              <BookingSummaryComponent summary={bookingSummary} />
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

              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-6 max-w-[390px]">
                {paymentMethods.map((method) => (
                  <button
                    key={method.id}
                    onClick={() => setSelectedMethod(method.id)}
                    className={`relative w-[124px] h-[72px] border-[3px] rounded-lg flex flex-col items-center justify-center gap-1 transition-all hover-elevate ${
                      selectedMethod === method.id
                        ? "border-[#0071C2] bg-white"
                        : "border-[#E7E7E7] bg-white"
                    }`}
                    data-testid={`button-payment-${method.id}`}
                  >
                    {selectedMethod === method.id && (
                      <div className="absolute top-1 left-1 w-5 h-5 bg-[#0071C2] rounded-sm flex items-center justify-center">
                        <Check className="w-3.5 h-3.5 text-white" />
                      </div>
                    )}
                    {method.badge && (
                      <div className="absolute top-1 right-1 bg-yellow-400 text-black text-[9px] font-bold px-1.5 py-0.5 rounded">
                        {method.badge}
                      </div>
                    )}
                    {method.icon && <method.icon />}
                    <span className="text-xs font-medium text-center px-1">{method.name}</span>
                  </button>
                ))}
              </div>

              {/* Stripe Payment Form */}
              {isLoading && (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin w-8 h-8 border-4 border-[#0071C2] border-t-transparent rounded-full" />
                </div>
              )}

              {!isLoading && clientSecret && bookingId && (
                <div>
                  <h4 className="font-semibold mb-4">
                    {selectedMethod === "card" ? "Nowa karta" : "BLIK"}
                  </h4>

                  {/* Accepted Cards */}
                  {selectedMethod === "card" && (
                    <div className="flex items-center gap-3 mb-4">
                      <img src={visaLogo2} alt="Visa" className="h-4 object-contain" />
                      <img src={mastercardLogo2} alt="Mastercard" className="h-5 object-contain" />
                      <img src={amexLogo} alt="American Express" className="h-5 object-contain" />
                    </div>
                  )}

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
