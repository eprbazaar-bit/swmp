import React, { useMemo, useState } from 'react';
import {
  IndianRupee,
  Info,
  MessageCircle,
  Plus,
  Receipt,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  ApplicationRecord,
  CustomerRecord,
  InvoiceRecord,
  PAYMENT_MODES,
  PaymentEntryType,
  PaymentMode,
  PaymentRecord,
  UserRole,
  canManageFinance,
  formatInr,
} from '../../types/phase3';
import { createInvoice, recordPaymentOrRefund } from '../../services/firestoreService';
import { buildPaymentReminderWhatsAppLink } from '../../utils/staffWhatsapp';

interface FinanceTabProps {
  invoices: InvoiceRecord[];
  payments: PaymentRecord[];
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  actor: { uid: string; email?: string; role: UserRole };
}

export const FinanceTab: React.FC<FinanceTabProps> = ({
  invoices,
  payments,
  customers,
  applications,
  actor,
}) => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [invoiceModal, setInvoiceModal] = useState(false);
  const [paymentModal, setPaymentModal] = useState<{
    invoice: InvoiceRecord;
    entryType: PaymentEntryType;
  } | null>(null);

  const [customerId, setCustomerId] = useState('');
  const [applicationId, setApplicationId] = useState('');
  const [serviceDescription, setServiceDescription] = useState(
    'SWM Registration & Compliance Documentation Assistance'
  );
  const [serviceFee, setServiceFee] = useState('15000');
  const [gstAmount, setGstAmount] = useState('2700');
  const [govFeeNote, setGovFeeNote] = useState('0');
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().slice(0, 10);
  });

  const [payAmount, setPayAmount] = useState('');
  const [payMode, setPayMode] = useState<PaymentMode>('Bank Transfer / NEFT');
  const [payRef, setPayRef] = useState('');
  const [payDate, setPayDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [payNotes, setPayNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const canWrite = canManageFinance(actor.role);

  const customerMap = useMemo(() => {
    const m = new Map<string, CustomerRecord>();
    customers.forEach((c) => m.set(c.customerId, c));
    return m;
  }, [customers]);

  const summary = useMemo(() => {
    const totalInvoiced = invoices.reduce((s, i) => s + (i.totalAmount || 0), 0);
    const totalCollected = invoices.reduce((s, i) => s + (i.paidAmount || 0), 0);
    const totalRefunded = invoices.reduce((s, i) => s + (i.refundedAmount || 0), 0);
    const totalPending = invoices.reduce(
      (s, i) => s + Math.max(0, (i.totalAmount || 0) - (i.paidAmount || 0)),
      0
    );
    return {
      totalInvoiced,
      netRevenue: Math.max(0, totalCollected - totalRefunded),
      totalPending,
      totalRefunded,
    };
  }, [invoices]);

  const filteredInvoices = useMemo(() => {
    if (statusFilter === 'ALL') return invoices;
    return invoices.filter((i) => i.status === statusFilter);
  }, [invoices, statusFilter]);

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cust = customerMap.get(customerId);
    if (!cust) {
      setError('Select a customer first.');
      return;
    }
    setBusy(true);
    try {
      await createInvoice(
        {
          customer: cust,
          applicationId,
          serviceDescription,
          professionalServiceFee: Number(serviceFee) || 0,
          gstAmount: Number(gstAmount) || 0,
          estimatedGovFeeNote: Number(govFeeNote) || 0,
          dueDate,
        },
        actor
      );
      setInvoiceModal(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to create invoice.');
    } finally {
      setBusy(false);
    }
  };

  const handleRecordEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModal) return;
    const amt = Number(payAmount);
    if (!amt || amt <= 0) {
      setError('Enter a valid amount greater than zero.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await recordPaymentOrRefund(
        {
          invoice: paymentModal.invoice,
          entryType: paymentModal.entryType,
          amount: amt,
          paymentMode: payMode,
          referenceNo: payRef,
          paymentDate: payDate,
          notes: payNotes,
        },
        actor
      );
      setPaymentModal(null);
      setPayAmount('');
      setPayRef('');
      setPayNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record financial entry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            Finance &amp; Professional Service Billing
          </h2>
          <p className="text-xs text-slate-500">
            Track EPR Bazaar professional service invoices, received payments, and refunds.
          </p>
        </div>
        {canWrite && (
          <button
            type="button"
            onClick={() => {
              setError('');
              setInvoiceModal(true);
            }}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Create Service Invoice</span>
          </button>
        )}
      </div>

      {/* Mandatory Fee Separation Notice */}
      <div className="p-3.5 sm:p-4 rounded-xl bg-[#0B1F3A]/5 border border-[#0B1F3A]/15 flex items-start gap-2.5 text-xs text-[#0B1F3A]">
        <Info className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong>Private Billing Separation Notice:</strong> All invoices created here represent{' '}
          <strong>EPR Bazaar (Nyanvi EcoClean Private Limited) professional service charges</strong>{' '}
          only and are <strong>never official government fee receipts</strong>. Any applicable
          statutory government fees are recorded strictly as a separate informational estimate and
          paid directly to the concerned government authority.
        </p>
      </div>

      {/* Live Revenue Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500 leading-tight">Total Service Billed</p>
          <p className="font-display font-mono-tabular text-lg sm:text-xl font-bold text-[#0B1F3A] mt-1 truncate">
            {formatInr(summary.totalInvoiced)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500 leading-tight">Net Collected Revenue</p>
          <p className="font-display font-mono-tabular text-lg sm:text-xl font-bold text-emerald-700 mt-1 truncate">
            {formatInr(summary.netRevenue)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500 leading-tight">Pending Receivables</p>
          <p className="font-display font-mono-tabular text-lg sm:text-xl font-bold text-amber-700 mt-1 truncate">
            {formatInr(summary.totalPending)}
          </p>
        </div>
        <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-3.5 sm:p-4">
          <p className="text-[11px] sm:text-xs text-slate-500 leading-tight">Total Refunds Issued</p>
          <p className="font-display font-mono-tabular text-lg sm:text-xl font-bold text-slate-700 mt-1 truncate">
            {formatInr(summary.totalRefunded)}
          </p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-2">
        {['ALL', 'Pending', 'Partially Paid', 'Paid', 'Refunded'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`shrink-0 whitespace-nowrap min-h-[38px] px-3 py-1.5 text-xs font-semibold rounded-lg ${
              statusFilter === st
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {st === 'ALL' ? `All Invoices (${invoices.length})` : st}
          </button>
        ))}
      </div>

      {/* Mobile Invoice Cards */}
      <div className="md:hidden space-y-3">
        {filteredInvoices.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#0B1F3A]/10 px-4 py-10 text-center text-xs text-slate-500">
            No service invoices recorded yet.
          </div>
        ) : (
          filteredInvoices.map((inv) => {
            const cust = customerMap.get(inv.customerId);
            const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
            return (
              <div
                key={inv.id}
                className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[11px] font-bold text-[#0B1F3A]">
                      {inv.invoiceNumber}
                    </p>
                    <p className="font-display text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                      {inv.companyName}
                    </p>
                    <p className="text-[11px] text-slate-500">{inv.serviceDescription}</p>
                  </div>
                  <span
                    className={`shrink-0 font-semibold text-[11px] ${
                      inv.status === 'Paid'
                        ? 'text-emerald-700'
                        : inv.status === 'Refunded'
                          ? 'text-slate-500'
                          : 'text-amber-700'
                    }`}
                  >
                    {inv.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 font-mono-tabular text-[11px]">
                  <div>
                    <span className="text-slate-400 font-sans block">Total (Fee + GST)</span>
                    <span className="font-bold text-[#0B1F3A]">{formatInr(inv.totalAmount)}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-sans block">Due Date</span>
                    <span className="font-medium text-slate-700">{inv.dueDate}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-sans block">Paid</span>
                    <span className="font-semibold text-emerald-700">
                      {formatInr(inv.paidAmount)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 font-sans block">Balance</span>
                    <span className="font-semibold text-slate-700">{formatInr(balance)}</span>
                  </div>
                </div>

                {(canWrite || (cust && balance > 0)) && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100">
                    {canWrite && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setError('');
                            setPayAmount(String(balance || inv.totalAmount));
                            setPaymentModal({ invoice: inv, entryType: 'Payment' });
                          }}
                          className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg"
                        >
                          <IndianRupee className="w-3.5 h-3.5" />
                          <span>Payment</span>
                        </button>
                        {inv.paidAmount > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setError('');
                              setPayAmount(String(inv.paidAmount));
                              setPaymentModal({ invoice: inv, entryType: 'Refund' });
                            }}
                            className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Refund</span>
                          </button>
                        )}
                      </>
                    )}
                    {cust && balance > 0 && (
                      <a
                        href={buildPaymentReminderWhatsAppLink(cust, inv)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>Reminder</span>
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Invoices Table */}
      <div className="hidden md:block bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Invoice #</th>
                <th className="px-4 py-3">Customer &amp; Service</th>
                <th className="px-4 py-3">EPR Bazaar Fee + GST</th>
                <th className="px-4 py-3">Est. Gov Fee (Info)</th>
                <th className="px-4 py-3">Paid / Balance</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-500">
                    No service invoices recorded yet.
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const cust = customerMap.get(inv.customerId);
                  const balance = Math.max(0, inv.totalAmount - inv.paidAmount);
                  return (
                    <tr key={inv.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                        <p className="font-semibold text-[#0B1F3A]">{inv.invoiceNumber}</p>
                        <p className="text-[11px] text-slate-400">Due {inv.dueDate}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{inv.companyName}</p>
                        <p className="text-[11px] text-slate-500">{inv.serviceDescription}</p>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                        <p className="font-semibold text-[#0B1F3A]">
                          {formatInr(inv.totalAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500">
                          Fee {formatInr(inv.professionalServiceFee)} + GST{' '}
                          {formatInr(inv.gstAmount)}
                        </p>
                      </td>
                      <td className="px-4 py-3 font-mono-tabular text-slate-500 whitespace-nowrap">
                        {inv.estimatedGovFeeNote ? formatInr(inv.estimatedGovFeeNote) : 'Direct'}
                      </td>
                      <td className="px-4 py-3 font-mono-tabular whitespace-nowrap">
                        <p className="text-emerald-700 font-semibold">
                          Paid: {formatInr(inv.paidAmount)}
                        </p>
                        <p className="text-[11px] text-slate-500">Bal: {formatInr(balance)}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            inv.status === 'Paid'
                              ? 'text-emerald-700'
                              : inv.status === 'Refunded'
                                ? 'text-slate-500'
                                : 'text-amber-700'
                          }`}
                        >
                          {inv.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {canWrite && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setError('');
                                  setPayAmount(String(balance || inv.totalAmount));
                                  setPaymentModal({ invoice: inv, entryType: 'Payment' });
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-md"
                              >
                                <IndianRupee className="w-3 h-3" />
                                <span>Payment</span>
                              </button>
                              {inv.paidAmount > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setError('');
                                    setPayAmount(String(inv.paidAmount));
                                    setPaymentModal({ invoice: inv, entryType: 'Refund' });
                                  }}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                                >
                                  <RotateCcw className="w-3 h-3" />
                                  <span>Refund</span>
                                </button>
                              )}
                            </>
                          )}
                          {cust && balance > 0 && (
                            <a
                              href={buildPaymentReminderWhatsAppLink(cust, inv)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md"
                            >
                              <MessageCircle className="w-3 h-3" />
                              <span>Reminder</span>
                            </a>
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

      {/* Payment & Refund Ledger */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Receipt className="w-4 h-4 text-emerald-600" />
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
            Payment &amp; Refund Ledger ({payments.length})
          </h3>
        </div>
        {payments.length === 0 ? (
          <p className="text-xs text-slate-500">No payments or refunds recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] text-slate-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Invoice</th>
                  <th className="py-2 pr-3">Company</th>
                  <th className="py-2 pr-3">Type</th>
                  <th className="py-2 pr-3">Mode &amp; Ref</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.slice(0, 20).map((p) => (
                  <tr key={p.id}>
                    <td className="py-2 pr-3 font-mono-tabular text-slate-600">{p.paymentDate}</td>
                    <td className="py-2 pr-3 font-mono-tabular font-semibold text-[#0B1F3A]">
                      {p.invoiceNumber}
                    </td>
                    <td className="py-2 pr-3 text-slate-700">{p.companyName}</td>
                    <td className="py-2 pr-3 font-semibold">
                      <span
                        className={p.entryType === 'Refund' ? 'text-red-600' : 'text-emerald-700'}
                      >
                        {p.entryType}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-slate-600">
                      {p.paymentMode} {p.referenceNo ? `(${p.referenceNo})` : ''}
                    </td>
                    <td className="py-2 text-right font-mono-tabular font-semibold text-[#0B1F3A]">
                      {p.entryType === 'Refund' ? '-' : ''}
                      {formatInr(p.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Service Invoice Modal */}
      {invoiceModal && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setInvoiceModal(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-lg w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                Create Internal Professional Service Invoice
              </h3>
              <button
                type="button"
                onClick={() => setInvoiceModal(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close invoice dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateInvoice} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Customer *
                </label>
                <select
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  required
                >
                  <option value="">-- Select Customer --</option>
                  {customers.map((c) => (
                    <option key={c.customerId} value={c.customerId}>
                      {c.customerId} — {c.companyName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Linked Application (Optional)
                </label>
                <select
                  value={applicationId}
                  onChange={(e) => setApplicationId(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                >
                  <option value="">None</option>
                  {applications
                    .filter((a) => !customerId || a.customerId === customerId)
                    .map((a) => (
                      <option key={a.applicationId} value={a.applicationId}>
                        {a.applicationId} — {a.applicationCategory}
                      </option>
                    ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Professional Service Description *
                </label>
                <input
                  type="text"
                  value={serviceDescription}
                  onChange={(e) => setServiceDescription(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    EPR Bazaar Service Fee (INR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={serviceFee}
                    onChange={(e) => {
                      setServiceFee(e.target.value);
                      setGstAmount(String(Math.round((Number(e.target.value) || 0) * 0.18)));
                    }}
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    GST 18% (INR) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={gstAmount}
                    onChange={(e) => setGstAmount(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Est. Gov Fee Note (Not Billed)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={govFeeNote}
                    onChange={(e) => setGovFeeNote(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300"
                  />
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
              <p className="text-[11px] text-slate-500">
                Invoice Total (EPR Bazaar Professional Service + GST):{' '}
                <strong className="font-mono-tabular text-[#0B1F3A]">
                  {formatInr((Number(serviceFee) || 0) + (Number(gstAmount) || 0))}
                </strong>
              </p>
              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setInvoiceModal(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                >
                  {busy ? 'Creating...' : 'Create Invoice'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment / Refund Modal */}
      {paymentModal && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPaymentModal(null);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-md w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                Record {paymentModal.entryType} — {paymentModal.invoice.invoiceNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPaymentModal(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close payment dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRecordEntry} className="p-5 sm:p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  Amount (INR) *
                </label>
                <input
                  type="number"
                  min={1}
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    {PAYMENT_MODES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">Date *</label>
                  <input
                    type="date"
                    value={payDate}
                    onChange={(e) => setPayDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                  UTR / Transaction Reference
                </label>
                <input
                  type="text"
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">Notes</label>
                <input
                  type="text"
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                />
              </div>
              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}
              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setPaymentModal(null)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] rounded-lg"
                >
                  {busy ? 'Recording...' : `Confirm ${paymentModal.entryType}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
