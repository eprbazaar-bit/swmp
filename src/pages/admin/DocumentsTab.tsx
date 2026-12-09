import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FileText,
  History,
  MessageSquare,
  Search,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import {
  ApplicationRecord,
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUSES,
  DocumentCategory,
  DocumentRecordItem,
  DocumentStatus,
  DocumentVersionRecord,
  UserRole,
  canManageDocuments,
  formatTimestampDateTime,
} from '../../types/phase3';
import {
  createDocumentRequestSlot,
  createNotification,
  fetchDocumentVersions,
  resolvePrivateVersionUrl,
  updateDocumentReviewStatus,
  uploadPrivateComplianceDocument,
} from '../../services/firestoreService';

interface DocumentsTabProps {
  documents: DocumentRecordItem[];
  applications: ApplicationRecord[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

function formatBytes(bytes?: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DocumentsTab: React.FC<DocumentsTabProps> = ({
  documents,
  applications,
  actor,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [uploadTargetDoc, setUploadTargetDoc] = useState<DocumentRecordItem | null>(null);
  const [uploadAppId, setUploadAppId] = useState('');
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('PAN Card');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadNote, setUploadNote] = useState('');
  const [requestOnly, setRequestOnly] = useState(false);

  const [reviewDoc, setReviewDoc] = useState<DocumentRecordItem | null>(null);
  const [reviewStatus, setReviewStatus] = useState<DocumentStatus>('Under Review');
  const [reviewInternal, setReviewInternal] = useState('');
  const [reviewFeedback, setReviewFeedback] = useState('');

  const [versionsDoc, setVersionsDoc] = useState<DocumentRecordItem | null>(null);
  const [versions, setVersions] = useState<DocumentVersionRecord[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);

  const [previewData, setPreviewData] = useState<{
    url: string;
    fileName: string;
    mimeType: string;
    isObjectUrl: boolean;
  } | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const appMap = useMemo(() => {
    const m = new Map<string, ApplicationRecord>();
    applications.forEach((a) => m.set(a.applicationId, a));
    return m;
  }, [applications]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents.filter((d) => {
      if (categoryFilter !== 'ALL' && d.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && d.status !== statusFilter) return false;
      if (!q) return true;
      return (
        d.documentId.toLowerCase().includes(q) ||
        d.applicationId.toLowerCase().includes(q) ||
        d.companyName.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        (d.fileName || '').toLowerCase().includes(q)
      );
    });
  }, [documents, search, categoryFilter, statusFilter]);

  const closePreview = () => {
    if (previewData?.isObjectUrl) {
      URL.revokeObjectURL(previewData.url);
    }
    setPreviewData(null);
  };

  const handleOpenPreview = async (
    docItem: DocumentRecordItem,
    version?: DocumentVersionRecord
  ) => {
    setError('');
    try {
      const resolved = await resolvePrivateVersionUrl(docItem, version);
      setPreviewData({
        url: resolved.objectUrl,
        fileName: resolved.fileName,
        mimeType: resolved.mimeType,
        isObjectUrl: resolved.isObjectUrl,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to preview private document.');
    }
  };

  const handleDownload = async (
    docItem: DocumentRecordItem,
    version?: DocumentVersionRecord
  ) => {
    setError('');
    try {
      const resolved = await resolvePrivateVersionUrl(docItem, version);
      const a = document.createElement('a');
      a.href = resolved.objectUrl;
      a.download = resolved.fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      if (resolved.isObjectUrl) {
        window.setTimeout(() => URL.revokeObjectURL(resolved.objectUrl), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download private document.');
    }
  };

  const handleOpenVersions = async (docItem: DocumentRecordItem) => {
    setVersionsDoc(docItem);
    setVersionsLoading(true);
    try {
      const list = await fetchDocumentVersions(docItem.documentId);
      setVersions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch version history.');
    } finally {
      setVersionsLoading(false);
    }
  };

  const openNewUploadModal = (existing?: DocumentRecordItem, asRequest = false) => {
    setUploadTargetDoc(existing || null);
    setUploadAppId(existing?.applicationId || applications[0]?.applicationId || '');
    setUploadCategory(existing?.category || 'PAN Card');
    setUploadFile(null);
    setUploadNote('');
    setRequestOnly(asRequest);
    setError('');
    setUploadOpen(true);
  };

  const handleUploadOrRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const app = appMap.get(uploadAppId);
    if (!app) {
      setError('Select a valid application first.');
      return;
    }

    setBusy(true);
    try {
      if (requestOnly) {
        await createDocumentRequestSlot(
          {
            application: app,
            category: uploadCategory,
            customerFeedback: uploadNote || `Please upload ${uploadCategory} for ${app.applicationId}.`,
          },
          actor
        );
        if (app.customerUid) {
          await createNotification(
            {
              recipientUid: app.customerUid,
              customerId: app.customerId,
              applicationId: app.applicationId,
              kind: 'Document Request',
              title: `Document Requested: ${uploadCategory}`,
              message:
                uploadNote ||
                `Please upload your ${uploadCategory} in the Customer Dashboard for application ${app.applicationId}.`,
            },
            actor
          );
        }
      } else {
        if (!uploadFile) {
          setError('Select a PDF, PNG, JPG, or WEBP file (max 10 MB).');
          setBusy(false);
          return;
        }
        await uploadPrivateComplianceDocument({
          existingDoc: uploadTargetDoc || undefined,
          application: app,
          category: uploadCategory,
          file: uploadFile,
          note: uploadNote,
          actor,
        });
      }
      setUploadOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document operation failed.');
    } finally {
      setBusy(false);
    }
  };

  const openReviewModal = (docItem: DocumentRecordItem) => {
    setReviewDoc(docItem);
    setReviewStatus(docItem.status);
    setReviewInternal(docItem.internalComments || '');
    setReviewFeedback(docItem.customerFeedback || '');
    setError('');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewDoc) return;
    setBusy(true);
    setError('');
    try {
      await updateDocumentReviewStatus(
        reviewDoc.documentId,
        {
          status: reviewStatus,
          internalComments: reviewInternal,
          customerFeedback: reviewFeedback,
        },
        actor
      );
      if (
        reviewDoc.customerUid &&
        (reviewStatus === 'Correction Required' ||
          reviewStatus === 'Rejected' ||
          reviewStatus === 'Verified')
      ) {
        await createNotification(
          {
            recipientUid: reviewDoc.customerUid,
            customerId: reviewDoc.customerId,
            applicationId: reviewDoc.applicationId,
            kind: reviewStatus === 'Verified' ? 'Status Update' : 'Document Request',
            title: `${reviewDoc.category}: ${reviewStatus}`,
            message:
              reviewFeedback ||
              `Your ${reviewDoc.category} for ${reviewDoc.applicationId} has been marked as ${reviewStatus}.`,
          },
          actor
        );
      }
      setReviewDoc(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save review.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Private Document Vault &amp; Verification
          </h2>
          <p className="text-xs text-slate-500">
            Zero public document URLs. All files undergo MIME &amp; signature validation, private
            authenticated retrieval, and immutable version tracking.
          </p>
        </div>
        {canManageDocuments(actor.role) && (
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openNewUploadModal(undefined, true)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              <FilePlus2 className="w-4 h-4 text-amber-600" />
              <span>Request Missing Document</span>
            </button>
            <button
              type="button"
              onClick={() => openNewUploadModal(undefined, false)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              <Upload className="w-4 h-4" />
              <span>Upload Document</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Document ID, Application ID, Company, File Name..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300"
          />
        </div>
        <div className="md:col-span-4">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All 14 Document Categories</option>
            {DOCUMENT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All 6 Statuses</option>
            {DOCUMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Document Cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#0B1F3A]/10 px-4 py-10 text-center text-xs text-slate-500">
            No documents found. Request or upload a compliance document linked to an application.
          </div>
        ) : (
          filtered.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 space-y-2.5 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono-tabular text-[11px] font-bold text-[#0B1F3A]">
                    {d.documentId}
                  </p>
                  <p className="font-display text-sm font-bold text-[#0B1F3A] mt-0.5">
                    {d.category}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {d.applicationId} · {d.companyName}
                  </p>
                </div>
                <span
                  className={`shrink-0 font-semibold text-[11px] ${
                    d.status === 'Verified'
                      ? 'text-emerald-700'
                      : d.status === 'Rejected' || d.status === 'Correction Required'
                        ? 'text-red-600'
                        : d.status === 'Not Uploaded'
                          ? 'text-amber-700'
                          : 'text-[#0B1F3A]'
                  }`}
                >
                  {d.status}
                </span>
              </div>

              <div className="text-[11px] text-slate-600 space-y-1">
                <p className="truncate">
                  {d.fileName ? `${d.fileName} (${formatBytes(d.fileSize)})` : 'Awaiting upload'}
                </p>
                <p className="inline-flex items-center gap-1.5 text-slate-500">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>{d.malwareScanStatus}</span>
                  <span>·</span>
                  <span className="font-mono-tabular">v{d.currentVersion}</span>
                </p>
                {d.internalComments && (
                  <p className="text-slate-500 bg-slate-50 rounded-lg p-2">
                    Note: {d.internalComments}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                {d.currentVersion > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={() => void handleOpenPreview(d)}
                      className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] bg-slate-100 rounded-lg"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownload(d)}
                      className="min-h-[40px] w-10 inline-flex items-center justify-center text-[#0B1F3A] bg-slate-100 rounded-lg"
                      aria-label="Download document"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleOpenVersions(d)}
                      className="min-h-[40px] w-10 inline-flex items-center justify-center text-[#0B1F3A] bg-slate-100 rounded-lg"
                      aria-label="View version history"
                    >
                      <History className="w-4 h-4" />
                    </button>
                  </>
                )}
                {canManageDocuments(actor.role) && (
                  <>
                    <button
                      type="button"
                      onClick={() => openNewUploadModal(d, false)}
                      className="min-h-[40px] px-3 py-1.5 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openReviewModal(d)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Review</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Document &amp; App ID</th>
                <th className="px-4 py-3">Category &amp; File</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Security &amp; Version</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-12 text-center text-slate-500">
                    No documents found. Request or upload a compliance document linked to an
                    application.
                  </td>
                </tr>
              ) : (
                filtered.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="font-mono-tabular font-semibold text-[#0B1F3A]">
                        {d.documentId}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {d.applicationId} · {d.companyName}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B1F3A]">{d.category}</p>
                      <p className="text-[11px] text-slate-500 truncate max-w-xs">
                        {d.fileName ? `${d.fileName} (${formatBytes(d.fileSize)})` : 'Awaiting upload'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`font-semibold ${
                          d.status === 'Verified'
                            ? 'text-emerald-700'
                            : d.status === 'Rejected' || d.status === 'Correction Required'
                              ? 'text-red-600'
                              : d.status === 'Not Uploaded'
                                ? 'text-amber-700'
                                : 'text-[#0B1F3A]'
                        }`}
                      >
                        {d.status}
                      </span>
                      {d.internalComments && (
                        <p className="text-[11px] text-slate-500 truncate max-w-[200px]">
                          Note: {d.internalComments}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>{d.malwareScanStatus}</span>
                      </p>
                      <p className="text-[11px] font-mono-tabular text-slate-500">
                        v{d.currentVersion} · {formatTimestampDateTime(d.updatedAt)}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        {d.currentVersion > 0 && (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleOpenPreview(d)}
                              title="Private Preview (PDF/Image)"
                              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDownload(d)}
                              title="Authenticated Download"
                              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
                            >
                              <Download className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleOpenVersions(d)}
                              title="Version History"
                              className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
                            >
                              <History className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {canManageDocuments(actor.role) && (
                          <>
                            <button
                              type="button"
                              onClick={() => openNewUploadModal(d, false)}
                              title="Upload New Version"
                              className="p-1.5 rounded-md text-emerald-700 hover:bg-emerald-50"
                            >
                              <Upload className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => openReviewModal(d)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-md"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Review</span>
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Upload / Request Modal */}
      {uploadOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setUploadOpen(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                {requestOnly
                  ? 'Request Missing Document from Customer'
                  : uploadTargetDoc
                    ? `Upload New Version (${uploadTargetDoc.category})`
                    : 'Upload Private Compliance Document'}
              </h3>
              <button
                type="button"
                onClick={() => setUploadOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close document dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadOrRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Application *
                </label>
                <select
                  disabled={Boolean(uploadTargetDoc)}
                  value={uploadAppId}
                  onChange={(e) => setUploadAppId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  required
                >
                  <option value="">-- Select Application --</option>
                  {applications.map((a) => (
                    <option key={a.applicationId} value={a.applicationId}>
                      {a.applicationId} — {a.companyName} ({a.applicationCategory})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Document Category *
                </label>
                <select
                  disabled={Boolean(uploadTargetDoc)}
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                >
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              {!requestOnly && (
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Select PDF or Image File (Max 10 MB) *
                  </label>
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg,image/webp"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    className="w-full text-xs file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-semibold"
                    required
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Magic-byte header scan runs automatically before upload. No public URLs are
                    ever generated.
                  </p>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  {requestOnly ? 'Instructions for Customer' : 'Version Upload Note'}
                </label>
                <textarea
                  rows={2}
                  value={uploadNote}
                  onChange={(e) => setUploadNote(e.target.value)}
                  placeholder={
                    requestOnly
                      ? 'Specify required format, attestation, or validity period...'
                      : 'Optional note about this file version...'
                  }
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setUploadOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
                >
                  {busy
                    ? 'Processing...'
                    : requestOnly
                      ? 'Create Document Request'
                      : 'Scan & Upload Privately'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Review / Verify / Reject Modal */}
      {reviewDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewDoc(null);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-mono-tabular text-emerald-700 font-semibold">
                  {reviewDoc.documentId} · v{reviewDoc.currentVersion}
                </p>
                <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                  Verify / Review: {reviewDoc.category}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewDoc(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close review dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveReview} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Verification Status
                </label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as DocumentStatus)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                >
                  {DOCUMENT_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="flex items-center gap-1 text-xs font-semibold text-[#0B1F3A] mb-1">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                  <span>Internal Staff Comments (Not visible to customer)</span>
                </label>
                <textarea
                  rows={2}
                  value={reviewInternal}
                  onChange={(e) => setReviewInternal(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Customer Feedback (Shown in Customer Portal)
                </label>
                <textarea
                  rows={2}
                  value={reviewFeedback}
                  onChange={(e) => setReviewFeedback(e.target.value)}
                  placeholder="e.g., Please upload a clearer signed copy with company stamp..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setReviewDoc(null)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] disabled:opacity-50 rounded-lg"
                >
                  {busy ? 'Saving...' : 'Save Verification Decision'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Version History Drawer */}
      {versionsDoc && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setVersionsDoc(null);
          }}
        >
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-5 sm:p-6 pb-safe space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono-tabular font-semibold text-emerald-700">
                  {versionsDoc.documentId}
                </p>
                <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                  Version History — {versionsDoc.category}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setVersionsDoc(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close version history"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {versionsLoading ? (
              <p className="text-xs text-slate-500">Loading versions...</p>
            ) : versions.length === 0 ? (
              <p className="text-xs text-slate-500">No uploaded versions recorded.</p>
            ) : (
              <div className="space-y-3">
                {versions.map((ver) => (
                  <div
                    key={ver.id}
                    className="p-3.5 rounded-xl border border-slate-200 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-tabular font-bold text-[#0B1F3A]">
                        Version {ver.versionNumber}
                      </span>
                      <span className="text-[11px] text-slate-500 font-mono-tabular">
                        {formatBytes(ver.fileSize)}
                      </span>
                    </div>
                    <p className="font-medium text-slate-700 truncate">{ver.fileName}</p>
                    {ver.note && <p className="text-[11px] text-slate-500">{ver.note}</p>}
                    <p className="text-[11px] text-slate-400">
                      By {ver.uploadedByName || ver.uploadedByUid} ·{' '}
                      {formatTimestampDateTime(ver.createdAt)}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => void handleOpenPreview(versionsDoc, ver)}
                        className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>Preview</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDownload(versionsDoc, ver)}
                        className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Download</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Secure PDF & Image Preview Modal */}
      {previewData && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) closePreview();
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-4xl w-full h-[90dvh] sm:h-[85vh] flex flex-col overflow-hidden shadow-2xl pb-safe">
            <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="text-xs font-semibold text-[#0B1F3A] truncate">
                  {previewData.fileName}
                </span>
              </div>
              <button
                type="button"
                onClick={closePreview}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 shrink-0"
                aria-label="Close document preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 bg-slate-100 overflow-auto flex items-center justify-center p-3 sm:p-4">
              {previewData.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewData.url}
                  title={previewData.fileName}
                  className="w-full h-full rounded-lg border border-slate-300 bg-white"
                />
              ) : (
                <img
                  src={previewData.url}
                  alt={previewData.fileName}
                  className="max-w-full max-h-full object-contain rounded-lg shadow"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
