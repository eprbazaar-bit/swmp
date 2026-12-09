import React, { useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Factory,
  MessageCircle,
  RotateCcw,
} from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import { SafeImage } from '../components/SafeImage';
import {
  buildFacilityWhatsAppMessage,
  buildWhatsAppUrl,
  FacilityEnquiryData,
  launchWhatsAppLink,
  validateEmailAddress,
  validateMobileNumber,
  WHATSAPP_CONFIRMATION_MESSAGE,
  WHATSAPP_CONSENT_LABEL,
} from '../utils/whatsapp';

interface WasteFacilitiesPageProps {
  onOpenAssistModal: () => void;
}

interface FacilityFormConfig {
  id: string;
  shortLabel: string;
  fullTitle: string;
  summary: string;
  capacityPlaceholder: string;
  wasteCategories: string[];
  deliverables: string[];
  image: string;
  imageAlt: string;
}

const FACILITY_CONFIGS: FacilityFormConfig[] = [
  {
    id: 'mrf',
    shortLabel: 'MRF',
    fullTitle: 'Material Recovery Facility (MRF)',
    summary:
      'Registration assistance, sorting bay capacity documentation, and downstream recycler traceability via ScrapLine.in for manual, semi-automated, and optical MRFs.',
    capacityPlaceholder: 'e.g., 15 TPD Dry Waste',
    wasteCategories: [
      'Segregated Dry Recyclables (Paper, Plastic, Metal, Glass)',
      'Mixed Municipal Dry Waste',
      'Multi-Layer Packaging (MLP) & Commercial Dry Streams',
      'Industrial & Institutional Packaging Waste',
    ],
    deliverables: [
      'Machinery, baler, and sorting capacity sheet preparation',
      'State consent (CTO/CTE) and site documentation review',
      'ScrapLine.in recycler dispatch & mass-balance logbooks',
    ],
    image: SITE_CONFIG.images.mrfFacility,
    imageAlt: 'Modern Material Recovery Facility interior with automated sorting belts',
  },
  {
    id: 'rdf',
    shortLabel: 'RDF',
    fullTitle: 'RDF Facility',
    summary:
      'Technical documentation, calorific value testing templates, and cement kiln co-processing dispatch records for Refuse Derived Fuel processing facilities.',
    capacityPlaceholder: 'e.g., 40 TPD RDF Output',
    wasteCategories: [
      'High-Calorific Non-Recyclable Combustible Fractions',
      'Shredded Dry Rejects from MRF Operations',
      'Commercial & Municipal Combustible Waste',
      'Multi-Stream Pre-Processed Co-Processing Feedstock',
    ],
    deliverables: [
      'RDF moisture & GCV test record organization',
      'Cement plant / industrial boiler off-taker MoU alignment',
      'Annual mass-balance & registration documentation pack',
    ],
    image: SITE_CONFIG.images.mrfFacility,
    imageAlt: 'Refuse Derived Fuel processing and sorting industrial bay',
  },
  {
    id: 'composting',
    shortLabel: 'Composting',
    fullTitle: 'Composting Facility',
    summary:
      'SWM registration preparation and batch quality logbook structuring for windrow, aerated static pile, vermicomposting, and Organic Waste Converter (OWC) units.',
    capacityPlaceholder: 'e.g., 10 TPD Wet Organic Waste',
    wasteCategories: [
      'Segregated Biodegradable Kitchen & Food Waste',
      'Garden, Horticulture & Market Organic Waste',
      'Bulk Waste Generator Wet Waste Streams',
      'Municipal Organic Solid Waste',
    ],
    deliverables: [
      'Feedstock intake and curing batch logbook templates',
      'Compost quality compliance and FCO alignment checklist',
      'Facility registration dossier & annual return support',
    ],
    image: SITE_CONFIG.images.compostingBiogas,
    imageAlt: 'Enclosed aerobic composting hall and clean organic processing infrastructure',
  },
  {
    id: 'biogas-cbg',
    shortLabel: 'Biogas / CBG',
    fullTitle: 'Biogas / CBG Facility',
    summary:
      'Compliance workflows and feedstock traceability documentation for anaerobic biomethanation and Compressed Bio-Gas (CBG) plants.',
    capacityPlaceholder: 'e.g., 25 TPD Organic / 1.5 TPD CBG',
    wasteCategories: [
      'Segregated Organic Food & Mandi Waste',
      'Agro-Residue & Biodegradable Solid Waste',
      'Combined BWG Biodegradable Feedstock',
      'Municipal Organic Fraction for Biomethanation',
    ],
    deliverables: [
      'Digester capacity & gas upgrading technical sheet',
      'Feedstock supply MoU and FOM/LFOM slurry record pack',
      'SWM registration onboarding and annual return readiness',
    ],
    image: SITE_CONFIG.images.compostingBiogas,
    imageAlt: 'Modern Compressed Biogas geodesic digester domes and environmental plant',
  },
  {
    id: 'wte',
    shortLabel: 'Waste-to-Energy',
    fullTitle: 'Waste-to-Energy Facility',
    summary:
      'Comprehensive SWM compliance documentation, ash management record alignment, and operational return preparation for thermal Waste-to-Energy power plants.',
    capacityPlaceholder: 'e.g., 300 TPD / 5 MW',
    wasteCategories: [
      'Processed RDF / High-Calorific Municipal Waste',
      'Non-Recyclable Residual Solid Waste',
      'Combined Urban Waste-to-Energy Feedstock',
      'Industrial Non-Hazardous Combustible Solid Waste',
    ],
    deliverables: [
      'Feedstock tonnage & power output reconciliation sheets',
      'Bottom-ash and fly-ash utilization logbook alignment',
      'SWM registration & annual environmental reporting pack',
    ],
    image: SITE_CONFIG.images.mrfFacility,
    imageAlt: 'Clean industrial solid waste processing and thermal energy recovery facility',
  },
  {
    id: 'integrated-swm',
    shortLabel: 'Integrated SWM',
    fullTitle: 'Integrated SWM Facility',
    summary:
      'Unified multi-stream documentation covering segregation, MRF, organic composting/biomethanation, RDF, and sanitary reject disposal at integrated waste parks.',
    capacityPlaceholder: 'e.g., 100 TPD Integrated Plant',
    wasteCategories: [
      'Multi-Stream Municipal Solid Waste (Wet + Dry + Rejects)',
      'Township / Smart City Integrated Solid Waste',
      'Regional Cluster Waste Processing Streams',
      'Commercial & Institutional Combined Solid Waste',
    ],
    deliverables: [
      'Integrated mass-balance across all processing streams',
      'Multi-unit consent, capacity, and ULB concession dossier',
      'Consolidated SWM registration and annual return filing prep',
    ],
    image: SITE_CONFIG.images.scraplineLogistics,
    imageAlt: 'Integrated solid waste processing and resource recovery logistics park',
  },
  {
    id: 'other-facility',
    shortLabel: 'Other Eligible Facilities',
    fullTitle: 'Other Eligible Waste Processing Facilities',
    summary:
      'Custom registration and documentation assistance for specialized dry-waste aggregators, transfer stations, C&D-adjacent recovery centers, and emerging circular processors.',
    capacityPlaceholder: 'e.g., Specify TPD or kg/day capacity',
    wasteCategories: [
      'Dry Waste Transfer / Aggregation Center',
      'Specialized Non-Hazardous Solid Waste Stream',
      'Decentralized Processing & Recovery Unit',
      'Other Eligible Solid Waste Category',
    ],
    deliverables: [
      'Category applicability review and compliance scoping',
      'Tailored technical & operational documentation dossier',
      'WhatsApp-guided onboarding and annual reporting setup',
    ],
    image: SITE_CONFIG.images.scraplineLogistics,
    imageAlt: 'Organized resource recovery and circular solid waste handling center',
  },
];

