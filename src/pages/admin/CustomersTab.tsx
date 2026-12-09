import React, { useMemo, useState } from 'react';
import {
  Building2,
  Edit3,
  Eye,
  MessageCircle,
  Plus,
  Search,
  UserCheck,
  X,
} from 'lucide-react';
import {
  APPLICATION_CATEGORIES,
  ApplicationRecord,
  CustomerRecord,
  EmployeeRecord,
  INDIAN_STATES,
  UserRole,
  canCreateCustomer,
  canEditCustomer,
  formatTimestampDate,
} from '../../types/phase3';
import { createCustomer, updateCustomer } from '../../services/firestoreService';
import { buildContactCustomerWhatsAppLink } from '../../utils/staffWhatsapp';

interface CustomersTabProps {
  customers: CustomerRecord[];
  applications: ApplicationRecord[];
  employees: EmployeeRecord[];
  actor: { uid: string; email?: string; role: UserRole };
}

interface CustomerFormState {
  companyName: string;
  contactPerson: string;
  mobileNumber: string;
  email: string;
  gstNumber: string;
  panNumber: string;
  businessType: string;
  state: string;
  district: string;
  city: string;
  registrationCategory: string;
  assignedExecutiveId: string;
  assignedExecutiveName: string;
  customerUid: string;
}

const EMPTY_FORM: CustomerFormState = {
  companyName: '',
  contactPerson: '',
  mobileNumber: '',
  email: '',
  gstNumber: '',
  panNumber: '',
  businessType: 'Private Limited',
  state: 'West Bengal',
  district: '',
  city: '',
  registrationCategory: 'Bulk Waste Generator',
  assignedExecutiveId: '',
  assignedExecutiveName: '',
  customerUid: '',
};

