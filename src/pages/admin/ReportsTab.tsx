import React, { useMemo, useState } from 'react';
import { Database, Download, FileSpreadsheet, FileText } from 'lucide-react';
import {
  APPLICATION_CATEGORIES,
  ApplicationRecord,
  CustomerRecord,
  DocumentRecordItem,
  EmployeeRecord,
  InvoiceRecord,
  PaymentRecord,
  TaskRecord,
  UserRole,
  formatInr,
  formatTimestampDate,
} from '../../types/phase3';
import {
  ReportTableData,
  exportJsonBackup,
  exportReportCsv,
  exportReportExcel,
  exportReportPdf,
} from '../../utils/reportExports';

interface ReportsTabProps {
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  documents: DocumentRecordItem[];
  employees: EmployeeRecord[];
  tasks: TaskRecord[];
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  role: UserRole;
}

type ReportType =
  | 'customer_registration'
  | 'bwg_application'
  | 'waste_facility'
  | 'state_wise'
  | 'executive_performance'
  | 'document_pending'
  | 'monthly_revenue'
  | 'completed_cases';

const REPORT_OPTIONS: { id: ReportType; label: string }[] = [
  { id: 'customer_registration', label: '1. Customer Registration Report' },
  { id: 'bwg_application', label: '2. BWG Application Report' },
  { id: 'waste_facility', label: '3. Waste Facility Report' },
  { id: 'state_wise', label: '4. State-wise Report' },
  { id: 'executive_performance', label: '5. Executive Performance Report' },
  { id: 'document_pending', label: '6. Document Pending Report' },
  { id: 'monthly_revenue', label: '7. Monthly Revenue Report' },
  { id: 'completed_cases', label: '8. Completed Cases Report' },
];

