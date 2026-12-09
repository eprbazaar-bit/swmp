import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { useSiteSettings } from '../context/SettingsContext';
import {
  buildRegistrationWhatsAppMessage,
  buildWhatsAppUrl,
  launchWhatsAppLink,
  RegistrationEnquiryData,
  validateEmailAddress,
  validateMobileNumber,
  validateOptionalGst,
  validateOptionalPan,
  WHATSAPP_CONFIRMATION_MESSAGE,
  WHATSAPP_CONSENT_LABEL,
} from '../utils/whatsapp';

interface MultiStepRegistrationFormProps {
  defaultCategory?: string;
  compact?: boolean;
}

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi (NCT)',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other / Union Territory',
];

const BUSINESS_TYPES = [
  'Private Limited Company',
  'Public Limited Company',
  'LLP / Partnership Firm',
  'Proprietorship',
  'Residential Welfare Association (RWA) / Society',
  'Hospital / Healthcare Institution',
  'Hotel / Hospitality Group',
  'Commercial Mall / IT Park / Real Estate',
  'Educational Institution / University',
  'Waste Processing Operator / Recycler',
  'Municipal Contractor / Concessionaire',
  'Other Organization',
];

const REGISTRATION_STATUS_OPTIONS = [
  'Not Yet Registered (New Application)',
  'Application Draft / In Progress',
  'Registered – Update / Modification Needed',
  'Registered – Annual Return Assistance Needed',
  'Unsure – Require Eligibility Verification',
];

function createEmptyForm(defaultCategory: string): RegistrationEnquiryData {
  return {
    companyName: '',
    contactPerson: '',
    businessType: '',
    mobileNumber: '',
    email: '',
    state: '',
    district: '',
    city: '',
    registrationCategory: defaultCategory,
    gstNumber: '',
    panNumber: '',
    facilityName: '',
    dailyWasteGeneration: '',
    processingCapacity: '',
    existingRegistrationStatus: REGISTRATION_STATUS_OPTIONS[0],
    additionalRequirements: '',
  };
}

const STEP_LABELS = [
  { step: 1, title: 'Applicant Info' },
  { step: 2, title: 'Category' },
  { step: 3, title: 'Business Info' },
  { step: 4, title: 'Review & Send' },
];

