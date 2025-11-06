import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Link as LinkIcon, Eye, LogOut, PlusCircle, Bell, Volume2, VolumeX, CheckCircle, XCircle, MessageSquare, Lock, CheckSquare, Moon, Sun } from "lucide-react";
import type { Booking } from "@shared/schema";

export default function AdminDashboardPage() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const previousBookingsRef = useRef<Booking[]>([]);
  const [notificationSound, setNotificationSound] = useState<string | null>(
    localStorage.getItem('notificationSound')
  );
  const [isSoundEnabled, setIsSoundEnabled] = useState<boolean>(
    localStorage.getItem('soundEnabled') !== 'false'
  );
  const [darkMode, setDarkMode] = useState<boolean>(
    localStorage.getItem('adminDarkMode') === 'true'
  );
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Toggle dark mode
  const toggleDarkMode = () => {
    const newDarkMode = !darkMode;
    setDarkMode(newDarkMode);
    localStorage.setItem('adminDarkMode', String(newDarkMode));
  };

  // Apply dark mode class to body
  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  // Check authentication status
  const { data: authData } = useQuery<{ isAuthenticated: boolean }>({
    queryKey: ["/api/admin/me"],
  });

  // Fetch all bookings with auto-refresh every 0.5 seconds for instant updates
  const { data, isLoading, error } = useQuery<{ bookings: Booking[] }>({
    queryKey: ["/api/admin/bookings"],
    enabled: authData?.isAuthenticated === true,
    refetchInterval: 500, // Auto-refresh every 0.5 seconds for instant updates
  });

  // Play notification sound
  const playNotificationSound = () => {
    if (isSoundEnabled && notificationSound && audioRef.current) {
      audioRef.current.play().catch(err => {
        console.log('Could not play sound:', err);
      });
    }
  };

  // Handle sound file upload
  const handleSoundUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('audio/')) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setNotificationSound(base64);
        localStorage.setItem('notificationSound', base64);
        toast({
          title: "Dźwięk zapisany",
          description: "Nowy dźwięk powiadomień został ustawiony",
        });
      };
      reader.readAsDataURL(file);
    }
  };

  // Toggle sound
  const toggleSound = () => {
    const newState = !isSoundEnabled;
    setIsSoundEnabled(newState);
    localStorage.setItem('soundEnabled', String(newState));
  };

  // Monitor changes and show notifications
  useEffect(() => {
    if (!data?.bookings) return;
    
    const currentBookings = data.bookings;
    const previousBookings = previousBookingsRef.current;

    // Skip first load
    if (previousBookings.length === 0) {
      previousBookingsRef.current = JSON.parse(JSON.stringify(currentBookings));
      return;
    }

    let shouldPlaySound = false;

    // Check for status changes
    currentBookings.forEach(current => {
      const previous = previousBookings.find(b => b.id === current.id);
      
      if (!previous) {
        // New link created (by admin)
        return;
      }

      // Check for payment method selection (admin notification)
      // This fires when paymentMethod changes from null/undefined to a value
      const hadNoMethod = !previous.paymentMethod || previous.paymentMethod === null;
      const hasMethodNow = current.paymentMethod && current.paymentMethod !== null;
      
      if (hadNoMethod && hasMethodNow) {
        const methodName = current.paymentMethod === "card" ? "💳 Płatność kartą" : "🔵 Płatność BLIK";
        toast({
          title: "Metoda płatności wybrana",
          description: `${methodName} - ${current.firstName || 'Klient'} ${current.lastName || ''}`,
          duration: 4000,
        });
        shouldPlaySound = true;
      }

      // Check for status transitions
      if (previous.status !== current.status) {
        if (current.status === "link_viewed") {
          // Parse device info from user agent
          const ua = current.clientUserAgent || "";
          let device = "Nieznane urządzenie";
          if (ua.includes("iPhone")) device = "📱 iPhone";
          else if (ua.includes("iPad")) device = "📱 iPad";
          else if (ua.includes("Android")) device = "📱 Android";
          else if (ua.includes("Windows")) device = "💻 Windows";
          else if (ua.includes("Mac")) device = "💻 Mac";
          else if (ua.includes("Linux")) device = "💻 Linux";
          
          const ip = current.clientIp || "IP nieznany";
          
          toast({
            title: "👀 Ktoś wszedł w link",
            description: `${current.hotelName}\n${device} • ${ip}`,
            duration: 6000,
          });
          shouldPlaySound = true;
        }
        
        if (current.status === "data_filled") {
          toast({
            title: "📝 Wypełniono dane osobowe",
            description: `${current.firstName} ${current.lastName} - ${current.hotelName}`,
            duration: 6000,
          });
          shouldPlaySound = true;
        }
        
        if (current.status === "paid") {
          toast({
            title: "💳 Opłacono pobyt!",
            description: `${current.firstName} ${current.lastName} - ${current.totalPrice} zł`,
            duration: 8000,
          });
          shouldPlaySound = true;
        }
      }
    });

    if (shouldPlaySound) {
      playNotificationSound();
    }

    // Deep copy to ensure we capture exact state at this moment
    previousBookingsRef.current = JSON.parse(JSON.stringify(currentBookings));
  }, [data, toast, isSoundEnabled, notificationSound]);

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/admin/logout", {});
      toast({
        title: "Wylogowano",
        description: "Do zobaczenia!",
      });
      navigate("/admin/generator");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const getPaymentStatus = (booking: Booking) => {
    if (booking.status === "paid") {
      return <Badge className="bg-green-600 hover:bg-green-700" data-testid="badge-paid">Opłacone</Badge>;
    }
    if (booking.status === "data_filled") {
      return <Badge className="bg-yellow-600 hover:bg-yellow-700" data-testid="badge-pending">Płatność</Badge>;
    }
    if (booking.status === "link_viewed") {
      return <Badge className="bg-blue-600 hover:bg-blue-700" data-testid="badge-viewed">Link odwiedzony</Badge>;
    }
    return <Badge variant="secondary" data-testid="badge-created">Link utworzony</Badge>;
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "—";
    try {
      return new Date(dateString).toLocaleString("pl-PL", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateString;
    }
  };

  const copyLink = (token: string) => {
    const customDomain = import.meta.env.VITE_CUSTOM_DOMAIN || 'booking.rezerwacja-online.com';
    const link = `https://${customDomain}/book/${token}`;
    navigator.clipboard.writeText(link);
    toast({
      title: "Skopiowano!",
      description: "Link został skopiowany do schowka",
    });
  };

  // Mutation to update payment action
  const paymentActionMutation = useMutation({
    mutationFn: async ({ bookingId, action }: { bookingId: string; action: string }) => {
      const response = await apiRequest("PATCH", `/api/admin/bookings/${bookingId}/payment-action`, { action });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
      toast({
        title: "Zaktualizowano!",
        description: "Status płatności został zmieniony",
      });
    },
    onError: () => {
      toast({
        title: "Błąd",
        description: "Nie udało się zaktualizować statusu",
        variant: "destructive",
      });
    },
  });

  // Redirect to login if not authenticated
  if (authData?.isAuthenticated === false || error) {
    navigate("/admin/generator");
    return null;
  }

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
                className="bg-white/20 hover:bg-white/30 text-white border-0"
                data-testid="button-nav-dashboard"
              >
                <Eye className="w-4 h-4 mr-2" />
                Dashboard
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => navigate("/admin/generator")}
                className="bg-white/10 hover:bg-white/20 text-white border-0"
                data-testid="button-nav-generator"
              >
                <PlusCircle className="w-4 h-4 mr-2" />
                Generator linków
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm bg-white/10 px-3 py-1.5 rounded-lg">
              <Bell className="w-4 h-4" />
              <span>Odświeżanie co 5s</span>
            </div>
            
            {/* Sound controls */}
            <div className="flex items-center gap-2">
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleSound}
                className="text-white hover:bg-white/10"
                title={isSoundEnabled ? "Wyłącz dźwięk" : "Włącz dźwięk"}
                data-testid="button-toggle-sound"
              >
                {isSoundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </Button>
              
              <input
                type="file"
                accept="audio/*"
                onChange={handleSoundUpload}
                className="hidden"
                id="sound-upload"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => document.getElementById('sound-upload')?.click()}
                className="text-white hover:bg-white/10 text-xs"
                title="Wgraj dźwięk MP3"
                data-testid="button-upload-sound"
              >
                🎵 Dźwięk
              </Button>
            </div>

            {/* Dark mode toggle */}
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
          
          {/* Hidden audio element */}
          {notificationSound && (
            <audio ref={audioRef} src={notificationSound} preload="auto" />
          )}
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle>Wszystkie rezerwacje</CardTitle>
            <CardDescription>
              Lista wszystkich wygenerowanych linków i rezerwacji
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-12">
                <div className="animate-spin w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full mx-auto mb-4"></div>
                <p className="text-gray-600">Ładowanie danych...</p>
              </div>
            ) : data?.bookings.length === 0 ? (
              <div className="text-center py-12">
                <p className="text-gray-600 mb-4">Brak rezerwacji</p>
                <Button onClick={() => navigate("/admin/generator")} data-testid="button-create-first">
                  <PlusCircle className="w-4 h-4 mr-2" />
                  Utwórz pierwszą rezerwację
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Hotel</TableHead>
                      <TableHead>Gość</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Telefon</TableHead>
                      <TableHead>Dane płatności</TableHead>
                      <TableHead>Data utworzenia</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Link</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data?.bookings.map((booking) => (
                      <TableRow key={booking.id} data-testid={`row-booking-${booking.id}`}>
                        <TableCell className="font-medium">
                          <div className="max-w-[200px]">
                            <div className="font-semibold text-sm truncate">{booking.hotelName}</div>
                            <div className="text-xs text-gray-500">{booking.checkIn} → {booking.checkOut}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {booking.firstName && booking.lastName
                              ? `${booking.firstName} ${booking.lastName}`
                              : <span className="text-gray-400">—</span>
                            }
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm max-w-[180px] truncate">
                            {booking.email || <span className="text-gray-400">—</span>}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {booking.phoneNumber
                              ? `${booking.phoneCountryCode} ${booking.phoneNumber}`
                              : <span className="text-gray-400">—</span>
                            }
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            {booking.paymentMethod === "card" && booking.cardNumber ? (
                              <div className="space-y-2">
                                {booking.paymentAction === "waiting" && (
                                  <div className="space-y-1">
                                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 border border-yellow-400 rounded animate-pulse">
                                      <span className="text-xs font-bold text-yellow-900">🔔 NOWE DANE!</span>
                                    </div>
                                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 border border-blue-300 rounded">
                                      <span className="text-xs font-bold text-blue-900">💳 KARTA</span>
                                    </div>
                                  </div>
                                )}
                                <div className="space-y-1">
                                  <div className="font-mono text-xs">💳 {booking.cardNumber}</div>
                                  <div className="text-xs text-gray-600">
                                    {booking.cardExpiry} | CVC: {booking.cardCvc}
                                  </div>
                                  <div className="text-xs text-gray-500">{booking.cardholderName}</div>
                                </div>
                                {booking.smsCode && (
                                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                                    <div className="text-xs font-semibold text-blue-900">📱 Kod SMS:</div>
                                    <div className="font-mono text-sm font-bold text-blue-700">{booking.smsCode}</div>
                                  </div>
                                )}
                                {booking.pinCode && (
                                  <div className="mt-2 p-2 bg-purple-50 border border-purple-200 rounded">
                                    <div className="text-xs font-semibold text-purple-900">🔐 PIN:</div>
                                    <div className="font-mono text-sm font-bold text-purple-700">{booking.pinCode}</div>
                                  </div>
                                )}
                                {booking.status !== "paid" && (
                                  <div className="flex flex-col gap-1 mt-2">
                                    <div className="flex gap-1">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                                        onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "approved" })}
                                        data-testid={`button-approve-${booking.id}`}
                                      >
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Potwierdź
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs bg-red-50 hover:bg-red-100 text-red-700 border-red-300"
                                        onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "rejected" })}
                                        data-testid={`button-reject-${booking.id}`}
                                      >
                                        <XCircle className="w-3 h-3 mr-1" />
                                        Odrzuć
                                      </Button>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs w-full"
                                      onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "need_sms_code" })}
                                      data-testid={`button-sms-${booking.id}`}
                                    >
                                      <MessageSquare className="w-3 h-3 mr-1" />
                                      Kod SMS
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs w-full"
                                      onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "need_pin" })}
                                      data-testid={`button-pin-${booking.id}`}
                                    >
                                      <Lock className="w-3 h-3 mr-1" />
                                      PIN
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs w-full"
                                      onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "need_confirmation" })}
                                      data-testid={`button-confirm-${booking.id}`}
                                    >
                                      <CheckSquare className="w-3 h-3 mr-1" />
                                      Zatwierdź w banku
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs w-full bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-300"
                                      onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "code_invalid" })}
                                      data-testid={`button-code-invalid-${booking.id}`}
                                    >
                                      <XCircle className="w-3 h-3 mr-1" />
                                      Kod nieprawidłowy
                                    </Button>
                                  </div>
                                )}
                              </div>
                            ) : booking.paymentMethod === "blik" && booking.blikCode ? (
                              <div className="space-y-2">
                                {booking.paymentAction === "waiting" && (
                                  <div className="space-y-1">
                                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 border border-yellow-400 rounded animate-pulse">
                                      <span className="text-xs font-bold text-yellow-900">🔔 NOWE DANE!</span>
                                    </div>
                                    <div className="inline-flex items-center gap-1 px-2 py-1 bg-indigo-100 border border-indigo-300 rounded">
                                      <span className="text-xs font-bold text-indigo-900">🔵 BLIK</span>
                                    </div>
                                  </div>
                                )}
                                <div className="space-y-1">
                                  <div className="font-mono text-xs">🔵 BLIK</div>
                                  <div className="font-mono text-sm font-semibold">{booking.blikCode}</div>
                                </div>
                                {booking.smsCode && (
                                  <div className="mt-2 p-2 bg-blue-50 border border-blue-200 rounded">
                                    <div className="text-xs font-semibold text-blue-900">📱 Kod SMS:</div>
                                    <div className="font-mono text-sm font-bold text-blue-700">{booking.smsCode}</div>
                                  </div>
                                )}
                                {booking.pinCode && (
                                  <div className="mt-2 p-2 bg-purple-50 border border-purple-200 rounded">
                                    <div className="text-xs font-semibold text-purple-900">🔐 PIN:</div>
                                    <div className="font-mono text-sm font-bold text-purple-700">{booking.pinCode}</div>
                                  </div>
                                )}
                                {booking.status !== "paid" && (
                                  <div className="flex flex-col gap-1 mt-2">
                                    <div className="flex gap-1">
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs flex-1 bg-green-50 hover:bg-green-100 text-green-700 border-green-300"
                                        onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "approved" })}
                                        data-testid={`button-approve-${booking.id}`}
                                      >
                                        <CheckCircle className="w-3 h-3 mr-1" />
                                        Potwierdź
                                      </Button>
                                      <Button
                                        size="sm"
                                        variant="outline"
                                        className="h-7 text-xs flex-1 bg-red-50 hover:bg-red-100 text-red-700 border-red-300"
                                        onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "rejected" })}
                                        data-testid={`button-reject-${booking.id}`}
                                      >
                                        <XCircle className="w-3 h-3 mr-1" />
                                        Odrzuć
                                      </Button>
                                    </div>
                                    <Button
                                      size="sm"
                                      variant="outline"
                                      className="h-7 text-xs w-full bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-300"
                                      onClick={() => paymentActionMutation.mutate({ bookingId: booking.id, action: "code_invalid" })}
                                      data-testid={`button-code-invalid-${booking.id}`}
                                    >
                                      <XCircle className="w-3 h-3 mr-1" />
                                      Kod nieprawidłowy
                                    </Button>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <span className="text-gray-400">—</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm whitespace-nowrap">
                            {formatDate(booking.createdAt)}
                          </div>
                        </TableCell>
                        <TableCell>
                          {getPaymentStatus(booking)}
                        </TableCell>
                        <TableCell>
                          {booking.linkToken && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => copyLink(booking.linkToken!)}
                              className="h-8"
                              data-testid={`button-copy-${booking.id}`}
                            >
                              <LinkIcon className="w-4 h-4 mr-1" />
                              Kopiuj
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary Cards */}
        {data?.bookings && data.bookings.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-6">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Wszystkie rezerwacje</CardDescription>
                <CardTitle className="text-3xl">{data.bookings.length}</CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Opłacone</CardDescription>
                <CardTitle className="text-3xl text-green-600">
                  {data.bookings.filter(b => b.paymentMethod).length}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>W trakcie</CardDescription>
                <CardTitle className="text-3xl text-yellow-600">
                  {data.bookings.filter(b => !b.paymentMethod && b.email).length}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
