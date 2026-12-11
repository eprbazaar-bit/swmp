import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSearch,
  Loader2,
  ShieldAlert,
  Sparkles,
  Upload,
} from 'lucide-react';
import { auth } from '../../firebase';
import {
  ApplicationRecord,
  CustomerRecord,
  DOCUMENT_CATEGORIES,
  UserRole,
  canManageDocuments,
  formatTimestampDateTime,
} from '../../types/phase3';
import {
  DocumentReviewFinding,
  DocumentReviewKeyField,
  DocumentReviewOverallStatus,
  DocumentReviewRecord,
  STAFF_FINDING_DECISIONS,
  StaffFindingDecision,
} from '../../types/phase4';
import {
  saveDocumentReview,
  updateDocumentReviewDecisions,
} from '../../services/phase4Service';
import { exportDocumentReviewPdf } from '../../utils/phase4Exports';

interface AiDocumentCheckTabProps {
  reviews: DocumentReviewRecord[];
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read selected file.'));
    reader.readAsDataURL(file);
  });
}

export const AiDocumentCheckTab: React.FC<AiDocumentCheckTabProps> = ({
  reviews,
  customers,
  applications,
  actor,
}) => {
  const canRun = canManageDocuments(actor.role);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [customerId, setCustomerId] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [expectedCategory, setExpectedCategory] = useState('');
  const [contextNotes, setContextNotes] = useState('');
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');

  const [selectedReviewId, setSelectedReviewId] = useState<string>('');
  const [editableFindings, setEditableFindings] = useState<DocumentReviewFinding[]>([]);
  const [reviewerNotes, setReviewerNotes] = useState('');
  const [overallStatus, setOverallStatus] = useState<DocumentReviewOverallStatus>(
    'Preliminary AI Check Complete'
  );
  const [sharedWithCustomer, setSharedWithCustomer] = useState(false);
  const [savingDecisions, setSavingDecisions] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');

  const activeReview = useMemo(
    () => reviews.find((r) => r.reviewId === selectedReviewId) || reviews[0] || null,
    [reviews, selectedReviewId]
  );

  // Sync local editing state when selecting a review
  const selectReviewForEditing = (rev: DocumentReviewRecord) => {
    setSelectedReviewId(rev.reviewId);
    setEditableFindings(rev.findings || []);
    setReviewerNotes(rev.reviewerNotes || '');
    setOverallStatus(rev.overallStatus);
    setSharedWithCustomer(Boolean(rev.sharedWithCustomer));
    setSaveMessage('');
    setError('');
  };

  // Ensure editable state matches initial activeReview if none manually clicked yet
  React.useEffect(() => {
    if (activeReview && activeReview.reviewId !== selectedReviewId) {
      setSelectedReviewId(activeReview.reviewId);
      setEditableFindings(activeReview.findings || []);
      setReviewerNotes(activeReview.reviewerNotes || '');
      setOverallStatus(activeReview.overallStatus);
      setSharedWithCustomer(Boolean(activeReview.sharedWithCustomer));
    }
  }, [activeReview, selectedReviewId]);

  const customerApps = useMemo(
    () => applications.filter((a) => a.customerId === customerId),
    [applications, customerId]
  );

  const handleRunAiCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Select a PDF, JPG, or PNG file to inspect.');
      return;
    }
    if (!['application/pdf', 'image/jpeg', 'image/png'].includes(selectedFile.type)) {
      setError('Only PDF, JPG, and PNG documents are supported.');
      return;
    }
    if (selectedFile.size > 10 * 1024 * 1024) {
      setError('Maximum file size for AI checking is 10 MB.');
      return;
    }

    setRunning(true);
    setError('');
    setSaveMessage('');

    try {
      const idToken = await auth.currentUser?.getIdToken();
      if (!idToken) {
        throw new Error('Active staff authentication token is required.');
      }

      const base64Data = await readFileAsBase64(selectedFile);
      const resp = await fetch('/api/ai-document-check', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          fileName: selectedFile.name,
          mimeType: selectedFile.type,
          base64Data,
          expectedCategory,
          contextNotes,
        }),
      });

      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error(
          resp.ok
            ? 'AI document check API returned an unexpected response. Ensure the Node.js server is running.'
            : `AI document check service unavailable (HTTP ${resp.status}). Ensure the Node.js server and GEMINI_API_KEY are configured.`
        );
      }

      const payload = (await resp.json()) as {
        error?: string;
        detectedDocumentType?: string;
        confidenceNote?: string;
        extractedTextSummary?: string;
        keyFields?: DocumentReviewKeyField[];
        findings?: Array<Omit<DocumentReviewFinding, 'staffStatus' | 'staffNote'>>;
      };

      if (!resp.ok) {
        throw new Error(payload.error || 'AI document check failed.');
      }

      const cust = customers.find((c) => c.customerId === customerId);
      const findingsWithReviewState: DocumentReviewFinding[] = (payload.findings || []).map(
        (f, idx) => ({
          id: f.id || `FND-${idx + 1}`,
          category: f.category || 'Observation',
          severity: f.severity || 'Medium',
          field: f.field || 'General',
          issue: f.issue || '',
          pageNumber: f.pageNumber || 1,
          evidenceQuote: f.evidenceQuote || '',
          staffStatus: 'Pending Staff Review',
          staffNote: '',
        })
      );

      const newReviewId = await saveDocumentReview(
        {
          customerId: cust?.customerId || '',
          customerUid: cust?.customerUid || '',
          companyName: cust?.companyName || '',
          applicationId,
          fileName: selectedFile.name,
          mimeType: selectedFile.type,
          fileSize: selectedFile.size,
          expectedCategory,
          detectedDocumentType: payload.detectedDocumentType || 'Unclassified Document',
          confidenceNote: payload.confidenceNote || '',
          extractedTextSummary: payload.extractedTextSummary || '',
          keyFields: payload.keyFields || [],
          findings: findingsWithReviewState,
          reviewerNotes: '',
        },
        actor
      );

      setSelectedReviewId(newReviewId);
      setEditableFindings(findingsWithReviewState);
      setOverallStatus('Preliminary AI Check Complete');
      setReviewerNotes('');
      setSharedWithCustomer(false);
      setSelectedFile(null);
      setSaveMessage(
        `Preliminary AI inspection ${newReviewId} completed. Human staff verification of each finding is required below.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI document check.');
    } finally {
      setRunning(false);
    }
  };

  const handleFindingDecision = (idx: number, decision: StaffFindingDecision) => {
    setEditableFindings((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, staffStatus: decision } : item))
    );
  };

  const handleFindingNote = (idx: number, note: string) => {
    setEditableFindings((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, staffNote: note } : item))
    );
  };

  const handleSaveStaffDecisions = async () => {
    if (!activeReview) return;
    setSavingDecisions(true);
    setError('');
    setSaveMessage('');
    try {
      await updateDocumentReviewDecisions(
        activeReview.reviewId,
        {
          findings: editableFindings,
          overallStatus,
          reviewerNotes,
          sharedWithCustomer,
        },
        actor,
        {
          customerUid: activeReview.customerUid,
          customerId: activeReview.customerId,
          applicationId: activeReview.applicationId,
          fileName: activeReview.fileName,
        }
      );
      setSaveMessage(
        `Human staff review saved for ${activeReview.reviewId} (${overallStatus}).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save staff review decisions.');
    } finally {
      setSavingDecisions(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Mandatory Preliminary AI Disclaimer */}
      <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs text-amber-950">
        <ShieldAlert className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold">
            Preliminary AI Document Checking Only — Human Staff Verification Mandatory
          </p>
          <p className="leading-relaxed">
            This tool assists Nyanvi EcoClean staff by extracting visible text and flagging
            potentially missing, unclear, expired, or inconsistent items with page references. It
            never auto-approves compliance documents or replaces legal/regulatory review.
          </p>
        </div>
      </div>

      {/* Upload & Run Preliminary Check */}
      {canRun && (
        <form
          onSubmit={handleRunAiCheck}
          className="bg-white rounded-xl border border-[#0B1F3A]/10 p-5 space-y-4 text-xs"
        >
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-emerald-600" />
            <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
              Run Preliminary AI Document Inspection (PDF, JPG, PNG · Max 10 MB)
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block font-semibold text-[#0B1F3A] mb-1">
                Link Customer (Optional)
              </label>
              <select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setApplicationId('');
                }}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Standalone Document Check</option>
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.companyName} ({c.customerId})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-[#0B1F3A] mb-1">
                Link Application (Optional)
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
            <div>
              <label className="block font-semibold text-[#0B1F3A] mb-1">
                Expected Document Category
              </label>
              <select
                value={expectedCategory}
                onChange={(e) => setExpectedCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
              >
                <option value="">Auto-detect document type</option>
                {DOCUMENT_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-5">
              <label className="block font-semibold text-[#0B1F3A] mb-1">
                Upload PDF, JPG, or PNG *
              </label>
              <input
                type="file"
                accept="application/pdf,image/jpeg,image/png"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-semibold"
              />
            </div>
            <div className="md:col-span-4">
              <label className="block font-semibold text-[#0B1F3A] mb-1">
                Inspection Focus / Notes (Optional)
              </label>
              <input
                type="text"
                value={contextNotes}
                onChange={(e) => setContextNotes(e.target.value)}
                placeholder="e.g., Check CTO validity date & plant capacity"
                className="w-full px-3 py-2 rounded-lg border border-slate-300"
              />
            </div>
            <div className="md:col-span-3">
              <button
                type="submit"
                disabled={running || !selectedFile}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-2 font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] disabled:opacity-60 rounded-lg"
              >
                {running ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Inspecting...</span>
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    <span>Run Preliminary Check</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      )}

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}
      {saveMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveMessage}</span>
        </div>
      )}

      {/* History + Active Review Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Saved Reviews Sidebar */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display text-xs font-bold text-[#0B1F3A] uppercase tracking-wide">
              Document Checks ({reviews.length})
            </h3>
          </div>
          {reviews.length === 0 ? (
            <p className="text-xs text-slate-500 p-6 text-center">
              Upload a compliance document above to generate a preliminary review report.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
              {reviews.map((rev) => {
                const isSelected = activeReview?.reviewId === rev.reviewId;
                return (
                  <li key={rev.id}>
                    <button
                      type="button"
                      onClick={() => selectReviewForEditing(rev)}
                      className={`w-full text-left p-3.5 text-xs space-y-1 transition-colors ${
                        isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular font-bold text-emerald-700">
                          {rev.reviewId}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                            rev.overallStatus === 'Staff Verified'
                              ? 'bg-emerald-100 text-emerald-800'
                              : rev.overallStatus === 'Correction Required'
                                ? 'bg-red-100 text-red-700'
                                : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {rev.overallStatus}
                        </span>
                      </div>
                      <p className="font-semibold text-[#0B1F3A] truncate">{rev.fileName}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {rev.detectedDocumentType}
                        {rev.companyName ? ` · ${rev.companyName}` : ''}
                      </p>
                      <p className="text-[10px] text-slate-400 font-mono-tabular">
                        {formatTimestampDateTime(rev.createdAt)} · {rev.findings?.length || 0}{' '}
                        findings
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Active Review Details & Human Verification Panel */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#0B1F3A]/10 p-5 space-y-5">
          {!activeReview ? (
            <div className="py-16 text-center space-y-2">
              <FileSearch className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-sm font-semibold text-[#0B1F3A]">No Review Selected</p>
              <p className="text-xs text-slate-500">
                Run a preliminary check or select a saved review on the left.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-[11px] font-mono-tabular font-bold text-emerald-700">
                    {activeReview.reviewId} · Detected: {activeReview.detectedDocumentType}
                  </p>
                  <h3 className="font-display text-base font-bold text-[#0B1F3A] mt-0.5">
                    {activeReview.fileName}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">{activeReview.confidenceNote}</p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    exportDocumentReviewPdf({
                      ...activeReview,
                      findings: editableFindings,
                      overallStatus,
                      reviewerNotes,
                    })
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Review Report PDF</span>
                </button>
              </div>

              {/* Extracted Summary */}
              {activeReview.extractedTextSummary && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
                  <p className="font-semibold text-[#0B1F3A]">Extracted Visible Text Summary</p>
                  <p className="text-slate-600 leading-relaxed">
                    {activeReview.extractedTextSummary}
                  </p>
                </div>
              )}

              {/* Key Extracted Fields */}
              <div className="space-y-2">
                <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#0B1F3A]">
                  Extracted Key Fields ({activeReview.keyFields?.length || 0})
                </h4>
                {activeReview.keyFields?.length ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    {activeReview.keyFields.map((kf, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-lg border border-slate-200 bg-slate-50/40 space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-[#0B1F3A]">{kf.label}</span>
                          <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700">
                            Page {kf.pageNumber}
                          </span>
                        </div>
                        <p className="font-mono-tabular text-emerald-800 font-semibold">
                          {kf.value}
                        </p>
                        <p className="text-[11px] text-slate-500 italic">&ldquo;{kf.evidence}&rdquo;</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No structured fields extracted.</p>
                )}
              </div>

              {/* Findings & Staff Verification Controls */}
              <div className="space-y-3">
                <h4 className="font-display text-xs font-bold uppercase tracking-wide text-[#0B1F3A]">
                  Flagged Findings &amp; Staff Review Decisions ({editableFindings.length})
                </h4>

                {editableFindings.length === 0 ? (
                  <p className="text-xs text-slate-500 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    No discrepancies flagged automatically. Complete manual human review before
                    marking the document verified.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {editableFindings.map((finding, idx) => (
                      <div
                        key={finding.id || idx}
                        className="p-4 rounded-xl border border-slate-200 space-y-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`px-2 py-0.5 rounded font-semibold text-[10px] ${
                                finding.severity === 'High'
                                  ? 'bg-red-100 text-red-700'
                                  : finding.severity === 'Medium'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {finding.category} · {finding.severity}
                            </span>
                            <span className="font-bold text-[#0B1F3A]">{finding.field}</span>
                            <span className="text-[10px] font-mono-tabular px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                              Page {finding.pageNumber}
                            </span>
                          </div>
                          <select
                            disabled={!canRun}
                            value={finding.staffStatus}
                            onChange={(e) =>
                              handleFindingDecision(idx, e.target.value as StaffFindingDecision)
                            }
                            className="px-2.5 py-1 rounded-lg border border-slate-300 bg-white font-semibold text-[11px]"
                          >
                            {STAFF_FINDING_DECISIONS.map((dec) => (
                              <option key={dec} value={dec}>
                                {dec}
                              </option>
                            ))}
                          </select>
                        </div>

                        <p className="text-slate-700 leading-relaxed">{finding.issue}</p>
                        <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded border border-slate-100">
                          <strong>Extracted Evidence (Page {finding.pageNumber}):</strong> &ldquo;
                          {finding.evidenceQuote}&rdquo;
                        </p>

                        {canRun && (
                          <input
                            type="text"
                            value={finding.staffNote || ''}
                            onChange={(e) => handleFindingNote(idx, e.target.value)}
                            placeholder="Add human reviewer note for this finding..."
                            className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Overall Human Review Determination */}
              {canRun && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-semibold text-[#0B1F3A] mb-1">
                        Human Staff Determination
                      </label>
                      <select
                        value={overallStatus}
                        onChange={(e) =>
                          setOverallStatus(e.target.value as DocumentReviewOverallStatus)
                        }
                        className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                      >
                        <option value="Preliminary AI Check Complete">
                          Preliminary AI Check Complete (Awaiting Staff)
                        </option>
                        <option value="Staff Verified">Staff Verified (Human Reviewed)</option>
                        <option value="Correction Required">
                          Correction Required (Notify Customer)
                        </option>
                      </select>
                    </div>
                    <div className="flex items-end pb-2">
                      <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[#0B1F3A]">
                        <input
                          type="checkbox"
                          checked={sharedWithCustomer}
                          onChange={(e) => setSharedWithCustomer(e.target.checked)}
                        />
                        <span>Share review findings summary in Customer Portal</span>
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block font-semibold text-[#0B1F3A] mb-1">
                      Overall Staff Reviewer Notes
                    </label>
                    <textarea
                      rows={2}
                      value={reviewerNotes}
                      onChange={(e) => setReviewerNotes(e.target.value)}
                      placeholder="Summarize correction requests or verification outcome..."
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] text-slate-500 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>AI never auto-approves; status changes are recorded under your UID.</span>
                    </span>
                    <button
                      type="button"
                      disabled={savingDecisions}
                      onClick={() => void handleSaveStaffDecisions()}
                      className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
                    >
                      {savingDecisions ? 'Saving...' : 'Save Staff Verification'}
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
