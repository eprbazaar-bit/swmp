import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Trash2, X } from 'lucide-react';
import {
  ApplicationRecord,
  EmployeeRecord,
  TASK_PRIORITIES,
  TASK_STATUSES,
  TaskPriority,
  TaskRecord,
  TaskStatus,
  UserRole,
} from '../../types/phase3';
import { createTask, deleteTask, updateTask } from '../../services/firestoreService';

interface TasksTabProps {
  tasks: TaskRecord[];
  applications: ApplicationRecord[];
  employees: EmployeeRecord[];
  actor: { uid: string; email?: string; displayName: string; role: UserRole };
}

export const TasksTab: React.FC<TasksTabProps> = ({
  tasks,
  applications,
  employees,
  actor,
}) => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [onlyOverdue, setOnlyOverdue] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TaskRecord | null>(null);

  const [title, setTitle] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [assignedToName, setAssignedToName] = useState(actor.displayName);
  const [assignedToUid, setAssignedToUid] = useState(actor.uid);
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');

  const [editStatus, setEditStatus] = useState<TaskStatus>('Pending');
  const [editNotes, setEditNotes] = useState('');
  const [busy, setBusy] = useState(false);

  const todayIso = new Date().toISOString().slice(0, 10);
  const activeStaff = useMemo(() => employees.filter((e) => e.active), [employees]);

  const overdueCount = useMemo(
    () => tasks.filter((t) => t.status !== 'Completed' && t.dueDate < todayIso).length,
    [tasks, todayIso]
  );

  const filtered = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter !== 'ALL' && t.status !== statusFilter) return false;
      if (onlyOverdue && !(t.status !== 'Completed' && t.dueDate < todayIso)) return false;
      return true;
    });
  }, [tasks, statusFilter, onlyOverdue, todayIso]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !assignedToName.trim() || !dueDate) return;
    setBusy(true);
    try {
      const linkedApp = applications.find((a) => a.applicationId === applicationId);
      await createTask(
        {
          title,
          applicationId,
          customerId: linkedApp?.customerId || '',
          assignedToUid,
          assignedToName,
          priority,
          dueDate,
          description,
        },
        actor
      );
      setCreateOpen(false);
      setTitle('');
      setDescription('');
      setApplicationId('');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveTaskUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTask) return;
    setBusy(true);
    try {
      await updateTask(
        editingTask.id,
        {
          status: editStatus,
          completionNotes: editNotes,
        },
        actor
      );
      setEditingTask(null);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (taskId: string) => {
    await deleteTask(taskId, actor);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Internal Staff Task Management
          </h2>
          <p className="text-xs text-slate-500">
            Assign compliance follow-ups, track overdue deadlines, and record completion notes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Assign New Task</span>
        </button>
      </div>

      {/* Filters & Overdue Alert */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
        <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap items-center gap-2">
          {(['ALL', ...TASK_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 whitespace-nowrap min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                statusFilter === st
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {st === 'ALL' ? `All (${tasks.length})` : st}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-red-700 cursor-pointer shrink-0">
          <input
            type="checkbox"
            checked={onlyOverdue}
            onChange={(e) => setOnlyOverdue(e.target.checked)}
            className="accent-red-600 w-4 h-4"
          />
          <AlertTriangle className="w-3.5 h-3.5" />
          <span>Overdue Only ({overdueCount})</span>
        </label>
      </div>

      {/* Mobile Task Cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#0B1F3A]/10 px-4 py-10 text-center text-xs text-slate-500">
            No tasks match your current filters.
          </div>
        ) : (
          filtered.map((task) => {
            const overdue = task.status !== 'Completed' && task.dueDate < todayIso;
            return (
              <div
                key={task.id}
                className={`rounded-xl border p-4 space-y-2.5 text-xs ${
                  overdue
                    ? 'bg-red-50/50 border-red-200'
                    : 'bg-white border-[#0B1F3A]/10'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-bold text-[#0B1F3A]">{task.title}</p>
                    {task.applicationId && (
                      <p className="font-mono-tabular text-[11px] font-semibold text-emerald-700">
                        {task.applicationId}
                      </p>
                    )}
                  </div>
                  <span
                    className={`shrink-0 text-[11px] font-semibold ${
                      task.priority === 'Urgent' || task.priority === 'High'
                        ? 'text-red-600'
                        : task.priority === 'Medium'
                          ? 'text-amber-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {task.priority}
                  </span>
                </div>

                {task.description && (
                  <p className="text-[11px] text-slate-600 leading-relaxed">{task.description}</p>
                )}
                {task.completionNotes && (
                  <p className="text-[11px] text-emerald-700 bg-emerald-50/60 border border-emerald-200/60 rounded-lg p-2">
                    Completion Note: {task.completionNotes}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 text-[11px]">
                  <div>
                    <span className="text-slate-400 block">Assignee</span>
                    <span className="font-medium text-slate-700 truncate block">
                      {task.assignedToName}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Due</span>
                    <span
                      className={`font-mono-tabular font-semibold ${
                        overdue ? 'text-red-600' : 'text-slate-700'
                      }`}
                    >
                      {task.dueDate}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Status</span>
                    <span className="font-semibold text-[#0B1F3A]">{task.status}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingTask(task);
                      setEditStatus(task.status);
                      setEditNotes(task.completionNotes || '');
                    }}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Update Task</span>
                  </button>
                  {(actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN') && (
                    <button
                      type="button"
                      onClick={() => void handleDelete(task.id)}
                      aria-label="Delete task"
                      className="min-h-[40px] w-11 inline-flex items-center justify-center text-slate-500 bg-white border border-slate-200 hover:text-red-600 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Task Table */}
      <div className="hidden md:block bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Task &amp; Application</th>
                <th className="px-4 py-3">Assigned To</th>
                <th className="px-4 py-3">Priority</th>
                <th className="px-4 py-3">Due Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-slate-500">
                    No tasks match your current filters.
                  </td>
                </tr>
              ) : (
                filtered.map((task) => {
                  const overdue = task.status !== 'Completed' && task.dueDate < todayIso;
                  return (
                    <tr key={task.id} className={overdue ? 'bg-red-50/40' : 'hover:bg-slate-50/70'}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{task.title}</p>
                        <p className="text-[11px] text-slate-500">
                          {task.applicationId ? (
                            <span className="font-mono-tabular">{task.applicationId} · </span>
                          ) : null}
                          {task.description || 'No additional description'}
                        </p>
                        {task.completionNotes && (
                          <p className="text-[11px] text-emerald-700 mt-0.5">
                            Completion Note: {task.completionNotes}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                        {task.assignedToName}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            task.priority === 'Urgent' || task.priority === 'High'
                              ? 'text-red-600'
                              : task.priority === 'Medium'
                                ? 'text-amber-700'
                                : 'text-slate-600'
                          }`}
                        >
                          {task.priority}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                        <span className={overdue ? 'font-bold text-red-600' : 'text-slate-700'}>
                          {task.dueDate}
                        </span>
                        {overdue && (
                          <span className="block text-[10px] font-semibold text-red-600">
                            OVERDUE
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap font-semibold text-[#0B1F3A]">
                        {task.status}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingTask(task);
                              setEditStatus(task.status);
                              setEditNotes(task.completionNotes || '');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-md"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Update</span>
                          </button>
                          {(actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN') && (
                            <button
                              type="button"
                              onClick={() => void handleDelete(task.id)}
                              title="Delete Task"
                              className="p-1.5 text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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

      {/* Create Task Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setCreateOpen(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Assign Internal Task
              </h3>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close assign task dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Task Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Verify Consent to Operate & GST Certificate"
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Linked Application ID
                  </label>
                  <select
                    value={applicationId}
                    onChange={(e) => setApplicationId(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">General Compliance Task</option>
                    {applications.map((a) => (
                      <option key={a.applicationId} value={a.applicationId}>
                        {a.applicationId} — {a.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Assign Employee *
                  </label>
                  <select
                    value={assignedToName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setAssignedToName(val);
                      const found = activeStaff.find((s) => s.fullName === val);
                      setAssignedToUid(found?.uid || '');
                    }}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value={actor.displayName}>{actor.displayName} (Self)</option>
                    {activeStaff.map((emp) => (
                      <option key={emp.employeeId} value={emp.fullName}>
                        {emp.fullName} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Priority *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    {TASK_PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Due Date *
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>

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
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
                >
                  {busy ? 'Assigning...' : 'Create Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Task Modal */}
      {editingTask && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingTask(null);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Update Task Status
              </h3>
              <button
                type="button"
                onClick={() => setEditingTask(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close update task dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveTaskUpdate} className="p-5 sm:p-6 space-y-4">
              <p className="text-xs font-semibold text-[#0B1F3A]">{editingTask.title}</p>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">Status</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as TaskStatus)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Completion / Progress Notes
                </label>
                <textarea
                  rows={3}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setEditingTask(null)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg"
                >
                  {busy ? 'Saving...' : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
