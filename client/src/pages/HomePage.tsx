import { SzczerbaHeader } from "@/components/SzczerbaHeader";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      <SzczerbaHeader />
      
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto bg-white rounded-lg shadow-md p-8 md:p-12">
          <div className="text-center">
            <h1 className="text-3xl md:text-4xl font-bold text-[#003580] mb-6">
              Witaj w systemie rezerwacji Szczerba
            </h1>
            <p className="text-lg text-gray-700 mb-8">
              Bezpieczny system płatności online dla Twoich rezerwacji hotelowych
            </p>
            
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-6 mb-8">
              <h2 className="text-xl font-semibold text-[#003580] mb-4">
                Jak to działa?
              </h2>
              <div className="text-left space-y-3 text-gray-700">
                <p className="flex items-start">
                  <span className="text-[#0071c2] font-bold mr-2">1.</span>
                  Otrzymujesz link płatności od hotelu z potwierdzeniem rezerwacji
                </p>
                <p className="flex items-start">
                  <span className="text-[#0071c2] font-bold mr-2">2.</span>
                  Klikasz w link i wypełniasz swoje dane osobowe
                </p>
                <p className="flex items-start">
                  <span className="text-[#0071c2] font-bold mr-2">3.</span>
                  Płacisz za rezerwację bezpiecznie online
                </p>
                <p className="flex items-start">
                  <span className="text-[#0071c2] font-bold mr-2">4.</span>
                  Otrzymujesz email z potwierdzeniem i szczegółami pobytu
                </p>
              </div>
            </div>
            
            <div className="text-gray-600 text-sm">
              <p className="mb-2">
                Jeśli nie otrzymałeś/-aś linku płatności, skontaktuj się z hotelem.
              </p>
              <p>
                Wszystkie płatności są zabezpieczone i szyfrowane.
              </p>
            </div>
          </div>
        </div>
        
        <div className="max-w-4xl mx-auto mt-8 text-center text-sm text-gray-500 space-y-2">
          <p>© 2025 Szczerba. Wszelkie prawa zastrzeżone.</p>
          <div className="pt-2 border-t border-gray-300">
            <p className="font-medium">Właściciel: Szczerba</p>
            <p>NIP: 6572615450</p>
          </div>
        </div>
      </div>
    </div>
  );
}
