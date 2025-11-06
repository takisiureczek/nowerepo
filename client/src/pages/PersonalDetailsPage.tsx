import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { insertBookingPersonalDetailsSchema, type InsertBookingPersonalDetails, type BookingSummary } from "@shared/schema";
import { BookingHeader } from "@/components/BookingHeader";
import { ProgressIndicator } from "@/components/ProgressIndicator";
import { BookingSummary as BookingSummaryComponent } from "@/components/BookingSummary";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { AlertCircle } from "lucide-react";
import hotelImage from "@assets/stock_images/modern_hotel_room_in_0a135252.jpg";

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

const countries = [
  { code: "PL", name: "Polska" },
  { code: "DE", name: "Niemcy" },
  { code: "GB", name: "Wielka Brytania" },
  { code: "FR", name: "Francja" },
  { code: "US", name: "Stany Zjednoczone" },
];

const phoneCodes = [
  { code: "+48", country: "PL" },
  { code: "+49", country: "DE" },
  { code: "+44", country: "GB" },
  { code: "+33", country: "FR" },
  { code: "+1", country: "US" },
];

export default function PersonalDetailsPage() {
  const [, navigate] = useLocation();
  const params = useParams();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSummaryState, setBookingSummaryState] = useState<BookingSummary>(bookingSummary);
  const [bookingId, setBookingId] = useState<string | null>(null);
  const { toast } = useToast();

  // Get booking code from URL path or query params (backward compatibility)
  const bookingCode = params.code || new URLSearchParams(window.location.search).get("b");

  // Fetch booking data if code is present (MUST be before any conditional returns)
  const { data: tokenBookingData, isLoading: isLoadingToken, error: tokenError, isError: isTokenError } = useQuery<{ booking: any }>({
    queryKey: ["/api/bookings/token", bookingCode],
    enabled: !!bookingCode,
  });

  const form = useForm<InsertBookingPersonalDetails>({
    resolver: zodResolver(insertBookingPersonalDetailsSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      emailConfirm: "",
      phoneCountryCode: "+48",
      phoneNumber: "",
      country: "Polska",
      isMainGuest: "yes",
      marketingConsent: "no",
    },
  });

  // If code is invalid, don't render anything - just show error
  if (isTokenError && bookingCode) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-card border border-border rounded-lg p-8 text-center">
          <div className="mx-auto w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mb-4">
            <AlertCircle className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Link nieprawidłowy lub wygasł</h1>
          <p className="text-muted-foreground">
            Ten link płatności nie jest już dostępny. Skontaktuj się z hotelem po nowy link.
          </p>
        </div>
      </div>
    );
  }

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
      
      // Store booking ID in state (more reliable than sessionStorage on mobile)
      setBookingId(booking.id);
      
      // Also store in sessionStorage for payment page
      sessionStorage.setItem("bookingId", booking.id);
      
      // If booking already has data filled, redirect to payment page
      if (booking.status === "data_filled") {
        console.log("ℹ️ Booking already has data filled - redirecting to payment");
        navigate(`/payment/${bookingCode}`);
        return;
      }
      
      // If booking is already paid, show success message (handled by separate check below)
      if (booking.status === "paid") {
        console.log("ℹ️ Booking is already paid");
        return;
      }
      
      // Mark link as viewed (only once) - include token for verification
      console.log("🔵 Marking link as viewed - Booking ID:", booking.id, "Token:", bookingCode);
      apiRequest("POST", `/api/bookings/${booking.id}/viewed`, { 
        token: bookingCode 
      })
        .then(() => console.log("✅ Link marked as viewed successfully"))
        .catch(error => console.error("❌ Error marking link as viewed:", error));
      
      // Update booking summary with data from token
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
  }, [tokenBookingData, bookingCode]);

  const onSubmit = async (data: InsertBookingPersonalDetails) => {
    setIsSubmitting(true);
    
    try {
      // Validate that bookingId is available
      if (!bookingId) {
        throw new Error("Brak identyfikatora rezerwacji. Odśwież stronę i spróbuj ponownie.");
      }
      
      // Send personal details to backend with bookingId
      const response = await apiRequest("POST", "/api/bookings", {
        ...data,
        bookingId,
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Nie udało się utworzyć rezerwacji");
      }

      // Store booking ID for payment page
      sessionStorage.setItem("bookingId", result.booking.id);
      
      // Navigate to payment page with booking code
      navigate(`/payment/${bookingCode}`);
    } catch (error: any) {
      toast({
        title: "Błąd",
        description: error.message || "Wystąpił błąd podczas zapisywania danych",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoadingToken) {
    return (
      <div className="min-h-screen bg-[#F5F5F5] flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg">Ładowanie danych rezerwacji...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <BookingHeader />
      <ProgressIndicator currentStep={2} />

      <div className="container mx-auto lg:px-4 py-4 lg:py-8">
        <div className="flex flex-col lg:grid lg:grid-cols-3 lg:gap-8">
          {/* Booking Summary - on top for mobile, sidebar for desktop */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-4">
              <BookingSummaryComponent summary={bookingSummaryState} />
            </div>
          </div>

          {/* Form - full width on mobile, 2 columns on desktop */}
          <div className="lg:col-span-2">
            <div className="bg-white lg:rounded-lg border-y border-gray-200 lg:border-x shadow-sm p-4 lg:p-6 mb-4 lg:mb-6">
              <h2 className="text-lg lg:text-xl font-semibold mb-4">Wpisz swoje dane</h2>
              
              <div className="flex items-start gap-3 mb-4 lg:mb-6 p-3 bg-blue-50 border border-blue-200 lg:rounded-lg">
                <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                <p className="text-sm text-gray-700">
                  Już prawie gotowe! Wystarczy podać{" "}
                  <span className="font-semibold">*</span> wymagane informacje
                </p>
              </div>

              <div className="mb-6">

                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  {/* Name Fields - full width on mobile, side-by-side on desktop */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="firstName" className="text-sm font-normal">
                        Imię <span className="text-red-600">*</span>
                      </Label>
                      <Input
                        id="firstName"
                        {...form.register("firstName")}
                        placeholder="Jan"
                        className="mt-1 h-11 border-[#D9D9D9] rounded-lg focus:border-[#0071C2] focus:ring-[#0071C2]"
                        data-testid="input-firstname"
                      />
                      {form.formState.errors.firstName && (
                        <p className="text-red-600 text-sm mt-1">
                          {form.formState.errors.firstName.message}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label htmlFor="lastName" className="text-sm font-normal">
                        Nazwisko <span className="text-red-600">*</span>
                      </Label>
                      <Input
                        id="lastName"
                        {...form.register("lastName")}
                        placeholder="Kowalski"
                        className="mt-1 h-11 border-[#D9D9D9] rounded-lg focus:border-[#0071C2] focus:ring-[#0071C2]"
                        data-testid="input-lastname"
                      />
                      {form.formState.errors.lastName && (
                        <p className="text-red-600 text-sm mt-1">
                          {form.formState.errors.lastName.message}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Email Fields */}
                  <div>
                    <Label htmlFor="email" className="text-sm font-normal">
                      Adres e-mail <span className="text-red-600">*</span>
                    </Label>
                    <Input
                      id="email"
                      type="email"
                      {...form.register("email")}
                      className="mt-1 h-11 border-[#D9D9D9] rounded-lg focus:border-[#0071C2] focus:ring-[#0071C2]"
                      placeholder="jan.kowalski@gmail.com"
                      data-testid="input-email"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Na ten adres zostanie wysłane potwierdzenie
                    </p>
                    {form.formState.errors.email && (
                      <p className="text-red-600 text-sm mt-1">
                        {form.formState.errors.email.message}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="emailConfirm" className="text-sm font-normal">
                      Potwierdź adres e-mail <span className="text-red-600">*</span>
                    </Label>
                    <Input
                      id="emailConfirm"
                      type="email"
                      {...form.register("emailConfirm")}
                      placeholder="jan.kowalski@gmail.com"
                      className="mt-1 h-11 border-[#D9D9D9] rounded-lg focus:border-[#0071C2] focus:ring-[#0071C2]"
                      data-testid="input-email-confirm"
                    />
                    {form.formState.errors.emailConfirm && (
                      <p className="text-red-600 text-sm mt-1">
                        {form.formState.errors.emailConfirm.message}
                      </p>
                    )}
                  </div>

                  {/* Country */}
                  <div>
                    <Label htmlFor="country" className="text-sm font-normal">
                      Kraj/region <span className="text-red-600">*</span>
                    </Label>
                    <Select
                      value={form.watch("country")}
                      onValueChange={(value) => form.setValue("country", value)}
                    >
                      <SelectTrigger className="mt-1 h-11" data-testid="select-country">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {countries.map((country) => (
                          <SelectItem key={country.code} value={country.name}>
                            {country.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Phone Number */}
                  <div>
                    <Label htmlFor="phoneNumber" className="text-sm font-normal">
                      Numer telefonu <span className="text-red-600">*</span>
                    </Label>
                    <div className="flex gap-2 mt-1">
                      <Select
                        value={form.watch("phoneCountryCode")}
                        onValueChange={(value) => form.setValue("phoneCountryCode", value)}
                      >
                        <SelectTrigger className="w-32 h-11" data-testid="select-phone-code">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {phoneCodes.map((phone) => (
                            <SelectItem key={phone.code} value={phone.code}>
                              {phone.code}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Input
                        id="phoneNumber"
                        {...form.register("phoneNumber")}
                        className="flex-1 h-11 border-[#D9D9D9] rounded-lg focus:border-[#0071C2] focus:ring-[#0071C2]"
                        placeholder="44 444 44 44"
                        data-testid="input-phone"
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      W celu zweryfikowania Twojej rezerwacji oraz kontaktu ze strony obiektu w razie potrzeby
                    </p>
                    {form.formState.errors.phoneNumber && (
                      <p className="text-red-600 text-sm mt-1">
                        {form.formState.errors.phoneNumber.message}
                      </p>
                    )}
                  </div>

                  {/* Marketing Consent */}
                  <div className="flex items-start gap-3 pt-2">
                    <Checkbox
                      id="marketingConsent"
                      checked={form.watch("marketingConsent") === "yes"}
                      onCheckedChange={(checked) =>
                        form.setValue("marketingConsent", checked ? "yes" : "no")
                      }
                      data-testid="checkbox-marketing"
                    />
                    <Label
                      htmlFor="marketingConsent"
                      className="text-sm font-normal leading-tight cursor-pointer"
                    >
                      Zaloguj się i zaoszczędź min. 10% (opcjonalnie)
                      <br />
                      <span className="text-xs text-gray-500">
                        Członkowie otrzymują natychmiastową zniżkę, a dołączenie jest bezpłatne!
                      </span>
                    </Label>
                  </div>

                  {/* Electronic Confirmation */}
                  <div className="flex items-start gap-3">
                    <Checkbox id="electronic" defaultChecked data-testid="checkbox-electronic" />
                    <Label
                      htmlFor="electronic"
                      className="text-sm font-normal leading-tight cursor-pointer"
                    >
                      Tak, chcę otrzymać bezpłatne elektroniczne potwierdzenie (zalecane)
                      <br />
                      <span className="text-xs text-gray-500">
                        Wyślemy Ci link do pobrania naszej aplikacji
                      </span>
                    </Label>
                  </div>

                  {/* Guest Type */}
                  <div className="pt-4 border-t border-gray-200">
                    <Label className="text-sm font-semibold mb-3 block">
                      Dla kogo rezerwujesz? (opcjonalnie)
                    </Label>
                    <RadioGroup
                      value={form.watch("isMainGuest")}
                      onValueChange={(value) => form.setValue("isMainGuest", value)}
                      className="space-y-2"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id="main-guest" data-testid="radio-main-guest" />
                        <Label htmlFor="main-guest" className="font-normal cursor-pointer">
                          Ja jestem głównym gościem
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no" id="other-guest" data-testid="radio-other-guest" />
                        <Label htmlFor="other-guest" className="font-normal cursor-pointer">
                          Rezerwuję dla kogoś innego
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Business Travel */}
                  <div className="pt-4 border-t border-gray-200">
                    <Label className="text-sm font-semibold mb-3 block">
                      Czy wyjeżdżasz służbowo? (opcjonalnie)
                    </Label>
                    <RadioGroup defaultValue="no" className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id="business-yes" data-testid="radio-business-yes" />
                        <Label htmlFor="business-yes" className="font-normal cursor-pointer">
                          Tak
                        </Label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no" id="business-no" data-testid="radio-business-no" />
                        <Label htmlFor="business-no" className="font-normal cursor-pointer">
                          Nie
                        </Label>
                      </div>
                    </RadioGroup>
                  </div>

                  {/* Submit Button */}
                  <div className="pt-6">
                    <Button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full h-12 bg-[#0071C2] hover:bg-[#00509E] text-white font-semibold text-base rounded-lg disabled:opacity-50"
                      data-testid="button-next"
                    >
                      {isSubmitting ? (
                        <div className="flex items-center gap-2">
                          <div className="animate-spin w-5 h-5 border-2 border-white border-t-transparent rounded-full" />
                          Zapisywanie...
                        </div>
                      ) : (
                        "Dalej"
                      )}
                    </Button>
                  </div>
                </form>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-semibold text-sm mb-2 flex items-center gap-2">
                <svg className="w-5 h-5 text-green-600" fill="currentColor" viewBox="0 0 20 20">
                  <path
                    fillRule="evenodd"
                    d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                    clipRule="evenodd"
                  />
                </svg>
                Warto wiedzieć:
              </h3>
              <ul className="text-sm space-y-1 text-gray-700">
                <li>• Otrzymujesz domek na wyłączność, czyli całe miejsce tylko dla Ciebie!</li>
                <li>
                  • Domek w obiekcie {bookingSummaryState.hotelName}.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
