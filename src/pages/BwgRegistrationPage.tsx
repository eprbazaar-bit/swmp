import React, { useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageCircle,
  RotateCcw,
  ShieldAlert,
  Square,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import { SafeImage } from '../components/SafeImage';
import {
  buildBwgWhatsAppMessage,
  buildWhatsAppUrl,
  BwgEnquiryData,
  launchWhatsAppLink,
  validateEmailAddress,
  validateMobileNumber,
  WHATSAPP_CONFIRMATION_MESSAGE,
  WHATSAPP_CONSENT_LABEL,
} from '../utils/whatsapp';

interface BwgRegistrationPageProps {
  onOpenAssistModal: () => void;
}

const BWG_CHECKLIST = [
  'Entity Incorporation Certificate / RWA Registration / Trust Deed & PAN',
  'GST Registration Certificate & Authorized Representative Letter',
  'Premises Ownership / Lease Proof and Total Built-up Area Record',
  'Baseline Segregation Plan (Wet Biodegradable, Dry Recyclable, Domestic Hazardous)',
  'On-site Wet Waste Processing Details (Composter / Biogas) or Authorized Processor MoU',
  'Dry Recyclable Handover Agreement (e.g., Waste Channel Partner ScrapLine.in)',
];

const BWG_FAQS = [
  {
    q: 'How do I verify if my premises qualifies as a Bulk Waste Generator (BWG)?',
    a: 'Applicability depends on current central Solid Waste Management Rules as well as state pollution board and local Urban Local Body (ULB) notifications. Because municipal thresholds vary by city and update periodically, our compliance desk verifies your daily generation, floor area, and premises category against active official regulations.',
  },
  {
    q: 'What are the primary compliance obligations for a Bulk Waste Generator?',
    a: 'BWGs are generally expected to segregate waste at source, manage biodegradable wet waste responsibly (on-site composting/biomethanation where feasible or via authorized processors), channel clean dry recyclables to authorized recyclers or partners like ScrapLine.in, and maintain documentation for periodic SWM reporting.',
  },
  {
    q: 'How is my BWG enquiry submitted on SWM EPR BAZAAR?',
    a: 'All enquiries on SWM EPR BAZAAR are WhatsApp-only. Submitting the form opens WhatsApp with your structured enquiry ready to review—simply press SEND in WhatsApp to share it with Nyanvi EcoClean Private Limited. No enquiry data is saved in any CRM or email database.',
  },
  {
    q: 'Can ScrapLine.in assist our residential society or commercial campus with dry waste collection?',
    a: 'Yes. ScrapLine.in is our Waste Channel Partner, supporting organized dry waste collection, recycling connections, and resource recovery documentation.',
  },
];

const EMPTY_BWG_FORM: BwgEnquiryData = {
  organizationName: '',
  contactPerson: '',
  premisesType: 'Commercial Complex / IT Park',
  mobileNumber: '',
  email: '',
  state: '',
  city: '',
  estimatedDailyWaste: '',
  existingStatus: 'Not Yet Registered (New Application)',
  additionalRequirements: '',
};

export const BwgRegistrationPage: React.FC<BwgRegistrationPageProps> = ({
  onOpenAssistModal,
}) => {
  const { settings } = useSiteSettings();
  const [checkedDocs, setCheckedDocs] = useState<Record<number, boolean>>({ 0: true, 1: true });
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // BWG WhatsApp Enquiry Form state (ephemeral, never stored externally)
  const [form, setForm] = useState<BwgEnquiryData>(EMPTY_BWG_FORM);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [launchedUrl, setLaunchedUrl] = useState<string | null>(null);

  const toggleDoc = (idx: number) => {
    setCheckedDocs((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const handleField = <K extends keyof BwgEnquiryData>(key: K, value: BwgEnquiryData[K]) => {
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
    setForm(EMPTY_BWG_FORM);
    setConsent(false);
    setErrors({});
    setLaunchedUrl(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: Record<string, string> = {};

    if (!form.organizationName.trim()) {
      nextErrors.organizationName = 'Organization / Society / Premises Name is required.';
    }
    if (!form.contactPerson.trim()) {
      nextErrors.contactPerson = 'Contact Person is required.';
    }
    const mobileCheck = validateMobileNumber(form.mobileNumber);
    if (!mobileCheck.valid) {
      nextErrors.mobileNumber = mobileCheck.error || 'Enter a valid 10-digit mobile number.';
    }
    if (!validateEmailAddress(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!form.state.trim()) {
      nextErrors.state = 'State is required.';
    }
    if (!form.city.trim()) {
      nextErrors.city = 'City is required.';
    }
    if (!consent) {
      nextErrors.consent = 'Please confirm your consent to submit via WhatsApp.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const msg = buildBwgWhatsAppMessage(
      { ...form, mobileNumber: mobileCheck.normalized },
      settings.companyName
    );
    const url = buildWhatsAppUrl(settings.whatsappDestination, msg);

    launchWhatsAppLink(url);
    setLaunchedUrl(url);
  };

  const directBwgWaUrl = buildWhatsAppUrl(
    settings.whatsappDestination,
    `Hello EPR Bazaar (${settings.companyName}),\n\nI would like Bulk Waste Generator (BWG) registration and compliance assistance via SWM.EPRBAZAAR.COM.`
  );

  return (
    <div className="bg-[#F7FAF9]">
      {/* Hero & BWG Introduction */}
      <section className="bg-[#061326] text-white py-14 lg:py-18 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-5">
            <p className="text-xs font-semibold text-emerald-300">
              Bulk Waste Generator Module · BWG Registration Assistance India
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              Bulk Waste Generator (BWG) Registration &amp; Compliance Assistance
            </h1>
            <p className="text-base text-slate-300 leading-relaxed max-w-2xl">
              Independent private-sector guidance by {settings.companyName} for commercial business
              parks, residential societies, hotels, hospitals, malls, and campuses navigating Solid
              Waste Management registration, segregation documentation, and annual reporting.
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
              <a
                href="#bwg-enquiry-form"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors sm:whitespace-nowrap text-center"
              >
                <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>Request BWG Assistance on WhatsApp</span>
              </a>
              <a
                href={SITE_CONFIG.officialRegistrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Register Now</span>
                <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl overflow-hidden border border-white/15 h-64 sm:h-72">
              <SafeImage
                src={SITE_CONFIG.images.bwgCampus}
                alt="Commercial campus with clean segregated solid waste management station for Bulk Waste Generator compliance"
                fallbackTitle="Bulk Waste Generator Smart Campus"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-14 lg:py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* 1. Configurable Eligibility Information (Zero Hardcoded Thresholds) */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-6">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-[#0B1F3A]/8 pb-5">
              <div className="space-y-1.5 max-w-3xl">
                <p className="text-xs font-semibold text-emerald-700">
                  Configurable Eligibility Criteria · Verify Against Official Regulations
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
                  Bulk Waste Generator Eligibility Information
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Applicable BWG criteria depend on current central Solid Waste Management Rules,
                  State Pollution Control Board circulars, and local municipal notifications.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {settings.bwgEligibilityRules.map((rule, idx) => (
                <div
                  key={rule.id}
                  className="p-5 rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/8 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <span className="font-mono-tabular text-xs font-semibold text-emerald-700">
                      0{idx + 1}.
                    </span>
                    <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                      {rule.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {rule.description}
                    </p>
                  </div>
                  <p className="text-[11.5px] text-emerald-800 pt-2 border-t border-[#0B1F3A]/8 leading-relaxed">
                    {rule.referenceNote}
                  </p>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-300/60 flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <p className="text-xs sm:text-sm text-amber-950 leading-relaxed">
                {settings.bwgRegulatoryNotice}
              </p>
            </div>
          </div>

          {/* 2. Registration Assistance + Interactive Documentation Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-5 bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold text-emerald-300">
                  Private Registration Assistance · {settings.companyName}
                </p>
                <h2 className="font-display text-2xl font-bold">
                  How We Assist Bulk Waste Generators
                </h2>
                <ul className="space-y-3 text-sm text-slate-200">
                  {[
                    'Review premises profile against current official BWG notifications.',
                    'Organize entity KYC, site plans, and segregation SOPs prior to portal entry.',
                    'Coordinate dry-waste collection & recycling connections via ScrapLine.in.',
                    'Prepare monthly weighment registers and SWM Annual Return summaries.',
                  ].map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5">
                      <CheckCircle2
                        className="w-4 h-4 text-emerald-400 shrink-0 mt-1"
                        aria-hidden="true"
                      />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 pt-2 border-t border-white/15">
                <a
                  href={directBwgWaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>WhatsApp BWG Desk Directly</span>
                </a>
                <button
                  type="button"
                  onClick={onOpenAssistModal}
                  className="w-full py-2.5 px-4 text-xs font-semibold text-emerald-300 hover:text-white transition-colors"
                >
                  Open Full 4-Step Multi-Category Form →
                </button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
              <div>
                <p className="text-xs font-semibold text-emerald-700">Interactive Readiness Pack</p>
                <h2 className="font-display text-2xl font-bold text-[#0B1F3A] mt-0.5">
                  BWG Documentation Checklist
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Check off documents already available at your premises before initiating
                  registration.
                </p>
              </div>

              <div className="space-y-2.5">
                {BWG_CHECKLIST.map((doc, idx) => {
                  const done = Boolean(checkedDocs[idx]);
                  return (
                    <button
                      key={doc}
                      type="button"
                      onClick={() => toggleDoc(idx)}
                      className={`w-full text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 ${
                        done
                          ? 'bg-emerald-50/70 border-emerald-600/30 text-[#0B1F3A]'
                          : 'bg-[#F7FAF9] border-[#0B1F3A]/8 text-slate-700 hover:border-[#0B1F3A]/20'
                      }`}
                    >
                      {done ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <span className="text-xs sm:text-sm font-medium">{doc}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 3. Dedicated BWG Application Enquiry Form (WhatsApp-Only) */}
          <div
            id="bwg-enquiry-form"
            className="bg-white rounded-2xl p-6 sm:p-9 border border-[#0B1F3A]/10 space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#0B1F3A]/8 pb-5">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  WhatsApp-Only Submission · Bulk Waste Generator Desk
                </p>
                <h2 className="font-display text-2xl font-bold text-[#0B1F3A] mt-0.5">
                  BWG Application Enquiry Form
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Enter your premises details to generate a pre-formatted WhatsApp enquiry for EPR
                  Bazaar.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="self-start sm:self-auto inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Form</span>
              </button>
            </div>

            {launchedUrl ? (
              <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-600/30 text-center space-y-4">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="font-display text-lg font-bold text-[#0B1F3A]">
                  {WHATSAPP_CONFIRMATION_MESSAGE}
                </p>
                <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
                  WhatsApp does not auto-send messages. Please press <strong>SEND</strong> in the
                  opened WhatsApp chat to deliver your BWG enquiry.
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
                    Clear &amp; Start New Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <div>
                    <label
                      htmlFor="bwg-org"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Company / Society / Premises Name *
                    </label>
                    <input
                      id="bwg-org"
                      type="text"
                      value={form.organizationName}
                      onChange={(e) => handleField('organizationName', e.target.value)}
                      placeholder="e.g., Parkview Commercial Tower"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                    {errors.organizationName && (
                      <p role="alert" className="text-xs text-red-600 mt-1">
                        {errors.organizationName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-contact"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Contact Person *
                    </label>
                    <input
                      id="bwg-contact"
                      type="text"
                      value={form.contactPerson}
                      onChange={(e) => handleField('contactPerson', e.target.value)}
                      placeholder="Full name"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                    {errors.contactPerson && (
                      <p role="alert" className="text-xs text-red-600 mt-1">
                        {errors.contactPerson}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-premises"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Premises Category *
                    </label>
                    <select
                      id="bwg-premises"
                      value={form.premisesType}
                      onChange={(e) => handleField('premisesType', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option>Commercial Complex / IT Park</option>
                      <option>Gated Residential Society / RWA</option>
                      <option>Hotel / Hospitality Resort</option>
                      <option>Hospital / Healthcare Facility</option>
                      <option>University / Educational Campus</option>
                      <option>Shopping Mall / Market Association</option>
                      <option>Industrial / Institutional Premises</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-mobile"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Mobile Number *
                    </label>
                    <input
                      id="bwg-mobile"
                      type="tel"
                      inputMode="tel"
                      value={form.mobileNumber}
                      onChange={(e) => handleField('mobileNumber', e.target.value)}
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
                      htmlFor="bwg-email"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Email Address *
                    </label>
                    <input
                      id="bwg-email"
                      type="email"
                      value={form.email}
                      onChange={(e) => handleField('email', e.target.value)}
                      placeholder="admin@premises.com"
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
                      htmlFor="bwg-waste"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Estimated Daily Waste (Optional)
                    </label>
                    <input
                      id="bwg-waste"
                      type="text"
                      value={form.estimatedDailyWaste}
                      onChange={(e) => handleField('estimatedDailyWaste', e.target.value)}
                      placeholder="e.g., 150 kg/day or Unsure"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-state"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      State *
                    </label>
                    <input
                      id="bwg-state"
                      type="text"
                      value={form.state}
                      onChange={(e) => handleField('state', e.target.value)}
                      placeholder="e.g., West Bengal"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                    {errors.state && (
                      <p role="alert" className="text-xs text-red-600 mt-1">
                        {errors.state}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-city"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      City *
                    </label>
                    <input
                      id="bwg-city"
                      type="text"
                      value={form.city}
                      onChange={(e) => handleField('city', e.target.value)}
                      placeholder="e.g., Kolkata"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                    {errors.city && (
                      <p role="alert" className="text-xs text-red-600 mt-1">
                        {errors.city}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-status"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Existing Registration Status
                    </label>
                    <select
                      id="bwg-status"
                      value={form.existingStatus}
                      onChange={(e) => handleField('existingStatus', e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                    >
                      <option>Not Yet Registered (New Application)</option>
                      <option>Application In Progress</option>
                      <option>Registered – Annual Return Assistance</option>
                      <option>Need Eligibility Verification</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2 lg:col-span-3">
                    <label
                      htmlFor="bwg-notes"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Additional Requirements (Optional)
                    </label>
                    <textarea
                      id="bwg-notes"
                      rows={3}
                      value={form.additionalRequirements}
                      onChange={(e) => handleField('additionalRequirements', e.target.value)}
                      placeholder="Mention on-site composting setup, ScrapLine.in dry waste pickup needs, or annual return timelines..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                    />
                  </div>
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

                <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-2">
                  <p className="text-xs text-slate-500 text-center sm:text-left">
                    WhatsApp-only submission — no email or CRM data storage.
                  </p>
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 min-h-[46px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors sm:whitespace-nowrap text-center"
                  >
                    <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Submit BWG Enquiry via WhatsApp</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* 4. BWG Frequently Asked Questions */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              Bulk Waste Generator Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#0B1F3A]/10 border border-[#0B1F3A]/10 rounded-2xl bg-white overflow-hidden">
              {BWG_FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                    >
                      <span className="font-display text-base font-semibold text-[#0B1F3A]">
                        {item.q}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
