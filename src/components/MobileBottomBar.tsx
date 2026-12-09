import React from 'react';
import { Building2, ClipboardCheck, Home, MessageCircle } from 'lucide-react';
import { AppRoute } from '../config/siteConfig';

interface MobileBottomBarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenAssistModal: () => void;
}

export const MobileBottomBar: React.FC<MobileBottomBarProps> = ({
  currentRoute,
  onNavigate,
  onOpenAssistModal,
}) => {
  const isHome = currentRoute === '/';
  const isBwgOrSwm =
    currentRoute === '/bwg-registration' || currentRoute === '/swm-registration';
  const isFacilities = currentRoute === '/waste-facilities';

  return (
    <nav
      aria-label="Quick Mobile Navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#0B1F3A]/12 pb-safe shadow-[0_-4px_20px_-8px_rgba(6,19,38,0.12)]"
    >
      <div className="grid grid-cols-4 h-14">
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isHome ? 'text-emerald-700' : 'text-[#0B1F3A]/65 active:text-[#0B1F3A]'
          }`}
        >
          <Home className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Home</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/bwg-registration')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isBwgOrSwm ? 'text-emerald-700' : 'text-[#0B1F3A]/65 active:text-[#0B1F3A]'
          }`}
        >
          <ClipboardCheck className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>BWG</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('/waste-facilities')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${
            isFacilities ? 'text-emerald-700' : 'text-[#0B1F3A]/65 active:text-[#0B1F3A]'
          }`}
        >
          <Building2 className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Facilities</span>
        </button>

        <button
          type="button"
          onClick={onOpenAssistModal}
          className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold text-[#16A34A] active:text-[#15803D] transition-colors"
        >
          <MessageCircle className="w-[18px] h-[18px]" aria-hidden="true" />
          <span>Assist</span>
        </button>
      </div>
    </nav>
  );
};