export const ReportsTab: React.FC<ReportsTabProps> = ({
  customers,
  applications,
  documents,
  employees,
  tasks,
  invoices,
  payments,
  role,
}) => {
  const [reportType, setReportType] = useState<ReportType>('customer_registration');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const inDateRange = (ts?: { toDate?: () => Date } | null): boolean => {
    if (!dateFrom && !dateTo) return true;
    const d = ts?.toDate?.();
    if (!d) return true;
    const iso = d.toISOString().slice(0, 10);
    if (dateFrom && iso < dateFrom) return false;
    if (dateTo && iso > dateTo) return false;
    return true;
  };

  const reportData: ReportTableData = useMemo(() => {
    const filterSubtitle = `Date: ${dateFrom || 'All'} to ${dateTo || 'Present'} | Category: ${categoryFilter}`;
    const filteredApps = applications.filter(
      (a) =>
        inDateRange(a.createdAt) &&
        (categoryFilter === 'ALL' || a.applicationCategory === categoryFilter)
    );
    const filteredCustomers = customers.filter(
      (c) =>
        inDateRange(c.createdAt) &&
        (categoryFilter === 'ALL' || c.registrationCategory === categoryFilter)
    );

    switch (reportType) {
      case 'customer_registration':
        return {
          title: 'Customer Registration Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-customer-registration-report',
          headers: ['Customer ID', 'Company Name', 'Contact', 'Mobile', 'State', 'Category', 'Executive', 'Created'],
          rows: filteredCustomers.map((c) => [
            c.customerId,
            c.companyName,
            c.contactPerson,
            c.mobileNumber,
            c.state,
            c.registrationCategory,
            c.assignedExecutiveName || 'Unassigned',
            formatTimestampDate(c.createdAt),
          ]),
        };

      case 'bwg_application': {
        const bwgApps = filteredApps.filter(
          (a) => a.applicationCategory === 'Bulk Waste Generator'
        );
        return {
          title: 'Bulk Waste Generator (BWG) Application Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-bwg-application-report',
          headers: ['Application ID', 'Customer ID', 'Company', 'State', 'Track', 'Status', 'Executive', 'Target Date'],
          rows: bwgApps.map((a) => [
            a.applicationId,
            a.customerId,
            a.companyName,
            a.state,
            a.statusTrack,
            a.status,
            a.assignedExecutiveName || 'Unassigned',
            a.targetCompletionDate || '—',
          ]),
        };
      }

      case 'waste_facility': {
        const facApps = filteredApps.filter(
          (a) => a.applicationCategory !== 'Bulk Waste Generator'
        );
        return {
          title: 'Waste Processing Facility Application Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-waste-facility-report',
          headers: ['Application ID', 'Company', 'Facility Category', 'State', 'Status', 'Official Ref', 'Created'],
          rows: facApps.map((a) => [
            a.applicationId,
            a.companyName,
            a.applicationCategory,
            a.state,
            a.status,
            a.officialEvidenceRef || '—',
            formatTimestampDate(a.createdAt),
          ]),
        };
      }

      case 'state_wise': {
        const map = new Map<
          string,
          { customers: number; apps: number; completed: number; pendingDocs: number }
        >();
        filteredCustomers.forEach((c) => {
          const cur = map.get(c.state) || { customers: 0, apps: 0, completed: 0, pendingDocs: 0 };
          cur.customers += 1;
          map.set(c.state, cur);
        });
        filteredApps.forEach((a) => {
          const cur = map.get(a.state) || { customers: 0, apps: 0, completed: 0, pendingDocs: 0 };
          cur.apps += 1;
          if (a.status === 'Assistance Completed' || a.status === 'Officially Approved') {
            cur.completed += 1;
          }
          if (a.status === 'Documentation Pending') {
            cur.pendingDocs += 1;
          }
          map.set(a.state, cur);
        });
        return {
          title: 'State-Wise SWM Operations Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-state-wise-report',
          headers: ['State', 'Total Customers', 'Total Applications', 'Docs Pending', 'Completed'],
          rows: Array.from(map.entries())
            .sort((a, b) => b[1].apps - a[1].apps)
            .map(([state, d]) => [state, d.customers, d.apps, d.pendingDocs, d.completed]),
        };
      }

      case 'executive_performance': {
        const map = new Map<
          string,
          { apps: number; completed: number; tasksDone: number; tasksOpen: number }
        >();
        filteredApps.forEach((a) => {
          const name = a.assignedExecutiveName || 'Unassigned';
          const cur = map.get(name) || { apps: 0, completed: 0, tasksDone: 0, tasksOpen: 0 };
          cur.apps += 1;
          if (a.status === 'Assistance Completed' || a.status === 'Officially Approved') {
            cur.completed += 1;
          }
          map.set(name, cur);
        });
        tasks.forEach((t) => {
          const name = t.assignedToName || 'Unassigned';
          const cur = map.get(name) || { apps: 0, completed: 0, tasksDone: 0, tasksOpen: 0 };
          if (t.status === 'Completed') cur.tasksDone += 1;
          else cur.tasksOpen += 1;
          map.set(name, cur);
        });
        return {
          title: 'Executive Performance Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-executive-performance-report',
          headers: ['Executive Name', 'Assigned Applications', 'Completed Cases', 'Tasks Completed', 'Open Tasks'],
          rows: Array.from(map.entries()).map(([name, m]) => [
            name,
            m.apps,
            m.completed,
            m.tasksDone,
            m.tasksOpen,
          ]),
        };
      }

      case 'document_pending': {
        const pendingDocs = documents.filter(
          (d) =>
            inDateRange(d.updatedAt) &&
            (d.status === 'Not Uploaded' ||
              d.status === 'Correction Required' ||
              d.status === 'Rejected')
        );
        return {
          title: 'Document Pending & Correction Required Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-document-pending-report',
          headers: ['Document ID', 'Application ID', 'Company', 'Category', 'Status', 'Customer Feedback'],
          rows: pendingDocs.map((d) => [
            d.documentId,
            d.applicationId,
            d.companyName,
            d.category,
            d.status,
            d.customerFeedback || '—',
          ]),
        };
      }

      case 'monthly_revenue': {
        const map = new Map<
          string,
          { invoices: number; billed: number; collected: number; refunded: number }
        >();
        invoices
          .filter((i) => inDateRange(i.createdAt))
          .forEach((inv) => {
            const d = inv.createdAt?.toDate?.();
            const key = d
              ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
              : 'Current';
            const cur = map.get(key) || { invoices: 0, billed: 0, collected: 0, refunded: 0 };
            cur.invoices += 1;
            cur.billed += inv.totalAmount || 0;
            cur.collected += inv.paidAmount || 0;
            cur.refunded += inv.refundedAmount || 0;
            map.set(key, cur);
          });
        return {
          title: 'Monthly Professional Service Revenue Report',
          subtitle: `${filterSubtitle} (EPR Bazaar Professional Charges Only)`,
          fileNameBase: 'swm-monthly-revenue-report',
          headers: ['Month', 'Invoices', 'Billed (INR)', 'Collected (INR)', 'Refunded (INR)', 'Net Revenue (INR)'],
          rows: Array.from(map.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([month, m]) => [
              month,
              m.invoices,
              formatInr(m.billed),
              formatInr(m.collected),
              formatInr(m.refunded),
              formatInr(Math.max(0, m.collected - m.refunded)),
            ]),
        };
      }

      case 'completed_cases': {
        const done = filteredApps.filter(
          (a) => a.status === 'Assistance Completed' || a.status === 'Officially Approved'
        );
        return {
          title: 'Completed Assistance & Approved Cases Report',
          subtitle: filterSubtitle,
          fileNameBase: 'swm-completed-cases-report',
          headers: ['Application ID', 'Company', 'Category', 'State', 'Final Status', 'Official Ref', 'Updated'],
          rows: done.map((a) => [
            a.applicationId,
            a.companyName,
            a.applicationCategory,
            a.state,
            a.status,
            a.officialEvidenceRef || '—',
            formatTimestampDate(a.updatedAt),
          ]),
        };
      }
    }
  }, [reportType, dateFrom, dateTo, categoryFilter, customers, applications, documents, tasks, invoices]);

  const handleFullBackup = () => {
    exportJsonBackup(
      {
        exportedAt: new Date().toISOString(),
        platform: 'SWM EPR BAZAAR (Nyanvi EcoClean Private Limited)',
        counts: {
          customers: customers.length,
          applications: applications.length,
          documents: documents.length,
          employees: employees.length,
          tasks: tasks.length,
          invoices: invoices.length,
          payments: payments.length,
        },
        customers,
        applications,
        documents,
        employees,
        tasks,
        invoices,
        payments,
      },
      `swm-epr-bazaar-backup-${new Date().toISOString().slice(0, 10)}`
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Reports, Analytics &amp; Exports
          </h2>
          <p className="text-xs text-slate-500">
            Generate live reports from database records and export to PDF, Excel (.xlsx), or CSV.
          </p>
        </div>
        {role === 'SUPER_ADMIN' && (
          <button
            type="button"
            onClick={handleFullBackup}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg shrink-0"
          >
            <Database className="w-4 h-4 text-emerald-600" />
            <span>Export JSON Backup</span>
          </button>
        )}
      </div>

      {/* Report Selector & Filters */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-4">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Select Report
          </label>
          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportType)}
            className="w-full px-3 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
          >
            {REPORT_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">From Date</label>
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">To Date</label>
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
          />
        </div>
        <div className="md:col-span-4">
          <label className="block text-[11px] font-semibold text-slate-500 mb-1">
            Application Category Filter
          </label>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
          >
            <option value="ALL">All Categories</option>
            {APPLICATION_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Export Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-xl border border-[#0B1F3A]/10 px-5 py-3.5">
        <div>
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">{reportData.title}</h3>
          <p className="text-[11px] text-slate-500 font-mono-tabular">
            {reportData.rows.length} matching records · {reportData.subtitle}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportReportPdf(reportData)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Export PDF</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportExcel(reportData)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Export Excel</span>
          </button>
          <button
            type="button"
            onClick={() => exportReportCsv(reportData)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Live Preview Table */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {reportData.headers.map((h) => (
                  <th key={h} className="px-4 py-3 whitespace-nowrap">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {reportData.rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={reportData.headers.length}
                    className="px-4 py-12 text-center text-slate-500"
                  >
                    No database records match this report filter yet.
                  </td>
                </tr>
              ) : (
                reportData.rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/70">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-4 py-2.5 text-slate-700 whitespace-nowrap">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
