import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import { MultiStepRegistrationForm } from './MultiStepRegistrationForm';

interface RegistrationAssistModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultCategory?: string;
}

export const RegistrationAssistModal: React.FC<RegistrationAssistModalProps> = ({
  isOpen,
  onClose,
  defaultCategory = '',
}) => {
  const { settings } = useSiteSettings();
  const [copiedKey, setCopiedKey] = useState<'phone' | 'email' | null>(null);
  const [activeTab, setActiveTab] = useState<'quick' | 'form'>('quick');

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const phoneHref = `tel:${settings.businessPhone.replace(/[^\d+]/g, '')}`;
  const quickWhatsAppUrl = buildWhatsAppUrl(
    settings.whatsappDestination,
    `Hello EPR Bazaar (${settings.companyName}),\n\nI would like registration assistance for Solid Waste Management (SWM) via SWM.EPRBAZAAR.COM.\n\nPlease guide me on the required documents and next steps.`
  );

  const handleCopy = (text: string, key: 'phone' | 'email') => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-[#061326]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="assist-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-[#0B1F3A]/10 overflow-hidden flex flex-col max-h-[92dvh] sm:max-h-[90vh]">
        {/* Top Navy Header */}
        <div className="bg-[#0B1F3A] text-white px-4 pt-3 pb-4 sm:px-7 sm:py-6 shrink-0">
          {/* Subtle mobile bottom-sheet grab bar */}
          <div className="sm:hidden w-10 h-1 rounded-full bg-white/25 mx-auto mb-3" aria-hidden="true" />
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="text-[11px] sm:text-xs font-medium text-emerald-300">
                {settings.companyName} · Independent Private Registration Desk
              </p>
              <h2 id="assist-modal-title" className="font-display text-lg sm:text-2xl font-bold leading-snug">
                Want Us to Complete Your Registration?
              </h2>
              <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-xl">
                Connect immediately via WhatsApp or Call, or complete our 4-step enquiry form to send
                your structured details directly to EPR Bazaar on WhatsApp.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close registration assistance popup"
              className="w-11 h-11 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center text-white shrink-0 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Switcher Tabs */}
        <div className="px-4 sm:px-7 pt-3 bg-slate-50 border-b border-[#0B1F3A]/10 flex gap-2 overflow-x-auto no-scrollbar shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('quick')}
            className={`px-3.5 sm:px-4 min-h-[44px] text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'quick'
                ? 'border-emerald-600 text-[#0B1F3A] bg-white'
                : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            Quick Contact Channels
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('form')}
            className={`px-3.5 sm:px-4 min-h-[44px] text-xs sm:text-sm font-semibold rounded-t-lg border-b-2 transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'form'
                ? 'border-emerald-600 text-[#0B1F3A] bg-white'
                : 'border-transparent text-slate-600 hover:text-[#0B1F3A]'
            }`}
          >
            4-Step Form (WhatsApp)
          </button>
        </div>

        <div className="p-4 sm:p-7 space-y-5 sm:space-y-6 flex-1 overflow-y-auto pb-safe">
          {activeTab === 'quick' ? (
            <>
              {/* Official Direct Channels: Call Us, Email Us, WhatsApp Us */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-600/25 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A]">
                      <MessageCircle className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
                      WhatsApp Us
                    </span>
                    <p className="text-xs text-slate-700 font-mono-tabular">
                      {settings.businessPhone}
                    </p>
                  </div>
                  <a
                    href={quickWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex items-center justify-center px-3 min-h-[44px] text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                  >
                    WhatsApp Enquiry
                  </a>
                </div>

                <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/10 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A]">
                        <Phone className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        Call Us
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(settings.businessPhone, 'phone')}
                        aria-label="Copy phone number"
                        className="p-2 -mr-2 text-slate-400 hover:text-[#0B1F3A] transition-colors"
                      >
                        {copiedKey === 'phone' ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 font-mono-tabular">
                      {settings.businessPhone}
                    </p>
                  </div>
                  <a
                    href={phoneHref}
                    className="w-full inline-flex items-center justify-center px-3 min-h-[44px] text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors"
                  >
                    Call Now
                  </a>
                </div>

                <div className="p-4 rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/10 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B1F3A]">
                        <Mail className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        Email Us
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(settings.emailAddress, 'email')}
                        aria-label="Copy email address"
                        className="p-2 -mr-2 text-slate-400 hover:text-[#0B1F3A] transition-colors"
                      >
                        {copiedKey === 'email' ? (
                          <Check className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-slate-700 font-mono-tabular break-all">
                      {settings.emailAddress}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('form')}
                    className="w-full inline-flex items-center justify-center px-3 min-h-[44px] text-xs font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    Fill WhatsApp Form
                  </button>
                </div>
              </div>

              {/* Registration Assistance Information */}
              <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-[#0B1F3A]/8 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>What Our Private Registration Assistance Covers</span>
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-2 text-xs text-slate-700 leading-relaxed">
                  <li>1. Applicability guidance for BWG &amp; Waste Processing Facilities</li>
                  <li>2. Document checklist verification before portal filing</li>
                  <li>3. Guided online profile preparation &amp; compliance readiness</li>
                  <li>4. Dry waste recovery channel support via ScrapLine.in</li>
                </ul>
                <p className="text-xs text-slate-600 pt-1">
                  <strong>Office:</strong> {settings.officeAddress}
                </p>
              </div>

              {/* Action Row */}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                <a
                  href={SITE_CONFIG.officialRegistrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center sm:justify-start gap-1.5 min-h-[40px] text-xs font-medium text-[#0B1F3A] hover:text-emerald-700 underline underline-offset-4"
                >
                  <span>Or self-register directly on the external portal</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => setActiveTab('form')}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors sm:whitespace-nowrap"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>Start 4-Step Registration Enquiry</span>
                </button>
              </div>
            </>
          ) : (
            <MultiStepRegistrationForm defaultCategory={defaultCategory} compact />
          )}

          {/* Non-Government Independence Clarification */}
          <p className="text-[11px] text-slate-500 border-t border-slate-200 pt-3 pb-2 leading-relaxed">
            {SITE_CONFIG.footerDisclaimer}
          </p>
        </div>
      </div>
    </div>
  );
};
