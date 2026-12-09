import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  FileSpreadsheet,
  Plus,
  X,
} from 'lucide-react';
import {
  APPLICATION_CATEGORIES,
  ApplicationRecord,
  CustomerRecord,
  DocumentRecordItem,
  UserRole,
  canManageDocuments,
  canSetOfficialStatus,
} from '../../types/phase3';
import {
  ANNUAL_RETURN_STATUSES,
  AnnualReturnRecord,
  AnnualReturnStatus,
  FINANCIAL_YEARS,
} from '../../types/phase4';
import { createAnnualReturn, updateAnnualReturn } from '../../services/phase4Service';
import { exportAnnualReturnDraftPdf } from '../../utils/phase4Exports';

interface AnnualReturnsTabProps {
  annualReturns: AnnualReturnRecord[];
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  documents: DocumentRecordItem[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

export const AnnualReturnsTab: React.FC<AnnualReturnsTabProps> = ({
  annualReturns,
  customers,
  applications,
  documents,
  actor,
}) => {
  const canEdit = canManageDocuments(actor.role);
  const canMarkOfficial = canSetOfficialStatus(actor.role);

  const [fyFilter, setFyFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AnnualReturnRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [customerId, setCustomerId] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [financialYear, setFinancialYear] = useState(FINANCIAL_YEARS[1]);
  const [entityCategory, setEntityCategory] = useState<string>(APPLICATION_CATEGORIES[0]);
  const [wasteGeneratedMT, setWasteGeneratedMT] = useState('0');
  const [wasteProcessedMT, setWasteProcessedMT] = useState('0');
  const [wasteRecycledMT, setWasteRecycledMT] = useState('0');
  const [wasteDisposedMT, setWasteDisposedMT] = useState('0');
  const [otherWasteDetails, setOtherWasteDetails] = useState('');
  const [supportingDocIds, setSupportingDocIds] = useState<string[]>([]);
  const [status, setStatus] = useState<AnnualReturnStatus>('Draft In Progress');
  const [officialEvidenceRef, setOfficialEvidenceRef] = useState('');
  const [officialSubmissionDate, setOfficialSubmissionDate] = useState('');
  const [internalReviewNotes, setInternalReviewNotes] = useState('');
  const [customerReviewNotes, setCustomerReviewNotes] = useState('');

  const filtered = useMemo(() => {
    return annualReturns.filter((r) => {
      if (fyFilter !== 'ALL' && r.financialYear !== fyFilter) return false;
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      return true;
    });
  }, [annualReturns, fyFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    const firstCust = customers[0];
    setCustomerId(firstCust?.customerId || '');
    setApplicationId('');
    setFinancialYear(FINANCIAL_YEARS[1]);
    setEntityCategory(firstCust?.registrationCategory || APPLICATION_CATEGORIES[0]);
    setWasteGeneratedMT('0');
    setWasteProcessedMT('0');
    setWasteRecycledMT('0');
    setWasteDisposedMT('0');
    setOtherWasteDetails('');
    setSupportingDocIds([]);
    setStatus('Draft In Progress');
    setOfficialEvidenceRef('');
    setOfficialSubmissionDate('');
    setInternalReviewNotes('');
    setCustomerReviewNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (rec: AnnualReturnRecord) => {
    setEditing(rec);
    setCustomerId(rec.customerId);
    setApplicationId(rec.applicationId || '');
    setFinancialYear(rec.financialYear);
    setEntityCategory(rec.entityCategory);
    setWasteGeneratedMT(String(rec.wasteGeneratedMT));
    setWasteProcessedMT(String(rec.wasteProcessedMT));
    setWasteRecycledMT(String(rec.wasteRecycledMT));
    setWasteDisposedMT(String(rec.wasteDisposedMT));
    setOtherWasteDetails(rec.otherWasteDetails || '');
    setSupportingDocIds(rec.supportingDocIds || []);
    setStatus(rec.status);
    setOfficialEvidenceRef(rec.officialEvidenceRef || '');
    setOfficialSubmissionDate(rec.officialSubmissionDate || '');
    setInternalReviewNotes(rec.internalReviewNotes || '');
    setCustomerReviewNotes(rec.customerReviewNotes || '');
    setError('');
    setModalOpen(true);
  };

  const customerApps = useMemo(
    () => applications.filter((a) => a.customerId === customerId),
    [applications, customerId]
  );
  const customerDocs = useMemo(
    () => documents.filter((d) => d.customerId === customerId),
    [documents, customerId]
  );

  const toggleDocId = (docId: string) => {
    setSupportingDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cust = customers.find((c) => c.customerId === customerId);
    if (!cust) {
      setError('Select a customer first.');
      return;
    }
    if (status === 'Officially Submitted') {
      if (!canMarkOfficial) {
        setError('Only Compliance Manager or Admin can record an Officially Submitted return.');
        return;
      }
      if (officialEvidenceRef.trim().length < 3) {
        setError(
          'Enter the verified official CPCB portal acknowledgement / filing reference before marking Officially Submitted.'
        );
        return;
      }
    }

    setBusy(true);
    setError('');
    try {
      if (editing) {
        await updateAnnualReturn(
          editing.returnId,
          {
            financialYear,
            entityCategory,
            wasteGeneratedMT: Number(wasteGeneratedMT || 0),
            wasteProcessedMT: Number(wasteProcessedMT || 0),
            wasteRecycledMT: Number(wasteRecycledMT || 0),
            wasteDisposedMT: Number(wasteDisposedMT || 0),
            otherWasteDetails,
            supportingDocIds,
            status,
            officialEvidenceRef,
            officialSubmissionDate,
            internalReviewNotes,
            customerReviewNotes,
          },
          actor,
          editing.customerUid,
          editing.customerId
        );
      } else {
        await createAnnualReturn(
          {
            customerId: cust.customerId,
            customerUid: cust.customerUid || '',
            companyName: cust.companyName,
            applicationId,
            financialYear,
            entityCategory,
            wasteGeneratedMT: Number(wasteGeneratedMT || 0),
            wasteProcessedMT: Number(wasteProcessedMT || 0),
            wasteRecycledMT: Number(wasteRecycledMT || 0),
            wasteDisposedMT: Number(wasteDisposedMT || 0),
            otherWasteDetails,
            supportingDocIds,
            internalReviewNotes,
            customerReviewNotes,
            assignedExecutiveName: actor.displayName,
          },
          actor
        );
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save Annual Return record.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
            <span>SWM Annual Return Management</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Prepare annual solid waste quantities (MT), manage internal reviews, generate clearly
            marked DRAFT PDF summaries for customers, and record official submissions only with
            verified portal evidence.
          </p>
        </div>
        {canEdit && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Annual Return</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 flex flex-wrap items-center gap-3 text-xs">
        <select
          value={fyFilter}
          onChange={(e) => setFyFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
        >
          <option value="ALL">All Financial Years</option>
          {FINANCIAL_YEARS.map((fy) => (
            <option key={fy} value={fy}>
              {fy}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
        >
          <option value="ALL">All Statuses</option>
          {ANNUAL_RETURN_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>

      {/* List */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        {filtered.length === 0 ? (
          <p className="text-xs text-slate-500 p-8 text-center">
            No SWM Annual Return records created yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                  <th className="px-4 py-3">Return ID / FY</th>
                  <th className="px-4 py-3">Customer &amp; Category</th>
                  <th className="px-4 py-3">Waste Metrics (MT)</th>
                  <th className="px-4 py-3">Workflow Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((rec) => {
                  const isOfficial =
                    rec.status === 'Officially Submitted' &&
                    Boolean(rec.officialEvidenceRef) &&
                    !rec.isDraft;
                  return (
                    <tr key={rec.id}>
                      <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                        <p className="font-bold text-[#0B1F3A]">{rec.returnId}</p>
                        <p className="text-[11px] text-emerald-700 font-semibold">
                          {rec.financialYear}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{rec.companyName}</p>
                        <p className="text-[11px] text-slate-500">{rec.entityCategory}</p>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-[11px] text-slate-700">
                        Gen: <strong>{rec.wasteGeneratedMT}</strong> · Proc:{' '}
                        <strong>{rec.wasteProcessedMT}</strong> · Rec:{' '}
                        <strong>{rec.wasteRecycledMT}</strong> · Disp:{' '}
                        <strong>{rec.wasteDisposedMT}</strong>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded font-semibold text-[11px] ${
                            isOfficial
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : rec.status === 'Correction Required'
                                ? 'bg-red-50 text-red-700 border border-red-200'
                                : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {isOfficial ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <AlertTriangle className="w-3 h-3" />
                          )}
                          <span>{isOfficial ? 'Officially Submitted' : `DRAFT · ${rec.status}`}</span>
                        </span>
                        {rec.officialEvidenceRef && (
                          <p className="text-[10px] font-mono-tabular text-emerald-700 mt-0.5">
                            Ref: {rec.officialEvidenceRef}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => exportAnnualReturnDraftPdf(rec)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] font-semibold text-[11px]"
                            title="Download Draft Summary PDF"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>{isOfficial ? 'Summary PDF' : 'Draft PDF'}</span>
                          </button>
                          {canEdit && (
                            <button
                              type="button"
                              onClick={() => openEdit(rec)}
                              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
                              title="Review / Edit"
                            >
                              <Edit3 className="w-4 h-4" />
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                {editing ? `Review Annual Return — ${editing.returnId}` : 'Create Annual Return Record'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
              {error && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 font-semibold">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Customer *</label>
                  <select
                    required
                    disabled={Boolean(editing)}
                    value={customerId}
                    onChange={(e) => {
                      const c = customers.find((item) => item.customerId === e.target.value);
                      setCustomerId(e.target.value);
                      if (c?.registrationCategory) setEntityCategory(c.registrationCategory);
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  >
                    <option value="">Select customer...</option>
                    {customers.map((c) => (
                      <option key={c.customerId} value={c.customerId}>
                        {c.companyName} ({c.customerId})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Financial Year *</label>
                  <select
                    value={financialYear}
                    onChange={(e) => setFinancialYear(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {FINANCIAL_YEARS.map((fy) => (
                      <option key={fy} value={fy}>
                        {fy}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Entity Category *</label>
                  <select
                    value={entityCategory}
                    onChange={(e) => setEntityCategory(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {APPLICATION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Linked Application (Optional)
                  </label>
                  <select
                    value={applicationId}
                    onChange={(e) => setApplicationId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">None</option>
                    {customerApps.map((a) => (
                      <option key={a.applicationId} value={a.applicationId}>
                        {a.applicationId} — {a.applicationCategory}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Waste Quantities in MT */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Generated (MT)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={wasteGeneratedMT}
                    onChange={(e) => setWasteGeneratedMT(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono-tabular bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Processed (MT)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={wasteProcessedMT}
                    onChange={(e) => setWasteProcessedMT(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono-tabular bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Recycled (MT)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={wasteRecycledMT}
                    onChange={(e) => setWasteRecycledMT(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono-tabular bg-white"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Disposed (MT)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={wasteDisposedMT}
                    onChange={(e) => setWasteDisposedMT(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg border border-slate-300 font-mono-tabular bg-white"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">
                  Other Relevant Waste Stream Details (Compost, RDF, Rejects, Recycler Manifests)
                </label>
                <textarea
                  rows={2}
                  value={otherWasteDetails}
                  onChange={(e) => setOtherWasteDetails(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              {/* Supporting Vault Docs */}
              {customerDocs.length > 0 && (
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1.5">
                    Link Supporting Vault Documents ({supportingDocIds.length} selected)
                  </label>
                  <div className="max-h-28 overflow-y-auto border border-slate-200 rounded-lg p-2 space-y-1">
                    {customerDocs.map((d) => (
                      <label key={d.documentId} className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={supportingDocIds.includes(d.documentId)}
                          onChange={() => toggleDocId(d.documentId)}
                        />
                        <span className="truncate">
                          {d.category} — {d.fileName || 'Pending upload'} ({d.status})
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {editing && (
                <div className="space-y-3 pt-2 border-t border-slate-200">
                  <div>
                    <label className="block font-semibold text-[#0B1F3A] mb-1">
                      Preparation / Review / Submission Status
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value as AnnualReturnStatus)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    >
                      {ANNUAL_RETURN_STATUSES.map((st) => (
                        <option
                          key={st}
                          value={st}
                          disabled={st === 'Officially Submitted' && !canMarkOfficial}
                        >
                          {st}
                          {st === 'Officially Submitted' ? ' (Requires Verified Evidence)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {status === 'Officially Submitted' && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-semibold text-emerald-900 mb-1">
                          Verified Official Portal Filing Reference *
                        </label>
                        <input
                          type="text"
                          required
                          value={officialEvidenceRef}
                          onChange={(e) => setOfficialEvidenceRef(e.target.value)}
                          placeholder="CPCB Portal Ack / ARN Number"
                          className="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-white"
                        />
                      </div>
                      <div>
                        <label className="block font-semibold text-emerald-900 mb-1">
                          Official Submission Date
                        </label>
                        <input
                          type="date"
                          value={officialSubmissionDate}
                          onChange={(e) => setOfficialSubmissionDate(e.target.value)}
                          className="w-full px-3 py-2 rounded-lg border border-emerald-300 bg-white"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Internal Staff Review Notes
                  </label>
                  <textarea
                    rows={2}
                    value={internalReviewNotes}
                    onChange={(e) => setInternalReviewNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Customer Review / Correction Notes
                  </label>
                  <textarea
                    rows={2}
                    value={customerReviewNotes}
                    onChange={(e) => setCustomerReviewNotes(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {busy ? 'Saving...' : editing ? 'Save Review Update' : 'Create Draft Return'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