function createEmptyFacilityForm(cfg: FacilityFormConfig): FacilityEnquiryData {
  return {
    facilityType: cfg.fullTitle,
    facilityName: '',
    contactPerson: '',
    mobileNumber: '',
    email: '',
    facilityCapacity: '',
    wasteCategory: cfg.wasteCategories[0],
    state: '',
    district: '',
    city: '',
    existingStatus: 'Not Yet Registered (New Application)',
    additionalRequirements: '',
  };
}

export const WasteFacilitiesPage: React.FC<WasteFacilitiesPageProps> = ({
  onOpenAssistModal,
}) => {
  const { settings } = useSiteSettings();
  const [activeId, setActiveId] = useState<string>(FACILITY_CONFIGS[0].id);

  // Separate form state per facility tab so each facility has its own independent enquiry form
  const [formsByFacility, setFormsByFacility] = useState<Record<string, FacilityEnquiryData>>(() =>
    Object.fromEntries(FACILITY_CONFIGS.map((c) => [c.id, createEmptyFacilityForm(c)]))
  );
  const [consentByFacility, setConsentByFacility] = useState<Record<string, boolean>>({});
  const [errorsByFacility, setErrorsByFacility] = useState<
    Record<string, Record<string, string>>
  >({});
  const [launchedByFacility, setLaunchedByFacility] = useState<Record<string, string | null>>({});

  const activeCfg = FACILITY_CONFIGS.find((c) => c.id === activeId) || FACILITY_CONFIGS[0];
  const currentForm = formsByFacility[activeCfg.id] || createEmptyFacilityForm(activeCfg);
  const currentConsent = Boolean(consentByFacility[activeCfg.id]);
  const currentErrors = errorsByFacility[activeCfg.id] || {};
  const currentLaunchedUrl = launchedByFacility[activeCfg.id] || null;

  const updateField = <K extends keyof FacilityEnquiryData>(
    key: K,
    value: FacilityEnquiryData[K]
  ) => {
    setFormsByFacility((prev) => ({
      ...prev,
      [activeCfg.id]: {
        ...(prev[activeCfg.id] || createEmptyFacilityForm(activeCfg)),
        [key]: value,
      },
    }));

    if (currentErrors[key]) {
      setErrorsByFacility((prev) => {
        const nextErrs = { ...(prev[activeCfg.id] || {}) };
        delete nextErrs[key];
        return { ...prev, [activeCfg.id]: nextErrs };
      });
    }
  };

  const resetActiveForm = () => {
    setFormsByFacility((prev) => ({
      ...prev,
      [activeCfg.id]: createEmptyFacilityForm(activeCfg),
    }));
    setConsentByFacility((prev) => ({ ...prev, [activeCfg.id]: false }));
    setErrorsByFacility((prev) => ({ ...prev, [activeCfg.id]: {} }));
    setLaunchedByFacility((prev) => ({ ...prev, [activeCfg.id]: null }));
  };

  const handleFacilitySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};

    if (!currentForm.facilityName.trim()) {
      errs.facilityName = 'Facility / Company Name is required.';
    }
    if (!currentForm.contactPerson.trim()) {
      errs.contactPerson = 'Contact Person is required.';
    }
    const mobileCheck = validateMobileNumber(currentForm.mobileNumber);
    if (!mobileCheck.valid) {
      errs.mobileNumber = mobileCheck.error || 'Enter a valid 10-digit mobile number.';
    }
    if (!validateEmailAddress(currentForm.email)) {
      errs.email = 'Enter a valid email address.';
    }
    if (!currentForm.facilityCapacity.trim()) {
      errs.facilityCapacity = 'Processing capacity is required.';
    }
    if (!currentForm.wasteCategory.trim()) {
      errs.wasteCategory = 'Waste category is required.';
    }
    if (!currentForm.state.trim()) {
      errs.state = 'State is required.';
    }
    if (!currentForm.district.trim()) {
      errs.district = 'District is required.';
    }
    if (!currentForm.city.trim()) {
      errs.city = 'City is required.';
    }
    if (!currentConsent) {
      errs.consent = 'Please confirm your consent to share enquiry details via WhatsApp.';
    }

    setErrorsByFacility((prev) => ({ ...prev, [activeCfg.id]: errs }));
    if (Object.keys(errs).length > 0) return;

    const msg = buildFacilityWhatsAppMessage(
      {
        ...currentForm,
        facilityType: activeCfg.fullTitle,
        mobileNumber: mobileCheck.normalized,
      },
      settings.companyName
    );
    const url = buildWhatsAppUrl(settings.whatsappDestination, msg);

    launchWhatsAppLink(url);
    setLaunchedByFacility((prev) => ({ ...prev, [activeCfg.id]: url }));
  };

  return (
    <div className="bg-[#F7FAF9]">
      <section className="bg-[#061326] text-white py-14 lg:py-18 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="text-xs font-semibold text-emerald-300">
            Waste Processing Facility Module · MRF · RDF · Composting · Biogas/CBG · WtE · Integrated SWM
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            Waste Processing Facility Enquiry &amp; Registration Assistance
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            Select your specific waste processing facility below to submit capacity, waste
            category, location, and contact details directly to EPR Bazaar via WhatsApp.
          </p>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
            <a
              href="#facility-enquiry-hub"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors sm:whitespace-nowrap text-center"
            >
              <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Select Facility &amp; Enquire on WhatsApp</span>
            </a>
            <a
              href={SITE_CONFIG.officialRegistrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Register on Official Portal</span>
              <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>

      <section id="facility-enquiry-hub" className="py-10 sm:py-14 lg:py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8 sm:space-y-10">
          {/* Facility Selector Tabs (All 7 Required Facility Forms — Horizontal Swipe on Mobile) */}
          <div
            role="tablist"
            aria-label="Select waste processing facility enquiry form"
            className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2 p-2 rounded-2xl bg-white border border-[#0B1F3A]/10 shadow-xs"
          >
            {FACILITY_CONFIGS.map((cfg) => {
              const selected = cfg.id === activeCfg.id;
              return (
                <button
                  key={cfg.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setActiveId(cfg.id)}
                  className={`px-4 min-h-[44px] text-xs sm:text-sm font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 ${
                    selected
                      ? 'bg-[#0B1F3A] text-white'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-[#0B1F3A]'
                  }`}
                >
                  {cfg.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Dedicated Active Facility Overview + Separate WhatsApp Enquiry Form */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left: Facility Technical Overview */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-[#0B1F3A]/10 overflow-hidden">
              <div className="h-52 w-full bg-[#0B1F3A]">
                <SafeImage
                  src={activeCfg.image}
                  alt={activeCfg.imageAlt}
                  fallbackTitle={activeCfg.fullTitle}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                  <Factory className="w-4 h-4" aria-hidden="true" />
                  <span>Dedicated Facility Workflow</span>
                </div>
                <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
                  {activeCfg.fullTitle}
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">{activeCfg.summary}</p>
                <div className="space-y-2 pt-1">
                  <h3 className="font-display text-xs font-bold text-[#0B1F3A]">
                    Key Registration &amp; Compliance Deliverables
                  </h3>
                  <ul className="space-y-2">
                    {activeCfg.deliverables.map((d) => (
                      <li key={d} className="flex items-start gap-2 text-xs sm:text-sm text-slate-700">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{d}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={onOpenAssistModal}
                  className="w-full mt-2 py-2.5 px-4 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  Need Multi-Step 4-Stage Form Instead?
                </button>
              </div>
            </div>

            {/* Right: Dedicated Facility WhatsApp-Only Enquiry Form */}
            <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-[#0B1F3A]/8 pb-4">
                <div>
                  <p className="text-xs font-semibold text-emerald-700">
                    WhatsApp-Only Facility Enquiry
                  </p>
                  <h3 className="font-display text-xl font-bold text-[#0B1F3A] mt-0.5">
                    {activeCfg.fullTitle} — Enquiry Form
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={resetActiveForm}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0B1F3A]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
              </div>

              {currentLaunchedUrl ? (
                <div className="p-6 rounded-xl bg-emerald-50 border border-emerald-600/30 text-center space-y-4">
                  <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                  <p className="font-display text-lg font-bold text-[#0B1F3A]">
                    {WHATSAPP_CONFIRMATION_MESSAGE}
                  </p>
                  <p className="text-xs sm:text-sm text-slate-600 max-w-md mx-auto">
                    Your <strong>{activeCfg.shortLabel}</strong> facility details are formatted in
                    WhatsApp. Please press <strong>SEND</strong> inside WhatsApp to complete your
                    submission.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <a
                      href={currentLaunchedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Open WhatsApp Again</span>
                    </a>
                    <button
                      type="button"
                      onClick={resetActiveForm}
                      className="px-5 py-2.5 text-sm font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 rounded-lg hover:bg-white"
                    >
                      Reset &amp; New Facility Enquiry
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleFacilitySubmit} noValidate className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor={`fac-name-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Facility / Operator Company Name *
                      </label>
                      <input
                        id={`fac-name-${activeCfg.id}`}
                        type="text"
                        value={currentForm.facilityName}
                        onChange={(e) => updateField('facilityName', e.target.value)}
                        placeholder={`e.g., EcoCycle ${activeCfg.shortLabel} Unit`}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {currentErrors.facilityName && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {currentErrors.facilityName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`fac-capacity-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Facility Processing Capacity *
                      </label>
                      <input
                        id={`fac-capacity-${activeCfg.id}`}
                        type="text"
                        value={currentForm.facilityCapacity}
                        onChange={(e) => updateField('facilityCapacity', e.target.value)}
                        placeholder={activeCfg.capacityPlaceholder}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {currentErrors.facilityCapacity && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {currentErrors.facilityCapacity}
                        </p>
                      )}
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`fac-waste-cat-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Waste Category / Feedstock Stream *
                      </label>
                      <select
                        id={`fac-waste-cat-${activeCfg.id}`}
                        value={currentForm.wasteCategory}
                        onChange={(e) => updateField('wasteCategory', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                      >
                        {activeCfg.wasteCategories.map((wc) => (
                          <option key={wc} value={wc}>
                            {wc}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor={`fac-person-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Contact Person *
                      </label>
                      <input
                        id={`fac-person-${activeCfg.id}`}
                        type="text"
                        value={currentForm.contactPerson}
                        onChange={(e) => updateField('contactPerson', e.target.value)}
                        placeholder="Full name"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {currentErrors.contactPerson && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {currentErrors.contactPerson}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`fac-mobile-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Mobile Number *
                      </label>
                      <input
                        id={`fac-mobile-${activeCfg.id}`}
                        type="tel"
                        inputMode="tel"
                        value={currentForm.mobileNumber}
                        onChange={(e) => updateField('mobileNumber', e.target.value)}
                        placeholder="+91 9876543210"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:border-emerald-600 focus:outline-none"
                      />
                      {currentErrors.mobileNumber && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {currentErrors.mobileNumber}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`fac-email-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Email Address *
                      </label>
                      <input
                        id={`fac-email-${activeCfg.id}`}
                        type="email"
                        value={currentForm.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="operations@facility.com"
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                      {currentErrors.email && (
                        <p role="alert" className="text-xs text-red-600 mt-1">
                          {currentErrors.email}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor={`fac-status-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Existing Registration Status
                      </label>
                      <select
                        id={`fac-status-${activeCfg.id}`}
                        value={currentForm.existingStatus}
                        onChange={(e) => updateField('existingStatus', e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                      >
                        <option>Not Yet Registered (New Application)</option>
                        <option>Under Construction / Commissioning</option>
                        <option>Operational – Needs SWM Registration</option>
                        <option>Registered – Annual Return / Compliance Support</option>
                      </select>
                    </div>

                    <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor={`fac-state-${activeCfg.id}`}
                          className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                        >
                          State *
                        </label>
                        <input
                          id={`fac-state-${activeCfg.id}`}
                          type="text"
                          value={currentForm.state}
                          onChange={(e) => updateField('state', e.target.value)}
                          placeholder="State"
                          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                        />
                        {currentErrors.state && (
                          <p role="alert" className="text-xs text-red-600 mt-1">
                            {currentErrors.state}
                          </p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor={`fac-district-${activeCfg.id}`}
                          className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                        >
                          District *
                        </label>
                        <input
                          id={`fac-district-${activeCfg.id}`}
                          type="text"
                          value={currentForm.district}
                          onChange={(e) => updateField('district', e.target.value)}
                          placeholder="District"
                          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                        />
                        {currentErrors.district && (
                          <p role="alert" className="text-xs text-red-600 mt-1">
                            {currentErrors.district}
                          </p>
                        )}
                      </div>
                      <div>
                        <label
                          htmlFor={`fac-city-${activeCfg.id}`}
                          className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                        >
                          City *
                        </label>
                        <input
                          id={`fac-city-${activeCfg.id}`}
                          type="text"
                          value={currentForm.city}
                          onChange={(e) => updateField('city', e.target.value)}
                          placeholder="City"
                          className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                        />
                        {currentErrors.city && (
                          <p role="alert" className="text-xs text-red-600 mt-1">
                            {currentErrors.city}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="sm:col-span-2">
                      <label
                        htmlFor={`fac-notes-${activeCfg.id}`}
                        className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                      >
                        Additional Requirements (Optional)
                      </label>
                      <textarea
                        id={`fac-notes-${activeCfg.id}`}
                        rows={2}
                        value={currentForm.additionalRequirements}
                        onChange={(e) => updateField('additionalRequirements', e.target.value)}
                        placeholder="Mention CTO status, ScrapLine.in material channel requirements, or annual return support..."
                        className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* Mandatory Consent */}
                  <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-600/20 space-y-1.5">
                    <label className="flex items-start gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={currentConsent}
                        onChange={(e) => {
                          setConsentByFacility((prev) => ({
                            ...prev,
                            [activeCfg.id]: e.target.checked,
                          }));
                          if (currentErrors.consent) {
                            setErrorsByFacility((prev) => {
                              const nextErrs = { ...(prev[activeCfg.id] || {}) };
                              delete nextErrs.consent;
                              return { ...prev, [activeCfg.id]: nextErrs };
                            });
                          }
                        }}
                        className="mt-1 w-4 h-4 accent-emerald-600 shrink-0"
                      />
                      <span className="text-xs sm:text-sm font-medium text-[#0B1F3A]">
                        {WHATSAPP_CONSENT_LABEL}
                      </span>
                    </label>
                    {currentErrors.consent && (
                      <p role="alert" className="text-xs font-semibold text-red-600 pl-7">
                        {currentErrors.consent}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <span className="text-xs text-slate-500 text-center sm:text-left">
                      WhatsApp-only submission — press Send in WhatsApp to confirm.
                    </span>
                    <button
                      type="submit"
                      className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 min-h-[46px] text-sm font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg transition-colors sm:whitespace-nowrap text-center"
                    >
                      <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>Submit {activeCfg.shortLabel} Enquiry via WhatsApp</span>
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
