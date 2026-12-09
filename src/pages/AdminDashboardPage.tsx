import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  FileCheck2,
  FileSearch,
  FileSpreadsheet,
  FolderKanban,
  Globe,
  IndianRupee,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Settings,
  Shield,
  SlidersHorizontal,
  Users,
  X,
} from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import {
  ApplicationRecord,
  AuditLogRecord,
  CustomerRecord,
  DocumentRecordItem,
  EmployeeRecord,
  InvoiceRecord,
  NotificationRecord,
  PaymentRecord,
  STAFF_ROLE_LABELS,
  TaskRecord,
  UserProfileRecord,
  canManageFinance,
  canViewAuditLogs,
} from '../types/phase3';
import {
  resolveNotification,
  subscribeApplications,
  subscribeAuditLogs,
  subscribeCustomers,
  subscribeDocuments,
  subscribeEmployees,
  subscribeInvoices,
  subscribeNotifications,
  subscribePayments,
  subscribeTasks,
  subscribeUsers,
} from '../services/firestoreService';
import {
  AnnualReturnRecord,
  ComplianceEventRecord,
  DocumentReviewRecord,
  FeeCalculatorRecord,
  RegulatoryLibraryRecord,
  ServiceFeeSettingRecord,
  ServiceQuotationRecord,
} from '../types/phase4';
import {
  subscribeAnnualReturns,
  subscribeComplianceEvents,
  subscribeDocumentReviews,
  subscribeFeeCalculatorRecords,
  subscribeRegulatoryLibrary,
  subscribeServiceFeeSettings,
  subscribeServiceQuotations,
} from '../services/phase4Service';
import { OverviewTab } from './admin/OverviewTab';
import { CustomersTab } from './admin/CustomersTab';
import { ApplicationsTab } from './admin/ApplicationsTab';
import { DocumentsTab } from './admin/DocumentsTab';
import { TasksTab } from './admin/TasksTab';
import { FinanceTab } from './admin/FinanceTab';
import { ReportsTab } from './admin/ReportsTab';
import { StaffTab } from './admin/StaffTab';
import { ComplianceCalendarTab } from './admin/ComplianceCalendarTab';
import { AnnualReturnsTab } from './admin/AnnualReturnsTab';
import { AiDocumentCheckTab } from './admin/AiDocumentCheckTab';
import { RegulatoryLibraryTab } from './admin/RegulatoryLibraryTab';
import { FeeSettingsTab } from './admin/FeeSettingsTab';

interface AdminDashboardPageProps {
  onNavigate: (route: AppRoute) => void;
}

