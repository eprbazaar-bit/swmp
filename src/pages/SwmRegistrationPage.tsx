import React from 'react';
import { CheckCircle2, ExternalLink, FileText, MessageCircle } from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { SERVICE_MODULES } from '../data/servicesData';
import { MultiStepRegistrationForm } from '../components/MultiStepRegistrationForm';

interface SwmRegistrationPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenAssistModal: () => void;
}

export const SwmRegistrationPage: React.FC<SwmRegistrationPageProps> = ({
  onNavigate,
  onOpenAssistModal,
}) => {
  return (
    <div className="bg-[#F7FAF9]">
      <section className="bg-[#061326] text-white py-14 lg:py-18 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="text-xs font-semibold text-emerald-300">
            SWM Registration Assistance India · WhatsApp-Only Guided Onboarding
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            SWM Registration Assistance Form &amp; Guided Workflow
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            Complete our 4-step SWM registration enquiry below to share your details directly with
            Nyanvi EcoClean Private Limited via WhatsApp—or register directly on the external
            official portal.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <a
              href="#registration-form"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Start 4-Step WhatsApp Form</span>
            </a>
            <a
              href={SITE_CONFIG.officialRegistrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Register Now (Official External Portal)</span>
              <ExternalLink className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section id="registration-form" className="py-14 lg:py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Primary Multi-Step Registration Assistance Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8">
              <MultiStepRegistrationForm />
            </div>

            <aside className="lg:col-span-4 space-y-5">
              <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 space-y-4">
                <p className="text-xs font-semibold text-emerald-300">
                  Direct Self-Registration Option
                </p>
                <h2 className="font-display text-xl font-bold">
                  Already Have All Documents Ready?
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  You can always proceed directly to the official external portal to file your own
                  registration without engaging private assistance.
                </p>
                <a
                  href={SITE_CONFIG.officialRegistrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#061326] bg-white hover:bg-emerald-50 rounded-lg transition-colors"
                >
                  <span>Open Official Portal in New Tab</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                    Pre-Filing Document Checklist
                  </h2>
                </div>
                <ul className="space-y-2.5 text-xs sm:text-sm text-slate-700">
                  {[
                    'Company Incorporation / Society Registration & PAN',
                    'GST Certificate & Authorized Signatory Letter',
                    'Premises Proof, Geo-Coordinates & Plant/Campus Scale',
                    'Wet, Dry & Reject Waste Stream Estimates',
                    'Valid CTO/CTE Consent or Local Authority NOC (if applicable)',
                    'Recycler / ScrapLine.in Waste Channel Agreement',
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  onClick={onOpenAssistModal}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors"
                >
                  Quick Call / WhatsApp Desk
                </button>
              </div>
            </aside>
          </div>

          {/* All 10 Service Modules Quick Directory */}
          <div className="space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
              Explore All 10 SWM Service Modules
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {SERVICE_MODULES.map((mod) => (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => onNavigate(mod.route)}
                  className="text-left p-4 rounded-xl bg-white border border-[#0B1F3A]/10 hover:border-emerald-600/50 transition-colors space-y-1.5"
                >
                  <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
                    {mod.index}.
                  </span>
                  <p className="font-display text-sm font-bold text-[#0B1F3A]">{mod.shortTitle}</p>
                  <p className="text-xs text-slate-500">{mod.category}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
