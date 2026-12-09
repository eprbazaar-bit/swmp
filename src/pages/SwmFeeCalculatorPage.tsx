import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Building2,
  Calculator,
  CheckCircle2,
  Download,
  ExternalLink,
  Factory,
  FileText,
  Headphones,
  Info,
  MessageCircle,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { useSiteSettings } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import {
  BWG_SUBCATEGORIES,
  BwgSubcategory,
  FeeEntityGroup,
  PROCESSING_FACILITY_TYPES,
  ProcessingFacilityType,
  ServiceFeeSettingRecord,
} from '../types/phase4';
import {
  CPCB_FEE_CALCULATOR_DISCLAIMER,
  CPCB_FEE_GUIDELINE_SOURCE,
  buildFeeCalculatorWhatsAppMessage,
  calculateSwmPortalFee,
  formatInrExact,
} from '../utils/swmFeeCalculator';
import { exportFeeEstimatePdf } from '../utils/phase4Exports';
import { buildWhatsAppUrl } from '../utils/whatsapp';
import {
  createServiceQuotationRequest,
  saveFeeCalculatorRecord,
  subscribeServiceFeeSettings,
} from '../services/phase4Service';

interface SwmFeeCalculatorPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenAssistModal: () => void;
}

export const SwmFeeCalculatorPage: React.FC<SwmFeeCalculatorPageProps> = ({
  onNavigate,
  onOpenAssistModal,
}) => {
  const { settings } = useSiteSettings();
  const { firebaseUser, profile } = useAuth();

  const [entityGroup, setEntityGroup] = useState<FeeEntityGroup>('BWG');
  const [bwgSubcategory, setBwgSubcategory] = useState<BwgSubcategory>('Commercial User');
  const [processingFacilityType, setProcessingFacilityType] = useState<ProcessingFacilityType>(
    'Material Recovery Facility (MRF)'
  );
  const [quantityInput, setQuantityInput] = useState<string>('600');
  const [serviceFeeSettings, setServiceFeeSettings] = useState<ServiceFeeSettingRecord[]>([]);

  const [savedNotice, setSavedNotice] = useState('');
  const [quoteNotice, setQuoteNotice] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyAction, setBusyAction] = useState<'save' | 'quote' | null>(null);

  useEffect(() => {
    const unsub = subscribeServiceFeeSettings(setServiceFeeSettings, (err) => {
      console.warn('Could not load EPR Bazaar service fee settings:', err.message);
    });
    return () => unsub();
  }, []);

  const handleGroupSwitch = (next: FeeEntityGroup) => {
    setEntityGroup(next);
    setSavedNotice('');
    setQuoteNotice('');
    setActionError('');
    if (next === 'BWG') setQuantityInput('600');
    else if (next === 'PROCESSING_FACILITY') setQuantityInput('25');
    else setQuantityInput('250');
  };

  const parsedQuantity = useMemo(() => {
    const trimmed = quantityInput.trim();
    if (!trimmed) return NaN;
    return Number(trimmed);
  }, [quantityInput]);

  const result = useMemo(
    () =>
      calculateSwmPortalFee({
        entityGroup,
        bwgSubcategory,
        processingFacilityType,
        quantity: parsedQuantity,
      }),
    [entityGroup, bwgSubcategory, processingFacilityType, parsedQuantity]
  );

  const matchedServiceSetting = useMemo(() => {
    return (
      serviceFeeSettings.find(
        (s) => s.active && s.serviceName === result.mappedServiceType
      ) || null
    );
  }, [serviceFeeSettings, result.mappedServiceType]);

  const waHref = useMemo(() => {
    const text = buildFeeCalculatorWhatsAppMessage(
      result,
      profile?.displayName || firebaseUser?.displayName || undefined
    );
    return buildWhatsAppUrl(settings.whatsappDestination, text);
  }, [result, profile, firebaseUser, settings.whatsappDestination]);

  const handleDownloadPdf = () => {
    exportFeeEstimatePdf({
      result,
      eprServiceSetting: matchedServiceSetting,
      applicantName: profile?.displayName || firebaseUser?.displayName || undefined,
    });
  };

  const handleSaveToDashboard = async () => {
    if (!firebaseUser) {
      onNavigate('/login');
      return;
    }
    setActionError('');
    setSavedNotice('');
    setBusyAction('save');
    try {
      const id = await saveFeeCalculatorRecord(result, {
        uid: firebaseUser.uid,
        customerId: profile?.customerId || '',
        companyName: profile?.displayName || firebaseUser.email || '',
      });
      setSavedNotice(`Saved to your Customer Dashboard (${id}).`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to save calculation right now.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleRequestAssistanceQuote = async () => {
    if (!firebaseUser) {
      onOpenAssistModal();
      return;
    }
    setActionError('');
    setQuoteNotice('');
    setBusyAction('quote');
    try {
      const qtnId = await createServiceQuotationRequest(
        {
          customerId: profile?.customerId || '',
          customerUid: firebaseUser.uid,
          companyName: profile?.displayName || firebaseUser.email || 'Customer Account',
          contactEmail: firebaseUser.email || '',
          serviceName: result.mappedServiceType,
          calculatorSummary: `${result.entityCategoryLabel} | ${result.inputValue} ${result.inputUnit} (${result.slabLabel})`,
          estimatedPortalFeeInr: result.manualVerificationRequired ? 0 : result.totalPortalFeeInr,
          notes: 'Requested directly from SWM Registration Fee Calculator.',
        },
        {
          uid: firebaseUser.uid,
          displayName: profile?.displayName || firebaseUser.displayName || 'Customer',
          role: profile?.role || 'CUSTOMER',
        }
      );
      setQuoteNotice(
        `Assistance quotation request ${qtnId} submitted. Track it in your Customer Dashboard or message us on WhatsApp.`
      );
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to submit assistance quotation request.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const hasFixedEprPrice =
    matchedServiceSetting &&
    matchedServiceSetting.active &&
    !matchedServiceSetting.customQuotationRequired &&
    typeof matchedServiceSetting.fixedServiceChargeInr === 'number' &&
    matchedServiceSetting.fixedServiceChargeInr > 0;

  return (
    <div className="bg-[#F7FAF9] pb-16">
      {/* Hero Banner */}
      <section className="bg-[#061326] text-white py-14 lg:py-16 bg-eco-grid-dark">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-300">
            <Calculator className="w-4 h-4" aria-hidden="true" />
            <span>SWM Rules, 2026 · {CPCB_FEE_GUIDELINE_SOURCE}</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight max-w-3xl">
            SWM Registration Fee Calculator
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
            Estimate indicative CPCB Centralized Online Portal registration fees, annual processing
            fees (25%), and amendment fees for Bulk Waste Generators (BWG), Solid Waste Processing
            Facilities, and Sanitary Landfills. Government portal fees are strictly separated from
            independent EPR Bazaar professional service charges.
          </p>
        </div>
      </section>

      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        {/* Category Selector Tabs */}
        <div className="bg-white rounded-2xl border border-[#0B1F3A]/12 shadow-sm p-2 grid grid-cols-1 sm:grid-cols-3 gap-2">
          {[
            {
              id: 'BWG' as FeeEntityGroup,
              title: 'A. Bulk Waste Generator (BWG)',
              sub: 'Residential, Institutional & Commercial (kg/day)',
              icon: Building2,
            },
            {
              id: 'PROCESSING_FACILITY' as FeeEntityGroup,
              title: 'B. Solid Waste Processing Facility',
              sub: 'Composting, MRF, RDF, WtE, CBWTF & Units (TPD)',
              icon: Factory,
            },
            {
              id: 'SANITARY_LANDFILL' as FeeEntityGroup,
              title: 'C. Sanitary Landfill (SLF)',
              sub: 'Engineered landfill capacity slabs (TPD)',
              icon: Trash2,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = entityGroup === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleGroupSwitch(tab.id)}
                className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3 ${
                  active
                    ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-xs'
                    : 'bg-slate-50/70 text-[#0B1F3A] border-transparent hover:bg-slate-100'
                }`}
              >
                <Icon
                  className={`w-5 h-5 shrink-0 mt-0.5 ${
                    active ? 'text-emerald-400' : 'text-emerald-600'
                  }`}
                />
                <div className="min-w-0">
                  <p className="font-display text-sm font-bold leading-snug">{tab.title}</p>
                  <p className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {tab.sub}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Main 2-Column Calculator + Results Layout */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Inputs & Official Reference Slab Tables */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                1. Enter Obligated Entity Details
              </h2>

              {entityGroup === 'BWG' && (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#0B1F3A] mb-2">
                      Select BWG Category *
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {BWG_SUBCATEGORIES.map((sub) => (
                        <button
                          key={sub}
                          type="button"
                          onClick={() => setBwgSubcategory(sub)}
                          className={`px-3 py-2.5 min-h-[44px] text-xs font-semibold rounded-xl border transition-colors ${
                            bwgSubcategory === sub
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-[#0B1F3A] border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {sub}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="bwg-qty"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Daily Solid Waste Generation (kg/day) *
                    </label>
                    <input
                      id="bwg-qty"
                      type="number"
                      min="0"
                      step="any"
                      value={quantityInput}
                      onChange={(e) => setQuantityInput(e.target.value)}
                      placeholder="e.g., 600"
                      className="w-full px-3.5 py-3 text-sm font-mono-tabular rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Enter average daily solid waste generation in kilograms per day (kg/day).
                    </p>
                  </div>
                </div>
              )}

              {entityGroup === 'PROCESSING_FACILITY' && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="facility-type"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Select Processing Facility / Eligible Unit Type *
                    </label>
                    <select
                      id="facility-type"
                      value={processingFacilityType}
                      onChange={(e) =>
                        setProcessingFacilityType(e.target.value as ProcessingFacilityType)
                      }
                      className="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-emerald-600"
                    >
                      {PROCESSING_FACILITY_TYPES.map((ft) => (
                        <option key={ft} value={ft}>
                          {ft}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="facility-tpd"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Installed Processing Capacity (TPD — Tonnes Per Day) *
                    </label>
                    <input
                      id="facility-tpd"
                      type="number"
                      min="0"
                      step="any"
                      value={quantityInput}
                      onChange={(e) => setQuantityInput(e.target.value)}
                      placeholder="e.g., 25"
                      className="w-full px-3.5 py-3 text-sm font-mono-tabular rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Slabs: Below 5 TPD · 5–50 TPD · 51–200 TPD · Above 200 TPD.
                    </p>
                  </div>
                </div>
              )}

              {entityGroup === 'SANITARY_LANDFILL' && (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="slf-tpd"
                      className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                    >
                      Sanitary Landfill Installed Capacity (TPD — Tonnes Per Day) *
                    </label>
                    <input
                      id="slf-tpd"
                      type="number"
                      min="0"
                      step="any"
                      value={quantityInput}
                      onChange={(e) => setQuantityInput(e.target.value)}
                      placeholder="e.g., 250"
                      className="w-full px-3.5 py-3 text-sm font-mono-tabular rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Slabs: Below 100 TPD · 100–500 TPD · 501–1,500 TPD · Above 1,500 TPD.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* CPCB Reference Slab Table */}
            <div className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                  CPCB Fee Schedule Reference (September 2026)
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('/regulatory-library')}
                  className="text-[11px] font-semibold text-emerald-700 hover:underline"
                >
                  View in Library →
                </button>
              </div>

              {entityGroup === 'BWG' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="p-2.5">Daily Waste</th>
                        <th className="p-2.5 text-right">Residential</th>
                        <th className="p-2.5 text-right">Institutional</th>
                        <th className="p-2.5 text-right">Commercial</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular">
                      <tr>
                        <td className="p-2.5 font-sans font-medium">Below 500 kg/day</td>
                        <td className="p-2.5 text-right">₹1,000</td>
                        <td className="p-2.5 text-right">₹1,500</td>
                        <td className="p-2.5 text-right">₹2,000</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">500 – 2,000 kg/day</td>
                        <td className="p-2.5 text-right">₹2,500</td>
                        <td className="p-2.5 text-right">₹3,750</td>
                        <td className="p-2.5 text-right">₹5,000</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">Above 2,000 kg/day</td>
                        <td className="p-2.5 text-right">₹5,000</td>
                        <td className="p-2.5 text-right">₹7,500</td>
                        <td className="p-2.5 text-right">₹10,000</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {entityGroup === 'PROCESSING_FACILITY' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="p-2.5">Installed Capacity</th>
                        <th className="p-2.5 text-right">Registration Fee</th>
                        <th className="p-2.5 text-right">Annual Processing (25%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular">
                      <tr>
                        <td className="p-2.5 font-sans font-medium">Below 5 TPD</td>
                        <td className="p-2.5 text-right">₹1,500</td>
                        <td className="p-2.5 text-right">₹375</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">5 – 50 TPD</td>
                        <td className="p-2.5 text-right">₹2,500</td>
                        <td className="p-2.5 text-right">₹625</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">51 – 200 TPD</td>
                        <td className="p-2.5 text-right">₹5,000</td>
                        <td className="p-2.5 text-right">₹1,250</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">Above 200 TPD</td>
                        <td className="p-2.5 text-right">₹7,500</td>
                        <td className="p-2.5 text-right">₹1,875</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {entityGroup === 'SANITARY_LANDFILL' && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="p-2.5">Landfill Capacity</th>
                        <th className="p-2.5 text-right">Registration Fee</th>
                        <th className="p-2.5 text-right">Annual Processing (25%)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-mono-tabular">
                      <tr>
                        <td className="p-2.5 font-sans font-medium">Below 100 TPD</td>
                        <td className="p-2.5 text-right">₹2,000</td>
                        <td className="p-2.5 text-right">₹500</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">100 – 500 TPD</td>
                        <td className="p-2.5 text-right">₹3,500</td>
                        <td className="p-2.5 text-right">₹875</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">501 – 1,500 TPD</td>
                        <td className="p-2.5 text-right">₹5,000</td>
                        <td className="p-2.5 text-right">₹1,250</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium">Above 1,500 TPD</td>
                        <td className="p-2.5 text-right">₹7,000</td>
                        <td className="p-2.5 text-right">₹1,750</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}

              {/* D. Amendment Fee Provision Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                <p className="font-semibold text-[#0B1F3A]">
                  Amendment Fee Provisions (CPCB Guidelines, September 2026)
                </p>
                <ul className="text-slate-600 space-y-0.5 list-disc list-inside">
                  <li>Bulk Waste Generator (BWG): ₹250 per amendment type (wherever applicable).</li>
                  <li>Solid Waste Processing Facilities: ₹500 per amendment type.</li>
                  <li>Sanitary Landfill (SLF): ₹500 per amendment type.</li>
                </ul>
                <p className="text-[11px] text-slate-500 pt-1">
                  All amendment charges and eligibility conditions are subject to official CPCB
                  guidelines and portal verification.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Live Calculation Results + Separate EPR Bazaar Fee Card + Mandatory Disclaimer */}
          <div className="lg:col-span-6 space-y-5">
            {/* Section 1: Government Portal Fees Card */}
            <div className="bg-white rounded-2xl border-2 border-emerald-600/25 shadow-sm overflow-hidden">
              <div className="bg-[#0B1F3A] text-white px-5 sm:px-6 py-4 flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
                    Government Portal Fee Estimate (Payable Directly to CPCB)
                  </p>
                  <h2 className="font-display text-base sm:text-lg font-bold mt-0.5">
                    {result.entityCategoryLabel}
                  </h2>
                </div>
                <ShieldCheck className="w-6 h-6 text-emerald-400 shrink-0" />
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {result.manualVerificationRequired ? (
                  <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-amber-900 space-y-1">
                      <p className="font-bold">Manual verification required</p>
                      <p>{result.manualVerificationReason}</p>
                    </div>
                  </div>
                ) : null}

                <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500">Entered Quantity / Capacity</span>
                    <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                      {Number.isFinite(result.inputValue)
                        ? `${result.inputValue.toLocaleString('en-IN')} ${result.inputUnit}`
                        : '—'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500">Applicable Slab</span>
                    <span className="font-semibold text-[#0B1F3A] text-right">
                      {result.slabLabel}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500">CPCB Registration Fee</span>
                    <span className="font-mono-tabular font-bold text-[#0B1F3A]">
                      {result.manualVerificationRequired
                        ? 'Manual verification required'
                        : formatInrExact(result.registrationFeeInr)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-4">
                    <span className="text-slate-500">Annual Processing Fee (25%)</span>
                    <span className="font-mono-tabular font-bold text-[#0B1F3A]">
                      {result.manualVerificationRequired
                        ? 'Manual verification required'
                        : formatInrExact(result.annualProcessingFeeInr)}
                    </span>
                  </div>
                  <div className="py-3 flex items-center justify-between gap-4 bg-emerald-50/70 -mx-5 sm:-mx-6 px-5 sm:px-6">
                    <span className="font-display font-bold text-[#0B1F3A]">
                      Total Portal Fee (Registration + Annual)
                    </span>
                    <span className="font-mono-tabular text-lg font-extrabold text-emerald-700">
                      {result.manualVerificationRequired
                        ? 'Manual verification'
                        : formatInrExact(result.totalPortalFeeInr)}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-start justify-between gap-4">
                    <span className="text-slate-500">Amendment Fee Info</span>
                    <span className="text-right text-xs text-[#0B1F3A] max-w-xs">
                      <strong className="font-mono-tabular">
                        {formatInrExact(result.amendmentFeePerTypeInr)}
                      </strong>{' '}
                      per amendment type (subject to CPCB guidelines)
                    </span>
                  </div>
                  <div className="py-2.5 flex items-start justify-between gap-4">
                    <span className="text-slate-500">Source &amp; Guideline Date</span>
                    <span className="text-right text-xs font-semibold text-[#0B1F3A]">
                      {result.guidelineSource}
                    </span>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleDownloadPdf}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download Fee Estimate PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleRequestAssistanceQuote()}
                    disabled={busyAction === 'quote'}
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-xl transition-colors"
                  >
                    <Headphones className="w-4 h-4" />
                    <span>
                      {busyAction === 'quote'
                        ? 'Submitting Request...'
                        : 'Request EPR Bazaar Assistance'}
                    </span>
                  </button>

                  <a
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-xl transition-colors"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span>Contact on WhatsApp</span>
                  </a>

                  <a
                    href={SITE_CONFIG.officialRegistrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 rounded-xl transition-colors"
                  >
                    <span>Open Official CPCB Registration Portal</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  </a>
                </div>

                {/* Save Calculation to Signed-in Customer Dashboard */}
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => void handleSaveToDashboard()}
                    disabled={busyAction === 'save'}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:text-emerald-800 py-1.5"
                  >
                    <BookmarkCheck className="w-4 h-4" />
                    <span>
                      {firebaseUser
                        ? busyAction === 'save'
                          ? 'Saving...'
                          : 'Save Calculation to My Dashboard'
                        : 'Sign in to Save Calculation to Customer Portal'}
                    </span>
                  </button>
                  <span className="text-[11px] text-slate-400">
                    WhatsApp opens prefilled — you click Send manually.
                  </span>
                </div>

                {savedNotice && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{savedNotice}</span>
                  </div>
                )}
                {quoteNotice && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{quoteNotice}</span>
                  </div>
                )}
                {actionError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {actionError}
                  </div>
                )}
              </div>
            </div>

            {/* Section 2: Strictly Separate EPR Bazaar Professional Service Charges */}
            <div className="bg-white rounded-2xl border border-[#0B1F3A]/12 p-5 sm:p-6 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-[#0B1F3A]/60">
                    Separate Private Assistance Fee — {SITE_CONFIG.companyName}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0B1F3A] mt-0.5">
                    EPR Bazaar Professional Service Charges
                  </h3>
                </div>
                <FileText className="w-5 h-5 text-emerald-600 shrink-0" />
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                Independent documentation, compliance consultation, and filing assistance charges
                by <strong>{SITE_CONFIG.companyName}</strong> are billed separately from government
                portal fees and are never merged into CPCB statutory fees.
              </p>

              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-slate-600">Applicable Service Category</span>
                  <span className="font-semibold text-[#0B1F3A] text-right">
                    {result.mappedServiceType}
                  </span>
                </div>

                {hasFixedEprPrice && matchedServiceSetting ? (
                  <>
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-slate-600">Configured EPR Bazaar Service Charge</span>
                      <span className="font-mono-tabular font-bold text-[#0B1F3A]">
                        {formatInrExact(matchedServiceSetting.fixedServiceChargeInr || 0)}
                      </span>
                    </div>
                    {matchedServiceSetting.gstPercent && matchedServiceSetting.gstPercent > 0 ? (
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-slate-600">
                          Applicable GST ({matchedServiceSetting.gstPercent}%)
                        </span>
                        <span className="font-mono-tabular font-semibold text-slate-700">
                          {formatInrExact(
                            ((matchedServiceSetting.fixedServiceChargeInr || 0) *
                              matchedServiceSetting.gstPercent) /
                              100
                          )}
                        </span>
                      </div>
                    ) : null}
                    {matchedServiceSetting.serviceDescription && (
                      <p className="text-[11px] text-slate-500 pt-1 border-t border-slate-200">
                        {matchedServiceSetting.serviceDescription}
                      </p>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <span className="text-slate-600">Professional Assistance Fee</span>
                    <span className="font-bold text-emerald-700">Contact for quotation</span>
                  </div>
                )}
              </div>
            </div>

            {/* Section 3: Mandatory Verbatim Government Fee Disclaimer */}
            <div className="p-5 rounded-2xl bg-amber-50/90 border border-amber-300 space-y-2">
              <div className="flex items-center gap-2 text-amber-900">
                <Info className="w-4 h-4 text-amber-700 shrink-0" />
                <h3 className="font-display text-xs font-bold uppercase tracking-wide">
                  Mandatory Government Fee &amp; Independent Platform Disclaimer
                </h3>
              </div>
              <p className="text-xs text-amber-950 leading-relaxed">
                {CPCB_FEE_CALCULATOR_DISCLAIMER}
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
