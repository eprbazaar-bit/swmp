import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Edit3,
  FileText,
  Lock,
  MessageCircle,
  Plus,
  Search,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  APPLICATION_CATEGORIES,
  APPLICATION_STATUSES,
  ApplicationCategory,
  ApplicationRecord,
  ApplicationStatus,
  CustomerRecord,
  DOCUMENT_CATEGORIES,
  DocumentRecordItem,
  EmployeeRecord,
  UserRole,
  canManageApplications,
  canSetOfficialStatus,
  formatTimestampDate,
  isOfficialAuthorityStatus,
} from '../../types/phase3';
import { createApplication, updateApplication } from '../../services/firestoreService';
import {
  buildContactCustomerWhatsAppLink,
  buildDocumentReminderWhatsAppLink,
  buildStatusUpdateWhatsAppLink,
} from '../../utils/staffWhatsapp';

interface ApplicationsTabProps {
  applications: ApplicationRecord[];
  customers: CustomerRecord[];
  documents: DocumentRecordItem[];
  employees: EmployeeRecord[];
  actor: { uid: string; email?: string; role: UserRole };
}

export const ApplicationsTab: React.FC<ApplicationsTabProps> = ({
  applications,
  customers,
  documents,
  employees,
  actor,
}) => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [newCategory, setNewCategory] = useState<ApplicationCategory>('Bulk Waste Generator');
  const [newExecId, setNewExecId] = useState('');
  const [newTargetDate, setNewTargetDate] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newChecklist, setNewChecklist] = useState<string[]>([
    'PAN Card',
    'GST Certificate',
    'Address Proof',
    'Authorization Letter',
  ]);

  const [editingApp, setEditingApp] = useState<ApplicationRecord | null>(null);
  const [editStatus, setEditStatus] = useState<ApplicationStatus>('Customer Created');
  const [editExecId, setEditExecId] = useState('');
  const [editTargetDate, setEditTargetDate] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editEvidenceRef, setEditEvidenceRef] = useState('');
  const [editEvidenceNote, setEditEvidenceNote] = useState('');
  const [editChecklist, setEditChecklist] = useState<string[]>([]);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const customerMap = useMemo(() => {
    const m = new Map<string, CustomerRecord>();
    customers.forEach((c) => m.set(c.customerId, c));
    return m;
  }, [customers]);

  const activeStaff = useMemo(() => employees.filter((e) => e.active), [employees]);
  const officialAllowed = canSetOfficialStatus(actor.role);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (categoryFilter !== 'ALL' && a.applicationCategory !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (!q) return true;
      return (
        a.applicationId.toLowerCase().includes(q) ||
        a.companyName.toLowerCase().includes(q) ||
        a.customerId.toLowerCase().includes(q) ||
        a.state.toLowerCase().includes(q)
      );
    });
  }, [applications, search, categoryFilter, statusFilter]);

  const toggleChecklistItem = (
    list: string[],
    setter: React.Dispatch<React.SetStateAction<string[]>>,
    item: string
  ) => {
    if (list.includes(item)) {
      setter(list.filter((i) => i !== item));
    } else {
      setter([...list, item]);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cust = customerMap.get(selectedCustomerId);
    if (!cust) {
      setError('Select an existing customer record first.');
      return;
    }
    const exec = activeStaff.find((s) => s.employeeId === newExecId);
    setSaving(true);
    try {
      await createApplication(
        {
          customer: cust,
          applicationCategory: newCategory,
          assignedExecutiveId: exec?.employeeId || cust.assignedExecutiveId || '',
          assignedExecutiveName: exec?.fullName || cust.assignedExecutiveName || '',
          targetCompletionDate: newTargetDate,
          internalNotes: newNotes,
          checklist: newChecklist,
          status: 'Customer Created',
        },
        actor
      );
      setCreateOpen(false);
      setSelectedCustomerId('');
      setNewNotes('');
      setNewTargetDate('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create application.');
    } finally {
      setSaving(false);
    }
  };

  const openEdit = (app: ApplicationRecord) => {
    setEditingApp(app);
    setEditStatus(app.status);
    setEditExecId(app.assignedExecutiveId || '');
    setEditTargetDate(app.targetCompletionDate || '');
    setEditNotes(app.internalNotes || '');
    setEditEvidenceRef(app.officialEvidenceRef || '');
    setEditEvidenceNote(app.officialEvidenceNote || '');
    setEditChecklist(app.checklist || []);
    setError('');
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingApp) return;
    setError('');

    const selectingOfficial = isOfficialAuthorityStatus(editStatus);
    if (selectingOfficial) {
      if (!officialAllowed) {
        setError(
          'Only Super Admin, Admin, or Compliance Manager can set Official Authority statuses (stages 9–12).'
        );
        return;
      }
      if (editEvidenceRef.trim().length < 3) {
        setError(
          'Official Authority statuses require supporting official evidence (e.g., CPCB/SPCB Application Acknowledgement or Reference Number).'
        );
        return;
      }
    }

    const exec = activeStaff.find((s) => s.employeeId === editExecId);
    setSaving(true);
    try {
      const payload =
        actor.role === 'DOCUMENTATION_EXECUTIVE'
          ? {
              status: editStatus,
              targetCompletionDate: editTargetDate,
              internalNotes: editNotes,
              checklist: editChecklist,
            }
          : {
              status: editStatus,
              assignedExecutiveId: exec?.employeeId || '',
              assignedExecutiveName: exec?.fullName || '',
              targetCompletionDate: editTargetDate,
              internalNotes: editNotes,
              officialEvidenceRef: editEvidenceRef,
              officialEvidenceNote: editEvidenceNote,
              checklist: editChecklist,
            };

      await updateApplication(editingApp.applicationId, payload, actor);
      setEditingApp(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update application.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Application Tracking Workflow
          </h2>
          <p className="text-xs text-slate-500">
            13-stage tracking strictly separating Internal Assistance statuses from Official
            Government Authority statuses (stages 9–12 require Compliance/Admin role + official
            reference evidence).
          </p>
        </div>
        {canManageApplications(actor.role) && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setCreateOpen(true);
            }}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Application</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-5 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Application ID, Company, Customer ID, State..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All 9 Categories</option>
            {APPLICATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All 13 Status Stages</option>
            {APPLICATION_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Application Cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#0B1F3A]/10 px-4 py-10 text-center text-xs text-slate-500">
            No applications found. Create a customer first, then add an SWM application.
          </div>
        ) : (
          filtered.map((app) => {
            const cust = customerMap.get(app.customerId);
            const appDocs = documents.filter((d) => d.applicationId === app.applicationId);
            const missingDocs = (app.checklist || []).filter(
              (cat) => !appDocs.some((d) => d.category === cat && d.status === 'Verified')
            );
            const official = isOfficialAuthorityStatus(app.status);

            return (
              <div
                key={app.id}
                className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[11px] font-bold text-[#0B1F3A]">
                      {app.applicationId}{' '}
                      <span className="text-slate-400 font-normal">· {app.customerId}</span>
                    </p>
                    <p className="font-display text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                      {app.companyName}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {app.applicationCategory} · {app.state}
                    </p>
                  </div>
                </div>

                <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                  <p
                    className={`text-[10px] font-semibold uppercase tracking-wide ${
                      official ? 'text-[#0B1F3A]' : 'text-emerald-700'
                    }`}
                  >
                    {app.statusTrack}
                  </p>
                  <p className="font-semibold text-[#0B1F3A]">{app.status}</p>
                  {app.officialEvidenceRef && (
                    <p className="text-[11px] font-mono-tabular text-slate-500">
                      Ref: {app.officialEvidenceRef}
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <div>
                    <span className="text-slate-400 block">Executive</span>
                    <span className="font-medium text-slate-700">
                      {app.assignedExecutiveName || 'Unassigned'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Target Date</span>
                    <span className="font-mono-tabular font-medium text-slate-700">
                      {app.targetCompletionDate || '—'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                  {canManageApplications(actor.role) && (
                    <button
                      type="button"
                      onClick={() => openEdit(app)}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Manage</span>
                    </button>
                  )}
                  {cust && (
                    <>
                      <a
                        href={buildDocumentReminderWhatsAppLink(cust, app, missingDocs)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Doc WA</span>
                      </a>
                      <a
                        href={buildStatusUpdateWhatsAppLink(cust, app)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Status WA</span>
                      </a>
                    </>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Application ID</th>
                <th className="px-4 py-3">Company &amp; Category</th>
                <th className="px-4 py-3">Workflow Track &amp; Status</th>
                <th className="px-4 py-3">Assigned Executive</th>
                <th className="px-4 py-3">Target Date</th>
                <th className="px-4 py-3 text-right">Actions &amp; WhatsApp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    No applications found. Create a customer first, then add an SWM application.
                  </td>
                </tr>
              ) : (
                filtered.map((app) => {
                  const cust = customerMap.get(app.customerId);
                  const appDocs = documents.filter((d) => d.applicationId === app.applicationId);
                  const missingDocs = (app.checklist || []).filter(
                    (cat) => !appDocs.some((d) => d.category === cat && d.status === 'Verified')
                  );
                  const official = isOfficialAuthorityStatus(app.status);

                  return (
                    <tr key={app.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-mono-tabular font-semibold text-[#0B1F3A]">
                          {app.applicationId}
                        </p>
                        <p className="text-[11px] font-mono-tabular text-slate-400">
                          {app.customerId}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{app.companyName}</p>
                        <p className="text-[11px] text-slate-500">
                          {app.applicationCategory} · {app.state}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p
                          className={`text-[10px] font-semibold uppercase tracking-wide ${
                            official ? 'text-[#0B1F3A]' : 'text-emerald-700'
                          }`}
                        >
                          {app.statusTrack}
                        </p>
                        <p className="font-semibold text-[#0B1F3A]">{app.status}</p>
                        {app.officialEvidenceRef && (
                          <p className="text-[11px] font-mono-tabular text-slate-500">
                            Ref: {app.officialEvidenceRef}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {app.assignedExecutiveName || (
                          <span className="text-slate-400">Unassigned</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-slate-600 whitespace-nowrap">
                        <div>{app.targetCompletionDate || '—'}</div>
                        <div className="text-[11px] text-slate-400">
                          Created {formatTimestampDate(app.createdAt)}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {canManageApplications(actor.role) && (
                            <button
                              type="button"
                              onClick={() => openEdit(app)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-md"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Manage</span>
                            </button>
                          )}
                          {cust && (
                            <>
                              <a
                                href={buildDocumentReminderWhatsAppLink(cust, app, missingDocs)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Send Document Reminder via WhatsApp"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md"
                              >
                                <FileText className="w-3 h-3" />
                                <span>Doc Reminder</span>
                              </a>
                              <a
                                href={buildStatusUpdateWhatsAppLink(cust, app)}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Send Application Status Update via WhatsApp"
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md"
                              >
                                <MessageCircle className="w-3 h-3" />
                                <span>Status WA</span>
                              </a>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Application Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="sticky top-0 z-10 bg-white px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Create Internal SWM Application
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close create application dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Select Customer *
                  </label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    required
                  >
                    <option value="">-- Choose a customer --</option>
                    {customers.map((c) => (
                      <option key={c.customerId} value={c.customerId}>
                        {c.customerId} — {c.companyName} ({c.state})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Application Category *
                  </label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ApplicationCategory)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    {APPLICATION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Assigned Executive
                  </label>
                  <select
                    value={newExecId}
                    onChange={(e) => setNewExecId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">Use Customer Account Manager</option>
                    {activeStaff.map((s) => (
                      <option key={s.employeeId} value={s.employeeId}>
                        {s.fullName} ({s.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={newTargetDate}
                    onChange={(e) => setNewTargetDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-2">
                  Required Document Checklist
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-44 overflow-y-auto p-3 rounded-lg bg-slate-50 border border-slate-200">
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <label key={cat} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={newChecklist.includes(cat)}
                        onChange={() => toggleChecklistItem(newChecklist, setNewChecklist, cat)}
                        className="accent-emerald-600"
                      />
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Internal Processing Notes
                </label>
                <textarea
                  rows={3}
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  placeholder="WhatsApp enquiry summary, facility capacity notes, or special requirements..."
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
                >
                  {saving ? 'Creating...' : 'Create Application'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage / Update Application Modal */}
      {editingApp && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingApp(null);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="sticky top-0 z-10 bg-white px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-mono-tabular font-semibold text-emerald-700">
                  {editingApp.applicationId} · {editingApp.customerId}
                </p>
                <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                  {editingApp.companyName} ({editingApp.applicationCategory})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingApp(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close manage application dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="p-6 space-y-4">
              {/* Dual Status Track Selector */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-bold text-[#0B1F3A]">
                    Application Workflow Stage (1–13)
                  </label>
                  <span className="text-[11px] font-semibold text-emerald-700">
                    Track:{' '}
                    {isOfficialAuthorityStatus(editStatus)
                      ? 'Official Authority'
                      : 'Internal Assistance'}
                  </span>
                </div>

                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as ApplicationStatus)}
                  className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                >
                  <optgroup label="Internal Assistance Workflow (Stages 1–8 & 13)">
                    {APPLICATION_STATUSES.filter((s) => !isOfficialAuthorityStatus(s)).map(
                      (status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      )
                    )}
                  </optgroup>
                  <optgroup label="Official Government Authority Status (Stages 9–12 — Evidence Required)">
                    {APPLICATION_STATUSES.filter((s) => isOfficialAuthorityStatus(s)).map(
                      (status) => (
                        <option key={status} value={status} disabled={!officialAllowed}>
                          {status} {!officialAllowed ? '(Compliance/Admin Only)' : ''}
                        </option>
                      )
                    )}
                  </optgroup>
                </select>

                {isOfficialAuthorityStatus(editStatus) && (
                  <div className="p-3.5 rounded-lg bg-[#0B1F3A]/5 border border-[#0B1F3A]/15 space-y-3">
                    <div className="flex items-start gap-2">
                      <ShieldAlert className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
                      <p className="text-[11px] text-[#0B1F3A] leading-relaxed">
                        <strong>Official Authority Verification Gate:</strong> Stages 9–12 represent
                        official government portal status and may only be recorded with a valid
                        official acknowledgement / reference number.
                      </p>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                        Supporting Official Reference / Acknowledgement Number *
                      </label>
                      <input
                        type="text"
                        value={editEvidenceRef}
                        onChange={(e) => setEditEvidenceRef(e.target.value)}
                        placeholder="e.g., CPCB/SWM/ACK/2026/004821"
                        className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 bg-white"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                        Official Evidence Remarks
                      </label>
                      <input
                        type="text"
                        value={editEvidenceNote}
                        onChange={(e) => setEditEvidenceNote(e.target.value)}
                        placeholder="Portal submission receipt date, authority remarks..."
                        className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                    </div>
                  </div>
                )}

                {!officialAllowed && (
                  <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      Official Government Authority statuses (9–12) are restricted to Super Admin,
                      Admin, and Compliance Manager.
                    </span>
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {actor.role !== 'DOCUMENTATION_EXECUTIVE' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                      Assigned Executive
                    </label>
                    <select
                      value={editExecId}
                      onChange={(e) => setEditExecId(e.target.value)}
                      className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="">Unassigned</option>
                      {activeStaff.map((s) => (
                        <option key={s.employeeId} value={s.employeeId}>
                          {s.fullName} ({s.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    value={editTargetDate}
                    onChange={(e) => setEditTargetDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] mb-2">
                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Document Checklist</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto p-3 rounded-lg bg-slate-50 border border-slate-200">
                  {DOCUMENT_CATEGORIES.map((cat) => (
                    <label key={cat} className="flex items-center gap-2 text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={editChecklist.includes(cat)}
                        onChange={() => toggleChecklistItem(editChecklist, setEditChecklist, cat)}
                        className="accent-emerald-600"
                      />
                      <span>{cat}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Internal Notes (Staff Only)
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

              {/* Staff WhatsApp Quick Actions */}
              {customerMap.get(editingApp.customerId) && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
                  <p className="text-[11px] font-semibold text-[#0B1F3A]">
                    Staff WhatsApp Actions (Pre-filled — Review &amp; Send Manually)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <a
                      href={buildContactCustomerWhatsAppLink(
                        customerMap.get(editingApp.customerId)!
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>Contact Customer</span>
                    </a>
                    <a
                      href={buildStatusUpdateWhatsAppLink(
                        customerMap.get(editingApp.customerId)!,
                        {
                          ...editingApp,
                          status: editStatus,
                          statusTrack: isOfficialAuthorityStatus(editStatus)
                            ? 'Official Authority'
                            : 'Internal Assistance',
                          officialEvidenceRef: editEvidenceRef,
                        }
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-white border border-emerald-300 hover:bg-emerald-100 rounded-lg"
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-emerald-700" />
                      <span>Send Application Status Update</span>
                    </a>
                  </div>
                </div>
              )}

              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingApp(null)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] disabled:opacity-50 rounded-lg"
                >
                  {saving ? 'Updating...' : 'Save Application Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
