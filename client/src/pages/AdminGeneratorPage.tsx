import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import { useMutation, useQuery } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Copy, Check, Upload, X, Trash2, Eye, LogOut, PlusCircle, Moon, Sun } from "lucide-react";
import type { Booking } from "@shared/schema";

const loginSchema = z.object({
  password: z.string().min(1, "Hasło jest wymagane"),
});

const bookingSchema = z.object({
  hotelName: z.string().min(1, "Nazwa hotelu jest wymagana"),
  hotelAddress: z.string().optional(),
  hotelImage: z.string().optional(),
  checkIn: z.string().min(1, "Data check-in jest wymagana"),
  checkOut: z.string().min(1, "Data check-out jest wymagana"),
  checkInTime: z.string().optional(),
  checkOutTime: z.string().optional(),
  nights: z.coerce.number().min(1, "Liczba nocy musi być większa niż 0"),
  guests: z.coerce.number().min(1, "Liczba gości musi być większa niż 0"),
  rooms: z.coerce.number().min(1, "Liczba pokoi musi być większa niż 0"),
  totalPrice: z.coerce.number().min(0, "Całkowita cena musi być większa lub równa 0"),
  cardPaymentEnabled: z.boolean().default(true),
  blikPaymentEnabled: z.boolean().default(true),
  isCottage: z.boolean().default(false),
});

type LoginFormData = z.infer<typeof loginSchema>;
type BookingFormData = z.infer<typeof bookingSchema>;

