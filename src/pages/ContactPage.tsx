import React, { useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  RotateCcw,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import {
  buildContactWhatsAppMessage,
  buildWhatsAppUrl,
  ContactEnquiryData,
  launchWhatsAppLink,
  validateEmailAddress,
  validateMobileNumber,
  WHATSAPP_CONFIRMATION_MESSAGE,
  WHATSAPP_CONSENT_LABEL,
} from '../utils/whatsapp';

interface ContactPageProps {
  onOpenAssistModal: () => void;
}

const EMPTY_CONTACT: ContactEnquiryData = {
  fullName: '',
  organization: '',
  mobileNumber: '',
  email: '',
  topic: 'Bulk Waste Generator (BWG) Registration',
  location: '',
  message: '',
};

export const ContactPage: React.FC<ContactPageProps> = ({ onOpenAssistModal }) => {
  const { settings } = useSiteSettings();
  const [form, setForm] = useState<ContactEnquiryData>(EMPTY_CONTACT);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [launchedUrl, setLaunchedUrl] = useState<string | null>(null);

  const phoneHref = `tel:${settings.businessPhone.replace(/[^\d+]/g, '')}`;
  const directWhatsAppUrl = buildWhatsAppUrl(
    settings.whatsappDestination,
    `Hello EPR Bazaar (${settings.companyName}),\n\nI would like to enquire about Solid Waste Management (SWM) registration assistance via SWM.EPRBAZAAR.COM.`
  );

  const setField = <K extends keyof ContactEnquiryData>(key: K, value: ContactEnquiryData[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleReset = () => {
    setForm(EMPTY_CONTACT);
    setConsent(false);
    setErrors({});
    setLaunchedUrl(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!form.fullName.trim()) {
      errs.fullName = 'Please enter your full name.';
    }
    const mobileCheck = validateMobileNumber(form.mobileNumber);
    if (!mobileCheck.valid) {
      errs.mobileNumber = mobileCheck.error || 'Enter a valid 10-digit mobile number.';
    }
    if (!validateEmailAddress(form.email)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (!form.location.trim()) {
      errs.location = 'Please enter your city and state.';
    }
    if (form.message.trim().length < 8) {
      errs.message = 'Please share a brief description of your SWM requirement.';
    }
    if (!consent) {
      errs.consent = 'Please agree to share your enquiry details via WhatsApp.';
    }

    setErrors(errs);
    if (Object.keys(errs).length > 0) return;

    const formatted = buildContactWhatsAppMessage(
      { ...form, mobileNumber: mobileCheck.normalized },
      settings.companyName
    );
    const url = buildWhatsAppUrl(settings.whatsappDestination, formatted);

    launchWhatsAppLink(url);
    setLaunchedUrl(url);
  };

  return (
    <div className="bg-[#F7FAF9]">
      <section className="bg-[#061326] text-white py-14 lg:py-18 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="text-xs font-semibold text-emerald-300">
            Contact Us · {settings.companyName}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            Official EPR Bazaar Assistance Desk
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            Connect with {settings.companyName} in Kolkata for SWM registration assistance, Bulk
            Waste Generator compliance, waste processing facility documentation, and ScrapLine.in
            channel linkage.
          </p>

          {/* Official Required Action Buttons */}
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
            <a
              href={directWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp Enquiry</span>
            </a>
            <a
              href={phoneHref}
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-[#061326] bg-white hover:bg-emerald-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Phone className="w-4 h-4 text-emerald-700" aria-hidden="true" />
              <span>Call Now</span>
            </a>
            <a
              href={SITE_CONFIG.domain}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Visit EPR Bazaar</span>
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Left: Official EPR Bazaar Business Details */}
          <div className="lg:col-span-5 space-y-5">
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#0B1F3A]/10 space-y-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                  {settings.companyName}
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  SWM EPR BAZAAR · Official Website: swm.eprbazaar.com
                </p>
              </div>

              <ul className="space-y-4 text-sm">
                <li className="flex items-start gap-3">
                  <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold text-slate-500">
                      Phone / WhatsApp
                    </span>
                    <a
                      href={phoneHref}
                      className="font-mono-tabular font-semibold text-[#0B1F3A] hover:text-emerald-700"
                    >
                      {settings.businessPhone}
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Mail className="w-4 h-4 text-emerald-600 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold text-slate-500">
                      Email (Display Only)
                    </span>
                    <span className="font-mono-tabular font-medium text-[#0B1F3A] break-all">
                      {settings.emailAddress}
                    </span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold text-slate-500">
                      Office Address
                    </span>
                    <span className="text-slate-700 leading-relaxed">{settings.officeAddress}</span>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="w-4 h-4 text-emerald-600 shrink-0 mt-1" aria-hidden="true" />
                  <div>
                    <span className="block text-xs font-semibold text-slate-500">Support Hours</span>
                    <span className="text-slate-700">{settings.workingHours}</span>
                  </div>
                </li>
              </ul>

              <div className="pt-3 border-t border-[#0B1F3A]/8 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <a
                  href={directWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>WhatsApp Enquiry</span>
                </a>
                <a
                  href={phoneHref}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors"
                >
                  <Phone className="w-4 h-4" aria-hidden="true" />
                  <span>Call Now</span>
                </a>
              </div>

              <button
                type="button"
                onClick={onOpenAssistModal}
                className="w-full py-2.5 px-4 text-xs font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 hover:bg-slate-50 rounded-lg transition-colors"
              >
                Open 4-Step SWM Registration Form
              </button>
            </div>
          </div>

          {/* Right: WhatsApp-Only Contact Enquiry Form */}
          <div className="lg:col-span-7">
            <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#0B1F3A]/8 pb-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    WhatsApp-Only Lead Submission
                  </p>
                  <h2 className="font-display text-2xl font-bold text-[#0B1F3A] mt-0.5">
                    Send an Enquiry via WhatsApp
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1">
                    All website enquiries are delivered exclusively through WhatsApp—never emailed
                    or stored in any external CRM.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              {launchedUrl ? (
                <div className="py-8 px-4 rounded-xl bg-emerald-50 border border-emerald-600/30 text-center space-y-4">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <h3 className="font-display text-xl font-bold text-[#0B1F3A]">
                    {WHATSAPP_CONFIRMATION_MESSAGE}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                    Please confirm by pressing <strong>SEND</strong> in your WhatsApp app or
                    WhatsApp Web window.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <a
                      href={launchedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Open WhatsApp Again</span>
                    </a>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 rounded-lg hover:bg-white"
                    >
                      Clear &amp; Send New Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        value={form.fullName}
                        onChange={(e) => setField('fullName', e.target.value)}
                        placeholder="Your full name"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {errors.fullName && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {errors.fullName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-org"
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Company / Organization (Optional)
                      </label>
                      <input
                        id="contact-org"
                        type="text"
                        value={form.organization}
                        onChange={(e) => setField('organization', e.target.value)}
                        placeholder="Organization or facility name"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-mobile"
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id="contact-mobile"
                        type="tel"
                        inputMode="tel"
                        value={form.mobileNumber}
                        onChange={(e) => setField('mobileNumber', e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:border-emerald-600 focus:outline-none"
                      />
                      {errors.mobileNumber && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {errors.mobileNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-email"
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        value={form.email}
                        onChange={(e) => setField('email', e.target.value)}
                        placeholder="you@company.com"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {errors.email && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {errors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Registration / Service Category
                      </label>
                      <select
                        id="contact-topic"
                        value={form.topic}
                        onChange={(e) => setField('topic', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                      >
                        {settings.registrationCategories.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                        <option value="SWM Annual Return & Compliance">
                          SWM Annual Return &amp; Compliance
                        </option>
                        <option value="ScrapLine.in Waste Channel Linkage">
                          ScrapLine.in Waste Channel Linkage
                        </option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="contact-location"
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        City &amp; State *
                      </label>
                      <input
                        id="contact-location"
                        type="text"
                        value={form.location}
                        onChange={(e) => setField('location', e.target.value)}
                        placeholder="e.g., Kolkata, West Bengal"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {errors.location && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {errors.location}
                        </p>
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Requirement Details *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      value={form.message}
                      onChange={(e) => setField('message', e.target.value)}
                      placeholder="Describe your daily waste volume, processing plant capacity, or compliance question..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                    {errors.message && (
                      <p role="alert" className="text-xs text-red-600 mt-1">
                        {errors.message}
                      </p>
                    )}
                  </div>

                  {/* Mandatory Consent */}
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-600/20 space-y-1.5">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={consent}
                        onChange={(e) => {
                          setConsent(e.target.checked);
                          if (errors.consent) {
                            setErrors((prev) => {
                              const next = { ...prev };
                              delete next.consent;
                              return next;
                            });
                          }
                        }}
                        className="mt-1 w-4 h-4 accent-emerald-600 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-medium text-[#0B1F3A]">
                        {WHATSAPP_CONSENT_LABEL}
                      </span>
                    </label>
                    {errors.consent && (
                      <p role="alert" className="text-xs font-semibold text-red-600 pl-7">
                        {errors.consent}
                      </p>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[46px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" aria-hidden="true" />
                    <span>Submit Enquiry via WhatsApp</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
