import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Plus,
  Shield,
  ShieldCheck,
  Trash2,
  UserCog,
  X,
} from 'lucide-react';
import {
  AuditLogRecord,
  EmployeeRecord,
  STAFF_ROLES,
  STAFF_ROLE_LABELS,
  StaffRole,
  UserProfileRecord,
  UserRole,
  canManageStaff,
  canViewAuditLogs,
  formatTimestampDateTime,
} from '../../types/phase3';
import {
  createEmployee,
  deleteEmployee,
  updateEmployee,
  updateUserRoleAndStatus,
} from '../../services/firestoreService';
import { useAuth } from '../../context/AuthContext';
import { buildTotpAuthUri, generateTotpCode, generateTotpSecret } from '../../utils/totp';

interface StaffTabProps {
  employees: EmployeeRecord[];
  users: UserProfileRecord[];
  auditLogs: AuditLogRecord[];
  actor: { uid: string; email?: string; role: UserRole };
}

export const StaffTab: React.FC<StaffTabProps> = ({
  employees,
  users,
  auditLogs,
  actor,
}) => {
  const { profile, enableTwoFactor, disableTwoFactor } = useAuth();
  const [subTab, setSubTab] = useState<'directory' | 'roles' | 'security' | 'audit'>('directory');

  const [addOpen, setAddOpen] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<StaffRole>('DOCUMENTATION_EXECUTIVE');
  const [department, setDepartment] = useState('SWM Compliance Desk');
  const [twoFactorRequired, setTwoFactorRequired] = useState(true);

  // Personal 2FA setup state
  const [setupSecret, setSetupSecret] = useState('');
  const [previewCode, setPreviewCode] = useState('');
  const [verifyInput, setVerifyInput] = useState('');
  const [securityMsg, setSecurityMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canManage = canManageStaff(actor.role);
  const isSuper = actor.role === 'SUPER_ADMIN';

  useEffect(() => {
    if (!setupSecret) {
      setPreviewCode('');
      return;
    }
    const updateCode = async () => {
      const code = await generateTotpCode(setupSecret);
      setPreviewCode(code);
    };
    void updateCode();
    const timer = window.setInterval(() => void updateCode(), 5000);
    return () => window.clearInterval(timer);
  }, [setupSecret]);

  const handleAddEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!fullName.trim() || !email.includes('@')) {
      setError('Enter staff full name and valid email.');
      return;
    }
    setBusy(true);
    try {
      await createEmployee(
        {
          fullName,
          email,
          phone,
          role,
          department,
          twoFactorRequired,
        },
        actor
      );
      setAddOpen(false);
      setFullName('');
      setEmail('');
      setPhone('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to add employee.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggleEmployeeActive = async (emp: EmployeeRecord) => {
    await updateEmployee(emp.employeeId, { active: !emp.active }, actor);
  };

  const handleRoleChangeUser = async (u: UserProfileRecord, nextRole: UserRole) => {
    await updateUserRoleAndStatus(
      u.uid,
      { role: nextRole, active: u.active, customerId: u.customerId },
      actor
    );
  };

  const handleToggleUserActive = async (u: UserProfileRecord) => {
    await updateUserRoleAndStatus(
      u.uid,
      { role: u.role, active: !u.active, customerId: u.customerId },
      actor
    );
  };

  const handleEnable2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityMsg('');
    setError('');
    const ok = await enableTwoFactor(setupSecret, verifyInput);
    if (ok) {
      setSecurityMsg('Two-Factor Authentication (TOTP) is now enabled for your account.');
      setSetupSecret('');
      setVerifyInput('');
    } else {
      setError('Verification code did not match. Enter the 6-digit code from your authenticator app.');
    }
  };

  const handleDisable2FA = async () => {
    await disableTwoFactor();
    setSecurityMsg('Two-Factor Authentication has been disabled for your account.');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Staff RBAC, 2FA Security &amp; Audit Trail
          </h2>
          <p className="text-xs text-slate-500">
            Manage internal staff roles (Super Admin, Admin, Compliance Manager, Documentation
            Executive, Customer Support, Finance Manager), personal 2FA, and immutable audit logs.
          </p>
        </div>
        {canManage && subTab === 'directory' && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setAddOpen(true);
            }}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Staff Member</span>
          </button>
        )}
      </div>

      {/* Sub-navigation */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSubTab('directory')}
          className={`shrink-0 whitespace-nowrap min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg ${
            subTab === 'directory'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          Staff Directory ({employees.length})
        </button>
        {isSuper && (
          <button
            type="button"
            onClick={() => setSubTab('roles')}
            className={`shrink-0 whitespace-nowrap min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg ${
              subTab === 'roles'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Authenticated Accounts &amp; Roles ({users.length})
          </button>
        )}
        <button
          type="button"
          onClick={() => setSubTab('security')}
          className={`shrink-0 whitespace-nowrap min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg ${
            subTab === 'security'
              ? 'bg-[#0B1F3A] text-white'
              : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          My 2FA &amp; Session Security
        </button>
        {canViewAuditLogs(actor.role) && (
          <button
            type="button"
            onClick={() => setSubTab('audit')}
            className={`shrink-0 whitespace-nowrap min-h-[40px] px-3.5 py-2 text-xs font-semibold rounded-lg ${
              subTab === 'audit'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-700'
            }`}
          >
            Audit Logs ({auditLogs.length})
          </button>
        )}
      </div>

      {/* 1. Staff Directory */}
      {subTab === 'directory' && (
        <>
          {/* Mobile Staff Cards */}
          <div className="md:hidden space-y-3">
            {employees.length === 0 ? (
              <div className="bg-white rounded-xl border border-[#0B1F3A]/10 px-4 py-10 text-center text-xs text-slate-500">
                No staff records added yet. Tap <strong>Add Staff Member</strong> to populate the
                internal directory for account manager and task assignments.
              </div>
            ) : (
              employees.map((emp) => (
                <div
                  key={emp.id}
                  className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 space-y-2.5 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono-tabular text-[11px] font-bold text-[#0B1F3A]">
                        {emp.employeeId}
                      </p>
                      <p className="font-display text-sm font-bold text-[#0B1F3A] truncate">
                        {emp.fullName}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {emp.email} {emp.phone ? `· ${emp.phone}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 text-[11px] font-semibold ${
                        emp.active ? 'text-emerald-700' : 'text-slate-400'
                      }`}
                    >
                      {emp.active ? 'Active' : 'Suspended'}
                    </span>
                  </div>
                  <div className="text-[11px] pt-2 border-t border-slate-100">
                    <p className="font-semibold text-emerald-700">{STAFF_ROLE_LABELS[emp.role]}</p>
                    <p className="text-slate-500">{emp.department || '—'}</p>
                  </div>
                  {(canManage || isSuper) && (
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                      {canManage && (
                        <button
                          type="button"
                          onClick={() => void handleToggleEmployeeActive(emp)}
                          className="flex-1 min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                        >
                          {emp.active ? 'Suspend' : 'Activate'}
                        </button>
                      )}
                      {isSuper && (
                        <button
                          type="button"
                          onClick={() => void deleteEmployee(emp.employeeId, actor)}
                          aria-label="Delete staff record"
                          className="min-h-[40px] w-11 inline-flex items-center justify-center text-slate-500 bg-white border border-slate-200 hover:text-red-600 rounded-lg"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          {/* Desktop Staff Table */}
          <div className="hidden md:block bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
            <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Employee ID</th>
                  <th className="px-4 py-3">Full Name &amp; Contact</th>
                  <th className="px-4 py-3">Role &amp; Department</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {employees.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      No staff records added yet. Click <strong>Add Staff Member</strong> to
                      populate the internal directory for account manager and task assignments.
                    </td>
                  </tr>
                ) : (
                  employees.map((emp) => (
                    <tr key={emp.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono-tabular font-semibold text-[#0B1F3A]">
                        {emp.employeeId}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{emp.fullName}</p>
                        <p className="text-[11px] text-slate-500">
                          {emp.email} {emp.phone ? `· ${emp.phone}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-emerald-700">
                          {STAFF_ROLE_LABELS[emp.role]}
                        </p>
                        <p className="text-[11px] text-slate-500">{emp.department || '—'}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`font-semibold ${
                            emp.active ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {emp.active ? 'Active' : 'Suspended'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          {canManage && (
                            <button
                              type="button"
                              onClick={() => void handleToggleEmployeeActive(emp)}
                              className="px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-md"
                            >
                              {emp.active ? 'Suspend' : 'Activate'}
                            </button>
                          )}
                          {isSuper && (
                            <button
                              type="button"
                              onClick={() => void deleteEmployee(emp.employeeId, actor)}
                              className="p-1 text-slate-400 hover:text-red-600"
                              title="Delete Staff Record"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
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
        </>
      )}

      {/* 2. Super Admin User Role Management */}
      {subTab === 'roles' && isSuper && (
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
            Assign official Firebase RBAC roles to signed-in users. Copy a Customer&apos;s{' '}
            <strong>UID</strong> into their Customer Record to grant Customer Dashboard access.
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">User &amp; UID</th>
                  <th className="px-4 py-3">Assigned Role</th>
                  <th className="px-4 py-3">2FA</th>
                  <th className="px-4 py-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B1F3A]">
                        {u.displayName} ({u.email})
                      </p>
                      <p className="text-[11px] font-mono-tabular text-slate-400">UID: {u.uid}</p>
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={u.uid === actor.uid}
                        onChange={(e) => void handleRoleChangeUser(u, e.target.value as UserRole)}
                        className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                      >
                        <option value="CUSTOMER">Customer</option>
                        {STAFF_ROLES.map((r) => (
                          <option key={r} value={r}>
                            {STAFF_ROLE_LABELS[r]}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-700">
                      {u.twoFactorEnabled ? 'Enabled' : 'Off'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        disabled={u.uid === actor.uid}
                        onClick={() => void handleToggleUserActive(u)}
                        className="px-2.5 py-1 text-[11px] font-semibold rounded-md bg-slate-100 hover:bg-slate-200 disabled:opacity-40"
                      >
                        {u.active ? 'Active (Click to Disable)' : 'Disabled (Activate)'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 3. Personal Two-Factor Authentication (TOTP) */}
      {subTab === 'security' && (
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-6 max-w-2xl space-y-5">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-emerald-700" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                Two-Factor Authentication (TOTP Authenticator)
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                Protect your admin session with RFC-6238 6-digit authenticator codes (compatible with
                Google Authenticator, Microsoft Authenticator, and Authy).
              </p>
            </div>
          </div>

          {securityMsg && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center gap-2 text-xs text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{securityMsg}</span>
            </div>
          )}
          {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

          {profile?.twoFactorEnabled ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-emerald-900">2FA is Active on Your Account</p>
                <p className="text-[11px] text-emerald-800">
                  Every new admin session will require your 6-digit authenticator code.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleDisable2FA()}
                className="w-full sm:w-auto min-h-[42px] px-3.5 py-2 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg shrink-0"
              >
                Disable 2FA
              </button>
            </div>
          ) : !setupSecret ? (
            <button
              type="button"
              onClick={() => {
                setSetupSecret(generateTotpSecret());
                setError('');
                setSecurityMsg('');
              }}
              className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg"
            >
              <KeyRound className="w-4 h-4" />
              <span>Configure Authenticator 2FA</span>
            </button>
          ) : (
            <form onSubmit={handleEnable2FA} className="space-y-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
              <div className="space-y-1.5 text-xs">
                <p className="font-semibold text-[#0B1F3A]">
                  Step 1: Add this setup key to your Authenticator App
                </p>
                <p className="font-mono-tabular text-sm font-bold text-emerald-800 bg-white px-3 py-2 rounded-lg border border-slate-300 select-all">
                  {setupSecret}
                </p>
                <p className="text-[11px] text-slate-500 break-all">
                  URI: <span className="font-mono-tabular">{buildTotpAuthUri(profile?.email || '', setupSecret)}</span>
                </p>
                {previewCode && (
                  <p className="text-[11px] text-slate-500">
                    Current verification window code (for initial check):{' '}
                    <span className="font-mono-tabular font-bold text-[#0B1F3A]">{previewCode}</span>
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Step 2: Enter 6-Digit Code to Activate *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={verifyInput}
                  onChange={(e) => setVerifyInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-44 px-3 py-2 text-center font-mono-tabular tracking-widest text-sm rounded-lg border border-slate-300 bg-white"
                  required
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  Verify &amp; Enable 2FA
                </button>
                <button
                  type="button"
                  onClick={() => setSetupSecret('')}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="pt-4 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <Shield className="w-4 h-4 text-[#0B1F3A] shrink-0 mt-0.5" />
            <p>
              <strong>Automatic Inactivity Logout:</strong> Active staff sessions automatically sign
              out after 15 minutes of inactivity with a 60-second on-screen countdown warning.
            </p>
          </div>
        </div>
      )}

      {/* 4. Audit Logs */}
      {subTab === 'audit' && canViewAuditLogs(actor.role) && (
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">Actor &amp; Role</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Entity</th>
                  <th className="px-4 py-3">Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                      No audit events logged yet.
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2.5 font-mono-tabular text-slate-500 whitespace-nowrap">
                        {formatTimestampDateTime(log.createdAt)}
                      </td>
                      <td className="px-4 py-2.5 whitespace-nowrap">
                        <p className="font-semibold text-[#0B1F3A]">
                          {log.actorEmail || log.actorUid}
                        </p>
                        <p className="text-[11px] text-emerald-700">{log.actorRole}</p>
                      </td>
                      <td className="px-4 py-2.5 font-mono-tabular font-semibold text-[#0B1F3A] whitespace-nowrap">
                        {log.action}
                      </td>
                      <td className="px-4 py-2.5 font-mono-tabular text-slate-600 whitespace-nowrap">
                        {log.entityType}/{log.entityId}
                      </td>
                      <td className="px-4 py-2.5 text-slate-700">{log.summary}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {addOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddOpen(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UserCog className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                  Add Authorized Staff Member
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close add staff dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddEmployee} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Work Email *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">Phone</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Staff Role *
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as StaffRole)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  {STAFF_ROLES.filter((r) => isSuper || r !== 'SUPER_ADMIN').map((r) => (
                    <option key={r} value={r}>
                      {STAFF_ROLE_LABELS[r]}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={twoFactorRequired}
                  onChange={(e) => setTwoFactorRequired(e.target.checked)}
                  className="accent-emerald-600"
                />
                <span>Require 2FA for this staff role</span>
              </label>

              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {busy ? 'Adding...' : 'Add Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
