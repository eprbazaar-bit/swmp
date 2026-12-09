import React, { useState } from 'react';
import {
  BookOpen,
  Edit3,
  ExternalLink,
  Eye,
  FilePlus2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { UserRole, canSetOfficialStatus, canManageStaff } from '../../types/phase3';
import {
  REGULATORY_CATEGORIES,
  REGULATORY_DOC_STATUSES,
  RegulatoryCategory,
  RegulatoryDocStatus,
  RegulatoryLibraryRecord,
  RegulatoryReferenceFileRecord,
} from '../../types/phase4';
import {
  createRegulatoryDoc,
  deleteRegulatoryDoc,
  fetchStaffRegulatoryFiles,
  resolveStaffRegulatoryFileUrl,
  seedCpcbSep2026ReferenceDoc,
  updateRegulatoryDoc,
  uploadStaffRegulatoryReferenceFile,
} from '../../services/phase4Service';
import { CPCB_SEP_2026_REFERENCE_ENTRY } from '../../utils/swmFeeCalculator';

interface RegulatoryLibraryTabProps {
  docs: RegulatoryLibraryRecord[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

export const RegulatoryLibraryTab: React.FC<RegulatoryLibraryTabProps> = ({ docs, actor }) => {
  const canEdit = canSetOfficialStatus(actor.role);
  const canDelete = canManageStaff(actor.role);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<RegulatoryLibraryRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Form
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<RegulatoryCategory>('CPCB Guidelines');
  const [issuingAuthority, setIssuingAuthority] = useState('Central Pollution Control Board');
  const [publicationDate, setPublicationDate] = useState('');
  const [verifiedEffectiveDate, setVerifiedEffectiveDate] = useState('');
  const [officialSourceUrl, setOfficialSourceUrl] = useState('');
  const [lastReviewedDate, setLastReviewedDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [status, setStatus] = useState<RegulatoryDocStatus>('Current');
  const [verificationNotice, setVerificationNotice] = useState('');
  const [summary, setSummary] = useState('');

  // Staff reference file viewer/uploader
  const [filesTarget, setFilesTarget] = useState<RegulatoryLibraryRecord | null>(null);
  const [staffFiles, setStaffFiles] = useState<RegulatoryReferenceFileRecord[]>([]);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  const hasCpcbSeed = docs.some((d) => d.docId === CPCB_SEP_2026_REFERENCE_ENTRY.docId);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setCategory('CPCB Guidelines');
    setIssuingAuthority('Central Pollution Control Board');
    setPublicationDate('');
    setVerifiedEffectiveDate('');
    setOfficialSourceUrl('');
    setLastReviewedDate(new Date().toISOString().slice(0, 10));
    setStatus('Current');
    setVerificationNotice('');
    setSummary('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (doc: RegulatoryLibraryRecord) => {
    setEditing(doc);
    setTitle(doc.title);
    setCategory(doc.category);
    setIssuingAuthority(doc.issuingAuthority);
    setPublicationDate(doc.publicationDate);
    setVerifiedEffectiveDate(doc.verifiedEffectiveDate || '');
    setOfficialSourceUrl(doc.officialSourceUrl || '');
    setLastReviewedDate(doc.lastReviewedDate);
    setStatus(doc.status);
    setVerificationNotice(doc.verificationNotice || '');
    setSummary(doc.summary || '');
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (officialSourceUrl.trim() && !/^https?:\/\//i.test(officialSourceUrl.trim())) {
      setError('Official source URL must begin with https:// or http://');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editing) {
        await updateRegulatoryDoc(
          editing.docId,
          {
            title,
            category,
            issuingAuthority,
            publicationDate,
            verifiedEffectiveDate,
            officialSourceUrl,
            lastReviewedDate,
            status,
            verificationNotice,
            summary,
          },
          actor
        );
      } else {
        await createRegulatoryDoc(
          {
            title,
            category,
            issuingAuthority,
            publicationDate,
            verifiedEffectiveDate,
            officialSourceUrl,
            lastReviewedDate,
            status,
            verificationNotice,
            summary,
          },
          actor
        );
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save regulatory entry.');
    } finally {
      setBusy(false);
    }
  };

  const handleSeedCpcbRef = async () => {
    setBusy(true);
    setError('');
    try {
      await seedCpcbSep2026ReferenceDoc(actor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add CPCB September 2026 entry.');
    } finally {
      setBusy(false);
    }
  };

  const openFilesDrawer = async (docItem: RegulatoryLibraryRecord) => {
    setFilesTarget(docItem);
    setUploadFile(null);
    setError('');
    try {
      const list = await fetchStaffRegulatoryFiles(docItem.docId);
      setStaffFiles(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load staff reference files.');
    }
  };

  const handleUploadRefFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!filesTarget || !uploadFile) return;
    setUploading(true);
    setError('');
    try {
      await uploadStaffRegulatoryReferenceFile(filesTarget.docId, uploadFile, actor);
      const list = await fetchStaffRegulatoryFiles(filesTarget.docId);
      setStaffFiles(list);
      setUploadFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleOpenRefFile = async (fileRec: RegulatoryReferenceFileRecord) => {
    try {
      const { url, isObjectUrl } = await resolveStaffRegulatoryFileUrl(fileRec);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileRec.fileName;
      a.click();
      if (isObjectUrl) window.setTimeout(() => URL.revokeObjectURL(url), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to download staff reference file.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-emerald-600" />
            <span>Regulatory Library Administration</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Maintain verified SWM Rules, 2026 references, CPCB/SPCB notifications, and private
            staff-only source PDFs. Only publish verified dates and official URLs.
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {!hasCpcbSeed && (
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSeedCpcbRef()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 rounded-lg"
              >
                <FilePlus2 className="w-4 h-4 text-emerald-700" />
                <span>Store CPCB Sep 2026 Fee Guidelines Entry</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add Regulatory Entry</span>
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        {docs.length === 0 ? (
          <div className="p-8 text-center text-xs text-slate-500 space-y-2">
            <p>No custom regulatory entries saved in Firestore yet.</p>
            <p>
              The public Regulatory Library displays the CPCB September 2026 Fee Guidelines
              reference automatically; click &ldquo;Store CPCB Sep 2026 Fee Guidelines Entry&rdquo;
              above to attach a staff reference PDF or edit its review metadata.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                  <th className="px-4 py-3">Document &amp; Category</th>
                  <th className="px-4 py-3">Authority &amp; Dates</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {docs.map((d) => (
                  <tr key={d.id}>
                    <td className="px-4 py-3 max-w-md">
                      <p className="font-semibold text-[#0B1F3A]">{d.title}</p>
                      <p className="text-[11px] text-emerald-700 font-medium">{d.category}</p>
                      {d.referenceFileName && (
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Staff source file: {d.referenceFileName}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-[11px]">
                      <p className="font-medium text-[#0B1F3A]">{d.issuingAuthority}</p>
                      <p className="text-slate-500">
                        Pub: {d.publicationDate} · Reviewed: {d.lastReviewedDate}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                          d.status === 'Current'
                            ? 'bg-emerald-50 text-emerald-700'
                            : d.status === 'Superseded'
                              ? 'bg-slate-100 text-slate-600'
                              : 'bg-amber-50 text-amber-800'
                        }`}
                      >
                        {d.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {d.officialSourceUrl && /^https?:\/\//i.test(d.officialSourceUrl) && (
                          <a
                            href={d.officialSourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 rounded text-slate-600 hover:bg-slate-100"
                            title="Open Official URL"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => void openFilesDrawer(d)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] font-semibold text-[11px]"
                        >
                          <Upload className="w-3.5 h-3.5" />
                          <span>Staff Files</span>
                        </button>
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEdit(d)}
                            className="p-1.5 rounded text-slate-600 hover:bg-slate-100"
                            title="Edit"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => void deleteRegulatoryDoc(d.docId, actor)}
                            className="p-1.5 rounded text-red-600 hover:bg-red-50"
                            title="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                {editing ? 'Edit Regulatory Reference' : 'Add Regulatory Reference'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as RegulatoryCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {REGULATORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Status *</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as RegulatoryDocStatus)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {REGULATORY_DOC_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Issuing Authority *
                  </label>
                  <input
                    type="text"
                    required
                    value={issuingAuthority}
                    onChange={(e) => setIssuingAuthority(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Publication Date / Month *
                  </label>
                  <input
                    type="text"
                    required
                    value={publicationDate}
                    onChange={(e) => setPublicationDate(e.target.value)}
                    placeholder="e.g., September 2026"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Verified Effective Date
                  </label>
                  <input
                    type="text"
                    value={verifiedEffectiveDate}
                    onChange={(e) => setVerifiedEffectiveDate(e.target.value)}
                    placeholder="Leave blank if pending verification"
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Last Reviewed Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={lastReviewedDate}
                    onChange={(e) => setLastReviewedDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">
                  Official Source URL (https://...)
                </label>
                <input
                  type="url"
                  value={officialSourceUrl}
                  onChange={(e) => setOfficialSourceUrl(e.target.value)}
                  placeholder="https://cpcb.nic.in/..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">
                  Verification Notice
                </label>
                <input
                  type="text"
                  value={verificationNotice}
                  onChange={(e) => setVerificationNotice(e.target.value)}
                  placeholder="Uploaded reference – verify against current official publication"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">Summary</label>
                <textarea
                  rows={3}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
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
                  {busy ? 'Saving...' : 'Save Reference'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Staff-Only Reference Files Modal */}
      {filesTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFilesTarget(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A] truncate pr-4">
                Staff-Only Reference Files · {filesTarget.docId}
              </h3>
              <button
                type="button"
                onClick={() => setFilesTarget(null)}
                className="p-1 rounded text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {canEdit && (
              <form onSubmit={handleUploadRefFile} className="space-y-2.5 bg-slate-50 p-3.5 rounded-xl">
                <label className="block font-semibold text-[#0B1F3A]">
                  Upload Reference PDF / Image (Staff Only)
                </label>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full text-xs"
                  required
                />
                <button
                  type="submit"
                  disabled={uploading || !uploadFile}
                  className="px-4 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {uploading ? 'Uploading...' : 'Upload Staff Reference File'}
                </button>
              </form>
            )}
            <div className="space-y-2">
              {staffFiles.length === 0 ? (
                <p className="text-slate-500 text-center py-4">No staff files attached yet.</p>
              ) : (
                staffFiles.map((f) => (
                  <div
                    key={f.id}
                    className="p-3 rounded-lg border border-slate-200 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B1F3A] truncate">{f.fileName}</p>
                      <p className="text-[10px] text-slate-500">
                        Uploaded by {f.uploadedByName || 'Staff'} · {(f.fileSize / 1024).toFixed(1)}{' '}
                        KB
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleOpenRefFile(f)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-slate-100 hover:bg-slate-200 text-[#0B1F3A] font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Download</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
