import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { AppRoute } from '../config/siteConfig';
import { useAuth } from '../context/AuthContext';
import {
  AdminSiteSettings,
  BwgRuleItem,
  useSiteSettings,
} from '../context/SettingsContext';
import { buildWhatsAppUrl, sanitizeWhatsAppDestination } from '../utils/whatsapp';

interface AdminSettingsPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const AdminSettingsPage: React.FC<AdminSettingsPageProps> = ({ onNavigate }) => {
  const { firebaseUser, profile, loading, isStaff, requiresTwoFactor } = useAuth();
  const { settings, updateSettings, resetSettings } = useSiteSettings();
  const [draft, setDraft] = useState<AdminSiteSettings>(settings);
  const [newCategory, setNewCategory] = useState('');
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleDesc, setNewRuleDesc] = useState('');
  const [newRuleRef, setNewRuleRef] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (!loading && (!firebaseUser || !isStaff || requiresTwoFactor)) {
      onNavigate('/admin/login');
    }
  }, [loading, firebaseUser, isStaff, requiresTwoFactor, onNavigate]);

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

  const sanitizedWa = sanitizeWhatsAppDestination(draft.whatsappDestination);
  const previewWaLink = buildWhatsAppUrl(
    sanitizedWa,
    `Test Enquiry from Admin Settings (${draft.companyName})`
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      ...draft,
      whatsappDestination: sanitizedWa,
    });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 3000);
  };

  const handleResetDefaults = () => {
    resetSettings();
    window.setTimeout(() => {
      window.location.reload();
    }, 50);
  };

  const addCategory = () => {
    const trimmed = newCategory.trim();
    if (!trimmed) return;
    if (draft.registrationCategories.includes(trimmed)) {
      setNewCategory('');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      registrationCategories: [...prev.registrationCategories, trimmed],
    }));
    setNewCategory('');
  };

  const removeCategory = (cat: string) => {
    if (draft.registrationCategories.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      registrationCategories: prev.registrationCategories.filter((c) => c !== cat),
    }));
  };

  const toggleFormField = (idx: number, prop: 'enabled' | 'required') => {
    setDraft((prev) => {
      const next = [...prev.formFields];
      const item = { ...next[idx] };
      item[prop] = !item[prop];
      if (prop === 'enabled' && !item.enabled) {
        item.required = false;
      }
      next[idx] = item;
      return { ...prev, formFields: next };
    });
  };

  const updateFormFieldLabel = (idx: number, label: string) => {
    setDraft((prev) => {
      const next = [...prev.formFields];
      next[idx] = { ...next[idx], label };
      return { ...prev, formFields: next };
    });
  };

  const addBwgRule = () => {
    if (!newRuleTitle.trim() || !newRuleDesc.trim()) return;
    const item: BwgRuleItem = {
      id: `rule-${Date.now()}`,
      title: newRuleTitle.trim(),
      description: newRuleDesc.trim(),
      referenceNote:
        newRuleRef.trim() ||
        'Verify applicable criteria against latest official Solid Waste Management notifications.',
    };
    setDraft((prev) => ({
      ...prev,
      bwgEligibilityRules: [...prev.bwgEligibilityRules, item],
    }));
    setNewRuleTitle('');
    setNewRuleDesc('');
    setNewRuleRef('');
  };

  const removeBwgRule = (id: string) => {
    if (draft.bwgEligibilityRules.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      bwgEligibilityRules: prev.bwgEligibilityRules.filter((r) => r.id !== id),
    }));
  };

  return (
    <div className="min-h-screen bg-[#F7FAF9] py-10 lg:py-14">
      <div className="max-w-[1120px] mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <button
            type="button"
            onClick={() => onNavigate('/admin/dashboard')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-emerald-700 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to Admin Dashboard</span>
          </button>
        </div>

        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-emerald-700 inline-flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Staff-Only Platform Configuration · Editable Without Source Code Changes</span>
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
              Admin Settings
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              Configure the live WhatsApp business destination, company contact details,
              registration categories, dynamic form fields, and BWG reference rules used across SWM
              EPR BAZAAR.
            </p>
          </div>

          <button
            type="button"
            onClick={handleResetDefaults}
            className="self-start md:self-auto inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-[#0B1F3A]/15 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Restore Default Settings</span>
          </button>
        </div>

        {/* Strict Zero-Lead-Storage Notice */}
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-600/20 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-[#0B1F3A] space-y-0.5">
            <p className="font-semibold">WhatsApp-Only Privacy Architecture Active</p>
            <p className="text-slate-700">
              Customer lead form submissions are never saved to Firestore, Firebase, email,
              analytics events, or any CRM. Only these admin configuration settings are stored
              locally in your browser.
            </p>
          </div>
        </div>

        {savedBanner && (
          <div
            role="status"
            className="p-4 rounded-xl bg-[#0B1F3A] text-white flex items-center gap-2.5 text-sm font-medium"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" aria-hidden="true" />
            <span>
              Settings saved. All forms, Contact page details, and WhatsApp links now use your
              updated configuration.
            </span>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-8">
          {/* 1. Business & WhatsApp Destination */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
            <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
              1. WhatsApp Destination &amp; Business Details
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="cfg-wa"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  WhatsApp Business Destination (Digits with Country Code) *
                </label>
                <input
                  id="cfg-wa"
                  type="text"
                  value={draft.whatsappDestination}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, whatsappDestination: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:border-emerald-600 focus:outline-none"
                />
                <p className="text-[11px] text-slate-500 mt-1 flex items-center gap-2 flex-wrap">
                  <span>
                    Active Link:{' '}
                    <code className="font-mono-tabular text-emerald-700">
                      https://wa.me/{sanitizedWa}?text=...
                    </code>
                  </span>
                  <a
                    href={previewWaLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-[#0B1F3A] underline"
                  >
                    <span>Test</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </p>
              </div>

              <div>
                <label
                  htmlFor="cfg-company"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  Company Name *
                </label>
                <input
                  id="cfg-company"
                  type="text"
                  value={draft.companyName}
                  onChange={(e) => setDraft((prev) => ({ ...prev, companyName: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-phone"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  Business Phone Display *
                </label>
                <input
                  id="cfg-phone"
                  type="text"
                  value={draft.businessPhone}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, businessPhone: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 font-mono-tabular focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cfg-email"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  Contact Email Address (Display Only) *
                </label>
                <input
                  id="cfg-email"
                  type="email"
                  value={draft.emailAddress}
                  onChange={(e) => setDraft((prev) => ({ ...prev, emailAddress: e.target.value }))}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="cfg-address"
                  className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
                >
                  Office Address *
                </label>
                <textarea
                  id="cfg-address"
                  rows={2}
                  value={draft.officeAddress}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, officeAddress: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>
          </section>

          {/* 2. Registration Categories */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                2. Registration Categories
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Manage the options shown in Step 2 of the Multi-Step Registration Assistance Form.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Add new registration category..."
                className="flex-1 px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={addCategory}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors whitespace-nowrap"
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                <span>Add Category</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {draft.registrationCategories.map((cat) => (
                <div
                  key={cat}
                  className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg bg-[#F7FAF9] border border-[#0B1F3A]/10 text-sm text-[#0B1F3A]"
                >
                  <span className="truncate font-medium">{cat}</span>
                  <button
                    type="button"
                    onClick={() => removeCategory(cat)}
                    aria-label={`Remove category ${cat}`}
                    className="text-slate-400 hover:text-red-600 transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 3. Dynamic Step 3 Form Fields */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                3. Configurable Form Fields (Business Information Step)
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Control which optional or required business information fields appear in Step 3.
              </p>
            </div>

            <div className="divide-y divide-[#0B1F3A]/8 border border-[#0B1F3A]/10 rounded-xl overflow-hidden">
              {draft.formFields.map((field, idx) => (
                <div
                  key={field.key}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white"
                >
                  <div className="flex-1">
                    <input
                      type="text"
                      value={field.label}
                      onChange={(e) => updateFormFieldLabel(idx, e.target.value)}
                      aria-label={`Field label for ${field.key}`}
                      className="w-full max-w-xs px-2.5 py-1.5 text-sm font-medium text-[#0B1F3A] rounded border border-slate-200 focus:border-emerald-600 focus:outline-none"
                    />
                    <span className="block text-[11px] text-slate-400 font-mono-tabular mt-0.5">
                      key: {field.key}
                    </span>
                  </div>

                  <div className="flex items-center gap-5 text-xs font-semibold text-[#0B1F3A]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.enabled}
                        onChange={() => toggleFormField(idx, 'enabled')}
                        className="w-4 h-4 accent-emerald-600"
                      />
                      <span>Visible</span>
                    </label>
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={field.required}
                        disabled={!field.enabled}
                        onChange={() => toggleFormField(idx, 'required')}
                        className="w-4 h-4 accent-emerald-600 disabled:opacity-40"
                      />
                      <span>Required</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* 4. Configurable BWG Eligibility Rules (No Hardcoded Thresholds) */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
            <div>
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                4. Configurable BWG Eligibility Reference Rules
              </h2>
              <p className="text-xs text-slate-600 mt-1">
                Update Bulk Waste Generator applicability guidance without modifying code. Always
                verify benchmarks against official Solid Waste Management regulations.
              </p>
            </div>

            <div>
              <label
                htmlFor="cfg-bwg-notice"
                className="block text-xs font-semibold text-[#0B1F3A] mb-1.5"
              >
                Regulatory Verification Notice
              </label>
              <textarea
                id="cfg-bwg-notice"
                rows={2}
                value={draft.bwgRegulatoryNotice}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, bwgRegulatoryNotice: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div className="space-y-3">
              {draft.bwgEligibilityRules.map((rule) => (
                <div
                  key={rule.id}
                  className="p-4 rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/10 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <p className="font-display text-sm font-bold text-[#0B1F3A]">{rule.title}</p>
                    <p className="text-xs text-slate-600 leading-relaxed">{rule.description}</p>
                    <p className="text-[11px] text-emerald-800">{rule.referenceNote}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeBwgRule(rule.id)}
                    aria-label={`Remove rule ${rule.title}`}
                    className="text-slate-400 hover:text-red-600 shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-[#0B1F3A]/8 grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                type="text"
                value={newRuleTitle}
                onChange={(e) => setNewRuleTitle(e.target.value)}
                placeholder="Rule title (e.g., State ULB Notification)"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
              />
              <input
                type="text"
                value={newRuleDesc}
                onChange={(e) => setNewRuleDesc(e.target.value)}
                placeholder="Rule summary description"
                className="px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newRuleRef}
                  onChange={(e) => setNewRuleRef(e.target.value)}
                  placeholder="Verification note"
                  className="flex-1 px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-emerald-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={addBwgRule}
                  className="px-3 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg whitespace-nowrap"
                >
                  Add
                </button>
              </div>
            </div>
          </section>

          {/* Save Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors shadow-xs"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Admin Settings</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
