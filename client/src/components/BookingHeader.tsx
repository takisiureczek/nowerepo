import { Link } from "wouter";
import { HelpCircle, User, Menu } from "lucide-react";
import bookingLogo from "@assets/image_1762220756834.png";

export function BookingHeader() {
  return (
    <header className="bg-[#0033A0] text-white">
      <div className="max-w-[1140px] mx-auto px-4 lg:px-6 py-3 flex items-center justify-between">
        <Link href="/" data-testid="link-home">
          <img 
            src={bookingLogo} 
            alt="Booking.com" 
            className="h-6 lg:h-7"
          />
        </Link>
        
        {/* Desktop: Full menu */}
        <div className="hidden lg:flex items-center gap-5 text-[13px]">
          <button className="flex items-center gap-2 hover:opacity-80" data-testid="button-currency">
            <span className="font-medium">PLN</span>
            <div className="w-6 h-6 border-2 border-white rounded-full overflow-hidden">
              <img 
                src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 3 2'%3E%3Crect width='3' height='1' fill='%23fff'/%3E%3Crect y='1' width='3' height='1' fill='%23dc143c'/%3E%3C/svg%3E" 
                alt="PL" 
                className="w-full h-full object-cover"
              />
            </div>
          </button>
          <button className="hover:opacity-80" data-testid="button-help">
            <HelpCircle className="w-5 h-5" />
          </button>
          <button className="hover:underline text-[13px]" data-testid="button-account">
            Udostępnij obiekt
          </button>
        </div>
        
        {/* Mobile: Only icons */}
        <div className="flex lg:hidden items-center gap-3">
          <button className="hover:opacity-80 p-1" data-testid="button-user">
            <User className="w-6 h-6" />
          </button>
          <button className="hover:opacity-80 p-1" data-testid="button-menu">
            <Menu className="w-6 h-6" />
          </button>
        </div>
      </div>
    </header>
  );
}
