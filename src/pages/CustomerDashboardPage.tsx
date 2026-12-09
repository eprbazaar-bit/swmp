import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  Calculator,
  Calendar,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  HelpCircle,
  IndianRupee,
  LogOut,
  Send,
  Upload,
  X,
} from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { useAuth } from '../context/AuthContext';
import {
  ApplicationRecord,
  CustomerRecord,
  DOCUMENT_CATEGORIES,
  DocumentCategory,
  DocumentRecordItem,
  InvoiceRecord,
  NotificationRecord,
  formatInr,
  formatTimestampDate,
  formatTimestampDateTime,
} from '../types/phase3';
import {
  AnnualReturnRecord,
  ComplianceEventRecord,
  FeeCalculatorRecord,
  ServiceQuotationRecord,
  getEffectiveComplianceStatus,
} from '../types/phase4';
import {
  createNotification,
  markNotificationRead,
  resolvePrivateVersionUrl,
  subscribeApplications,
  subscribeCustomers,
  subscribeDocuments,
  subscribeInvoices,
  subscribeNotifications,
  uploadPrivateComplianceDocument,
} from '../services/firestoreService';
import {
  subscribeAnnualReturns,
  subscribeComplianceEvents,
  subscribeFeeCalculatorRecords,
  subscribeServiceQuotations,
} from '../services/phase4Service';
import { exportReportPdf } from '../utils/reportExports';
import { exportAnnualReturnDraftPdf } from '../utils/phase4Exports';

interface CustomerDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const CustomerDashboardPage: React.FC<CustomerDashboardPageProps> = ({ onNavigate }) => {
  const { firebaseUser, profile, loading, isStaff, idleWarningSeconds, extendSession, signOutUser } =
    useAuth();

  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecordItem[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [complianceEvents, setComplianceEvents] = useState<ComplianceEventRecord[]>([]);
  const [annualReturns, setAnnualReturns] = useState<AnnualReturnRecord[]>([]);
  const [feeCalcRecords, setFeeCalcRecords] = useState<FeeCalculatorRecord[]>([]);
  const [quotations, setQuotations] = useState<ServiceQuotationRecord[]>([]);

  const [uploadTarget, setUploadTarget] = useState<{
    app: ApplicationRecord;
    existingDoc?: DocumentRecordItem;
  } | null>(null);
  const [uploadCategory, setUploadCategory] = useState<DocumentCategory>('PAN Card');
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadBusy, setUploadBusy] = useState(false);

  const [supportTitle, setSupportTitle] = useState('');
  const [supportAppId, setSupportAppId] = useState('');
  const [supportMessage, setSupportMessage] = useState('');
  const [supportBusy, setSupportBusy] = useState(false);
  const [supportDone, setSupportDone] = useState(false);

  const [copiedUid, setCopiedUid] = useState(false);
  const [error, setError] = useState('');
  const [previewData, setPreviewData] = useState<{
    url: string;
    fileName: string;
    mimeType: string;
    isObjectUrl: boolean;
  } | null>(null);

  useEffect(() => {
    if (!loading && !firebaseUser) {
      onNavigate('/login');
    }
  }, [loading, firebaseUser, onNavigate]);

  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const onErr = (err: Error) => {
      console.error('Customer portal sync error:', err);
      setError(err.message);
    };