type AdminTab =
  | 'overview'
  | 'customers'
  | 'applications'
  | 'documents'
  | 'compliance'
  | 'annual_returns'
  | 'ai_check'
  | 'regulatory'
  | 'fee_settings'
  | 'tasks'
  | 'finance'
  | 'reports'
  | 'staff';

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigate }) => {
  const {
    firebaseUser,
    profile,
    loading,
    isStaff,
    requiresTwoFactor,
    idleWarningSeconds,
    extendSession,
    signOutUser,
  } = useAuth();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [documents, setDocuments] = useState<DocumentRecordItem[]>([]);
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [tasks, setTasks] = useState<TaskRecord[]>([]);
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [users, setUsers] = useState<UserProfileRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [complianceEvents, setComplianceEvents] = useState<ComplianceEventRecord[]>([]);
  const [annualReturns, setAnnualReturns] = useState<AnnualReturnRecord[]>([]);
  const [documentReviews, setDocumentReviews] = useState<DocumentReviewRecord[]>([]);
  const [regulatoryDocs, setRegulatoryDocs] = useState<RegulatoryLibraryRecord[]>([]);
  const [feeCalcRecords, setFeeCalcRecords] = useState<FeeCalculatorRecord[]>([]);
  const [serviceFeeSettings, setServiceFeeSettings] = useState<ServiceFeeSettingRecord[]>([]);
  const [serviceQuotations, setServiceQuotations] = useState<ServiceQuotationRecord[]>([]);
  const [syncError, setSyncError] = useState('');

  useEffect(() => {
    if (!loading && (!firebaseUser || !isStaff || requiresTwoFactor)) {
      onNavigate('/admin/login');
    }
  }, [loading, firebaseUser, isStaff, requiresTwoFactor, onNavigate]);

  useEffect(() => {
    if (!firebaseUser || !profile || !isStaff || requiresTwoFactor) return;

    const handleErr = (err: Error) => {
      console.error('Firestore subscription error:', err);
      setSyncError(err.message);
    };

    const unsubs = [
      subscribeCustomers(setCustomers, handleErr),
      subscribeApplications(setApplications, handleErr),
      subscribeDocuments(setDocuments, handleErr),
      subscribeEmployees(setEmployees, handleErr),
      subscribeTasks(setTasks, handleErr),
      subscribeInvoices(setInvoices, handleErr),
      subscribeNotifications(setNotifications, handleErr),
      subscribeComplianceEvents(setComplianceEvents, handleErr),
      subscribeAnnualReturns(setAnnualReturns, handleErr),
      subscribeDocumentReviews(setDocumentReviews, handleErr),
      subscribeRegulatoryLibrary(setRegulatoryDocs, handleErr),
      subscribeFeeCalculatorRecords(setFeeCalcRecords, handleErr),
      subscribeServiceFeeSettings(setServiceFeeSettings, handleErr),
      subscribeServiceQuotations(setServiceQuotations, handleErr),
    ];

    if (canManageFinance(profile.role)) {
      unsubs.push(subscribePayments(setPayments, handleErr));
    }
    if (canViewAuditLogs(profile.role)) {
      unsubs.push(subscribeUsers(setUsers, handleErr));
      unsubs.push(subscribeAuditLogs(setAuditLogs, handleErr));
    }

    return () => {
      unsubs.forEach((fn) => fn());
    };
  }, [firebaseUser, profile, isStaff, requiresTwoFactor]);

  if (loading || !firebaseUser || !profile || !isStaff || requiresTwoFactor) {
    return (
      <div className="min-h-screen bg-[#061326] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="text-xs font-semibold text-emerald-400">SWM EPR BAZAAR Admin</p>
          <p className="text-sm text-white">Verifying authorized staff session...</p>
        </div>
      </div>
    );
  }

  const actor = {
    uid: firebaseUser.uid,
    email: firebaseUser.email || profile.email,
    displayName: profile.displayName || firebaseUser.displayName || 'Staff User',
    role: profile.role,
  };

  const openSupportRequests = notifications.filter(
    (n) => n.kind === 'Support Request' && n.status === 'Open'
  );

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'overview', label: 'Dashboard Overview', icon: LayoutDashboard },
    { id: 'customers', label: 'Customers', icon: Users },
    { id: 'applications', label: 'Applications', icon: FolderKanban },
    { id: 'documents', label: 'Documents Vault', icon: FileCheck2 },
    { id: 'compliance', label: 'Compliance Calendar', icon: Calendar },
    { id: 'annual_returns', label: 'Annual Returns', icon: FileSpreadsheet },
    { id: 'ai_check', label: 'AI Document Check', icon: FileSearch },
    { id: 'regulatory', label: 'Regulatory Library', icon: BookOpen },
    { id: 'fee_settings', label: 'Fee Settings & Quotes', icon: SlidersHorizontal },
    { id: 'tasks', label: 'Internal Tasks', icon: ListChecks },
    { id: 'finance', label: 'Finance & Billing', icon: IndianRupee },
    { id: 'reports', label: 'Reports & Exports', icon: BarChart3 },
    { id: 'staff', label: 'Staff, 2FA & Audit', icon: Shield },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#061326] text-white">
      <div className="px-5 py-5 border-b border-white/10">
        <BrandLogo variant="light" compact />
        <p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-400 mt-3">
          Internal Admin Console
        </p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Admin sections">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 text-xs font-semibold rounded-lg transition-colors ${
                active
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:bg-white/8 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}

        <div className="pt-4 mt-4 border-t border-white/10 space-y-1">
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              onNavigate('/admin-settings');
            }}
            className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/8 hover:text-white rounded-lg"
          >
            <Settings className="w-4 h-4 shrink-0" />
            <span>Website Settings</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              onNavigate('/');
            }}
            className="w-full min-h-[44px] flex items-center gap-3 px-3.5 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/8 hover:text-white rounded-lg"
          >
            <Globe className="w-4 h-4 shrink-0" />
            <span>Public Website</span>
          </button>
        </div>
      </nav>

      <div className="p-4 pb-safe border-t border-white/10 space-y-3">
        <div className="text-xs">
          <p className="font-semibold text-white truncate">{actor.displayName}</p>
          <p className="text-[11px] text-emerald-400 font-medium">
            {STAFF_ROLE_LABELS[actor.role]}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            await signOutUser();
            onNavigate('/admin/login');
          }}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-semibold text-slate-200 bg-white/10 hover:bg-white/18 rounded-lg transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7FAF9] flex">
      {/* Desktop 256px Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[82vw] max-w-64 h-full shadow-2xl">{renderSidebarContent()}</div>
          <div
            className="flex-1 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-[#0B1F3A]/10 px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden w-11 h-11 -ml-1.5 flex items-center justify-center rounded-lg text-[#0B1F3A] hover:bg-slate-100 shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold text-[#0B1F3A] truncate">
                {navItems.find((i) => i.id === activeTab)?.label}
              </h1>
              <p className="text-[11px] text-slate-500 truncate">
                {SITE_CONFIG.companyName} · Live SWM Operations Database
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative w-11 h-11 flex items-center justify-center rounded-lg border border-slate-200 text-[#0B1F3A] hover:bg-slate-50"
              title="Customer Support Requests & Alerts"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {openSupportRequests.length > 0 && (
                <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 text-[10px] font-bold text-white bg-red-600 rounded-full flex items-center justify-center font-mono-tabular">
                  {openSupportRequests.length}
                </span>
              )}
            </button>
          </div>
        </header>

        {/* Mobile Quick Module Switcher (non-sticky so viewport remains open) */}
        <div className="lg:hidden bg-white border-b border-[#0B1F3A]/10 px-3 py-2 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`shrink-0 min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label.replace('Dashboard ', '').replace(' Vault', '').replace('Internal ', '').replace(' & Exports', '')}</span>
              </button>
            );
          })}
        </div>

        {/* Automatic Inactivity Logout Warning Banner */}
        {idleWarningSeconds !== null && (
          <div className="bg-amber-600 text-white px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <p className="font-medium">
              Session inactivity timeout: You will be automatically signed out in{' '}
              <span className="font-mono-tabular font-bold">{idleWarningSeconds}s</span>.
            </p>
            <button
              type="button"
              onClick={extendSession}
              className="px-3 py-1 bg-white text-amber-800 font-semibold rounded-md hover:bg-amber-50"
            >
              Stay Signed In
            </button>
          </div>
        )}

        {syncError && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
            Database sync notice: {syncError}
          </div>
        )}

        {/* Active Module Content */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {activeTab === 'overview' && (
            <OverviewTab
              customers={customers}
              applications={applications}
              documents={documents}
              employees={employees}
              tasks={tasks}
              invoices={invoices}
              notifications={notifications}
              auditLogs={auditLogs}
              complianceEvents={complianceEvents}
              annualReturns={annualReturns}
              documentReviews={documentReviews}
              feeCalcRecords={feeCalcRecords}
              serviceQuotations={serviceQuotations}
              onSwitchTab={(t) => setActiveTab(t as AdminTab)}
            />
          )}
          {activeTab === 'customers' && (
            <CustomersTab
              customers={customers}
              applications={applications}
              employees={employees}
              actor={actor}
            />
          )}
          {activeTab === 'applications' && (
            <ApplicationsTab
              applications={applications}
              customers={customers}
              documents={documents}
              employees={employees}
              actor={actor}
            />
          )}
          {activeTab === 'documents' && (
            <DocumentsTab documents={documents} applications={applications} actor={actor} />
          )}
          {activeTab === 'compliance' && (
            <ComplianceCalendarTab
              events={complianceEvents}
              customers={customers}
              applications={applications}
              employees={employees}
              actor={actor}
            />
          )}
          {activeTab === 'annual_returns' && (
            <AnnualReturnsTab
              annualReturns={annualReturns}
              customers={customers}
              applications={applications}
              documents={documents}
              actor={actor}
            />
          )}
          {activeTab === 'ai_check' && (
            <AiDocumentCheckTab
              reviews={documentReviews}
              customers={customers}
              applications={applications}
              actor={actor}
            />
          )}
          {activeTab === 'regulatory' && (
            <RegulatoryLibraryTab docs={regulatoryDocs} actor={actor} />
          )}
          {activeTab === 'fee_settings' && (
            <FeeSettingsTab
              serviceFeeSettings={serviceFeeSettings}
              quotations={serviceQuotations}
              calculatorRecords={feeCalcRecords}
              actor={actor}
            />
          )}
          {activeTab === 'tasks' && (
            <TasksTab
              tasks={tasks}
              applications={applications}
              employees={employees}
              actor={actor}
            />
          )}
          {activeTab === 'finance' && (
            <FinanceTab
              invoices={invoices}
              payments={payments}
              customers={customers}
              applications={applications}
              actor={actor}
            />
          )}
          {activeTab === 'reports' && (
            <ReportsTab
              customers={customers}
              applications={applications}
              documents={documents}
              employees={employees}
              tasks={tasks}
              invoices={invoices}
              payments={payments}
              role={actor.role}
            />
          )}
          {activeTab === 'staff' && (
            <StaffTab
              employees={employees}
              users={users}
              auditLogs={auditLogs}
              actor={actor}
            />
          )}
        </main>

        <footer className="px-4 sm:px-6 py-4 border-t border-slate-200 bg-white text-[11px] text-slate-500">
          {SITE_CONFIG.footerDisclaimer}
        </footer>
      </div>

      {/* Support Requests & Notifications Drawer */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/50 flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setNotifOpen(false);
          }}
        >
          <div className="bg-white w-full max-w-md h-full overflow-y-auto p-4 sm:p-5 pb-safe space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                Support Requests &amp; Notifications ({notifications.length})
              </h3>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close notifications"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-slate-500 py-8 text-center">No notifications yet.</p>
            ) : (
              <div className="space-y-3">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`p-3.5 rounded-xl border text-xs space-y-1.5 ${
                      n.status === 'Open'
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-emerald-700 text-[11px]">{n.kind}</span>
                      <span className="text-[11px] font-semibold text-slate-500">{n.status}</span>
                    </div>
                    <p className="font-semibold text-[#0B1F3A]">{n.title}</p>
                    <p className="text-slate-600 leading-relaxed">{n.message}</p>
                    {n.status === 'Open' && (
                      <button
                        type="button"
                        onClick={() => void resolveNotification(n.id)}
                        className="inline-flex items-center gap-1 mt-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-800"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Mark Resolved</span>
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
