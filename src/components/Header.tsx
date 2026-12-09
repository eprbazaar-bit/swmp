import React, { useState } from 'react';
import { ExternalLink, Menu, X } from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { BrandLogo } from './BrandLogo';
import { LanguageSelector } from './LanguageSelector';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenAssistModal: () => void;
}

interface NavItem {
  label: string;
  route: AppRoute;
  sectionId?: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Home', route: '/' },
  { label: 'About', route: '/about' },
  { label: 'Services', route: '/swm-registration' },
  { label: 'BWG Registration', route: '/bwg-registration' },
  { label: 'Waste Facilities', route: '/waste-facilities' },
  { label: 'SWM Fee Calculator', route: '/swm-fee-calculator' },
  { label: 'Resources', route: '/resources' },
  { label: 'Contact', route: '/contact' },
];

export const Header: React.FC<HeaderProps> = ({
  currentRoute,
  onNavigate,
  onOpenAssistModal,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNavClick = (item: NavItem) => {
    setMobileOpen(false);
    if (item.label === 'Services' && currentRoute === '/') {
      onNavigate('/', 'service-modules');
      return;
    }
    onNavigate(item.route, item.sectionId);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-[#0B1F3A]/10">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-5 lg:px-7 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Zone 1: Brand Wordmark + Highlighted 23-Language Selector beside logo */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0 min-w-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              setMobileOpen(false);
              onNavigate('/');
            }}
            className="whitespace-nowrap shrink-0 focus-visible:outline-emerald-600 rounded-md"
            aria-label="SWM EPR BAZAAR Home"
          >
            <BrandLogo variant="dark" compact />
          </a>

          <LanguageSelector />
        </div>

        {/* Zone 2: Primary Navigation Links (clean single-line typography) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden xl:flex items-center gap-3 2xl:gap-4 text-[12.5px] 2xl:text-[13px] font-medium text-[#0B1F3A]/75"
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              currentRoute === item.route ||
              (item.label === 'Services' && currentRoute === '/swm-compliance') ||
              (item.label === 'Resources' && currentRoute === '/regulatory-library');
            return (
              <a
                key={item.label}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(item);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  isActive
                    ? 'text-[#0B1F3A] font-semibold after:content-[""] after:absolute after:left-0 after:right-0 after:-bottom-0.5 after:h-0.5 after:bg-emerald-600 after:rounded-full'
                    : 'hover:text-[#0B1F3A]'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Login + Register Action */}
        <div className="hidden xl:flex items-center gap-3 shrink-0">
          <a
            href="/login"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/login');
            }}
            className={`text-[13.5px] font-medium whitespace-nowrap shrink-0 transition-colors ${
              currentRoute === '/login'
                ? 'text-emerald-700 font-semibold'
                : 'text-[#0B1F3A]/80 hover:text-[#0B1F3A]'
            }`}
          >
            Login
          </a>
          <a
            href={SITE_CONFIG.officialRegistrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-[13.5px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 shadow-xs"
          >
            <span>Register</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>

        {/* Tablet & Mobile Controls */}
        <div className="flex xl:hidden items-center gap-2 shrink-0">
          <a
            href={SITE_CONFIG.officialRegistrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
          >
            <span>Register</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[#0B1F3A]/15 text-[#0B1F3A] hover:bg-[#0B1F3A]/5 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Navigation Drawer with Backdrop */}
      {mobileOpen && (
        <>
          <div
            aria-hidden="true"
            onClick={() => setMobileOpen(false)}
            className="xl:hidden fixed inset-0 top-14 sm:top-16 bg-[#061326]/40 backdrop-blur-[2px] z-30"
          />
          <div className="xl:hidden relative z-40 border-t border-[#0B1F3A]/10 bg-white shadow-xl max-h-[calc(100dvh-3.5rem)] sm:max-h-[calc(100dvh-4rem)] overflow-y-auto pb-safe">
            <nav
              aria-label="Mobile Navigation"
              className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-col gap-1"
            >
              {NAV_ITEMS.map((item) => {
                const isActive = currentRoute === item.route;
                return (
                  <a
                    key={item.label}
                    href={item.route}
                    onClick={(e) => {
                      e.preventDefault();
                      handleNavClick(item);
                    }}
                    className={`px-3.5 min-h-[44px] flex items-center rounded-lg text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-emerald-50 text-emerald-800 font-semibold'
                        : 'text-[#0B1F3A]/85 hover:bg-slate-50 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {item.label}
                  </a>
                );
              })}

              <div className="my-2 border-t border-[#0B1F3A]/10" />

              <div className="flex flex-col sm:flex-row gap-2.5 pt-1 pb-2">
                <a
                  href="/login"
                  onClick={(e) => {
                    e.preventDefault();
                    setMobileOpen(false);
                    onNavigate('/login');
                  }}
                  className="flex-1 inline-flex items-center justify-center px-4 min-h-[44px] text-sm font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  Login
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAssistModal();
                  }}
                  className="flex-1 inline-flex items-center justify-center text-center px-4 py-2.5 min-h-[44px] text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors"
                >
                  Want Us to Complete Your Registration?
                </button>
              </div>
            </nav>
          </div>
        </>
      )}
    </header>
  );
};