export const MultiStepRegistrationForm: React.FC<MultiStepRegistrationFormProps> = ({
  defaultCategory = '',
  compact = false,
}) => {
  const { settings } = useSiteSettings();
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [form, setForm] = useState<RegistrationEnquiryData>(() =>
    createEmptyForm(defaultCategory)
  );
  const [consentChecked, setConsentChecked] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [launchedUrl, setLaunchedUrl] = useState<string | null>(null);
  const [launchedMessage, setLaunchedMessage] = useState<string>('');
  const [copiedMessage, setCopiedMessage] = useState(false);

  const enabledFieldsMap = useMemo(() => {
    const map = new Map(settings.formFields.map((f) => [f.key, f]));
    return map;
  }, [settings.formFields]);

  const setField = <K extends keyof RegistrationEnquiryData>(
    key: K,
    value: RegistrationEnquiryData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const validateStep1 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    if (!form.companyName.trim()) {
      nextErrors.companyName = 'Applicant / Company Name is required.';
    }
    if (!form.contactPerson.trim()) {
      nextErrors.contactPerson = 'Contact Person name is required.';
    }
    if (!form.businessType.trim()) {
      nextErrors.businessType = 'Please select your Business Type.';
    }
    const mobileCheck = validateMobileNumber(form.mobileNumber);
    if (!mobileCheck.valid) {
      nextErrors.mobileNumber = mobileCheck.error || 'Enter a valid 10-digit mobile number.';
    }
    if (!validateEmailAddress(form.email)) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!form.state.trim()) {
      nextErrors.state = 'Please select your State.';
    }
    if (!form.district.trim()) {
      nextErrors.district = 'District is required.';
    }
    if (!form.city.trim()) {
      nextErrors.city = 'City is required.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const validateStep2 = (): boolean => {
    if (!form.registrationCategory.trim()) {
      setErrors({ registrationCategory: 'Please select a Registration Category to continue.' });
      return false;
    }
    setErrors({});
    return true;
  };

  const validateStep3 = (): boolean => {
    const nextErrors: Record<string, string> = {};
    for (const cfg of settings.formFields) {
      if (!cfg.enabled) continue;
      const val = form[cfg.key].trim();
      if (cfg.required && !val) {
        nextErrors[cfg.key] = `${cfg.label} is required.`;
      }
    }

    if (form.gstNumber.trim() && !validateOptionalGst(form.gstNumber)) {
      nextErrors.gstNumber = 'Invalid 15-character GSTIN format (or leave blank if optional).';
    }
    if (form.panNumber.trim() && !validateOptionalPan(form.panNumber)) {
      nextErrors.panNumber = 'Invalid 10-character PAN format (e.g., ABCDE1234F).';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (step === 1 && validateStep1()) {
      setStep(2);
    } else if (step === 2 && validateStep2()) {
      setStep(3);
    } else if (step === 3 && validateStep3()) {
      setStep(4);
    }
  };

  const handleBack = () => {
    setErrors({});
    if (step > 1) {
      setStep((prev) => (prev - 1) as 1 | 2 | 3 | 4);
    }
  };

  const handleWhatsAppSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Re-verify all steps before opening WhatsApp
    const mobileCheck = validateMobileNumber(form.mobileNumber);
    if (
      !form.companyName.trim() ||
      !form.contactPerson.trim() ||
      !form.businessType.trim() ||
      !mobileCheck.valid ||
      !validateEmailAddress(form.email) ||
      !form.state.trim() ||
      !form.district.trim() ||
      !form.city.trim()
    ) {
      setStep(1);
      validateStep1();
      return;
    }

    if (!form.registrationCategory.trim()) {
      setStep(2);
      validateStep2();
      return;
    }

    if (!validateStep3()) {
      setStep(3);
      return;
    }

    if (!consentChecked) {
      setErrors({
        consent: 'Please confirm your consent to share enquiry details through WhatsApp.',
      });
      return;
    }

    setErrors({});

    const normalizedPayload: RegistrationEnquiryData = {
      ...form,
      mobileNumber: mobileCheck.normalized,
      gstNumber: form.gstNumber.trim().toUpperCase(),
      panNumber: form.panNumber.trim().toUpperCase(),
    };

    const formattedMsg = buildRegistrationWhatsAppMessage(
      normalizedPayload,
      settings.companyName
    );
    const waUrl = buildWhatsAppUrl(settings.whatsappDestination, formattedMsg);

    // Open WhatsApp FIRST inside the user click gesture; only then display confirmation screen.
    launchWhatsAppLink(waUrl);
    setLaunchedMessage(formattedMsg);
    setLaunchedUrl(waUrl);
  };

  const handleReset = () => {
    setForm(createEmptyForm(defaultCategory));
    setConsentChecked(false);
    setErrors({});
    setLaunchedUrl(null);
    setLaunchedMessage('');
    setCopiedMessage(false);
    setStep(1);
  };

  const handleCopyMessage = () => {
    if (!launchedMessage || !navigator.clipboard) return;
    navigator.clipboard.writeText(launchedMessage).catch(() => {});
    setCopiedMessage(true);
    window.setTimeout(() => setCopiedMessage(false), 2000);
  };

  // Confirmation Screen (ONLY rendered after WhatsApp link has been launched)
  if (launchedUrl) {
    return (
      <div className="rounded-2xl bg-white border border-emerald-600/30 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" aria-hidden="true" />
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A]">
            WhatsApp Opened — One Final Step
          </h3>
          <p className="text-sm sm:text-base font-semibold text-emerald-800 max-w-xl">
            {WHATSAPP_CONFIRMATION_MESSAGE}
          </p>
          <p className="text-xs sm:text-sm text-slate-600 max-w-lg leading-relaxed">
            Opening WhatsApp prepares your formatted enquiry automatically, but does not send it
            until you tap <strong>Send</strong> inside WhatsApp. No enquiry copy is stored in any
            external email or CRM.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <a
            href={launchedUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap shadow-xs"
          >
            <MessageCircle className="w-4 h-4" aria-hidden="true" />
            <span>Open WhatsApp Again</span>
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>

          <button
            type="button"
            onClick={handleCopyMessage}
            className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            {copiedMessage ? (
              <>
                <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                <span>Message Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" aria-hidden="true" />
                <span>Copy Formatted Message</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-slate-600 hover:text-[#0B1F3A] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>Reset &amp; Clear Form</span>
          </button>
        </div>

        <details className="rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/10 p-4 text-left">
          <summary className="text-xs font-semibold text-[#0B1F3A] cursor-pointer">
            View Prepared WhatsApp Message Preview
          </summary>
          <pre className="mt-3 text-xs font-mono-tabular text-slate-700 whitespace-pre-wrap break-words leading-relaxed">
            {launchedMessage}
          </pre>
        </details>
      </div>
    );
  }

  const progressPercent = (step / 4) * 100;

  return (
    <div
      className={`rounded-2xl bg-white border border-[#0B1F3A]/10 ${
        compact ? 'p-4 sm:p-6' : 'p-6 sm:p-8'
      } space-y-6`}
    >
      {/* Multi-Step Progress Header */}
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-emerald-700">
              Step {step} of 4 · WhatsApp-Only Registration Assistance
            </p>
            <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A]">
              {step === 1 && 'Applicant Information'}
              {step === 2 && 'Select Registration Category'}
              {step === 3 && 'Business & Facility Information'}
              {step === 4 && 'Review Details & Submit via WhatsApp'}
            </h3>
          </div>
          <button
            type="button"
            onClick={handleReset}
            className="self-start sm:self-auto inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-[#0B1F3A] transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Form</span>
          </button>
        </div>

        {/* Visual Progress Bar & Stepper Indicators */}
        <div className="space-y-2.5">
          <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full transition-transform duration-200 origin-left"
              style={{ transform: `scaleX(${progressPercent / 100})` }}
            />
          </div>
          <ol className="grid grid-cols-4 gap-1.5 sm:gap-2 text-[11px] sm:text-xs">
            {STEP_LABELS.map((item) => {
              const isCurrent = item.step === step;
              const isCompleted = item.step < step;
              return (
                <li
                  key={item.step}
                  className={`flex items-center justify-center sm:justify-start gap-1.5 min-w-0 ${
                    isCurrent
                      ? 'text-[#0B1F3A] font-semibold'
                      : isCompleted
                      ? 'text-emerald-700 font-medium'
                      : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`w-6 h-6 sm:w-5 sm:h-5 rounded-full inline-flex items-center justify-center text-[11px] sm:text-[10px] font-mono-tabular shrink-0 ${
                      isCurrent
                        ? 'bg-[#0B1F3A] text-white'
                        : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <Check className="w-3 h-3" /> : item.step}
                  </span>
                  <span className="hidden sm:inline truncate">{item.title}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <form onSubmit={handleWhatsAppSubmit} noValidate className="space-y-5">
        {/* STEP 1: Applicant Information */}
        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="reg-company"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Applicant / Company Name *
              </label>
              <input
                id="reg-company"
                type="text"
                value={form.companyName}
                onChange={(e) => setField('companyName', e.target.value)}
                placeholder="e.g., GreenTech Estates Pvt. Ltd."
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
              />
              {errors.companyName && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.companyName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-person"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Contact Person *
              </label>
              <input
                id="reg-person"
                type="text"
                value={form.contactPerson}
                onChange={(e) => setField('contactPerson', e.target.value)}
                placeholder="e.g., Rajesh Sharma"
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
                htmlFor="reg-biz-type"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Business Type *
              </label>
              <select
                id="reg-biz-type"
                value={form.businessType}
                onChange={(e) => setField('businessType', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select business type</option>
                {BUSINESS_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              {errors.businessType && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.businessType}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-mobile"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Mobile Number (WhatsApp Active) *
              </label>
              <input
                id="reg-mobile"
                type="tel"
                inputMode="tel"
                value={form.mobileNumber}
                onChange={(e) => setField('mobileNumber', e.target.value)}
                placeholder="+91 9876543210"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none font-mono-tabular"
              />
              {errors.mobileNumber && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.mobileNumber}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Email Address *
              </label>
              <input
                id="reg-email"
                type="email"
                value={form.email}
                onChange={(e) => setField('email', e.target.value)}
                placeholder="compliance@company.com"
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
                htmlFor="reg-state"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                State *
              </label>
              <select
                id="reg-state"
                value={form.state}
                onChange={(e) => setField('state', e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
              >
                <option value="">Select state / UT</option>
                {INDIAN_STATES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              {errors.state && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.state}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-district"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                District *
              </label>
              <input
                id="reg-district"
                type="text"
                value={form.district}
                onChange={(e) => setField('district', e.target.value)}
                placeholder="e.g., Kolkata"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
              />
              {errors.district && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.district}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="reg-city"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                City *
              </label>
              <input
                id="reg-city"
                type="text"
                value={form.city}
                onChange={(e) => setField('city', e.target.value)}
                placeholder="e.g., Park Street, Kolkata"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
              />
              {errors.city && (
                <p role="alert" className="text-xs text-red-600 mt-1">
                  {errors.city}
                </p>
              )}
            </div>
          </div>
        )}

        {/* STEP 2: Registration Category */}
        {step === 2 && (
          <div className="space-y-3">
            <p className="text-xs sm:text-sm text-slate-600">
              Choose the Solid Waste Management registration category that best matches your
              establishment or processing unit.
            </p>
            <div
              role="radiogroup"
              aria-label="Registration Category"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
            >
              {settings.registrationCategories.map((cat) => {
                const selected = form.registrationCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setField('registrationCategory', cat)}
                    className={`text-left p-4 rounded-xl border transition-colors flex items-start justify-between gap-2 min-h-[56px] ${
                      selected
                        ? 'bg-emerald-50 border-emerald-600 text-[#0B1F3A] font-semibold'
                        : 'bg-[#F7FAF9] border-[#0B1F3A]/10 text-slate-700 hover:border-emerald-600/40'
                    }`}
                  >
                    <span className="text-sm leading-snug">{cat}</span>
                    <span
                      className={`w-4 h-4 rounded-full border shrink-0 mt-0.5 flex items-center justify-center ${
                        selected ? 'border-emerald-600 bg-emerald-600' : 'border-slate-400'
                      }`}
                    >
                      {selected && <Check className="w-2.5 h-2.5 text-white" />}
                    </span>
                  </button>
                );
              })}
            </div>
            {errors.registrationCategory && (
              <p role="alert" className="text-xs font-medium text-red-600">
                {errors.registrationCategory}
              </p>
            )}
          </div>
        )}

        {/* STEP 3: Business Information (Driven by Admin Settings) */}
        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {enabledFieldsMap.get('gstNumber')?.enabled && (
              <div>
                <label
                  htmlFor="reg-gst"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('gstNumber')?.label}
                  {enabledFieldsMap.get('gstNumber')?.required ? ' *' : ' (Optional)'}
                </label>
                <input
                  id="reg-gst"
                  type="text"
                  maxLength={15}
                  value={form.gstNumber}
                  onChange={(e) => setField('gstNumber', e.target.value.toUpperCase())}
                  placeholder={enabledFieldsMap.get('gstNumber')?.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none font-mono-tabular uppercase"
                />
                {errors.gstNumber && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.gstNumber}
                  </p>
                )}
              </div>
            )}

            {enabledFieldsMap.get('panNumber')?.enabled && (
              <div>
                <label
                  htmlFor="reg-pan"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('panNumber')?.label}
                  {enabledFieldsMap.get('panNumber')?.required ? ' *' : ' (Optional)'}
                </label>
                <input
                  id="reg-pan"
                  type="text"
                  maxLength={10}
                  value={form.panNumber}
                  onChange={(e) => setField('panNumber', e.target.value.toUpperCase())}
                  placeholder={enabledFieldsMap.get('panNumber')?.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none font-mono-tabular uppercase"
                />
                {errors.panNumber && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.panNumber}
                  </p>
                )}
              </div>
            )}

            {enabledFieldsMap.get('facilityName')?.enabled && (
              <div>
                <label
                  htmlFor="reg-facility"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('facilityName')?.label}
                  {enabledFieldsMap.get('facilityName')?.required ? ' *' : ' (If applicable)'}
                </label>
                <input
                  id="reg-facility"
                  type="text"
                  value={form.facilityName}
                  onChange={(e) => setField('facilityName', e.target.value)}
                  placeholder={enabledFieldsMap.get('facilityName')?.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
                {errors.facilityName && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.facilityName}
                  </p>
                )}
              </div>
            )}

            {enabledFieldsMap.get('dailyWasteGeneration')?.enabled && (
              <div>
                <label
                  htmlFor="reg-daily-waste"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('dailyWasteGeneration')?.label}
                  {enabledFieldsMap.get('dailyWasteGeneration')?.required
                    ? ' *'
                    : ' (If applicable)'}
                </label>
                <input
                  id="reg-daily-waste"
                  type="text"
                  value={form.dailyWasteGeneration}
                  onChange={(e) => setField('dailyWasteGeneration', e.target.value)}
                  placeholder={enabledFieldsMap.get('dailyWasteGeneration')?.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
                {errors.dailyWasteGeneration && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.dailyWasteGeneration}
                  </p>
                )}
              </div>
            )}

            {enabledFieldsMap.get('processingCapacity')?.enabled && (
              <div>
                <label
                  htmlFor="reg-capacity"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('processingCapacity')?.label}
                  {enabledFieldsMap.get('processingCapacity')?.required
                    ? ' *'
                    : ' (If applicable)'}
                </label>
                <input
                  id="reg-capacity"
                  type="text"
                  value={form.processingCapacity}
                  onChange={(e) => setField('processingCapacity', e.target.value)}
                  placeholder={enabledFieldsMap.get('processingCapacity')?.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
                {errors.processingCapacity && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.processingCapacity}
                  </p>
                )}
              </div>
            )}

            {enabledFieldsMap.get('existingRegistrationStatus')?.enabled && (
              <div>
                <label
                  htmlFor="reg-status"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('existingRegistrationStatus')?.label}
                  {enabledFieldsMap.get('existingRegistrationStatus')?.required ? ' *' : ''}
                </label>
                <select
                  id="reg-status"
                  value={form.existingRegistrationStatus}
                  onChange={(e) => setField('existingRegistrationStatus', e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                >
                  {REGISTRATION_STATUS_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
                {errors.existingRegistrationStatus && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.existingRegistrationStatus}
                  </p>
                )}
              </div>
            )}

            {enabledFieldsMap.get('additionalRequirements')?.enabled && (
              <div className="sm:col-span-2">
                <label
                  htmlFor="reg-notes"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  {enabledFieldsMap.get('additionalRequirements')?.label}
                  {enabledFieldsMap.get('additionalRequirements')?.required ? ' *' : ''}
                </label>
                <textarea
                  id="reg-notes"
                  rows={3}
                  value={form.additionalRequirements}
                  onChange={(e) => setField('additionalRequirements', e.target.value)}
                  placeholder={enabledFieldsMap.get('additionalRequirements')?.placeholder}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
                {errors.additionalRequirements && (
                  <p role="alert" className="text-xs text-red-600 mt-1">
                    {errors.additionalRequirements}
                  </p>
                )}
              </div>
            )}
          </div>
        )}

        {/* STEP 4: Confirmation & WhatsApp-Only Submission */}
        {step === 4 && (
          <div className="space-y-5">
            <div className="rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/10 p-4 sm:p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#0B1F3A]/8 pb-3">
                <h4 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Review Your SWM Registration Enquiry
                </h4>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="py-1 text-emerald-700 hover:underline font-semibold"
                  >
                    Edit Step 1
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="py-1 text-emerald-700 hover:underline font-semibold"
                  >
                    Edit Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="py-1 text-emerald-700 hover:underline font-semibold"
                  >
                    Edit Business Info
                  </button>
                </div>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs sm:text-sm">
                <div>
                  <dt className="text-slate-500 text-xs">Applicant / Company Name</dt>
                  <dd className="font-semibold text-[#0B1F3A]">{form.companyName}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Contact Person</dt>
                  <dd className="font-semibold text-[#0B1F3A]">{form.contactPerson}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Business Type</dt>
                  <dd className="font-medium text-[#0B1F3A]">{form.businessType}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Mobile Number</dt>
                  <dd className="font-mono-tabular font-semibold text-[#0B1F3A]">
                    {validateMobileNumber(form.mobileNumber).normalized || form.mobileNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Email Address</dt>
                  <dd className="font-medium text-[#0B1F3A] break-all">{form.email}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Location</dt>
                  <dd className="font-medium text-[#0B1F3A]">
                    {form.city}, {form.district}, {form.state}
                  </dd>
                </div>
                <div className="sm:col-span-2 pt-2 border-t border-[#0B1F3A]/8">
                  <dt className="text-slate-500 text-xs">Registration Category</dt>
                  <dd className="font-display font-bold text-emerald-700 text-base">
                    {form.registrationCategory}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">GST Number</dt>
                  <dd className="font-mono-tabular text-[#0B1F3A]">{form.gstNumber || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">PAN Number</dt>
                  <dd className="font-mono-tabular text-[#0B1F3A]">{form.panNumber || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Facility Name</dt>
                  <dd className="text-[#0B1F3A]">{form.facilityName || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Daily Waste Generation</dt>
                  <dd className="text-[#0B1F3A]">{form.dailyWasteGeneration || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Processing Capacity</dt>
                  <dd className="text-[#0B1F3A]">{form.processingCapacity || 'N/A'}</dd>
                </div>
                <div>
                  <dt className="text-slate-500 text-xs">Existing Registration Status</dt>
                  <dd className="text-[#0B1F3A]">{form.existingRegistrationStatus || 'N/A'}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-slate-500 text-xs">Additional Requirements</dt>
                  <dd className="text-[#0B1F3A] whitespace-pre-wrap">
                    {form.additionalRequirements || 'N/A'}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Mandatory Privacy Consent Checkbox */}
            <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-600/20 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => {
                    setConsentChecked(e.target.checked);
                    if (errors.consent) {
                      setErrors((prev) => {
                        const next = { ...prev };
                        delete next.consent;
                        return next;
                      });
                    }
                  }}
                  className="mt-1 w-4 h-4 accent-emerald-600 rounded shrink-0"
                />
                <span className="text-xs sm:text-sm font-medium text-[#0B1F3A] leading-relaxed">
                  {WHATSAPP_CONSENT_LABEL}
                </span>
              </label>
              {errors.consent && (
                <p role="alert" className="text-xs font-semibold text-red-600 pl-7">
                  {errors.consent}
                </p>
              )}
              <p className="text-[11px] text-slate-600 pl-7">
                WhatsApp-only submission: Clicking Submit Enquiry opens WhatsApp directly to{' '}
                <span className="font-mono-tabular font-semibold">{settings.businessPhone}</span>.
                Press <strong>Send</strong> inside WhatsApp to share your enquiry.
              </p>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="pt-3 border-t border-[#0B1F3A]/8 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 min-h-[44px] text-sm font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>Previous Step</span>
            </button>
          ) : (
            <span className="text-xs text-slate-500 text-center sm:text-left">* Mandatory fields</span>
          )}

          {step < 4 ? (
            <button
              type="button"
              onClick={handleNext}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Continue to Step {step + 1}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[46px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors whitespace-nowrap shadow-xs"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>Submit Enquiry</span>
            </button>
          )}
        </div>
      </form>
    </div>
  );
};
