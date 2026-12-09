import React, { useMemo, useState } from 'react';
import {
  Calculator,
  CheckCircle2,
  IndianRupee,
  MessageCircle,
  Save,
  SlidersHorizontal,
} from 'lucide-react';
import {
  UserRole,
  canManageFinance,
  formatInr,
  formatTimestampDateTime,
} from '../../types/phase3';
import {
  FeeCalculatorRecord,
  QUOTATION_STATUSES,
  QuotationStatus,
  SERVICE_FEE_TYPES,
  ServiceFeeSettingRecord,
  ServiceFeeType,
  ServiceQuotationRecord,
} from '../../types/phase4';
import {
  toServiceKey,
  updateServiceQuotation,
  upsertServiceFeeSetting,
} from '../../services/phase4Service';
import { buildWhatsAppUrl } from '../../utils/whatsapp';
import { useSiteSettings } from '../../context/SettingsContext';

interface FeeSettingsTabProps {
  serviceFeeSettings: ServiceFeeSettingRecord[];
  quotations: ServiceQuotationRecord[];
  calculatorRecords: FeeCalculatorRecord[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

interface DraftFeeRow {
  fixedServiceChargeInr: string;
  gstPercent: string;
  customQuotationRequired: boolean;
  serviceDescription: string;
  active: boolean;
}

export const FeeSettingsTab: React.FC<FeeSettingsTabProps> = ({
  serviceFeeSettings,
  quotations,
  calculatorRecords,
  actor,
}) => {
  const { settings } = useSiteSettings();
  const canEdit = canManageFinance(actor.role);

  const [subTab, setSubTab] = useState<'settings' | 'quotations' | 'usage'>('settings');
  const [drafts, setDrafts] = useState<Record<string, DraftFeeRow>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  // Quotation inline editor
  const [editingQuote, setEditingQuote] = useState<ServiceQuotationRecord | null>(null);
  const [quoteCharge, setQuoteCharge] = useState('');
  const [quoteGst, setQuoteGst] = useState('18');
  const [quoteStatus, setQuoteStatus] = useState<QuotationStatus>('Quoted');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteBusy, setQuoteBusy] = useState(false);

  const settingsByName = useMemo(() => {
    const map = new Map<string, ServiceFeeSettingRecord>();
    serviceFeeSettings.forEach((s) => map.set(s.serviceName, s));
    return map;
  }, [serviceFeeSettings]);

  const getRowValues = (serviceName: ServiceFeeType): DraftFeeRow => {
    const key = toServiceKey(serviceName);
    if (drafts[key]) return drafts[key];
    const existing = settingsByName.get(serviceName);
    return {
      fixedServiceChargeInr:
        existing?.fixedServiceChargeInr !== null && existing?.fixedServiceChargeInr !== undefined
          ? String(existing.fixedServiceChargeInr)
          : '',
      gstPercent:
        existing?.gstPercent !== null && existing?.gstPercent !== undefined
          ? String(existing.gstPercent)
          : '',
      customQuotationRequired: existing ? existing.customQuotationRequired : true,
      serviceDescription: existing?.serviceDescription || '',
      active: existing ? existing.active : true,
    };
  };

  const updateRowDraft = (serviceName: ServiceFeeType, patch: Partial<DraftFeeRow>) => {
    const key = toServiceKey(serviceName);
    const current = getRowValues(serviceName);
    setDrafts((prev) => ({ ...prev, [key]: { ...current, ...patch } }));
  };

  const handleSaveServiceSetting = async (serviceName: ServiceFeeType) => {
    const key = toServiceKey(serviceName);
    const row = getRowValues(serviceName);
    setSavingKey(key);
    setError('');
    setFeedback('');
    try {
      const parsedFee = row.fixedServiceChargeInr.trim()
        ? Number(row.fixedServiceChargeInr)
        : null;
      const parsedGst = row.gstPercent.trim() ? Number(row.gstPercent) : null;
      if (parsedFee !== null && (!Number.isFinite(parsedFee) || parsedFee < 0)) {
        throw new Error('Enter a valid non-negative service charge in INR.');
      }
      if (parsedGst !== null && (!Number.isFinite(parsedGst) || parsedGst < 0 || parsedGst > 100)) {
        throw new Error('GST percentage must be between 0 and 100.');
      }

      await upsertServiceFeeSetting(
        {
          serviceName,
          fixedServiceChargeInr: row.customQuotationRequired ? null : parsedFee,
          gstPercent: parsedGst,
          customQuotationRequired: row.customQuotationRequired || parsedFee === null,
          serviceDescription: row.serviceDescription,
          active: row.active,
        },
        actor
      );
      setFeedback(`Saved EPR Bazaar service charge settings for "${serviceName}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save service fee setting.');
    } finally {
      setSavingKey(null);
    }
  };

  const openQuoteEditor = (q: ServiceQuotationRecord) => {
    setEditingQuote(q);
    setQuoteCharge(
      q.eprServiceChargeInr !== null && q.eprServiceChargeInr !== undefined
        ? String(q.eprServiceChargeInr)
        : ''
    );
    setQuoteGst(String(q.gstPercent ?? 18));
    setQuoteStatus(q.status === 'Requested' ? 'Quoted' : q.status);
    setQuoteNotes(q.notes || '');
    setError('');
  };

  const handleUpdateQuotation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingQuote) return;
    setQuoteBusy(true);
    setError('');
    setFeedback('');
    try {
      const charge = quoteCharge.trim() ? Number(quoteCharge) : null;
      await updateServiceQuotation(
        editingQuote.quotationNumber,
        {
          eprServiceChargeInr: charge,
          gstPercent: Number(quoteGst || 0),
          status: quoteStatus,
          notes: quoteNotes,
        },
        actor,
        {
          customerUid: editingQuote.customerUid,
          customerId: editingQuote.customerId,
          quotationNumber: editingQuote.quotationNumber,
        }
      );
      setFeedback(`Updated quotation ${editingQuote.quotationNumber} (${quoteStatus}).`);
      setEditingQuote(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update quotation.');
    } finally {
      setQuoteBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5 text-emerald-600" />
            <span>EPR Bazaar Service Fee Settings &amp; Quotations</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure private Nyanvi EcoClean assistance charges separately from CPCB portal fees.
            Services without an admin-configured fee display &ldquo;Contact for quotation&rdquo;.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
          {[
            { id: 'settings' as const, label: 'Service Fee Settings' },
            { id: 'quotations' as const, label: `Quotations (${quotations.length})` },
            { id: 'usage' as const, label: `Calculator Usage (${calculatorRecords.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-1.5 rounded-md font-semibold ${
                subTab === t.id ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}
      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Sub-tab 1: 7 Configurable EPR Bazaar Service Categories */}
      {subTab === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {SERVICE_FEE_TYPES.map((serviceName) => {
            const key = toServiceKey(serviceName);
            const row = getRowValues(serviceName);
            return (
              <div
                key={serviceName}
                className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{serviceName}</h3>
                    <p className="text-[11px] text-slate-500">
                      Current public display:{' '}
                      <strong className="text-emerald-700">
                        {!row.active
                          ? 'Inactive (Hidden)'
                          : row.customQuotationRequired || !row.fixedServiceChargeInr
                            ? 'Contact for quotation'
                            : `₹${Number(row.fixedServiceChargeInr).toLocaleString('en-IN')}${
                                row.gstPercent ? ` + ${row.gstPercent}% GST` : ''
                              }`}
                      </strong>
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold">
                    <input
                      type="checkbox"
                      disabled={!canEdit}
                      checked={row.active}
                      onChange={(e) => updateRowDraft(serviceName, { active: e.target.checked })}
                    />
                    <span>Active</span>
                  </label>
                </div>

                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    disabled={!canEdit}
                    checked={row.customQuotationRequired}
                    onChange={(e) =>
                      updateRowDraft(serviceName, { customQuotationRequired: e.target.checked })
                    }
                  />
                  <span>Require Custom Quotation (Show &ldquo;Contact for quotation&rdquo;)</span>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-[#0B1F3A] mb-1">
                      Fixed Service Charge (INR)
                    </label>
                    <input
                      type="number"
                      min="0"
                      disabled={!canEdit || row.customQuotationRequired}
                      value={row.fixedServiceChargeInr}
                      onChange={(e) =>
                        updateRowDraft(serviceName, { fixedServiceChargeInr: e.target.value })
                      }
                      placeholder="Leave blank for quote"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-tabular disabled:bg-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0B1F3A] mb-1">
                      Optional GST (%)
                    </label>
                    <input
                      type="number"
                      min="0"
                      max="100"
                      disabled={!canEdit || row.customQuotationRequired}
                      value={row.gstPercent}
                      onChange={(e) => updateRowDraft(serviceName, { gstPercent: e.target.value })}
                      placeholder="e.g., 18"
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-tabular disabled:bg-slate-100"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Service Description / Scope
                  </label>
                  <textarea
                    rows={2}
                    disabled={!canEdit}
                    value={row.serviceDescription}
                    onChange={(e) =>
                      updateRowDraft(serviceName, { serviceDescription: e.target.value })
                    }
                    placeholder="Describe deliverables included in this private assistance package..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 disabled:bg-slate-50"
                  />
                </div>

                {canEdit && (
                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      disabled={savingKey === key}
                      onClick={() => void handleSaveServiceSetting(serviceName)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{savingKey === key ? 'Saving...' : 'Save Fee Setting'}</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Sub-tab 2: Assistance Quotations */}
      {subTab === 'quotations' && (
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
          {quotations.length === 0 ? (
            <p className="text-xs text-slate-500 p-8 text-center">
              No customer assistance quotation requests yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                    <th className="px-4 py-3">Quotation #</th>
                    <th className="px-4 py-3">Customer &amp; Service</th>
                    <th className="px-4 py-3">CPCB Portal Est. (Separate)</th>
                    <th className="px-4 py-3">EPR Bazaar Quote</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {quotations.map((q) => {
                    const waUrl = buildWhatsAppUrl(
                      q.contactPhone?.replace(/[^\d]/g, '') || settings.whatsappDestination,
                      `Hello ${q.companyName}, regarding your EPR Bazaar service quotation ${q.quotationNumber} (${q.serviceName}): Status is ${q.status}${
                        q.totalServiceQuotationInr !== null
                          ? ` — Quoted EPR Bazaar professional fee: Rs. ${q.totalServiceQuotationInr.toLocaleString('en-IN')} (separate from CPCB portal fees).`
                          : '.'
                      }`
                    );
                    return (
                      <tr key={q.id}>
                        <td className="px-4 py-3 font-mono-tabular font-bold text-[#0B1F3A]">
                          {q.quotationNumber}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#0B1F3A]">{q.companyName}</p>
                          <p className="text-[11px] text-emerald-700">{q.serviceName}</p>
                          {q.calculatorSummary && (
                            <p className="text-[10px] text-slate-500">{q.calculatorSummary}</p>
                          )}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular text-slate-600">
                          {q.estimatedPortalFeeInr ? formatInr(q.estimatedPortalFeeInr) : '—'}
                        </td>
                        <td className="px-4 py-3 font-mono-tabular font-semibold text-[#0B1F3A]">
                          {q.totalServiceQuotationInr !== null
                            ? formatInr(q.totalServiceQuotationInr)
                            : 'Pending Quote'}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold text-[11px]">
                            {q.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <a
                              href={waUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded text-emerald-700 hover:bg-emerald-50"
                              title="Open WhatsApp update (manual send)"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                            {canEdit && (
                              <button
                                type="button"
                                onClick={() => openQuoteEditor(q)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#0B1F3A] text-white font-semibold text-[11px]"
                              >
                                <IndianRupee className="w-3 h-3" />
                                <span>Quote</span>
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Sub-tab 3: Fee Calculator Usage Analytics */}
      {subTab === 'usage' && (
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
          {calculatorRecords.length === 0 ? (
            <p className="text-xs text-slate-500 p-8 text-center">
              No saved SWM Fee Calculator records yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                    <th className="px-4 py-3">Date / ID</th>
                    <th className="px-4 py-3">Entity Category</th>
                    <th className="px-4 py-3">Capacity / Waste</th>
                    <th className="px-4 py-3">CPCB Portal Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {calculatorRecords.map((rec) => (
                    <tr key={rec.id}>
                      <td className="px-4 py-3 font-mono-tabular">
                        <p className="font-semibold text-[#0B1F3A]">{rec.recordId}</p>
                        <p className="text-[10px] text-slate-500">
                          {formatTimestampDateTime(rec.createdAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{rec.entityCategoryLabel}</p>
                        <p className="text-[11px] text-slate-500">{rec.companyName || rec.customerUid}</p>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular">
                        {rec.inputValue} {rec.inputUnit} ({rec.slabLabel})
                      </td>
                      <td className="px-4 py-3 font-mono-tabular font-bold text-emerald-700">
                        {rec.manualVerificationRequired
                          ? 'Manual Verification'
                          : formatInr(rec.totalPortalFeeInr)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Quotation Update Modal */}
      {editingQuote && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingQuote(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl p-5 space-y-4 text-xs">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
              <Calculator className="w-4 h-4 text-emerald-600" />
              <span>Update Service Quotation — {editingQuote.quotationNumber}</span>
            </h3>
            <p className="text-slate-600">
              <strong>{editingQuote.companyName}</strong> · {editingQuote.serviceName}
            </p>
            <form onSubmit={handleUpdateQuotation} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    EPR Bazaar Fee (INR)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={quoteCharge}
                    onChange={(e) => setQuoteCharge(e.target.value)}
                    placeholder="e.g., 15000"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">GST (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={quoteGst}
                    onChange={(e) => setQuoteGst(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono-tabular"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">Quotation Status</label>
                <select
                  value={quoteStatus}
                  onChange={(e) => setQuoteStatus(e.target.value as QuotationStatus)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                >
                  {QUOTATION_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingQuote(null)}
                  className="px-4 py-2 font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={quoteBusy}
                  className="px-5 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {quoteBusy ? 'Saving...' : 'Save Quotation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
