import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MessageCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {
  ApplicationRecord,
  CustomerRecord,
  EmployeeRecord,
  TASK_PRIORITIES,
  TaskPriority,
  UserRole,
  canSetOfficialStatus,
} from '../../types/phase3';
import {
  COMPLIANCE_CATEGORIES,
  ComplianceCategory,
  ComplianceEventRecord,
  ComplianceEventStatus,
  FINANCIAL_YEARS,
  getEffectiveComplianceStatus,
} from '../../types/phase4';
import {
  createComplianceEvent,
  deleteComplianceEvent,
  updateComplianceEvent,
} from '../../services/phase4Service';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

interface ComplianceCalendarTabProps {
  events: ComplianceEventRecord[];
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  employees: EmployeeRecord[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const ComplianceCalendarTab: React.FC<ComplianceCalendarTabProps> = ({
  events,
  customers,
  applications,
  employees,
  actor,
}) => {
  const canEdit = canSetOfficialStatus(actor.role);
  const today = new Date();
  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [year, setYear] = useState<number>(today.getFullYear());
  const [month, setMonth] = useState<number>(today.getMonth()); // 0-11

  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [customerFilter, setCustomerFilter] = useState('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ComplianceEventRecord | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ComplianceCategory>('BWG Registration');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState(today.toISOString().slice(0, 10));
  const [financialYear, setFinancialYear] = useState(FINANCIAL_YEARS[1]);
  const [customerId, setCustomerId] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [assignedStaffName, setAssignedStaffName] = useState('');
  const [notificationSourceRef, setNotificationSourceRef] = useState('');
  const [notes, setNotes] = useState('');

  const filteredEvents = useMemo(() => {
    return events.filter((ev) => {
      const eff = getEffectiveComplianceStatus(ev);
      if (categoryFilter !== 'ALL' && ev.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && eff !== statusFilter) return false;
      if (customerFilter !== 'ALL' && ev.customerId !== customerFilter) return false;
      return true;
    });
  }, [events, categoryFilter, statusFilter, customerFilter]);

  const monthCalendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: Array<{ day: number | null; iso?: string; items: ComplianceEventRecord[] }> = [];
    for (let i = 0; i < firstDay; i += 1) {
      cells.push({ day: null, items: [] });
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayItems = filteredEvents.filter((ev) => ev.dueDate === iso);
      cells.push({ day: d, iso, items: dayItems });
    }
    return cells;
  }, [year, month, filteredEvents]);

  const yearlyGroups = useMemo(() => {
    return MONTH_NAMES.map((name, idx) => {
      const prefix = `${year}-${String(idx + 1).padStart(2, '0')}`;
      const items = filteredEvents.filter((ev) => ev.dueDate.startsWith(prefix));
      return { name, idx, items };
    });
  }, [year, filteredEvents]);

  const openCreateModal = (presetIso?: string) => {
    setEditing(null);
    setTitle('');
    setCategory('BWG Registration');
    setPriority('Medium');
    setDueDate(presetIso || today.toISOString().slice(0, 10));
    setFinancialYear(FINANCIAL_YEARS[1]);
    setCustomerId(customers[0]?.customerId || '');
    setApplicationId('');
    setAssignedStaffName(actor.displayName);
    setNotificationSourceRef('');
    setNotes('');
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (ev: ComplianceEventRecord) => {
    setEditing(ev);
    setTitle(ev.title);
    setCategory(ev.category);
    setPriority(ev.priority);
    setDueDate(ev.dueDate);
    setFinancialYear(ev.financialYear);
    setCustomerId(ev.customerId);
    setApplicationId(ev.applicationId || '');
    setAssignedStaffName(ev.assignedStaffName || '');
    setNotificationSourceRef(ev.notificationSourceRef || '');
    setNotes(ev.notes || '');
    setError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = customers.find((c) => c.customerId === customerId);
    if (!customer) {
      setError('Select an existing customer to assign this compliance deadline.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (editing) {
        await updateComplianceEvent(
          editing.eventId,
          {
            title,
            category,
            priority,
            dueDate,
            financialYear,
            applicationId,
            assignedStaffName,
            notificationSourceRef,
            notes,
          },
          actor
        );
      } else {
        await createComplianceEvent(
          {
            title,
            category,
            priority,
            dueDate,
            financialYear,
            customerId: customer.customerId,
            customerUid: customer.customerUid || '',
            companyName: customer.companyName,
            applicationId,
            assignedStaffName,
            notificationSourceRef,
            notes,
          },
          actor
        );
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save compliance deadline.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleCompleted = async (ev: ComplianceEventRecord) => {
    const next: ComplianceEventStatus = ev.status === 'Completed' ? 'Upcoming' : 'Completed';
    try {
      await updateComplianceEvent(ev.eventId, { status: next }, actor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update deadline status.');
    }
  };

  const handleDelete = async (ev: ComplianceEventRecord) => {
    try {
      await deleteComplianceEvent(ev.eventId, actor);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete compliance deadline.');
    }
  };

  const customerApps = useMemo(
    () => applications.filter((a) => a.customerId === customerId),
    [applications, customerId]
  );

  return (
    <div className="space-y-5">
      {/* Header & Controls */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A] flex items-center gap-2">
            <CalendarIcon className="w-5 h-5 text-emerald-600" />
            <span>SWM Compliance Calendar</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure customer compliance deadlines exclusively from verified official CPCB/SPCB
            notifications. No statutory due dates are auto-invented.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-3 py-1.5 rounded-md font-semibold ${
                viewMode === 'monthly' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              Monthly View
            </button>
            <button
              type="button"
              onClick={() => setViewMode('yearly')}
              className={`px-3 py-1.5 rounded-md font-semibold ${
                viewMode === 'yearly' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              Yearly View
            </button>
          </div>
          {canEdit && (
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add Deadline</span>
            </button>
          )}
        </div>
      </div>

      {/* Filters & Period Navigation */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (viewMode === 'yearly') setYear((y) => y - 1);
              else if (month === 0) {
                setMonth(11);
                setYear((y) => y - 1);
              } else setMonth((m) => m - 1);
            }}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
            aria-label="Previous period"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="font-display text-sm font-bold text-[#0B1F3A] min-w-[140px] text-center">
            {viewMode === 'monthly' ? `${MONTH_NAMES[month]} ${year}` : `Calendar Year ${year}`}
          </span>
          <button
            type="button"
            onClick={() => {
              if (viewMode === 'yearly') setYear((y) => y + 1);
              else if (month === 11) {
                setMonth(0);
                setYear((y) => y + 1);
              } else setMonth((m) => m + 1);
            }}
            className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50"
            aria-label="Next period"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All Categories</option>
            {COMPLIANCE_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All Statuses</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Overdue">Overdue</option>
            <option value="Completed">Completed</option>
          </select>
          <select
            value={customerFilter}
            onChange={(e) => setCustomerFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 bg-white max-w-[200px]"
          >
            <option value="ALL">All Customers</option>
            {customers.map((c) => (
              <option key={c.customerId} value={c.customerId}>
                {c.companyName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
          {error}
        </div>
      )}

      {/* Monthly Grid View */}
      {viewMode === 'monthly' ? (
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
          <div className="grid grid-cols-7 bg-slate-50 border-b border-slate-200 text-center text-[11px] font-semibold text-slate-500 py-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d}>{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {monthCalendarCells.map((cell, idx) => (
              <div
                key={idx}
                className={`min-h-[96px] p-1.5 sm:p-2 ${
                  cell.day === null ? 'bg-slate-50/50' : 'bg-white'
                }`}
              >
                {cell.day !== null && (
                  <>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-mono-tabular font-semibold text-slate-600">
                        {cell.day}
                      </span>
                      {canEdit && cell.iso && (
                        <button
                          type="button"
                          onClick={() => openCreateModal(cell.iso)}
                          className="text-[10px] text-emerald-700 hover:underline"
                          title={`Add deadline on ${cell.iso}`}
                        >
                          +
                        </button>
                      )}
                    </div>
                    <div className="space-y-1">
                      {cell.items.map((ev) => {
                        const eff = getEffectiveComplianceStatus(ev);
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => canEdit && openEditModal(ev)}
                            className={`w-full text-left px-1.5 py-1 rounded text-[10px] font-semibold truncate block ${
                              eff === 'Completed'
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 line-through'
                                : eff === 'Overdue'
                                  ? 'bg-red-50 text-red-700 border border-red-200'
                                  : 'bg-sky-50 text-sky-800 border border-sky-200'
                            }`}
                            title={`${ev.title} — ${ev.companyName} (${ev.priority})`}
                          >
                            {ev.title}
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* Yearly 12-Month Overview */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {yearlyGroups.map((m) => (
            <div
              key={m.name}
              className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{m.name}</h3>
                <span className="text-xs font-mono-tabular font-semibold text-emerald-700">
                  {m.items.length}
                </span>
              </div>
              {m.items.length === 0 ? (
                <p className="text-[11px] text-slate-400 py-2">No configured deadlines.</p>
              ) : (
                <ul className="space-y-1.5 text-xs">
                  {m.items.map((ev) => {
                    const eff = getEffectiveComplianceStatus(ev);
                    return (
                      <li
                        key={ev.id}
                        className="flex items-start justify-between gap-2 text-[11px]"
                      >
                        <span className="truncate font-medium text-[#0B1F3A]">{ev.title}</span>
                        <span
                          className={`font-mono-tabular shrink-0 font-semibold ${
                            eff === 'Completed'
                              ? 'text-emerald-600'
                              : eff === 'Overdue'
                                ? 'text-red-600'
                                : 'text-sky-700'
                          }`}
                        >
                          {ev.dueDate.slice(8)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Deadline Schedule Table */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
            Configured Deadlines ({filteredEvents.length})
          </h3>
        </div>
        {filteredEvents.length === 0 ? (
          <p className="text-xs text-slate-500 p-8 text-center">
            No compliance deadlines configured yet. Click &ldquo;Add Deadline&rdquo; using verified
            official notification dates.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase text-slate-500">
                  <th className="px-4 py-3">Due Date</th>
                  <th className="px-4 py-3">Deadline &amp; Category</th>
                  <th className="px-4 py-3">Customer / App</th>
                  <th className="px-4 py-3">Priority &amp; Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEvents.map((ev) => {
                  const eff = getEffectiveComplianceStatus(ev);
                  const cust = customers.find((c) => c.customerId === ev.customerId);
                  const waReminder = cust?.mobileNumber
                    ? buildWhatsAppUrl(
                        cust.mobileNumber.replace(/[^\d]/g, ''),
                        `Hello ${cust.contactPerson}, compliance reminder from Nyanvi EcoClean (SWM EPR BAZAAR): "${ev.title}" (${ev.category}) is scheduled for ${ev.dueDate}. Please ensure required records are ready.`
                      )
                    : '';
                  return (
                    <tr key={ev.id}>
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-[#0B1F3A] whitespace-nowrap">
                        {ev.dueDate}
                        <span className="block text-[10px] text-slate-400">{ev.financialYear}</span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{ev.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {ev.category}
                          {ev.notificationSourceRef ? ` · Ref: ${ev.notificationSourceRef}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0B1F3A]">{ev.companyName}</p>
                        <p className="text-[11px] font-mono-tabular text-slate-500">
                          {ev.applicationId || ev.customerId}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded font-semibold text-[11px] mr-1.5 ${
                            eff === 'Completed'
                              ? 'bg-emerald-50 text-emerald-700'
                              : eff === 'Overdue'
                                ? 'bg-red-50 text-red-700'
                                : 'bg-sky-50 text-sky-700'
                          }`}
                        >
                          {eff}
                        </span>
                        <span className="text-[11px] text-slate-600">{ev.priority}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {waReminder && (
                            <a
                              href={waReminder}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded text-emerald-700 hover:bg-emerald-50"
                              title="Open prefilled WhatsApp reminder (manual send)"
                            >
                              <MessageCircle className="w-4 h-4" />
                            </a>
                          )}
                          {canEdit && (
                            <>
                              <button
                                type="button"
                                onClick={() => void handleToggleCompleted(ev)}
                                className="p-1.5 rounded text-emerald-700 hover:bg-emerald-50"
                                title={
                                  ev.status === 'Completed'
                                    ? 'Reopen Deadline'
                                    : 'Mark Completed'
                                }
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditModal(ev)}
                                className="p-1.5 rounded text-slate-600 hover:bg-slate-100"
                                title="Edit"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => void handleDelete(ev)}
                                className="p-1.5 rounded text-red-600 hover:bg-red-50"
                                title="Delete"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </>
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

      {/* Add / Edit Deadline Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 flex items-center justify-center p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                {editing ? 'Edit Compliance Deadline' : 'Add Compliance Deadline'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-5 space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">Deadline Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., BWG Annual Return Filing — FY 2025-26"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Category *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ComplianceCategory)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {COMPLIANCE_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Priority *</label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Verified Due Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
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
                  <label className="block font-semibold text-[#0B1F3A] mb-1">Customer *</label>
                  <select
                    required
                    disabled={Boolean(editing)}
                    value={customerId}
                    onChange={(e) => {
                      setCustomerId(e.target.value);
                      setApplicationId('');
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
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Linked Application (Optional)
                  </label>
                  <select
                    value={applicationId}
                    onChange={(e) => setApplicationId(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">General Customer Deadline</option>
                    {customerApps.map((a) => (
                      <option key={a.applicationId} value={a.applicationId}>
                        {a.applicationId} — {a.applicationCategory}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Assigned Staff Member
                  </label>
                  <select
                    value={assignedStaffName}
                    onChange={(e) => setAssignedStaffName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                  >
                    <option value={actor.displayName}>{actor.displayName}</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.fullName}>
                        {emp.fullName} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-[#0B1F3A] mb-1">
                    Official Notification Reference
                  </label>
                  <input
                    type="text"
                    value={notificationSourceRef}
                    onChange={(e) => setNotificationSourceRef(e.target.value)}
                    placeholder="e.g., CPCB Notice dated ..."
                    className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-[#0B1F3A] mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300"
                  placeholder="Instructions or checklist reminders..."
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
                  {busy ? 'Saving...' : editing ? 'Save Changes' : 'Create Deadline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
