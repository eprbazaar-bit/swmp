import React from 'react';
import { ArrowUpRight, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenAssistModal: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenAssistModal }) => {
  const { settings } = useSiteSettings();
  const phoneHref = `tel:${settings.businessPhone.replace(/[^\d+]/g, '')}`;
  const waHref = buildWhatsAppUrl(
    settings.whatsappDestination,
    `Hello EPR Bazaar (${settings.companyName}), I would like SWM registration assistance via SWM.EPRBAZAAR.COM.`
  );

  const handleLink = (e: React.MouseEvent, route: AppRoute) => {
    e.preventDefault();
    onNavigate(route);
  };

  return (
    <footer className="bg-[#061326] text-white border-t border-white/10 pb-16 md:pb-0">
      <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 pt-12 sm:pt-14 pb-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 pb-10 sm:pb-12 border-b border-white/10">
          {/* Column 1: Brand & Company Identity */}
          <div className="lg:col-span-4 space-y-4">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="inline-block"
              aria-label="SWM EPR BAZAAR Home"
            >
              <BrandLogo variant="light" />
            </a>
            <p className="text-sm text-slate-300 leading-relaxed max-w-sm">
              An independently operated private environmental technology platform by{' '}
              <strong className="text-white font-semibold">{settings.companyName}</strong> for Solid
              Waste Management registration assistance, Bulk Waste Generator compliance, and waste
              facility documentation across India.
            </p>
            <div className="pt-1 flex flex-col sm:flex-row flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onOpenAssistModal}
                className="inline-flex items-center justify-center px-4 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors sm:whitespace-nowrap text-center"
              >
                Want Us to Complete Your Registration?
              </button>
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 min-h-[44px] text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
            </div>
          </div>

          {/* Column 2: Platform Pages */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white tracking-wide">
              Platform Workflows
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <a
                  href="/swm-registration"
                  onClick={(e) => handleLink(e, '/swm-registration')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  SWM Registration Assistance
                </a>
              </li>
              <li>
                <a
                  href="/bwg-registration"
                  onClick={(e) => handleLink(e, '/bwg-registration')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Bulk Waste Generator (BWG)
                </a>
              </li>
              <li>
                <a
                  href="/waste-facilities"
                  onClick={(e) => handleLink(e, '/waste-facilities')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Waste Processing Facilities
                </a>
              </li>
              <li>
                <a
                  href="/swm-compliance"
                  onClick={(e) => handleLink(e, '/swm-compliance')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  SWM Compliance &amp; Annual Return
                </a>
              </li>
              <li>
                <a
                  href="/swm-fee-calculator"
                  onClick={(e) => handleLink(e, '/swm-fee-calculator')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  SWM Fee Calculator
                </a>
              </li>
              <li>
                <a
                  href="/regulatory-library"
                  onClick={(e) => handleLink(e, '/regulatory-library')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  SWM Regulatory Library
                </a>
              </li>
              <li>
                <a
                  href="/resources"
                  onClick={(e) => handleLink(e, '/resources')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Resources &amp; Checklists
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Company & Partner */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white tracking-wide">
              Company &amp; Partner
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-300">
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleLink(e, '/about')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="/scrapline-partnership"
                  onClick={(e) => handleLink(e, '/scrapline-partnership')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  ScrapLine Partnership
                </a>
              </li>
              <li>
                <a
                  href={SITE_CONFIG.partner.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-emerald-400 hover:text-emerald-300 transition-colors"
                >
                  <span>Visit ScrapLine.in</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
              <li>
                <a
                  href="/contact"
                  onClick={(e) => handleLink(e, '/contact')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Contact Us
                </a>
              </li>
              <li>
                <a
                  href="/admin/login"
                  onClick={(e) => handleLink(e, '/admin/login')}
                  className="hover:text-emerald-400 transition-colors"
                >
                  Staff Admin Portal
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Official Editable Contact Details */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white tracking-wide">
              Private Assistance Desk
            </h3>
            <ul className="space-y-3 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Phone className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <a href={phoneHref} className="font-mono-tabular hover:text-white transition-colors">
                  {settings.businessPhone}
                </a>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="font-mono-tabular text-slate-300 break-all">
                  {settings.emailAddress}
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                <span className="leading-relaxed text-xs sm:text-sm">{settings.officeAddress}</span>
              </li>
            </ul>
            <p className="text-xs text-slate-400 leading-relaxed pt-1">
              Official Website:{' '}
              <a
                href={SITE_CONFIG.domain}
                target="_blank"
                rel="noopener noreferrer"
                className="text-slate-200 font-mono-tabular hover:text-emerald-300 underline underline-offset-4"
              >
                swm.eprbazaar.com
              </a>
            </p>
          </div>
        </div>

        {/* EPR Bazaar Network Portals */}
        <div className="py-6 border-b border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-slate-400 shrink-0">
            EPR Bazaar Portals
          </h3>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm">
            {[
              { label: 'eprbazaar.com', href: 'https://eprbazaar.com' },
              { label: 'Plasticepr.eprbazaar.com', href: 'https://plasticepr.eprbazaar.com' },
              { label: 'etp.eprbazaar.com', href: 'https://etp.eprbazaar.com' },
              { label: 'nfm.eprbazaar.com', href: 'https://nfm.eprbazaar.com' },
            ].map((portal) => (
              <a
                key={portal.href}
                href={portal.href}
                target="_blank"
                rel="noopener noreferrer"
                data-no-translate="true"
                dir="ltr"
                className="inline-flex items-center gap-1 text-slate-200 hover:text-emerald-400 transition-colors font-mono-tabular"
              >
                <span>{portal.label}</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Mandatory Independent Platform Disclaimer */}
        <div className="my-8 p-5 rounded-xl bg-white/[0.04] border border-white/10">
          <p className="text-xs font-semibold text-emerald-300 mb-1.5">
            Independent Private Platform Disclaimer
          </p>
          <p className="text-xs sm:text-[13px] text-slate-200 leading-relaxed">
            {SITE_CONFIG.footerDisclaimer}
          </p>
        </div>

        {/* Bottom Legal Row */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {settings.companyName}. All rights reserved. Operating{' '}
            {SITE_CONFIG.brandName}.
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <a
              href="/privacy-policy"
              onClick={(e) => handleLink(e, '/privacy-policy')}
              className="hover:text-white transition-colors"
            >
              Privacy Policy
            </a>
            <a
              href="/terms-and-conditions"
              onClick={(e) => handleLink(e, '/terms-and-conditions')}
              className="hover:text-white transition-colors"
            >
              Terms and Conditions
            </a>
            <a
              href="/disclaimer"
              onClick={(e) => handleLink(e, '/disclaimer')}
              className="hover:text-white transition-colors"
            >
              Disclaimer
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
