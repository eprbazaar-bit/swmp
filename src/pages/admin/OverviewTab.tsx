import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bell,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileSearch,
  FileSpreadsheet,
  FileWarning,
  Filter,
  FolderKanban,
  IndianRupee,
  ListChecks,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  APPLICATION_CATEGORIES,
  APPLICATION_STATUSES,
  ApplicationRecord,
  AuditLogRecord,
  CustomerRecord,
  DocumentRecordItem,
  EmployeeRecord,
  InvoiceRecord,
  NotificationRecord,
  TaskRecord,
  formatInr,
  formatTimestampDateTime,
} from '../../types/phase3';
import {
  AnnualReturnRecord,
  ComplianceEventRecord,
  DocumentReviewRecord,
  FINANCIAL_YEARS,
  FeeCalculatorRecord,
  ServiceQuotationRecord,
  getEffectiveComplianceStatus,
} from '../../types/phase4';

interface OverviewTabProps {
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  documents: DocumentRecordItem[];
  employees: EmployeeRecord[];
  tasks: TaskRecord[];
  invoices: InvoiceRecord[];
  notifications: NotificationRecord[];
  auditLogs: AuditLogRecord[];
  complianceEvents: ComplianceEventRecord[];
  annualReturns: AnnualReturnRecord[];
  documentReviews: DocumentReviewRecord[];
  feeCalcRecords: FeeCalculatorRecord[];
  serviceQuotations: ServiceQuotationRecord[];
  onSwitchTab: (tab: string) => void;
}

const PIE_COLORS = [
  '#059669',
  '#0B1F3A',
  '#0EA5E9',
  '#14B8A6',
  '#F59E0B',
  '#6366F1',
  '#8B5CF6',
  '#EC4899',
  '#64748B',
];

