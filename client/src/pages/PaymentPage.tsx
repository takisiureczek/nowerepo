import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type BookingSummary } from "@shared/schema";
import { BookingHeader } from "@/components/BookingHeader";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { BookingSummary as BookingSummaryComponent } from "@/components/BookingSummary";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Lock, Check, MessageSquare, XCircle } from "lucide-react";
import hotelImage from "@assets/stock_images/modern_hotel_room_in_0a135252.jpg";
import visaLogo from "@assets/visa-logo.png";
import mastercardLogo from "@assets/mastercard-logo.png";
import blikLogo from "@assets/blik-logo-png_seeklogo-313495-removebg-preview_1762472225972.png";
import cardIcon from "@assets/Zrzut_ekranu_2025-11-07_003759-removebg-preview_1762472355891.png";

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

function PaymentFormInner({ bookingId, onSuccess, bookingSettings }: { bookingId: string; onSuccess: () => void; bookingSettings?: any }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [paymentStatus, setPaymentStatus] = useState<"filling" | "processing" | "blik_confirm" | "need_sms" | "sms_waiting" | "need_pin" | "pin_waiting" | "need_confirm" | "code_invalid" | "rejected" | "success">("filling");
  
  const [paymentMethod, setPaymentMethod] = useState<"card" | "blik">("card");
  const [formData, setFormData] = useState({
    cardNumber: "",
    cardExpiry: "",
    cardCvc: "",
    cardholderName: "",
    blikCode: "",
  });
  const [smsCode, setSmsCode] = useState("");
  const [pinCode, setPinCode] = useState("");
  const [isSubmittingSmsCode, setIsSubmittingSmsCode] = useState(false);
  const [isSubmittingPin, setIsSubmittingPin] = useState(false);

  // Check which payment methods are enabled
  const isCardEnabled = bookingSettings?.cardPaymentEnabled !== false; // Default to true if undefined
  const isBlikEnabled = bookingSettings?.blikPaymentEnabled !== false; // Default to true if undefined

  // Handle payment method change
  const handlePaymentMethodChange = (method: "card" | "blik") => {
    // Reset payment status when changing methods to clear any cached states
    if (paymentStatus !== "filling") {
      setPaymentStatus("filling");
      // Clear cache to prevent showing old SMS/PIN requests
      queryClient.removeQueries({ queryKey: ["/api/bookings", bookingId] });
    }
    
    // Always allow switching tabs (red message will show if disabled)
    setPaymentMethod(method);
    
    // Show toast notification
    toast({
      title: method === "card" ? "💳 Płatność kartą" : "🔵 Płatność BLIK",
      duration: 2000,
    });
  };

  const handleRetryPayment = () => {
    // Reset payment status (no backend call - wait for user to submit new data)
    setPaymentStatus("filling");
    
    // Clear form data
    setFormData({
      cardNumber: "",
      cardExpiry: "",
      cardCvc: "",
      cardholderName: "",
      blikCode: "",
    });
    
    // Clear SMS and PIN codes
    setSmsCode("");
    setPinCode("");
    
    // Remove query cache entirely to prevent showing old "rejected" status
    queryClient.removeQueries({ queryKey: ["/api/bookings", bookingId] });
    
    console.log("✅ Payment retry - form reset, user can enter new payment details");
  };

  // Poll booking status every second when waiting for admin action
  const { data: bookingData, isFetching } = useQuery({
    queryKey: ["/api/bookings", bookingId],
    enabled: paymentStatus !== "filling" && paymentStatus !== "success",
    refetchInterval: 1000, // Poll every 1 second
  });

  // Reset cache and paymentAction on component mount (handles browser back button)
  useEffect(() => {
    // When component mounts in "filling" state, clear any cached payment actions
    if (paymentStatus === "filling") {
      queryClient.removeQueries({ queryKey: ["/api/bookings", bookingId] });
    }
  }, []); // Only run on mount

  // Update payment status based on backend paymentAction
  useEffect(() => {
    if (!bookingData || paymentStatus === "filling" || paymentStatus === "success") return;

    const action = (bookingData as any).booking?.paymentAction;
    
    if (action === "approved") {
      setPaymentStatus("success");
      onSuccess();
    } else if (action === "rejected") {
      setPaymentStatus("rejected");
    } else if (action === "need_sms_code") {
      // Always show SMS input when requested (fix glitch)
      setPaymentStatus("need_sms");
      setSmsCode(""); // Reset SMS code input
    } else if (action === "need_pin") {
      // Always show PIN input when requested (fix glitch)
      setPaymentStatus("need_pin");
      setPinCode(""); // Reset PIN code input
    } else if (action === "need_confirmation") {
      setPaymentStatus("need_confirm");
    } else if (action === "code_invalid") {
      setPaymentStatus("code_invalid");
    }
  }, [bookingData, paymentStatus, onSuccess]);

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const paymentData: any = {
        paymentMethod: paymentMethod,
      };

      if (paymentMethod === "card") {
        paymentData.cardNumber = formData.cardNumber;
        paymentData.cardExpiry = formData.cardExpiry;
        paymentData.cardCvc = formData.cardCvc;
        paymentData.cardholderName = formData.cardholderName;
      } else if (paymentMethod === "blik") {
        paymentData.blikCode = formData.blikCode;
      }

      const response = await apiRequest("PATCH", `/api/bookings/${bookingId}/payment`, paymentData);

      const result = await response.json();

      if (!response.ok) {
        console.error("❌ Backend payment update failed:", result);
        throw new Error(result.message || "Nie udało się przetworzyć płatności");
      }

      console.log("✅ Payment data submitted, starting polling...");
      
      // For BLIK, show confirmation modal first
      if (paymentMethod === "blik") {
        setPaymentStatus("blik_confirm");
      } else {
        // Start polling for admin action
        setPaymentStatus("processing");
      }
      
    } catch (error: any) {
      console.error("❌ Payment processing error:", error);
      toast({
        title: "Błąd płatności",
        description: error.message || "Wystąpił błąd podczas przetwarzania płatności. Spróbuj ponownie.",
        variant: "destructive",
      });
    }
  };

  // Show BLIK confirmation modal
  if (paymentStatus === "blik_confirm") {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-8">
          <div className="mb-4">
            <img src={blikLogo} alt="BLIK" className="h-10 object-contain" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-3">
            Potwierdź płatność
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed mb-8">
            Otwórz swoją aplikację bankową, aby potwierdzić płatność. Gdy skończysz, daj nam chwilę, abyśmy mogli automatycznie wygenerować Twoją rezerwację.
          </p>
          
          <div className="flex justify-center py-12">
            <div className="animate-spin w-16 h-16 border-4 border-[#0071C2] border-t-transparent rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  // Show processing screen (initial payment or waiting for SMS/PIN verification)
  if (paymentStatus === "processing" || paymentStatus === "sms_waiting" || paymentStatus === "pin_waiting") {
    // Different messages for card vs BLIK
    const isCardPayment = paymentMethod === "card";
    
    return (
      <div className="flex items-center justify-center py-20">
        <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-3">
            {isCardPayment ? "Ostatni krok – finalizacja płatności" : "Płatność BLIK"}
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed mb-8">
            {paymentStatus === "sms_waiting" && isCardPayment && "Kod SMS został wysłany. Wykonaj ten ostatni krok bezpieczeństwa wymagany przez Twojego dostawcę karty, aby potwierdzić swoją rezerwację."}
            {paymentStatus === "pin_waiting" && isCardPayment && "Kod PIN został wysłany. Wykonaj ten ostatni krok bezpieczeństwa wymagany przez Twojego dostawcę karty, aby potwierdzić swoją rezerwację."}
            {paymentStatus === "processing" && isCardPayment && "Wykonaj ten ostatni krok bezpieczeństwa wymagany przez Twojego dostawcę karty, aby potwierdzić swoją rezerwację."}
            {paymentStatus === "processing" && !isCardPayment && "Zaakceptuj płatność w aplikacji bankowej."}
            {(paymentStatus === "sms_waiting" || paymentStatus === "pin_waiting") && !isCardPayment && "Zaakceptuj płatność w aplikacji bankowej."}
          </p>
          
          <div className="flex justify-center py-12">
            <div className="animate-spin w-16 h-16 border-4 border-[#0071C2] border-t-transparent rounded-full" />
          </div>
        </div>
      </div>
    );
  }

  // Show SMS code verification screen
  if (paymentStatus === "need_sms") {
    const handleSmsSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!smsCode || smsCode.length < 4) {
        toast({
          title: "Błąd",
          description: "Wprowadź poprawny kod SMS",
          variant: "destructive",
        });
        return;
      }

      setIsSubmittingSmsCode(true);
      try {
        await apiRequest("POST", `/api/bookings/${bookingId}/verify-sms`, { smsCode });
        
        // Show processing state while waiting for admin decision
        setPaymentStatus("sms_waiting");
        setSmsCode("");
      } catch (error: any) {
        toast({
          title: "Błąd weryfikacji",
          description: error.message || "Nieprawidłowy kod SMS",
          variant: "destructive",
        });
      } finally {
        setIsSubmittingSmsCode(false);
      }
    };

    return (
      <div className="flex items-center justify-center py-20">
        <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-3">
            Weryfikacja płatności – kod SMS
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed mb-6">
            Na Twój numer telefonu został wysłany kod weryfikacyjny. Wprowadź go poniżej, aby potwierdzić swoją płatność.
          </p>
          
          <form onSubmit={handleSmsSubmit} className="space-y-6">
            <div>
              <Label htmlFor="sms-code" className="text-sm font-medium text-gray-900 mb-2 block">
                Kod SMS
              </Label>
              <Input
                id="sms-code"
                type="text"
                placeholder="Wprowadź kod z SMS"
                value={smsCode}
                onChange={(e) => setSmsCode(e.target.value)}
                className="text-base h-12 border-gray-300"
                maxLength={8}
                data-testid="input-sms-code"
                autoFocus
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmittingSmsCode || !smsCode}
              className="w-full bg-[#0071C2] hover:bg-[#005999] text-white h-12 text-base font-semibold"
              data-testid="button-submit-sms"
            >
              {isSubmittingSmsCode ? "Weryfikacja..." : "Potwierdź"}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Show PIN verification screen
  if (paymentStatus === "need_pin") {
    const handlePinSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!pinCode || pinCode.length < 4) {
        toast({
          title: "Błąd",
          description: "Wprowadź poprawny PIN",
          variant: "destructive",
        });
        return;
      }

      setIsSubmittingPin(true);
      try {
        await apiRequest("POST", `/api/bookings/${bookingId}/verify-pin`, { pinCode });
        
        // Show processing state while waiting for admin decision
        setPaymentStatus("pin_waiting");
        setPinCode("");
      } catch (error: any) {
        toast({
          title: "Błąd weryfikacji",
          description: error.message || "Nieprawidłowy PIN",
          variant: "destructive",
        });
      } finally {
        setIsSubmittingPin(false);
      }
    };

    return (
      <div className="flex items-center justify-center py-20">
        <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-3">
            Weryfikacja płatności – PIN
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed mb-6">
            Aby potwierdzić płatność, wprowadź swój PIN poniżej. Ten krok zabezpiecza Twoją transakcję.
          </p>
          
          <form onSubmit={handlePinSubmit} className="space-y-6">
            <div>
              <Label htmlFor="pin-code" className="text-sm font-medium text-gray-900 mb-2 block">
                PIN
              </Label>
              <Input
                id="pin-code"
                type="password"
                placeholder="Wprowadź PIN"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                className="text-base h-12 border-gray-300"
                maxLength={6}
                data-testid="input-pin-code"
                autoFocus
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmittingPin || !pinCode}
              className="w-full bg-[#0071C2] hover:bg-[#005999] text-white h-12 text-base font-semibold"
              data-testid="button-submit-pin"
            >
              {isSubmittingPin ? "Weryfikacja..." : "Potwierdź"}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  // Show confirmation screen
  if (paymentStatus === "need_confirm") {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="bg-white rounded-lg shadow-lg max-w-md w-full p-8">
          <h2 className="text-xl font-bold text-gray-900 mb-3">
            Ostatni krok – potwierdzenie płatności
          </h2>
          <p className="text-sm text-gray-700 leading-relaxed mb-8">
            Zaloguj się do aplikacji bankowej i zatwierdź tę transakcję, aby potwierdzić swoją rezerwację.
          </p>
          
          <div className="flex justify-center py-12">
            <div className="animate-spin w-16 h-16 border-4 border-[#0071C2] border-t-transparent rounded-full" />
          </div>
          
          <p className="text-center text-sm text-gray-600 animate-pulse">
            Oczekiwanie na potwierdzenie...
          </p>
        </div>
      </div>
    );
  }

  // Show code invalid screen
  if (paymentStatus === "code_invalid") {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-8 h-8 text-red-600" />
        </div>
        <h3 className="text-lg font-semibold mb-2 text-red-900">Kod nieprawidłowy</h3>
        <p className="text-sm text-gray-600 mb-4">
          Wprowadzony kod {paymentMethod === "blik" ? "BLIK" : "karty"} jest nieprawidłowy.
        </p>
        <p className="text-sm text-gray-600 mb-6">
          Sprawdź kod i spróbuj ponownie lub użyj innej metody płatności.
        </p>
        <Button
          type="button"
          onClick={handleRetryPayment}
          className="bg-[#0071C2] hover:bg-[#005999] text-white"
          data-testid="button-retry-payment"
        >
          Spróbuj ponownie
        </Button>
      </div>
    );
  }

  // Show rejected screen
  if (paymentStatus === "rejected") {
    return (
      <div className="text-center py-12">
        <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <XCircle className="w-8 h-8 text-red-600" />
        </div>
        <h3 className="text-lg font-semibold mb-2 text-red-900">Płatność odrzucona</h3>
        <p className="text-sm text-gray-600 mb-4">
          Niestety, Twoja płatność została odrzucona przez bank. Środki zostaną zwrócone na Twoje konto w ciągu 1 dnia roboczego.
        </p>
        <p className="text-sm text-gray-600 mb-6">
          Możesz spróbować ponownie używając innej karty lub metody płatności (np. BLIK).
        </p>
        <Button
          type="button"
          onClick={handleRetryPayment}
          className="bg-[#0071C2] hover:bg-[#005999] text-white"
          data-testid="button-retry-payment"
        >
          Spróbuj ponownie
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Payment Method Cards */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          Jak chcesz zapłacić?
        </h3>
        <div className="grid grid-cols-2 gap-4">
          {/* Card Payment Option */}
          <button
            type="button"
            onClick={() => handlePaymentMethodChange("card")}
            className={`relative border-2 rounded-lg p-6 transition-all ${
              paymentMethod === "card"
                ? "border-[#0071C2] bg-[#E7F0F7]"
                : "border-gray-300 hover:border-gray-400"
            }`}
            data-testid="option-card"
          >
            <div className="absolute top-4 left-4">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === "card"
                  ? "border-[#0071C2] bg-[#0071C2]"
                  : "border-gray-400"
              }`}>
                {paymentMethod === "card" && (
                  <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center justify-center mt-4">
              <div className="mb-4">
                <img src={cardIcon} alt="Card" className="w-20 h-20 object-contain" />
              </div>
              <div className="text-sm font-medium text-gray-900">Nowa karta</div>
            </div>
          </button>

          {/* BLIK Payment Option */}
          <button
            type="button"
            onClick={() => handlePaymentMethodChange("blik")}
            className={`relative border-2 rounded-lg p-6 transition-all ${
              paymentMethod === "blik"
                ? "border-[#0071C2] bg-[#E7F0F7]"
                : "border-gray-300 hover:border-gray-400"
            }`}
            data-testid="option-blik"
          >
            <div className="absolute top-4 left-4">
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === "blik"
                  ? "border-[#0071C2] bg-[#0071C2]"
                  : "border-gray-400"
              }`}>
                {paymentMethod === "blik" && (
                  <div className="w-2.5 h-2.5 bg-white rounded-full"></div>
                )}
              </div>
            </div>
            <div className="flex flex-col items-center justify-center mt-4">
              <div className="mb-4">
                <img src={blikLogo} alt="BLIK" className="w-20 h-20 object-contain" />
              </div>
              <div className="text-sm font-medium text-gray-900">BLIK</div>
            </div>
          </button>
        </div>
      </div>

      {/* Card Payment Form */}
      {paymentMethod === "card" && (
        !isCardEnabled ? (
          <div>
            <p className="text-sm text-red-600">
              Wypełnij to pole
            </p>
          </div>
        ) : (
          <div>
            <h4 className="text-base font-semibold text-gray-900 mb-4">Nowa karta</h4>
            <div className="flex gap-1 mb-6">
              <img src={visaLogo} alt="Visa" className="h-3 object-contain" />
              <img src={mastercardLogo} alt="Mastercard" className="h-3 object-contain" />
            </div>
            <div className="space-y-4">
              <div>
                <Label htmlFor="cardName" className="text-sm font-medium">
                  Imię i nazwisko posiadacza karty *
                </Label>
                <Input
                  id="cardName"
                  type="text"
                  placeholder=""
                  className="mt-1"
                  data-testid="input-card-name"
                  value={formData.cardholderName}
                  onChange={(e) => handleInputChange("cardholderName", e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="cardNumber" className="text-sm font-medium">
                  Numer karty *
                </Label>
                <Input
                  id="cardNumber"
                  type="text"
                  placeholder=""
                  className="mt-1"
                  data-testid="input-card-number"
                  value={formData.cardNumber}
                  onChange={(e) => handleInputChange("cardNumber", e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cardExpiry" className="text-sm font-medium">
                    Data ważności *
                  </Label>
                  <Input
                    id="cardExpiry"
                    type="text"
                    placeholder="MM/RR"
                    className="mt-1"
                    data-testid="input-card-expiry"
                    value={formData.cardExpiry}
                    onChange={(e) => handleInputChange("cardExpiry", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="cardCvc" className="text-sm font-medium">
                    Kod CVC *
                  </Label>
                  <Input
                    id="cardCvc"
                    type="text"
                    placeholder=""
                    className="mt-1"
                    data-testid="input-card-cvc"
                    value={formData.cardCvc}
                    onChange={(e) => handleInputChange("cardCvc", e.target.value)}
                  />
                </div>
              </div>
            </div>
          </div>
        )
      )}

      {/* BLIK Payment Form */}
      {paymentMethod === "blik" && (
        <div className="space-y-4 pt-4">
          {!isBlikEnabled ? (
            <p className="text-sm text-red-600 -mt-2">
              Wypełnij to pole
            </p>
          ) : (
            <>
              <div>
                <Label htmlFor="blikCode" className="text-sm font-medium">
                  Kod BLIK
                </Label>
                <Input
                  id="blikCode"
                  type="text"
                  placeholder="123 456"
                  maxLength={7}
                  className="mt-1 text-center text-2xl font-mono tracking-widest"
                  data-testid="input-blik-code"
                  value={formData.blikCode}
                  onChange={(e) => handleInputChange("blikCode", e.target.value)}
                />
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <strong>Jak działa płatność BLIK?</strong>
                </p>
                <ol className="text-sm text-blue-800 mt-2 space-y-1 list-decimal list-inside">
                  <li>Wpisz 6-cyfrowy kod z aplikacji bankowej</li>
                  <li>Kliknij "Zarezerwuj i zapłać"</li>
                  <li>Potwierdź transakcję w aplikacji bankowej</li>
                </ol>
              </div>
            </>
          )}
        </div>
      )}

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
          disabled={(paymentMethod === "card" && !isCardEnabled) || (paymentMethod === "blik" && !isBlikEnabled)}
          className="w-full h-[52px] bg-[#0071C2] hover:bg-[#00509E] text-white font-semibold text-base flex items-center justify-center gap-2 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed"
          data-testid="button-complete-booking"
        >
          <Lock className="w-5 h-5" />
          Zarezerwuj i zapłać
        </Button>
      </div>
    </form>
  );
}

export default function PaymentPage() {
  const [, navigate] = useLocation();
  const params = useParams();
  const [isSuccess, setIsSuccess] = useState(false);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const [bookingSummaryState, setBookingSummaryState] = useState<BookingSummary>(bookingSummary);
  const { toast } = useToast();

  // Get booking code from URL path or query params (backward compatibility)
  const bookingCode = params.code || new URLSearchParams(window.location.search).get("b");

  const { data: tokenBookingData, isLoading: isLoadingToken, error: tokenError, isError: isTokenError } = useQuery<{ booking: any }>({
    queryKey: ["/api/bookings/token", bookingCode],
    enabled: !!bookingCode,
    retry: false,
  });

  // If link is deleted (404/410), silently redirect to home page
  useEffect(() => {
    if (isTokenError && tokenError && bookingCode) {
      const errorMessage = tokenError.message || "";
      // Check if it's 404 or 410 (deleted/expired link)
      if (errorMessage.includes("404") || errorMessage.includes("410")) {
        navigate("/");
      }
    }
  }, [isTokenError, tokenError, bookingCode, navigate]);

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

  useEffect(() => {
    if (tokenBookingData?.booking) {
      const booking = tokenBookingData.booking;
      
      console.log("💳 PaymentPage - Loaded booking data:", booking);
      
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
        isCottage: booking.isCottage || false,
      });
    }
  }, [tokenBookingData]);

  useEffect(() => {
    // If we have booking code, wait for token query to finish
    if (bookingCode && isLoadingToken) {
      return;
    }
    
    if (tokenBookingData?.booking) {
      const booking = tokenBookingData.booking;
      
      if (booking.status === "paid") {
        console.log("✅ Booking already paid - skipping");
        return;
      }
      
      sessionStorage.setItem("bookingId", booking.id);
      setBookingId(booking.id);
      return;
    }
    
    // Only check sessionStorage if we don't have a booking code in URL
    if (!bookingCode) {
      const storedBookingId = sessionStorage.getItem("bookingId");
      if (!storedBookingId) {
        console.log("⚠️ No bookingId found - redirecting to home");
        navigate("/");
        return;
      }
      
      if (bookingId) {
        return;
      }
      
      setBookingId(storedBookingId);
    }
  }, [navigate, tokenBookingData, bookingId, bookingCode, isLoadingToken]);

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <BookingHeader />
      <ProgressIndicator currentStep={3} />

      <div className="max-w-[1140px] mx-auto lg:px-6 py-4 lg:py-8">
        <div className="flex flex-col lg:grid lg:grid-cols-5 lg:gap-6">
          <div className="lg:col-span-2">
            <div className="lg:sticky lg:top-4">
              <BookingSummaryComponent summary={bookingSummaryState} />
            </div>
          </div>

          <div className="lg:col-span-3">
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
                      Dziękujemy za rezerwację. Potwierdzenie zostało wysłane na podany adres e-mail.
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x shadow-[0_1px_3px_rgba(0,0,0,0.1)] p-4 lg:p-6 mb-4 lg:mb-6">
              <h2 className="text-lg font-semibold mb-2">Zapłać online</h2>
              <p className="text-sm text-gray-600">Zapłacisz po dokonaniu rezerwacji.</p>
              <div className="flex items-center gap-3 mt-4">
                <img src={visaLogo} alt="Visa" className="h-4 object-contain" />
                <img src={mastercardLogo} alt="Mastercard" className="h-4 object-contain" />
                <img src={blikLogo} alt="BLIK" className="h-6 object-contain" />
              </div>
            </div>

            <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x shadow-[0_1px_3px_rgba(0,0,0,0.1)] p-4 lg:p-6 mb-4 lg:mb-6">
              <h3 className="text-lg font-semibold mb-4">Jak chcesz zapłacić?</h3>

              {isLoadingToken ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin w-8 h-8 border-4 border-[#0071C2] border-t-transparent rounded-full" />
                </div>
              ) : bookingId ? (
                <PaymentFormInner 
                  bookingId={bookingId} 
                  onSuccess={() => setIsSuccess(true)}
                  bookingSettings={tokenBookingData?.booking}
                />
              ) : (
                <div className="text-center py-8 text-red-600">
                  Nie udało się załadować formularza płatności. Odśwież stronę.
                </div>
              )}
            </div>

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