export default function AdminGeneratorPage() {
  const [, navigate] = useLocation();
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [generatedLink, setGeneratedLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [emailInputs, setEmailInputs] = useState<Record<string, string>>({});
  const [darkMode, setDarkMode] = useState<boolean>(
    localStorage.getItem('adminDarkMode') === 'true'
  );
  const { toast } = useToast();

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('adminDarkMode', String(newDarkMode));
  };

  // Apply dark mode class
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Check authentication status on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/admin/me');
        if (response.ok) {
          setIsAuthenticated(true);
        } else {
          setIsAuthenticated(false);
        }
      } catch {
        setIsAuthenticated(false);
      }
    };
    checkAuth();
  }, []);

  const loginForm = useForm<LoginFormData>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      password: "",
    },
  });

  const bookingForm = useForm<BookingFormData>({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      hotelName: "Noli Gdansk Old Town",
      hotelAddress: "",
      hotelImage: "",
      checkIn: "pt. 7 lis. 2025",
      checkOut: "nd. 9 lis. 2025",
      checkInTime: "15:00",
      checkOutTime: "11:00",
      nights: 2,
      guests: 2,
      rooms: 1,
      totalPrice: 1126.50,
      cardPaymentEnabled: true,
      blikPaymentEnabled: true,
      isCottage: false,
    },
  });

  // Calculate VAT (8%) and city tax (1%) automatically
  const totalPrice = bookingForm.watch("totalPrice");
  const calculatedVat = totalPrice ? (totalPrice * 0.08).toFixed(2) : "0.00";
  const calculatedCityTax = totalPrice ? (totalPrice * 0.01).toFixed(2) : "0.00";
  const calculatedBasePrice = totalPrice ? (totalPrice - parseFloat(calculatedVat) - parseFloat(calculatedCityTax)).toFixed(2) : "0.00";

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast({
          title: "Plik za duży",
          description: "Maksymalny rozmiar zdjęcia to 5MB",
          variant: "destructive",
        });
        return;
      }

      setImageFile(file);
      
      // Compress image before uploading
      const reader = new FileReader();
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          let width = img.width;
          let height = img.height;
          
          // Resize if too large (max 1200px width)
          const maxWidth = 1200;
          if (width > maxWidth) {
            height = (height * maxWidth) / width;
            width = maxWidth;
          }
          
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, width, height);
          
          // Compress to JPEG with 0.8 quality
          const compressed = canvas.toDataURL('image/jpeg', 0.8);
          setImagePreview(compressed);
          bookingForm.setValue("hotelImage", compressed);
        };
        img.src = reader.result as string;
      };
      reader.readAsDataURL(file);
    }
  };

  const removeImage = () => {
    setImageFile(null);
    setImagePreview(null);
    bookingForm.setValue("hotelImage", "");
  };

  const loginMutation = useMutation({
    mutationFn: async (data: LoginFormData) => {
      const response = await apiRequest("POST", "/api/admin/login", data);
      return response.json();
    },
    onSuccess: () => {
      setIsAuthenticated(true);
      toast({
        title: "Zalogowano pomyślnie",
        description: "Witaj w panelu administracyjnym",
      });
    },
    onError: () => {
      toast({
        title: "Błąd logowania",
        description: "Nieprawidłowe hasło",
        variant: "destructive",
      });
    },
  });

  const generateLinkMutation = useMutation({
    mutationFn: async (data: BookingFormData) => {
      // Add calculated values
      const bookingData = {
        ...data,
        basePrice: parseFloat(calculatedBasePrice),
        vatAmount: parseFloat(calculatedVat),
        cityTax: parseFloat(calculatedCityTax),
      };
      console.log("🔍 RAW FORM DATA:", data);
      console.log("🔍 PAYMENT TOGGLES:", {
        cardPaymentEnabled: data.cardPaymentEnabled,
        blikPaymentEnabled: data.blikPaymentEnabled
      });
      console.log("🔍 FINAL BOOKING DATA:", bookingData);
      const response = await apiRequest("POST", "/api/admin/generate-link", bookingData);
      const result = await response.json();
      console.log("Response:", result);
      return result;
    },
    onSuccess: (data: any) => {
      setGeneratedLink(data.link);
      // Invalidate bookings cache to refresh the list - but don't wait for it
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      }, 100);
      toast({
        title: "Link wygenerowany",
        description: "Skopiuj link i wyślij go klientowi",
      });
    },
    onError: (error: any) => {
      console.error("Error details:", error);
      const errorMessage = error?.message || error?.toString() || "Nieznany błąd";
      toast({
        title: "Błąd generowania linku",
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  // Fetch all bookings (only when authenticated)
  const { data: bookingsData, isLoading: isLoadingBookings } = useQuery<{ bookings: Booking[] }>({
    queryKey: ["/api/admin/bookings"],
    enabled: isAuthenticated === true,
  });

  const bookings = bookingsData?.bookings || [];

  // Delete booking mutation
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const response = await apiRequest("DELETE", `/api/admin/bookings/${id}`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      toast({
        title: "Link usunięty",
        description: "Link płatności został usunięty",
      });
    },
    onError: () => {
      toast({
        title: "Błąd usuwania",
        description: "Nie udało się usunąć linku",
        variant: "destructive",
      });
    },
  });

  // Send email mutation
  const sendEmailMutation = useMutation({
    mutationFn: async ({ bookingId, email }: { bookingId: string; email: string }) => {
      const response = await apiRequest("POST", "/api/admin/send-link-email", {
        bookingId,
        email,
      });
      return response.json();
    },
    onSuccess: (_, variables) => {
      toast({
        title: "Email wysłany",
        description: `Link został wysłany na adres ${variables.email}`,
      });
      // Clear email input after successful send
      setEmailInputs(prev => ({ ...prev, [variables.bookingId]: "" }));
    },
    onError: (error: any) => {
      toast({
        title: "Błąd wysyłania emaila",
        description: error.message || "Nie udało się wysłać emaila",
        variant: "destructive",
      });
    },
  });

  const onLoginSubmit = (data: LoginFormData) => {
    loginMutation.mutate(data);
  };

  const onGenerateLink = (data: BookingFormData) => {
    generateLinkMutation.mutate(data);
  };

  const copyToClipboard = async (link: string) => {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast({
      title: "Skopiowano do schowka",
      description: "Link został skopiowany",
    });
  };

  const deleteBooking = (id: string, hotelName: string) => {
    if (confirm(`Czy na pewno chcesz usunąć link dla: ${hotelName}?`)) {
      deleteMutation.mutate(id);
    }
  };

  const handleEmailChange = (bookingId: string, email: string) => {
    setEmailInputs(prev => ({ ...prev, [bookingId]: email }));
  };

  const sendEmail = (bookingId: string) => {
    const email = emailInputs[bookingId]?.trim();
    if (!email) {
      toast({
        title: "Brak emaila",
        description: "Wprowadź adres email odbiorcy",
        variant: "destructive",
      });
      return;
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      toast({
        title: "Nieprawidłowy email",
        description: "Wprowadź poprawny adres email",
        variant: "destructive",
      });
      return;
    }

    sendEmailMutation.mutate({ bookingId, email });
  };

  // Show loading while checking auth
  if (isAuthenticated === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full"></div>
      </div>
    );
  }

  if (isAuthenticated === false) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">Panel Administracyjny</CardTitle>
            <CardDescription>Wprowadź hasło aby uzyskać dostęp</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">Hasło</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="Wprowadź hasło"
                  data-testid="input-admin-password"
                  {...loginForm.register("password")}
                />
                {loginForm.formState.errors.password && (
                  <p className="text-sm text-destructive">
                    {loginForm.formState.errors.password.message}
                  </p>
                )}
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? "Logowanie..." : "Zaloguj się"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/admin/logout", {});
      toast({
        title: "Wylogowano",
        description: "Do zobaczenia!",
      });
      setIsAuthenticated(false);
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="bg-[#0033A0] dark:bg-gray-800 text-white py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold">Panel Administracyjny</h1>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("/admin")}
                className="bg-white/10 hover:bg-white/20 text-white border-0"
                data-testid="button-nav-dashboard"
              >
                <Eye className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("/admin/generator")}
                className="bg-white/20 hover:bg-white/30 text-white border-0"
                data-testid="button-nav-generator"
              >
                <PlusCircle className="w-4 h-4 mr-2" />
                Generator linków
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={toggleDarkMode}
              className="text-white hover:bg-white/10"
              title={darkMode ? "Tryb jasny" : "Tryb ciemny"}
              data-testid="button-toggle-darkmode"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              className="text-white hover:bg-white/10"
              data-testid="button-logout"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Wyloguj
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-4 space-y-6">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-admin-title">Generator Linków Płatności</h1>
          <p className="text-muted-foreground">Utwórz unikalny link płatności dla klienta</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Dane Rezerwacji</CardTitle>
            <CardDescription>Wypełnij dane dotyczące rezerwacji hotelu</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...bookingForm}>
              <form onSubmit={bookingForm.handleSubmit(onGenerateLink)} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={bookingForm.control}
                    name="hotelName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Nazwa hotelu</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="Noli Gdansk Old Town"
                            data-testid="input-hotel-name"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="hotelAddress"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Adres hotelu (opcjonalnie)</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="ul. Szeroka 12, Gdańsk"
                            data-testid="input-hotel-address"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="md:col-span-2">
                    <FormLabel>Zdjęcie hotelu (opcjonalnie)</FormLabel>
                    <div className="mt-2">
                      {!imagePreview ? (
                        <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                          <Upload className="mx-auto h-12 w-12 text-gray-400 mb-3" />
                          <label htmlFor="image-upload" className="cursor-pointer">
                            <span className="text-primary hover:text-primary/80">
                              Kliknij aby wybrać zdjęcie
                            </span>
                            <input
                              id="image-upload"
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={handleImageUpload}
                              data-testid="input-hotel-image-file"
                            />
                          </label>
                          <p className="text-sm text-muted-foreground mt-1">
                            Maksymalny rozmiar: 5MB
                          </p>
                        </div>
                      ) : (
                        <div className="relative">
                          <img
                            src={imagePreview}
                            alt="Podgląd zdjęcia"
                            className="w-full h-48 object-cover rounded-lg"
                          />
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon"
                            className="absolute top-2 right-2"
                            onClick={removeImage}
                            data-testid="button-remove-image"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>

                  <FormField
                    control={bookingForm.control}
                    name="checkIn"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data check-in</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="pt. 7 lis. 2025"
                            data-testid="input-check-in"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="checkOut"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Data check-out</FormLabel>
                        <FormControl>
                          <Input
                            placeholder="nd. 9 lis. 2025"
                            data-testid="input-check-out"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="checkInTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Godzina check-in</FormLabel>
                        <FormControl>
                          <Input
                            type="time"
                            data-testid="input-check-in-time"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="checkOutTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Godzina check-out</FormLabel>
                        <FormControl>
                          <Input
                            type="time"
                            data-testid="input-check-out-time"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="nights"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Liczba nocy</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            data-testid="input-nights"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="guests"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Liczba gości</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            data-testid="input-guests"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="rooms"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Liczba pokoi</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            min="1"
                            data-testid="input-rooms"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={bookingForm.control}
                    name="totalPrice"
                    render={({ field }) => (
                      <FormItem className="md:col-span-2">
                        <FormLabel>Cena całkowita (PLN)</FormLabel>
                        <FormControl>
                          <Input
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="1126.50"
                            data-testid="input-total-price"
                            {...field}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                {totalPrice > 0 && (
                  <div className="bg-muted/50 rounded-lg p-4 space-y-2">
                    <p className="text-sm font-medium">Automatycznie obliczone:</p>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Cena podstawowa</p>
                        <p className="font-medium">{calculatedBasePrice} PLN</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">VAT (8%)</p>
                        <p className="font-medium">{calculatedVat} PLN</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Podatek miejski (1%)</p>
                        <p className="font-medium">{calculatedCityTax} PLN</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Property Type Configuration */}
                <div className="pt-4 space-y-4">
                  <h3 className="text-sm font-semibold">Typ nieruchomości</h3>
                  <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                    <FormField
                      control={bookingForm.control}
                      name="isCottage"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-x-2">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base font-normal">
                              🏡 Domek
                            </FormLabel>
                            <p className="text-sm text-muted-foreground">
                              Zaznacz dla domku (ukryje informację o pokojach)
                            </p>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-cottage"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                {/* Payment Methods Configuration */}
                <div className="pt-4 space-y-4">
                  <h3 className="text-sm font-semibold">Dostępne metody płatności</h3>
                  <div className="space-y-3 p-4 bg-muted/30 rounded-lg">
                    <FormField
                      control={bookingForm.control}
                      name="cardPaymentEnabled"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-x-2">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base font-normal">
                              💳 Płatność kartą
                            </FormLabel>
                            <p className="text-sm text-muted-foreground">
                              Włącz/wyłącz możliwość płatności kartą
                            </p>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-card-payment"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={bookingForm.control}
                      name="blikPaymentEnabled"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between space-x-2">
                          <div className="space-y-0.5">
                            <FormLabel className="text-base font-normal">
                              🔵 Płatność BLIK
                            </FormLabel>
                            <p className="text-sm text-muted-foreground">
                              Włącz/wyłącz możliwość płatności BLIK
                            </p>
                          </div>
                          <FormControl>
                            <Switch
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              data-testid="switch-blik-payment"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full"
                  disabled={generateLinkMutation.isPending}
                  data-testid="button-generate-link"
                >
                  {generateLinkMutation.isPending ? "Generowanie..." : "Generuj Link Płatności"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        {generatedLink && (
          <Card className="border-primary">
            <CardHeader>
              <CardTitle className="text-green-600">Link wygenerowany pomyślnie!</CardTitle>
              <CardDescription>
                Skopiuj poniższy link i wyślij go klientowi. Link jest ważny przez 30 dni.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2">
                <Input
                  value={generatedLink}
                  readOnly
                  className="font-mono text-sm"
                  data-testid="text-generated-link"
                />
                <Button
                  onClick={() => copyToClipboard(generatedLink)}
                  variant="outline"
                  size="icon"
                  data-testid="button-copy-link"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* List of Generated Links */}
        <Card>
          <CardHeader>
            <CardTitle>Wygenerowane Linki</CardTitle>
            <CardDescription>
              Lista wszystkich wygenerowanych linków płatności
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoadingBookings ? (
              <p className="text-center text-muted-foreground py-8">Ładowanie...</p>
            ) : !bookings || bookings.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">
                Brak wygenerowanych linków
              </p>
            ) : (
              <div className="space-y-4">
                {bookings
                  .filter((booking: Booking) => booking.linkToken)
                  .sort((a: Booking, b: Booking) => {
                    const dateA = a.linkExpiry ? new Date(a.linkExpiry).getTime() : 0;
                    const dateB = b.linkExpiry ? new Date(b.linkExpiry).getTime() : 0;
                    return dateB - dateA;
                  })
                  .map((booking: Booking) => {
                    const customDomain = import.meta.env.VITE_CUSTOM_DOMAIN || 'booking.rezerwacja-online.com';
                    const link = `https://${customDomain}/book/${booking.linkToken}`;
                    const expiryDate = booking.linkExpiry
                      ? new Date(booking.linkExpiry).toLocaleDateString("pl-PL")
                      : "Brak";
                    const isExpired =
                      booking.linkExpiry && new Date(booking.linkExpiry) < new Date();

                    return (
                      <div
                        key={booking.id}
                        className={`border rounded-lg p-4 ${
                          isExpired ? "bg-muted/50 opacity-60" : ""
                        }`}
                        data-testid={`booking-item-${booking.id}`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1 space-y-2">
                            <div>
                              <h3 className="font-semibold text-base">
                                {booking.hotelName}
                                {isExpired && (
                                  <span className="ml-2 text-xs text-destructive font-normal">
                                    (Wygasł)
                                  </span>
                                )}
                              </h3>
                              {booking.hotelAddress && (
                                <p className="text-sm text-muted-foreground">
                                  {booking.hotelAddress}
                                </p>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                              <div>
                                <span className="text-muted-foreground">Check-in:</span>{" "}
                                <span className="font-medium">{booking.checkIn}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Check-out:</span>{" "}
                                <span className="font-medium">{booking.checkOut}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Goście:</span>{" "}
                                <span className="font-medium">{booking.guests}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Noce:</span>{" "}
                                <span className="font-medium">{booking.nights}</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Cena:</span>{" "}
                                <span className="font-medium">{booking.totalPrice} PLN</span>
                              </div>
                              <div>
                                <span className="text-muted-foreground">Wygasa:</span>{" "}
                                <span className="font-medium">{expiryDate}</span>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Input
                                value={link}
                                readOnly
                                className="font-mono text-xs"
                                data-testid={`input-link-${booking.id}`}
                              />
                              <Button
                                onClick={() => copyToClipboard(link)}
                                variant="outline"
                                size="icon"
                                data-testid={`button-copy-${booking.id}`}
                              >
                                <Copy className="h-4 w-4" />
                              </Button>
                            </div>
                            <div className="flex gap-2 mt-3">
                              <Input
                                type="email"
                                placeholder="email@przykład.pl"
                                value={emailInputs[booking.id] || ""}
                                onChange={(e) => handleEmailChange(booking.id, e.target.value)}
                                className="text-sm"
                                data-testid={`input-email-${booking.id}`}
                              />
                              <Button
                                onClick={() => sendEmail(booking.id)}
                                variant="default"
                                disabled={sendEmailMutation.isPending}
                                className="whitespace-nowrap"
                                data-testid={`button-send-email-${booking.id}`}
                              >
                                Wyślij
                              </Button>
                            </div>
                          </div>
                          <Button
                            onClick={() => deleteBooking(booking.id, booking.hotelName)}
                            variant="destructive"
                            size="icon"
                            disabled={deleteMutation.isPending}
                            data-testid={`button-delete-${booking.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
