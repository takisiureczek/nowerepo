import { type BookingSummary } from "@shared/schema";
import { Star, Wifi, PawPrint, Check, Users, ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";

interface BookingSummaryProps {
  summary: BookingSummary;
}

// Star rating component
const StarRating = ({ rating }: { rating: number }) => {
  const fullStars = Math.floor(rating / 2);
  const hasHalfStar = rating % 2 >= 1;
  
  return (
    <div className="flex items-center gap-0.5 mb-2">
      {[...Array(fullStars)].map((_, i) => (
        <Star key={`full-${i}`} className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
      ))}
      {hasHalfStar && (
        <div className="relative w-3.5 h-3.5">
          <Star className="w-3.5 h-3.5 text-gray-300" />
          <div className="absolute inset-0 overflow-hidden w-1/2">
            <Star className="w-3.5 h-3.5 fill-yellow-500 text-yellow-500" />
          </div>
        </div>
      )}
      {[...Array(5 - fullStars - (hasHalfStar ? 1 : 0))].map((_, i) => (
        <Star key={`empty-${i}`} className="w-3.5 h-3.5 text-gray-300" />
      ))}
    </div>
  );
};

export function BookingSummary({ summary }: BookingSummaryProps) {
  const [showPriceDetails, setShowPriceDetails] = useState(false);
  const [isOptionsExpanded, setIsOptionsExpanded] = useState(false);
  
  return (
    <div className="lg:space-y-4">
      {/* First Section: Hotel Image and Details */}
      <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
        {/* MOBILE LAYOUT: Small image on left, details on right */}
        <div className="lg:hidden p-4">
          <div className="flex gap-3 mb-3">
            {/* Small rounded image */}
            <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden">
              <img
                src={summary.hotelImage}
                alt={summary.hotelName}
                className="w-full h-full object-cover"
                data-testid="img-hotel"
              />
            </div>
            
            {/* Stars and hotel name next to image */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-1.5">
                <StarRating rating={9} />
                <div className="bg-[#FEBB02] px-1.5 py-0.5 rounded-lg flex items-center gap-1">
                  <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                  </svg>
                  <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                  </svg>
                </div>
              </div>
              
              <h2 className="text-[15px] font-bold text-gray-900 leading-tight" data-testid="text-hotel-name">
                {summary.hotelName}
              </h2>
            </div>
          </div>
          
          {/* Details below image */}
          <p className="text-[12px] text-gray-700 leading-tight mb-1.5" data-testid="text-hotel-location">
            {summary.location}
          </p>
          
          <a 
            href="#" 
            className="text-[12px] text-[#008009] hover:underline inline-block mb-2"
            data-testid="link-location"
          >
            Świetna lokalizacja — 8.3
          </a>
          
          <div className="flex items-center gap-2 mb-3">
            <div className="bg-[#003580] text-white px-1.5 py-0.5 rounded-lg font-bold text-[12px]" data-testid="text-rating">
              {summary.rating}
            </div>
            <span className="text-[12px] font-semibold">{summary.reviewScore}</span>
            <span className="text-[12px] text-gray-600">· 1005 opinii</span>
          </div>

          {/* Features */}
          <div className="space-y-1.5 text-[12px] text-gray-700">
            <div className="flex items-center gap-2">
              <PawPrint className="w-4 h-4 flex-shrink-0" />
              <span>Zwierzęta domowe są akceptowane</span>
            </div>
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 flex-shrink-0" />
              <span>Bezpłatne Wi-Fi</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 flex-shrink-0 rounded-full border-2 border-current flex items-center justify-center">
                <span className="text-[10px] font-bold">P</span>
              </div>
              <span>Parking</span>
            </div>
          </div>
        </div>

        {/* DESKTOP LAYOUT: Large image on top, details below */}
        <div className="hidden lg:block">
          <div className="aspect-[3/2] w-full overflow-hidden">
            <img
              src={summary.hotelImage}
              alt={summary.hotelName}
              className="w-full h-full object-cover"
              data-testid="img-hotel-desktop"
            />
          </div>

          <div className="p-4">
            <div className="flex items-center gap-1.5 mb-2">
              <StarRating rating={9} />
              <div className="bg-[#FEBB02] px-1.5 py-0.5 rounded-lg flex items-center gap-1">
                <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M2 10.5a1.5 1.5 0 113 0v6a1.5 1.5 0 01-3 0v-6zM6 10.333v5.43a2 2 0 001.106 1.79l.05.025A4 4 0 008.943 18h5.416a2 2 0 001.962-1.608l1.2-6A2 2 0 0015.56 8H12V4a2 2 0 00-2-2 1 1 0 00-1 1v.667a4 4 0 01-.8 2.4L6.8 7.933a4 4 0 00-.8 2.4z" />
                </svg>
                <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="3">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
            
            <h2 className="text-[15px] font-bold text-gray-900 mb-1.5 leading-tight" data-testid="text-hotel-name-desktop">
              {summary.hotelName}
            </h2>
            <p className="text-[12px] text-gray-700 leading-tight mb-1.5" data-testid="text-hotel-location-desktop">
              {summary.location}
            </p>
            
            <a 
              href="#" 
              className="text-[12px] text-[#008009] hover:underline inline-block mb-2"
              data-testid="link-location-desktop"
            >
              Doskonała lokalizacja — 9,5
            </a>
            
            <div className="flex items-center gap-2 mb-3">
              <div className="bg-[#003580] text-white px-1.5 py-0.5 rounded-lg font-bold text-[12px]" data-testid="text-rating-desktop">
                {summary.rating}
              </div>
              <span className="text-[12px] font-semibold">{summary.reviewScore}</span>
              <span className="text-[12px] text-gray-600">· 1346 opinii</span>
            </div>

            <div className="space-y-1.5 text-[12px] text-gray-700">
              <div className="flex items-center gap-2">
                <PawPrint className="w-4 h-4 flex-shrink-0" />
                <span>Zwierzęta domowe są akceptowane</span>
              </div>
              <div className="flex items-center gap-2">
                <Wifi className="w-4 h-4 flex-shrink-0" />
                <span>Bezpłatne Wi-Fi</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 flex-shrink-0 rounded-full border-2 border-current flex items-center justify-center">
                  <span className="text-[10px] font-bold">P</span>
                </div>
                <span>Parking</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Second Section: Booking Details and Selected Options */}
      <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x p-4 shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
        <h3 className="font-bold text-[14px] mb-3">Dane Twojej rezerwacji</h3>
        
        <div className="grid grid-cols-2 gap-3 mb-3">
          <div>
            <div className="text-[11px] text-gray-600 mb-0.5">Zameldowanie</div>
            <div className="text-[13px] font-bold" data-testid="text-checkin">
              {summary.checkIn}
            </div>
            <div className="text-[11px] text-gray-600">15:00 – 00:00</div>
          </div>
          <div>
            <div className="text-[11px] text-gray-600 mb-0.5">Wymeldowanie</div>
            <div className="text-[13px] font-bold" data-testid="text-checkout">
              {summary.checkOut}
            </div>
            <div className="text-[11px] text-gray-600">Do 11:00</div>
          </div>
        </div>

        <div className="mb-4">
          <div className="text-[11px] text-gray-600 mb-0.5">Całkowita długość pobytu:</div>
          <div className="text-[13px] font-bold" data-testid="text-nights">
            {summary.nights} {summary.nights === 1 ? 'noc' : 'noce'}
          </div>
        </div>

        {/* Divider - Show room selection only if NOT a cottage */}
        {!summary.isCottage && (
          <div className="border-t border-[#E7E7E7] pt-4">
            <div className="text-[12px] text-gray-700 mb-2">Wybrane opcje</div>
            <button 
              onClick={() => setIsOptionsExpanded(!isOptionsExpanded)}
              className="w-full flex items-center justify-between mb-2"
              data-testid="button-expand-options"
            >
              <div className="text-[13px] font-bold" data-testid="text-room-type">
                {summary.roomType}
              </div>
              {isOptionsExpanded ? (
                <ChevronUp className="w-5 h-5 text-gray-600" />
              ) : (
                <ChevronDown className="w-5 h-5 text-gray-600" />
              )}
            </button>
            <a 
              href="#" 
              onClick={(e) => { e.preventDefault(); setIsOptionsExpanded(!isOptionsExpanded); }}
              className="text-[#0071C2] hover:underline text-[12px] font-medium"
              data-testid="link-change-selection"
            >
              Zmień wybór
            </a>
          </div>
        )}
      </div>

      {/* Fourth Section: Price Breakdown and Total */}
      <div className="bg-white lg:rounded-lg border-y border-[#E7E7E7] lg:border-x overflow-hidden shadow-[0_1px_3px_rgba(0,0,0,0.1)]">
        <div className="p-4">
          <h3 className="font-bold text-[14px] mb-3">Szczegóły ceny</h3>
          
          <div className="flex justify-between text-[13px] mb-4">
            <span className="text-gray-700">Cena</span>
            <span className="font-semibold" data-testid="text-base-price">
              {summary.totalPrice.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł
            </span>
          </div>
        </div>

        {/* Total Price - Big and Bold with light blue background */}
        <div className="bg-[#E3F4FF] px-4 py-3 border-t border-[#E7E7E7]">
          <div className="flex justify-between items-baseline mb-0.5">
            <span className="text-[15px] font-bold">Suma</span>
            <span className="text-[22px] font-bold" data-testid="text-total-price">
              {summary.totalPrice.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł
            </span>
          </div>
          <div className="text-[11px] text-gray-600 text-right">Zawiera opłaty i podatki</div>
        </div>

        {/* Price Info Section */}
        <div className="px-4 py-3 border-t border-[#E7E7E7]">
          <h3 className="font-bold text-[13px] mb-2">Informacje o cenie</h3>
          <div className="flex items-start gap-2 text-[11px] text-gray-700">
            <svg className="w-4 h-4 flex-shrink-0 text-gray-600 mt-0.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M20 4H4c-1.11 0-1.99.89-1.99 2L2 18c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V6c0-1.11-.89-2-2-2zm0 14H4v-6h16v6zm0-10H4V6h16v2z"/>
            </svg>
            <div className="flex-1">
              <div className="mb-1 leading-tight">
                Wliczone podatki i opłaty o wartości {(summary.vatAmount + summary.cityTax).toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł
              </div>
              {showPriceDetails && (
                <div className="space-y-1 text-[11px] mb-2">
                  <div className="flex justify-between">
                    <span>8 % VAT</span>
                    <span>{summary.vatAmount.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Podatek miejski</span>
                    <span>{summary.cityTax.toLocaleString('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} zł</span>
                  </div>
                </div>
              )}
              <button 
                onClick={() => setShowPriceDetails(!showPriceDetails)}
                className="text-[#0071C2] hover:underline text-[11px]"
                data-testid="button-toggle-price-details"
              >
                {showPriceDetails ? 'Ukryj szczegóły' : 'Pokaż szczegóły'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
