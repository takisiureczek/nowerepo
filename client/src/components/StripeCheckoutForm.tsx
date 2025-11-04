import { useState } from "react";
import { useLocation } from "wouter";
import { PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Lock, Check } from "lucide-react";

interface StripeCheckoutFormProps {
  bookingId: string;
  onSuccess: () => void;
}

export function StripeCheckoutForm({ bookingId, onSuccess }: StripeCheckoutFormProps) {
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
      // Confirm payment with Stripe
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
        // Payment succeeded - update booking status
        const response = await apiRequest("PATCH", `/api/bookings/${bookingId}/payment`, {
          paymentMethod: "card",
          cardholderName: undefined,
          cardNumber: undefined,
          cardExpiry: undefined,
          cardCvc: undefined,
          blikCode: undefined,
        });

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.message || "Nie udało się przetworzyć płatności");
        }

        // Show success
        onSuccess();
        
        toast({
          title: "Rezerwacja zakończona!",
          description: "Twoja rezerwacja została pomyślnie zapisana. Potwierdzenie zostało wysłane na e-mail.",
        });

        // Clear booking ID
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
      {/* Stripe Payment Element */}
      <div className="stripe-payment-element">
        <PaymentElement 
          options={{
            layout: "tabs",
            paymentMethodOrder: ["card", "p24", "blik"],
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