    const unsubs = [
      subscribeCustomers(setCustomers, onErr, uid),
      subscribeApplications(setApplications, onErr, uid),
      subscribeDocuments(setDocuments, onErr, uid),
      subscribeInvoices(setInvoices, onErr, uid),
      subscribeNotifications(setNotifications, onErr, uid),
      subscribeComplianceEvents(setComplianceEvents, onErr, uid),
      subscribeAnnualReturns(setAnnualReturns, onErr, uid),
      subscribeFeeCalculatorRecords(setFeeCalcRecords, onErr, uid),
      subscribeServiceQuotations(setQuotations, onErr, uid),
    ];

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [firebaseUser]);

  if (loading || !firebaseUser) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <p className="text-sm text-slate-600">Loading your Customer Dashboard...</p>
      </div>
    );
  }

  const primaryCustomer = customers[0] || null;
  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleCopyUid = () => {
    void navigator.clipboard.writeText(firebaseUser.uid);
    setCopiedUid(true);
    window.setTimeout(() => setCopiedUid(false), 2000);
  };

  const handleUploadDoc = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!uploadTarget || !uploadFile) return;
    setError('');
    setUploadBusy(true);
    try {
      await uploadPrivateComplianceDocument({
        existingDoc: uploadTarget.existingDoc,
        application: uploadTarget.app,
        category: uploadTarget.existingDoc?.category || uploadCategory,
        file: uploadFile,
        note: 'Uploaded by customer via Customer Dashboard',
        actor: {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: profile?.displayName || firebaseUser.displayName || 'Customer',
          role: profile?.role || 'CUSTOMER',
        },
      });
      setUploadTarget(null);
      setUploadFile(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Document upload failed.');
    } finally {
      setUploadBusy(false);
    }
  };

  const handlePreviewDoc = async (docItem: DocumentRecordItem) => {
    setError('');
    try {
      const resolved = await resolvePrivateVersionUrl(docItem);
      setPreviewData({
        url: resolved.objectUrl,
        fileName: resolved.fileName,
        mimeType: resolved.mimeType,
        isObjectUrl: resolved.isObjectUrl,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to preview document.');
    }
  };

  const handleDownloadAppReport = (app: ApplicationRecord) => {
    const appDocs = documents.filter((d) => d.applicationId === app.applicationId);
    exportReportPdf({
      title: `Application Status Summary — ${app.applicationId}`,
      subtitle: `${app.companyName} | ${app.applicationCategory} | Track: ${app.statusTrack} (${app.status})`,
      fileNameBase: `${app.applicationId.toLowerCase()}-status-report`,
      headers: ['Document Category', 'Status', 'File Name', 'Version', 'Feedback'],
      rows:
        appDocs.length > 0
          ? appDocs.map((d) => [
              d.category,
              d.status,
              d.fileName || 'Pending upload',
              `v${d.currentVersion}`,
              d.customerFeedback || '—',
            ])
          : [['No documents uploaded yet', app.status, '—', 'v0', app.officialEvidenceRef || '—']],
    });
  };

  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportTitle.trim() || !supportMessage.trim()) return;
    setSupportBusy(true);
    setError('');
    try {
      await createNotification(
        {
          recipientUid: firebaseUser.uid,
          customerId: primaryCustomer?.customerId || '',
          applicationId: supportAppId,
          kind: 'Support Request',
          title: supportTitle,
          message: supportMessage,
        },
        {
          uid: firebaseUser.uid,
          email: firebaseUser.email || '',
          displayName: profile?.displayName || firebaseUser.displayName || 'Customer',
          role: profile?.role || 'CUSTOMER',
        }
      );
      setSupportTitle('');
      setSupportMessage('');
      setSupportDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit support request.');
    } finally {
      setSupportBusy(false);
    }
  };

  return (
    <div className="bg-[#F7FAF9] py-6 sm:py-10 lg:py-14">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {idleWarningSeconds !== null && (
          <div className="bg-amber-600 text-white px-4 py-2.5 rounded-xl flex flex-wrap items-center justify-between gap-3 text-xs">
            <span>
              Inactivity alert: Automatic sign-out in{' '}
              <strong className="font-mono-tabular">{idleWarningSeconds}s</strong>.
            </span>
            <button
              type="button"
              onClick={extendSession}
              className="px-3 py-1.5 min-h-[36px] bg-white text-amber-800 font-semibold rounded-md"
            >
              Stay Signed In
            </button>
          </div>
        )}

        {/* Top Header */}
        <div className="bg-[#0B1F3A] text-white rounded-2xl p-5 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-emerald-300">
              Private Customer Portal · {SITE_CONFIG.brandName}
            </p>
            <h1 className="font-display text-xl sm:text-2xl font-bold break-words">
              Welcome, {profile?.displayName || firebaseUser.displayName || firebaseUser.email}
            </h1>
            <p className="text-xs text-slate-300 leading-relaxed">
              Track your SWM compliance assistance applications, upload requested documents
              privately, and view professional service invoices.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 shrink-0">
            {isStaff && (
              <button
                type="button"
                onClick={() => onNavigate('/admin/dashboard')}
                className="min-h-[44px] px-4 py-2 text-xs font-semibold text-[#0B1F3A] bg-emerald-400 hover:bg-emerald-300 rounded-lg"
              >
                Open Admin Panel
              </button>
            )}
            <button
              type="button"
              onClick={async () => {
                await signOutUser();
                onNavigate('/login');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-white/20 rounded-lg"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* Customer Profile Card */}
        <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Building2 className="w-5 h-5 text-emerald-600" />
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Customer Account Profile
              </h2>
            </div>
            {primaryCustomer && (
              <span className="text-xs font-mono-tabular font-semibold text-emerald-700">
                {primaryCustomer.customerId}
              </span>
            )}
          </div>

          {primaryCustomer ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-slate-500">Company Name</p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">{primaryCustomer.companyName}</p>
              </div>
              <div>
                <p className="text-slate-500">Contact Person &amp; Mobile</p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">
                  {primaryCustomer.contactPerson} ·{' '}
                  <span className="font-mono-tabular">{primaryCustomer.mobileNumber}</span>
                </p>
              </div>
              <div>
                <p className="text-slate-500">Location &amp; Category</p>
                <p className="font-semibold text-[#0B1F3A] mt-0.5">
                  {primaryCustomer.city}, {primaryCustomer.state} ·{' '}
                  {primaryCustomer.registrationCategory}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Assigned Account Manager</p>
                <p className="font-semibold text-emerald-700 mt-0.5">
                  {primaryCustomer.assignedExecutiveName || 'Nyanvi EcoClean Desk'}
                </p>
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <p className="font-semibold text-[#0B1F3A]">
                Your account is active and awaiting staff profile linkage.
              </p>
              <p className="text-slate-600 leading-relaxed">
                After you submit an enquiry via WhatsApp, our Nyanvi EcoClean staff creates your
                customer record and links it to your Portal Account UID below so your applications,
                documents, and invoices appear automatically:
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <code className="px-2.5 py-1 bg-white border border-slate-300 rounded font-mono-tabular text-[11px] text-[#0B1F3A]">
                  {firebaseUser.uid}
                </code>
                <button
                  type="button"
                  onClick={handleCopyUid}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded"
                >
                  <Copy className="w-3 h-3" />
                  <span>{copiedUid ? 'Copied' : 'Copy Account UID'}</span>
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Applications & Reports */}
        <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-emerald-600" />
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              My SWM Applications ({applications.length})
            </h2>
          </div>

          {applications.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No active applications linked to your account yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {applications.map((app) => (
                <div
                  key={app.id}
                  className="p-5 rounded-xl border border-slate-200 space-y-3 bg-slate-50/40"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-mono-tabular font-bold text-emerald-700">
                        {app.applicationId}
                      </p>
                      <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                        {app.applicationCategory}
                      </h3>
                    </div>
                    <span className="text-[11px] font-semibold text-[#0B1F3A] bg-white px-2.5 py-1 rounded border border-slate-200">
                      {app.statusTrack}
                    </span>
                  </div>

                  <div className="text-xs space-y-1">
                    <p>
                      <span className="text-slate-500">Current Stage:</span>{' '}
                      <strong className="text-[#0B1F3A]">{app.status}</strong>
                    </p>
                    {app.officialEvidenceRef && (
                      <p>
                        <span className="text-slate-500">Official Reference:</span>{' '}
                        <strong className="font-mono-tabular text-emerald-700">
                          {app.officialEvidenceRef}
                        </strong>
                      </p>
                    )}
                    <p className="text-[11px] text-slate-500">
                      Target Completion: {app.targetCompletionDate || 'In Progress'} · Created{' '}
                      {formatTimestampDate(app.createdAt)}
                    </p>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setUploadTarget({ app });
                        setUploadCategory('PAN Card');
                        setUploadFile(null);
                      }}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Document</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadAppReport(app)}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Download Report (PDF)</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Private Documents & Verification Status */}
        <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-5 h-5 text-emerald-600" />
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              My Compliance Documents ({documents.length})
            </h2>
          </div>

          {documents.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
              No document requests or uploads on file yet.
            </p>
          ) : (
            <>
              {/* Mobile Document Cards */}
              <div className="md:hidden space-y-3">
                {documents.map((docItem) => {
                  const linkedApp = applications.find(
                    (a) => a.applicationId === docItem.applicationId
                  );
                  return (
                    <div
                      key={docItem.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-mono-tabular text-[11px] font-bold text-emerald-700">
                            {docItem.applicationId}
                          </p>
                          <p className="font-semibold text-[#0B1F3A] mt-0.5">{docItem.category}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {docItem.fileName || 'Pending upload'} (v{docItem.currentVersion})
                          </p>
                        </div>
                        <span
                          className={`shrink-0 font-semibold text-[11px] ${
                            docItem.status === 'Verified'
                              ? 'text-emerald-700'
                              : docItem.status === 'Correction Required' ||
                                  docItem.status === 'Rejected'
                                ? 'text-red-600'
                                : 'text-amber-700'
                          }`}
                        >
                          {docItem.status}
                        </span>
                      </div>
                      {docItem.customerFeedback && (
                        <p className="text-[11px] text-slate-600 bg-white border border-slate-200 rounded-lg p-2.5">
                          {docItem.customerFeedback}
                        </p>
                      )}
                      {(docItem.currentVersion > 0 ||
                        (linkedApp && docItem.status !== 'Verified')) && (
                        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                          {docItem.currentVersion > 0 && (
                            <button
                              type="button"
                              onClick={() => void handlePreviewDoc(docItem)}
                              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 rounded-lg"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>Preview</span>
                            </button>
                          )}
                          {linkedApp && docItem.status !== 'Verified' && (
                            <button
                              type="button"
                              onClick={() => {
                                setUploadTarget({ app: linkedApp, existingDoc: docItem });
                                setUploadCategory(docItem.category);
                                setUploadFile(null);
                              }}
                              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                            >
                              <Upload className="w-3.5 h-3.5" />
                              <span>
                                {docItem.currentVersion > 0 ? 'Re-upload' : 'Upload'}
                              </span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Desktop Document Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="px-4 py-3">Application</th>
                      <th className="px-4 py-3">Document Category</th>
                      <th className="px-4 py-3">Verification Status</th>
                      <th className="px-4 py-3">Feedback</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {documents.map((docItem) => {
                      const linkedApp = applications.find(
                        (a) => a.applicationId === docItem.applicationId
                      );
                      return (
                        <tr key={docItem.id}>
                          <td className="px-4 py-3 font-mono-tabular font-semibold text-[#0B1F3A]">
                            {docItem.applicationId}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-[#0B1F3A]">{docItem.category}</p>
                            <p className="text-[11px] text-slate-500">
                              {docItem.fileName || 'Pending upload'} (v{docItem.currentVersion})
                            </p>
                          </td>
                          <td className="px-4 py-3 font-semibold">
                            <span
                              className={
                                docItem.status === 'Verified'
                                  ? 'text-emerald-700'
                                  : docItem.status === 'Correction Required' ||
                                      docItem.status === 'Rejected'
                                    ? 'text-red-600'
                                    : 'text-amber-700'
                              }
                            >
                              {docItem.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-slate-600">
                            {docItem.customerFeedback || '—'}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {docItem.currentVersion > 0 && (
                                <button
                                  type="button"
                                  onClick={() => void handlePreviewDoc(docItem)}
                                  className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100"
                                  title="Preview Document"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                              )}
                              {linkedApp && docItem.status !== 'Verified' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUploadTarget({ app: linkedApp, existingDoc: docItem });
                                    setUploadCategory(docItem.category);
                                    setUploadFile(null);
                                  }}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                                >
                                  <Upload className="w-3 h-3" />
                                  <span>
                                    {docItem.currentVersion > 0 ? 'Re-upload' : 'Upload'}
                                  </span>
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
            </>
          )}
        </section>

        {/* Phase 4: Compliance Deadlines & Annual Returns Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Upcoming Compliance Deadlines */}
          <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="w-5 h-5 text-emerald-600" />
                <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                  My Compliance Deadlines ({complianceEvents.length})
                </h2>
              </div>
            </div>
            {complianceEvents.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No compliance deadlines scheduled for your account yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {complianceEvents.map((ev) => {
                  const eff = getEffectiveComplianceStatus(ev);
                  return (
                    <div
                      key={ev.id}
                      className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-[#0B1F3A]">{ev.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {ev.category} · {ev.priority} Priority · {ev.financialYear}
                        </p>
                        {ev.notificationSourceRef && (
                          <p className="text-[10px] text-slate-400">
                            Ref: {ev.notificationSourceRef}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-mono-tabular font-bold text-[#0B1F3A]">{ev.dueDate}</p>
                        <span
                          className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                            eff === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : eff === 'Overdue'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {eff}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Annual Returns & Draft PDF Summaries */}
          <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-emerald-600" />
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                My SWM Annual Returns ({annualReturns.length})
              </h2>
            </div>
            {annualReturns.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No SWM Annual Return records prepared for your account yet.
              </p>
            ) : (
              <div className="space-y-3">
                {annualReturns.map((ar) => {
                  const isOfficial =
                    ar.status === 'Officially Submitted' &&
                    Boolean(ar.officialEvidenceRef) &&
                    !ar.isDraft;
                  return (
                    <div
                      key={ar.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50/40 space-y-2 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono-tabular font-bold text-emerald-700">
                            {ar.returnId} · {ar.financialYear}
                          </p>
                          <p className="font-semibold text-[#0B1F3A]">{ar.entityCategory}</p>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                            isOfficial
                              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {!isOfficial && <AlertTriangle className="w-3 h-3" />}
                          <span>{isOfficial ? 'Officially Submitted' : `DRAFT · ${ar.status}`}</span>
                        </span>
                      </div>
                      <p className="text-[11px] font-mono-tabular text-slate-600">
                        Generated: {ar.wasteGeneratedMT} MT · Processed: {ar.wasteProcessedMT} MT ·
                        Recycled: {ar.wasteRecycledMT} MT · Disposed: {ar.wasteDisposedMT} MT
                      </p>
                      {ar.officialEvidenceRef && (
                        <p className="text-[11px] text-emerald-700 font-mono-tabular">
                          Official Filing Ref: {ar.officialEvidenceRef}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => exportAnnualReturnDraftPdf(ar)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>
                          {isOfficial ? 'Download Return Summary PDF' : 'Download Draft PDF Summary'}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Phase 4: Saved Fee Calculator Results & EPR Bazaar Quotations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Saved SWM Fee Calculator Results */}
          <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-emerald-600" />
                <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                  Saved SWM Fee Estimates ({feeCalcRecords.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/swm-fee-calculator')}
                className="text-xs font-semibold text-emerald-700 hover:underline"
              >
                Open Calculator →
              </button>
            </div>
            {feeCalcRecords.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No saved SWM Fee Calculator estimates yet. Use the SWM Fee Calculator to save an
                indicative CPCB fee breakdown.
              </p>
            ) : (
              <div className="space-y-2.5">
                {feeCalcRecords.map((rec) => (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-semibold text-[#0B1F3A]">{rec.entityCategoryLabel}</p>
                      <p className="text-[11px] text-slate-500 font-mono-tabular">
                        {rec.inputValue} {rec.inputUnit} · {rec.slabLabel}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {rec.guidelineSource} · {formatTimestampDate(rec.createdAt)}
                      </p>
                    </div>
                    <div className="text-right font-mono-tabular shrink-0">
                      <p className="font-bold text-emerald-700">
                        {rec.manualVerificationRequired
                          ? 'Manual Verify'
                          : formatInr(rec.totalPortalFeeInr)}
                      </p>
                      <p className="text-[10px] text-slate-500">CPCB Portal Est.</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* EPR Bazaar Service Quotations & Assistance Requests */}
          <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                EPR Bazaar Service Quotations ({quotations.length})
              </h2>
            </div>
            <p className="text-[11px] text-slate-500">
              Private professional assistance quotations from Nyanvi EcoClean Private Limited are
              strictly separate from government CPCB portal fees.
            </p>
            {quotations.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No service quotations requested yet.
              </p>
            ) : (
              <div className="space-y-2.5">
                {quotations.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-slate-200 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="font-mono-tabular font-bold text-[#0B1F3A]">
                        {q.quotationNumber}
                      </p>
                      <p className="font-semibold text-emerald-700">{q.serviceName}</p>
                      {q.calculatorSummary && (
                        <p className="text-[11px] text-slate-500">{q.calculatorSummary}</p>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-mono-tabular font-bold text-[#0B1F3A]">
                        {q.totalServiceQuotationInr !== null
                          ? formatInr(q.totalServiceQuotationInr)
                          : 'Pending Quote'}
                      </p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-slate-100 text-[10px] font-semibold text-slate-700">
                        {q.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Invoices, Support Request & Notifications Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Service Invoices */}
          <section className="lg:col-span-7 bg-white rounded-2xl border border-[#0B1F3A]/10 p-6 space-y-4">
            <div className="flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-emerald-600" />
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                Professional Service Invoices ({invoices.length})
              </h2>
            </div>
            <p className="text-[11px] text-slate-500">
              Invoices below represent private EPR Bazaar (Nyanvi EcoClean Private Limited)
              professional compliance assistance fees and are not government receipts.
            </p>

            {invoices.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No service invoices issued yet.
              </p>
            ) : (
              <div className="space-y-3">
                {invoices.map((inv) => (
                  <div
                    key={inv.id}
                    className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-mono-tabular font-bold text-[#0B1F3A]">
                        {inv.invoiceNumber}
                      </p>
                      <p className="text-slate-600">{inv.serviceDescription}</p>
                      <p className="text-[11px] text-slate-400">Due {inv.dueDate}</p>
                    </div>
                    <div className="text-right font-mono-tabular">
                      <p className="font-bold text-[#0B1F3A]">{formatInr(inv.totalAmount)}</p>
                      <p className="text-[11px] text-emerald-700 font-semibold">
                        Paid: {formatInr(inv.paidAmount)} · {inv.status}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Notifications + Support Request */}
          <div className="lg:col-span-5 space-y-6">
            {/* Notifications */}
            <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-6 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-emerald-600" />
                  <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
                    Notifications ({unreadCount} unread)
                  </h2>
                </div>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500">No notifications yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100 max-h-60 overflow-y-auto">
                  {notifications.map((n) => (
                    <li key={n.id} className="py-2.5 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-emerald-700 text-[11px]">{n.kind}</span>
                        {!n.read && (
                          <button
                            type="button"
                            onClick={() => void markNotificationRead(n.id)}
                            className="text-[11px] font-semibold text-[#0B1F3A] underline"
                          >
                            Mark read
                          </button>
                        )}
                      </div>
                      <p className="font-semibold text-[#0B1F3A]">{n.title}</p>
                      <p className="text-slate-600">{n.message}</p>
                      <p className="text-[10px] text-slate-400 font-mono-tabular">
                        {formatTimestampDateTime(n.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Support Request Form */}
            <section className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-6 space-y-3">
              <div className="flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-emerald-600" />
                <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
                  Submit Support Request
                </h2>
              </div>
              {supportDone && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Support request logged for our compliance team.</span>
                </div>
              )}
              <form onSubmit={handleSubmitSupport} className="space-y-3">
                <input
                  type="text"
                  value={supportTitle}
                  onChange={(e) => setSupportTitle(e.target.value)}
                  placeholder="Subject (e.g., Clarify SPCB Authorization format)"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  required
                />
                {applications.length > 0 && (
                  <select
                    value={supportAppId}
                    onChange={(e) => setSupportAppId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">General Account Query</option>
                    {applications.map((a) => (
                      <option key={a.applicationId} value={a.applicationId}>
                        {a.applicationId} — {a.applicationCategory}
                      </option>
                    ))}
                  </select>
                )}
                <textarea
                  rows={3}
                  value={supportMessage}
                  onChange={(e) => setSupportMessage(e.target.value)}
                  placeholder="Describe how our team can assist you..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  required
                />
                <button
                  type="submit"
                  disabled={supportBusy}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{supportBusy ? 'Submitting...' : 'Submit Support Request'}</span>
                </button>
              </form>
            </section>
          </div>
        </div>
      </div>

      {/* Customer Private Document Upload Modal */}
      {uploadTarget && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setUploadTarget(null);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="sm:hidden flex justify-center pt-2.5 pb-1">
              <div className="w-10 h-1 rounded-full bg-slate-300" />
            </div>
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Upload Compliance Document
              </h3>
              <button
                type="button"
                onClick={() => setUploadTarget(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close upload dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleUploadDoc} className="p-5 sm:p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Application:{' '}
                <strong className="font-mono-tabular text-[#0B1F3A]">
                  {uploadTarget.app.applicationId}
                </strong>
              </p>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Document Category
                </label>
                <select
                  disabled={Boolean(uploadTarget.existingDoc)}
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value as DocumentCategory)}
                  className="w-full px-3 py-2.5 text-xs rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                >
                  {DOCUMENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  PDF / Image File (Max 10 MB) *
                </label>
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg,image/webp"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="w-full text-xs file:mr-3 file:py-2.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-semibold"
                  required
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setUploadTarget(null)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadBusy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {uploadBusy ? 'Uploading...' : 'Upload Privately'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Private Document Preview Modal */}
      {previewData && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/80 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              if (previewData.isObjectUrl) URL.revokeObjectURL(previewData.url);
              setPreviewData(null);
            }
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
                onClick={() => {
                  if (previewData.isObjectUrl) URL.revokeObjectURL(previewData.url);
                  setPreviewData(null);
                }}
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