export const OverviewTab: React.FC<OverviewTabProps> = ({
  customers,
  applications,
  documents,
  employees,
  tasks,
  invoices,
  notifications,
  auditLogs,
  complianceEvents,
  annualReturns,
  documentReviews,
  feeCalcRecords,
  serviceQuotations,
  onSwitchTab,
}) => {
  const [fyFilter, setFyFilter] = useState('ALL');
  const [customerFilter, setCustomerFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [staffFilter, setStaffFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const filteredApplications = useMemo(() => {
    return applications.filter((a) => {
      if (customerFilter !== 'ALL' && a.customerId !== customerFilter) return false;
      if (categoryFilter !== 'ALL' && a.applicationCategory !== categoryFilter) return false;
      if (staffFilter !== 'ALL' && a.assignedExecutiveName !== staffFilter) return false;
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      return true;
    });
  }, [applications, customerFilter, categoryFilter, staffFilter, statusFilter]);

  const filteredComplianceEvents = useMemo(() => {
    return complianceEvents.filter((ev) => {
      if (fyFilter !== 'ALL' && ev.financialYear !== fyFilter) return false;
      if (customerFilter !== 'ALL' && ev.customerId !== customerFilter) return false;
      if (staffFilter !== 'ALL' && ev.assignedStaffName !== staffFilter) return false;
      return true;
    });
  }, [complianceEvents, fyFilter, customerFilter, staffFilter]);

  const filteredAnnualReturns = useMemo(() => {
    return annualReturns.filter((ar) => {
      if (fyFilter !== 'ALL' && ar.financialYear !== fyFilter) return false;
      if (customerFilter !== 'ALL' && ar.customerId !== customerFilter) return false;
      if (categoryFilter !== 'ALL' && ar.entityCategory !== categoryFilter) return false;
      if (staffFilter !== 'ALL' && ar.assignedExecutiveName !== staffFilter) return false;
      return true;
    });
  }, [annualReturns, fyFilter, customerFilter, categoryFilter, staffFilter]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((d) => {
      if (customerFilter !== 'ALL' && d.customerId !== customerFilter) return false;
      return true;
    });
  }, [documents, customerFilter]);

  const kpis = useMemo(() => {
    const newApps = filteredApplications.filter(
      (a) => a.status === 'New Enquiry' || a.status === 'Customer Created'
    ).length;
    const docsPending = filteredApplications.filter(
      (a) => a.status === 'Documentation Pending'
    ).length;
    const underReview = filteredApplications.filter(
      (a) =>
        a.status === 'Under Internal Review' ||
        a.status === 'Under Official Authority Review' ||
        a.status === 'Documents Received'
    ).length;
    const awaitingCustomer = filteredApplications.filter(
      (a) =>
        a.status === 'Correction Required' ||
        a.status === 'Ready for Customer Confirmation'
    ).length;
    const completedCases = filteredApplications.filter(
      (a) => a.status === 'Assistance Completed' || a.status === 'Officially Approved'
    ).length;
    const totalRevenue = invoices
      .filter((inv) => customerFilter === 'ALL' || inv.customerId === customerFilter)
      .reduce(
        (acc, inv) => acc + Math.max(0, (inv.paidAmount || 0) - (inv.refundedAmount || 0)),
        0
      );

    return {
      totalCustomers: customerFilter === 'ALL' ? customers.length : 1,
      totalApplications: filteredApplications.length,
      newApps,
      docsPending,
      underReview,
      awaitingCustomer,
      completedCases,
      totalRevenue,
    };
  }, [customers, filteredApplications, invoices, customerFilter]);

  const phase4Kpis = useMemo(() => {
    const upcomingDeadlines = filteredComplianceEvents.filter(
      (e) => getEffectiveComplianceStatus(e) === 'Upcoming'
    ).length;
    const overdueTasks =
      filteredComplianceEvents.filter((e) => getEffectiveComplianceStatus(e) === 'Overdue')
        .length +
      tasks.filter(
        (t) => t.status !== 'Completed' && t.dueDate < new Date().toISOString().slice(0, 10)
      ).length;
    const annualReturnsInProgress = filteredAnnualReturns.filter(
      (r) =>
        r.status === 'Draft In Progress' ||
        r.status === 'Correction Required' ||
        r.status === 'Ready for Official Filing'
    ).length;
    const annualReturnsAwaitingReview = filteredAnnualReturns.filter(
      (r) =>
        r.status === 'Under Internal Review' ||
        r.status === 'Draft Ready for Customer Review'
    ).length;
    const docsAwaitingVerification =
      filteredDocuments.filter((d) => d.status === 'Uploaded' || d.status === 'Under Review')
        .length +
      documentReviews.filter((r) => r.overallStatus === 'Preliminary AI Check Complete').length;
    const docsRequiringCorrection =
      filteredDocuments.filter((d) => d.status === 'Correction Required').length +
      documentReviews.filter((r) => r.overallStatus === 'Correction Required').length;
    const feeCalculatorUsage = feeCalcRecords.length;
    const quotationsPending = serviceQuotations.filter(
      (q) => q.status === 'Requested' || q.status === 'Quoted'
    ).length;

    return {
      upcomingDeadlines,
      overdueTasks,
      annualReturnsInProgress,
      annualReturnsAwaitingReview,
      docsAwaitingVerification,
      docsRequiringCorrection,
      feeCalculatorUsage,
      quotationsPending,
    };
  }, [
    filteredComplianceEvents,
    tasks,
    filteredAnnualReturns,
    filteredDocuments,
    documentReviews,
    feeCalcRecords,
    serviceQuotations,
  ]);

  // Weekly Application Chart (Last 8 Weeks from actual createdAt timestamps)
  const weeklyData = useMemo(() => {
    const now = new Date();
    const weeks: { label: string; start: number; end: number; count: number }[] = [];
    for (let i = 7; i >= 0; i -= 1) {
      const endDate = new Date(now);
      endDate.setHours(23, 59, 59, 999);
      endDate.setDate(now.getDate() - i * 7);
      const startDate = new Date(endDate);
      startDate.setDate(endDate.getDate() - 6);
      startDate.setHours(0, 0, 0, 0);
      weeks.push({
        label: startDate.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        start: startDate.getTime(),
        end: endDate.getTime(),
        count: 0,
      });
    }
    applications.forEach((app) => {
      const ts = app.createdAt?.toDate?.()?.getTime();
      if (!ts) return;
      const bucket = weeks.find((w) => ts >= w.start && ts <= w.end);
      if (bucket) bucket.count += 1;
    });
    return weeks.map((w) => ({ week: w.label, applications: w.count }));
  }, [applications]);

  // Monthly Application Chart (Last 6 Months from actual createdAt timestamps)
  const monthlyData = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; count: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }),
        count: 0,
      });
    }
    applications.forEach((app) => {
      const d = app.createdAt?.toDate?.();
      if (!d) return;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      const bucket = months.find((m) => m.key === key);
      if (bucket) bucket.count += 1;
    });
    return months.map((m) => ({ month: m.label, applications: m.count }));
  }, [applications]);

  // Registration Category Distribution
  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    applications.forEach((app) => {
      counts.set(app.applicationCategory, (counts.get(app.applicationCategory) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [applications]);

  // State-wise Distribution
  const stateData = useMemo(() => {
    const counts = new Map<string, number>();
    applications.forEach((app) => {
      const st = app.state || 'Unspecified';
      counts.set(st, (counts.get(st) || 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [applications]);

  const pendingTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'Completed')
      .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
      .slice(0, 6);
  }, [tasks]);

  const complianceReminders = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const calendarReminders = filteredComplianceEvents
      .filter((ev) => ev.status !== 'Completed')
      .map((ev) => ({
        id: ev.id,
        title: `${ev.title} · ${ev.companyName}`,
        subtitle: `${ev.category} (${ev.priority} Priority)`,
        date: ev.dueDate,
        overdue: ev.dueDate < todayIso,
      }));

    const appReminders = filteredApplications
      .filter(
        (a) =>
          a.targetCompletionDate &&
          a.status !== 'Assistance Completed' &&
          a.status !== 'Officially Approved'
      )
      .map((a) => ({
        id: a.id,
        title: `${a.applicationId} · ${a.companyName}`,
        subtitle: `${a.applicationCategory} (${a.status})`,
        date: a.targetCompletionDate || '',
        overdue: Boolean(a.targetCompletionDate && a.targetCompletionDate < todayIso),
      }));

    const notifReminders = notifications
      .filter(
        (n) =>
          (n.kind === 'Compliance Reminder' || n.kind === 'Deadline Alert') &&
          n.status === 'Open'
      )
      .map((n) => ({
        id: n.id,
        title: n.title,
        subtitle: n.message,
        date: n.createdAt?.toDate?.()?.toISOString().slice(0, 10) || todayIso,
        overdue: false,
      }));

    return [...calendarReminders, ...appReminders, ...notifReminders]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 8);
  }, [filteredComplianceEvents, filteredApplications, notifications]);

  const pendingDocCount = useMemo(
    () =>
      documents.filter((d) => d.status === 'Not Uploaded' || d.status === 'Correction Required')
        .length,
    [documents]
  );

  const cards = [
    {
      label: 'Total Customers',
      value: kpis.totalCustomers.toString(),
      icon: Users,
      accent: 'text-[#0B1F3A]',
      tab: 'customers',
    },
    {
      label: 'Total Applications',
      value: kpis.totalApplications.toString(),
      icon: FolderKanban,
      accent: 'text-emerald-700',
      tab: 'applications',
    },
    {
      label: 'New Applications',
      value: kpis.newApps.toString(),
      icon: Sparkles,
      accent: 'text-sky-700',
      tab: 'applications',
    },
    {
      label: 'Documents Pending',
      value: kpis.docsPending.toString(),
      sub: `${pendingDocCount} doc items pending`,
      icon: FileWarning,
      accent: 'text-amber-700',
      tab: 'documents',
    },
    {
      label: 'Under Review',
      value: kpis.underReview.toString(),
      icon: Clock,
      accent: 'text-indigo-700',
      tab: 'applications',
    },
    {
      label: 'Awaiting Customer Info',
      value: kpis.awaitingCustomer.toString(),
      icon: AlertCircle,
      accent: 'text-orange-700',
      tab: 'applications',
    },
    {
      label: 'Completed Assistance',
      value: kpis.completedCases.toString(),
      icon: CheckCircle2,
      accent: 'text-emerald-700',
      tab: 'applications',
    },
    {
      label: 'Total Revenue (Net)',
      value: formatInr(kpis.totalRevenue),
      sub: 'Professional service fees',
      icon: IndianRupee,
      accent: 'text-[#0B1F3A]',
      tab: 'finance',
    },
  ];

  const phase4Cards = [
    {
      label: 'Upcoming Deadlines',
      value: phase4Kpis.upcomingDeadlines.toString(),
      icon: Calendar,
      accent: 'text-sky-700',
      tab: 'compliance',
    },
    {
      label: 'Overdue Compliance Tasks',
      value: phase4Kpis.overdueTasks.toString(),
      icon: AlertTriangle,
      accent: 'text-red-600',
      tab: 'compliance',
    },
    {
      label: 'Annual Returns In Progress',
      value: phase4Kpis.annualReturnsInProgress.toString(),
      icon: FileSpreadsheet,
      accent: 'text-emerald-700',
      tab: 'annual_returns',
    },
    {
      label: 'Annual Returns Awaiting Review',
      value: phase4Kpis.annualReturnsAwaitingReview.toString(),
      icon: Clock,
      accent: 'text-amber-700',
      tab: 'annual_returns',
    },
    {
      label: 'Docs Awaiting Verification',
      value: phase4Kpis.docsAwaitingVerification.toString(),
      icon: FileSearch,
      accent: 'text-indigo-700',
      tab: 'ai_check',
    },
    {
      label: 'Docs Requiring Correction',
      value: phase4Kpis.docsRequiringCorrection.toString(),
      icon: FileCheck2,
      accent: 'text-red-600',
      tab: 'documents',
    },
    {
      label: 'Fee Calculator Usage',
      value: phase4Kpis.feeCalculatorUsage.toString(),
      icon: Calculator,
      accent: 'text-[#0B1F3A]',
      tab: 'fee_settings',
    },
    {
      label: 'Assistance Quotations Pending',
      value: phase4Kpis.quotationsPending.toString(),
      icon: IndianRupee,
      accent: 'text-emerald-700',
      tab: 'fee_settings',
    },
  ];

  const hasActiveFilters =
    fyFilter !== 'ALL' ||
    customerFilter !== 'ALL' ||
    categoryFilter !== 'ALL' ||
    staffFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Dashboard Multi-Filter Bar */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4 flex flex-wrap items-center gap-2.5 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#0B1F3A] mr-1">
          <Filter className="w-3.5 h-3.5 text-emerald-600" />
          <span>Filters:</span>
        </span>
        <select
          value={fyFilter}
          onChange={(e) => setFyFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
        >
          <option value="ALL">All Financial Years</option>
          {FINANCIAL_YEARS.map((fy) => (
            <option key={fy} value={fy}>
              {fy}
            </option>
          ))}
        </select>
        <select
          value={customerFilter}
          onChange={(e) => setCustomerFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white max-w-[180px]"
        >
          <option value="ALL">All Customers</option>
          {customers.map((c) => (
            <option key={c.customerId} value={c.customerId}>
              {c.companyName}
            </option>
          ))}
        </select>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
        >
          <option value="ALL">All Categories</option>
          {APPLICATION_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
        <select
          value={staffFilter}
          onChange={(e) => setStaffFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
        >
          <option value="ALL">All Assigned Staff</option>
          {employees.map((emp) => (
            <option key={emp.id} value={emp.fullName}>
              {emp.fullName}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white max-w-[180px]"
        >
          <option value="ALL">All App Statuses</option>
          {APPLICATION_STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setFyFilter('ALL');
              setCustomerFilter('ALL');
              setCategoryFilter('ALL');
              setStaffFilter('ALL');
              setStatusFilter('ALL');
            }}
            className="text-xs font-semibold text-emerald-700 hover:underline ml-auto"
          >
            Reset Filters
          </button>
        )}
      </div>

      {/* Live 8 Core Operations KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onSwitchTab(card.tab)}
              className="text-left bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-5 hover:border-emerald-500/40 active:bg-slate-50 transition-colors"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] sm:text-xs font-medium text-slate-500 leading-tight">
                  {card.label}
                </span>
                <Icon className={`w-4 h-4 shrink-0 ${card.accent}`} aria-hidden="true" />
              </div>
              <p
                className={`font-display font-mono-tabular text-xl sm:text-2xl font-bold mt-2 truncate ${card.accent}`}
              >
                {card.value}
              </p>
              {card.sub && (
                <p className="text-[11px] text-slate-500 mt-1 leading-tight">{card.sub}</p>
              )}
            </button>
          );
        })}
      </div>

      {/* Phase 4 Compliance, Annual Returns, AI Review & Calculator KPI Cards */}
      <div className="space-y-2">
        <h3 className="font-display text-xs font-bold uppercase tracking-wider text-slate-500">
          Compliance Calendar, Annual Returns, AI Review &amp; Fee Calculator Metrics
        </h3>
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
          {phase4Cards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.label}
                type="button"
                onClick={() => onSwitchTab(card.tab)}
                className="text-left bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4 hover:border-emerald-500/40 active:bg-slate-50 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[11px] sm:text-xs font-medium text-slate-500 leading-tight">
                    {card.label}
                  </span>
                  <Icon className={`w-4 h-4 shrink-0 ${card.accent}`} aria-hidden="true" />
                </div>
                <p
                  className={`font-display font-mono-tabular text-xl sm:text-2xl font-bold mt-2 truncate ${card.accent}`}
                >
                  {card.value}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Weekly & Monthly Application Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                Weekly Applications
              </h3>
              <p className="text-xs text-slate-500">Live 8-week intake trend from database</p>
            </div>
            <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
              {applications.length} total
            </span>
          </div>
          <div className="h-48 sm:h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="applications" fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 space-y-3 sm:space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
                Monthly Applications
              </h3>
              <p className="text-xs text-slate-500">Last 6 months volume</p>
            </div>
          </div>
          <div className="h-48 sm:h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 10, fill: '#64748B' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                <Tooltip />
                <Bar dataKey="applications" fill="#0B1F3A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Registration Category & State-wise Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 space-y-3 sm:space-y-4">
          <div>
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
              Registration Category Distribution
            </h3>
            <p className="text-xs text-slate-500">Breakdown across SWM application categories</p>
          </div>
          {categoryData.length === 0 ? (
            <div className="h-44 sm:h-56 flex items-center justify-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4 text-center">
              No applications recorded yet. Create a customer and application to see category analytics.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div className="h-48 sm:h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={categoryData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={40}
                      outerRadius={70}
                      paddingAngle={2}
                    >
                      {categoryData.map((entry, idx) => (
                        <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ul className="space-y-2 text-xs">
                {categoryData.map((item, idx) => (
                  <li key={item.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-700 truncate">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                      />
                      <span className="truncate">{item.name}</span>
                    </span>
                    <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                      {item.value}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 sm:p-5 space-y-3 sm:space-y-4">
          <div>
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
              State-Wise Application Distribution
            </h3>
            <p className="text-xs text-slate-500">Top states by active SWM applications</p>
          </div>
          {stateData.length === 0 ? (
            <div className="h-44 sm:h-56 flex items-center justify-center text-xs text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 px-4 text-center">
              State distribution will populate automatically once applications are created.
            </div>
          ) : (
            <div className="h-48 sm:h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={stateData}
                  layout="vertical"
                  margin={{ top: 4, right: 12, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#64748B' }} />
                  <YAxis
                    type="category"
                    dataKey="state"
                    width={84}
                    tick={{ fontSize: 10, fill: '#334155' }}
                  />
                  <Tooltip />
                  <Bar dataKey="count" fill="#10B981" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Operational Row: Recent Activity, Pending Tasks, Compliance Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">Recent Activity</h3>
            <button
              type="button"
              onClick={() => onSwitchTab('staff')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Audit Log
            </button>
          </div>
          {auditLogs.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No activity recorded yet. Staff actions appear here in real time.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {auditLogs.slice(0, 6).map((log) => (
                <li key={log.id} className="py-2.5 space-y-0.5">
                  <p className="text-xs text-[#0B1F3A] font-medium leading-snug">{log.summary}</p>
                  <p className="text-[11px] text-slate-500 font-mono-tabular">
                    {log.actorRole} · {formatTimestampDateTime(log.createdAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pending Tasks */}
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-1.5">
              <ListChecks className="w-4 h-4 text-emerald-600" />
              <span>Pending Tasks</span>
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('tasks')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              Manage
            </button>
          </div>
          {pendingTasks.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No open tasks right now.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {pendingTasks.map((task) => {
                const overdue = task.dueDate < new Date().toISOString().slice(0, 10);
                return (
                  <li key={task.id} className="py-2.5 flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0B1F3A] truncate">{task.title}</p>
                      <p className="text-[11px] text-slate-500">
                        {task.assignedToName} · {task.status}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] font-mono-tabular shrink-0 font-semibold ${
                        overdue ? 'text-red-600' : 'text-slate-600'
                      }`}
                    >
                      {task.dueDate}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Upcoming Compliance Reminders */}
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A] flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-amber-600" />
              <span>Compliance Reminders</span>
            </h3>
            <button
              type="button"
              onClick={() => onSwitchTab('applications')}
              className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
            >
              View Cases
            </button>
          </div>
          {complianceReminders.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              No upcoming compliance target dates scheduled.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {complianceReminders.map((rem) => (
                <li key={rem.id} className="py-2.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0B1F3A] truncate">{rem.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">{rem.subtitle}</p>
                  </div>
                  <span
                    className={`text-[11px] font-mono-tabular shrink-0 font-semibold ${
                      rem.overdue ? 'text-red-600' : 'text-emerald-700'
                    }`}
                  >
                    {rem.date}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