export const CustomersTab: React.FC<CustomersTabProps> = ({
  customers,
  applications,
  employees,
  actor,
}) => {
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRecord | null>(null);
  const [viewingCustomer, setViewingCustomer] = useState<CustomerRecord | null>(null);
  const [form, setForm] = useState<CustomerFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const activeStaff = useMemo(() => employees.filter((e) => e.active), [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (stateFilter !== 'ALL' && c.state !== stateFilter) return false;
      if (categoryFilter !== 'ALL' && c.registrationCategory !== categoryFilter) return false;
      if (!q) return true;
      return (
        c.customerId.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.contactPerson.toLowerCase().includes(q) ||
        c.mobileNumber.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.gstNumber || '').toLowerCase().includes(q)
      );
    });
  }, [customers, search, stateFilter, categoryFilter]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (cust: CustomerRecord) => {
    setEditingCustomer(cust);
    setForm({
      companyName: cust.companyName,
      contactPerson: cust.contactPerson,
      mobileNumber: cust.mobileNumber,
      email: cust.email,
      gstNumber: cust.gstNumber || '',
      panNumber: cust.panNumber || '',
      businessType: cust.businessType,
      state: cust.state,
      district: cust.district,
      city: cust.city,
      registrationCategory: cust.registrationCategory,
      assignedExecutiveId: cust.assignedExecutiveId || '',
      assignedExecutiveName: cust.assignedExecutiveName || '',
      customerUid: cust.customerUid || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleAssignExecSelect = (empId: string) => {
    const found = activeStaff.find((e) => e.employeeId === empId);
    setForm((prev) => ({
      ...prev,
      assignedExecutiveId: empId,
      assignedExecutiveName: found?.fullName || '',
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (
      !form.companyName.trim() ||
      !form.contactPerson.trim() ||
      form.mobileNumber.trim().length < 8 ||
      !form.email.includes('@') ||
      !form.district.trim() ||
      !form.city.trim()
    ) {
      setError('Please complete all required customer fields (Company, Contact, Mobile, Email, District, City).');
      return;
    }

    setSaving(true);
    try {
      if (editingCustomer) {
        if (actor.role === 'SUPER_ADMIN' || actor.role === 'ADMIN') {
          await updateCustomer(editingCustomer.customerId, form, actor);
        } else {
          // Compliance / Customer Support restricted update keys per firestore.rules
          await updateCustomer(
            editingCustomer.customerId,
            {
              contactPerson: form.contactPerson.trim(),
              mobileNumber: form.mobileNumber.trim(),
              assignedExecutiveId: form.assignedExecutiveId,
              assignedExecutiveName: form.assignedExecutiveName,
            },
            actor
          );
        }
      } else {
        await createCustomer(form, actor);
      }
      setModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save customer record.');
    } finally {
      setSaving(false);
    }
  };

  const viewingApps = useMemo(() => {
    if (!viewingCustomer) return [];
    return applications.filter((a) => a.customerId === viewingCustomer.customerId);
  }, [viewingCustomer, applications]);

  const isLimitedEditor =
    Boolean(editingCustomer) && actor.role !== 'SUPER_ADMIN' && actor.role !== 'ADMIN';

  return (
    <div className="space-y-5">
      {/* Header & Notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Customer Directory</h2>
          <p className="text-xs text-slate-500">
            Manually create customer records after receiving enquiries through WhatsApp. Public forms
            never auto-insert database records.
          </p>
        </div>
        {canCreateCustomer(actor.role) && (
          <button
            type="button"
            onClick={openAddModal}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Customer Manually</span>
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 grid grid-cols-1 md:grid-cols-12 gap-3">
        <div className="md:col-span-6 relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Customer ID, Company, Contact, Mobile, Email, or GST..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
          />
        </div>
        <div className="md:col-span-3">
          <select
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none bg-white"
          >
            <option value="ALL">All States</option>
            {INDIAN_STATES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-3">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none bg-white"
          >
            <option value="ALL">All Categories</option>
            {APPLICATION_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile Customer Cards */}
      <div className="md:hidden space-y-3">
        {filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-[#0B1F3A]/10 px-4 py-10 text-center text-xs text-slate-500">
            No customer records match your filters. Tap <strong>Add Customer Manually</strong> after
            onboarding a WhatsApp enquiry.
          </div>
        ) : (
          filtered.map((cust) => (
            <div
              key={cust.id}
              className="bg-white rounded-xl border border-[#0B1F3A]/10 p-4 space-y-3 text-xs"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-mono-tabular text-[11px] font-bold text-emerald-700">
                    {cust.customerId}
                  </p>
                  <p className="font-display text-sm font-bold text-[#0B1F3A] truncate">
                    {cust.companyName}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {cust.contactPerson} ·{' '}
                    <span className="font-mono-tabular">{cust.mobileNumber}</span>
                  </p>
                </div>
                <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0">
                  {formatTimestampDate(cust.createdAt)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 text-[11px]">
                <div>
                  <span className="text-slate-400 block">Location</span>
                  <span className="font-medium text-slate-700">
                    {cust.city}, {cust.state}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Category</span>
                  <span className="font-medium text-slate-700">{cust.registrationCategory}</span>
                </div>
                <div className="col-span-2">
                  <span className="text-slate-400">Account Manager: </span>
                  <span className="font-medium text-slate-700">
                    {cust.assignedExecutiveName || 'Unassigned'}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setViewingCustomer(cust)}
                  className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View</span>
                </button>
                {canEditCustomer(actor.role) && (
                  <button
                    type="button"
                    onClick={() => openEditModal(cust)}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#0B1F3A] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit</span>
                  </button>
                )}
                <a
                  href={buildContactCustomerWhatsAppLink(cust)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block bg-white rounded-xl border border-[#0B1F3A]/10 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <th className="px-4 py-3">Customer ID</th>
                <th className="px-4 py-3">Company &amp; Contact</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Account Manager</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-500">
                    No customer records match your filters. Click{' '}
                    <strong>Add Customer Manually</strong> after onboarding a WhatsApp enquiry.
                  </td>
                </tr>
              ) : (
                filtered.map((cust) => (
                  <tr key={cust.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono-tabular font-semibold text-[#0B1F3A] whitespace-nowrap">
                      {cust.customerId}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#0B1F3A]">{cust.companyName}</p>
                      <p className="text-[11px] text-slate-500">
                        {cust.contactPerson} ·{' '}
                        <span className="font-mono-tabular">{cust.mobileNumber}</span>
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-700 whitespace-nowrap">
                      {cust.city}, {cust.state}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{cust.registrationCategory}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {cust.assignedExecutiveName || (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono-tabular text-slate-500 whitespace-nowrap">
                      {formatTimestampDate(cust.createdAt)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingCustomer(cust)}
                          title="View Profile & History"
                          className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canEditCustomer(actor.role) && (
                          <button
                            type="button"
                            onClick={() => openEditModal(cust)}
                            title="Edit Customer"
                            className="p-1.5 rounded-md text-slate-600 hover:bg-slate-100 hover:text-[#0B1F3A]"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                        <a
                          href={buildContactCustomerWhatsAppLink(cust)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Contact Customer on WhatsApp"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Customer Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="bg-white rounded-t-3xl sm:rounded-2xl max-w-2xl w-full max-h-[92dvh] overflow-y-auto border border-slate-200 shadow-2xl pb-safe">
            <div className="sticky top-0 z-10 bg-white px-5 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <h3 className="font-display text-base font-bold text-[#0B1F3A] truncate">
                  {editingCustomer
                    ? `Edit Customer (${editingCustomer.customerId})`
                    : 'Add New Customer Record'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close customer dialog"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {isLimitedEditor && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                  Your role permits updating Contact Person, Mobile Number, and Assigned Account
                  Manager. Contact an Admin for GST/PAN or company entity changes.
                </p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Company Name *
                  </label>
                  <input
                    type="text"
                    disabled={isLimitedEditor}
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    value={form.contactPerson}
                    onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Mobile Number (WhatsApp) *
                  </label>
                  <input
                    type="tel"
                    value={form.mobileNumber}
                    onChange={(e) => setForm({ ...form, mobileNumber: e.target.value })}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    disabled={isLimitedEditor}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    GST Number (Optional)
                  </label>
                  <input
                    type="text"
                    disabled={isLimitedEditor}
                    value={form.gstNumber}
                    onChange={(e) => setForm({ ...form, gstNumber: e.target.value })}
                    placeholder="19AAAAA0000A1Z5"
                    className="w-full px-3 py-2 text-xs font-mono-tabular uppercase rounded-lg border border-slate-300 disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    PAN Number (Optional)
                  </label>
                  <input
                    type="text"
                    disabled={isLimitedEditor}
                    value={form.panNumber}
                    onChange={(e) => setForm({ ...form, panNumber: e.target.value })}
                    placeholder="AAAAA0000A"
                    className="w-full px-3 py-2 text-xs font-mono-tabular uppercase rounded-lg border border-slate-300 disabled:bg-slate-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Business Type *
                  </label>
                  <select
                    disabled={isLimitedEditor}
                    value={form.businessType}
                    onChange={(e) => setForm({ ...form, businessType: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  >
                    <option value="Private Limited">Private Limited</option>
                    <option value="Public Limited">Public Limited</option>
                    <option value="LLP">LLP</option>
                    <option value="Partnership">Partnership</option>
                    <option value="Proprietorship">Proprietorship</option>
                    <option value="Institution / Society / Trust">Institution / Society / Trust</option>
                    <option value="ULB / Municipal Body">ULB / Municipal Body</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Registration Category *
                  </label>
                  <select
                    disabled={isLimitedEditor}
                    value={form.registrationCategory}
                    onChange={(e) => setForm({ ...form, registrationCategory: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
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
                    State *
                  </label>
                  <select
                    disabled={isLimitedEditor}
                    value={form.state}
                    onChange={(e) => setForm({ ...form, state: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white disabled:bg-slate-100"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    District *
                  </label>
                  <input
                    type="text"
                    disabled={isLimitedEditor}
                    value={form.district}
                    onChange={(e) => setForm({ ...form, district: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    disabled={isLimitedEditor}
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Assigned Account Manager
                  </label>
                  <select
                    value={form.assignedExecutiveId}
                    onChange={(e) => handleAssignExecSelect(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white"
                  >
                    <option value="">Unassigned</option>
                    {activeStaff.map((emp) => (
                      <option key={emp.employeeId} value={emp.employeeId}>
                        {emp.fullName} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#0B1F3A] mb-1">
                    Linked Customer Portal Auth UID (Optional — grants Customer Dashboard access)
                  </label>
                  <input
                    type="text"
                    disabled={isLimitedEditor}
                    value={form.customerUid}
                    onChange={(e) => setForm({ ...form, customerUid: e.target.value })}
                    placeholder="Paste Firebase Auth UID after customer creates their portal login"
                    className="w-full px-3 py-2 text-xs font-mono-tabular rounded-lg border border-slate-300 disabled:bg-slate-100"
                  />
                </div>
              </div>

              {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

              <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-full sm:w-auto min-h-[44px] px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
                >
                  {saving ? 'Saving...' : editingCustomer ? 'Save Changes' : 'Create Customer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Customer Profile & Application History Drawer */}
      {viewingCustomer && (
        <div
          className="fixed inset-0 z-50 bg-[#061326]/60 backdrop-blur-xs flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) setViewingCustomer(null);
          }}
        >
          <div className="bg-white w-full max-w-lg h-full overflow-y-auto p-5 sm:p-6 pb-safe space-y-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
              <div className="min-w-0">
                <p className="text-[11px] font-mono-tabular font-semibold text-emerald-700">
                  {viewingCustomer.customerId}
                </p>
                <h3 className="font-display text-lg font-bold text-[#0B1F3A] break-words">
                  {viewingCustomer.companyName}
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingCustomer.businessType} · {viewingCustomer.registrationCategory}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="w-10 h-10 flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
                aria-label="Close profile drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div>
                <p className="text-slate-500">Contact Person</p>
                <p className="font-semibold text-[#0B1F3A]">{viewingCustomer.contactPerson}</p>
              </div>
              <div>
                <p className="text-slate-500">Mobile</p>
                <p className="font-mono-tabular font-semibold text-[#0B1F3A]">
                  {viewingCustomer.mobileNumber}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Email</p>
                <p className="font-semibold text-[#0B1F3A]">{viewingCustomer.email}</p>
              </div>
              <div>
                <p className="text-slate-500">GST Number</p>
                <p className="font-mono-tabular font-semibold text-[#0B1F3A]">
                  {viewingCustomer.gstNumber || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">PAN</p>
                <p className="font-mono-tabular font-semibold text-[#0B1F3A]">
                  {viewingCustomer.panNumber || '—'}
                </p>
              </div>
              <div className="col-span-2">
                <p className="text-slate-500">Location</p>
                <p className="font-semibold text-[#0B1F3A]">
                  {viewingCustomer.city}, {viewingCustomer.district}, {viewingCustomer.state}
                </p>
              </div>
              <div className="col-span-2 flex items-center gap-1.5 pt-1 border-t border-slate-200">
                <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-slate-500">Account Manager:</span>
                <span className="font-semibold text-[#0B1F3A]">
                  {viewingCustomer.assignedExecutiveName || 'Unassigned'}
                </span>
              </div>
            </div>

            <div>
              <a
                href={buildContactCustomerWhatsAppLink(viewingCustomer)}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 text-xs font-semibold text-white bg-[#16A34A] hover:bg-[#15803D] rounded-lg"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Contact Customer via WhatsApp (Review &amp; Send)</span>
              </a>
            </div>

            <div className="space-y-3">
              <h4 className="font-display text-sm font-bold text-[#0B1F3A]">
                Application History ({viewingApps.length})
              </h4>
              {viewingApps.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 p-4 rounded-xl border border-dashed border-slate-200">
                  No applications have been created for this customer yet.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {viewingApps.map((app) => (
                    <div
                      key={app.id}
                      className="p-3.5 rounded-xl border border-slate-200 space-y-1 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                          {app.applicationId}
                        </span>
                        <span className="text-[11px] font-semibold text-emerald-700">
                          {app.status}
                        </span>
                      </div>
                      <p className="text-slate-600">{app.applicationCategory}</p>
                      <p className="text-[11px] text-slate-400">
                        Track: {app.statusTrack} · Created {formatTimestampDate(app.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
