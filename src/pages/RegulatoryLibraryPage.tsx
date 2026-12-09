import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Calculator,
  ExternalLink,
  FileText,
  Lock,
  Search,
} from 'lucide-react';
import { AppRoute } from '../config/siteConfig';
import {
  REGULATORY_CATEGORIES,
  REGULATORY_DOC_STATUSES,
  RegulatoryLibraryRecord,
} from '../types/phase4';
import { subscribeRegulatoryLibrary } from '../services/phase4Service';
import { CPCB_SEP_2026_REFERENCE_ENTRY } from '../utils/swmFeeCalculator';

interface RegulatoryLibraryPageProps {
  onNavigate: (route: AppRoute) => void;
}

function isSafeExternalUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export const RegulatoryLibraryPage: React.FC<RegulatoryLibraryPageProps> = ({ onNavigate }) => {
  const [docs, setDocs] = useState<RegulatoryLibraryRecord[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  useEffect(() => {
    const unsub = subscribeRegulatoryLibrary(setDocs, (err) => {
      console.warn('Regulatory library fetch notice:', err.message);
    });
    return () => unsub();
  }, []);

  // Ensure the uploaded CPCB September 2026 fee guidelines reference entry is always visible
  const mergedDocs = useMemo<RegulatoryLibraryRecord[]>(() => {
    const hasCpcbRef = docs.some(
      (d) =>
        d.docId === CPCB_SEP_2026_REFERENCE_ENTRY.docId ||
        d.title.toLowerCase().includes('levy of fees for use of the centralized online portal')
    );
    if (hasCpcbRef) return docs;
    return [
      {
        id: CPCB_SEP_2026_REFERENCE_ENTRY.docId,
        ...CPCB_SEP_2026_REFERENCE_ENTRY,
      },
      ...docs,
    ];
  }, [docs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return mergedDocs.filter((doc) => {
      if (categoryFilter !== 'ALL' && doc.category !== categoryFilter) return false;
      if (statusFilter !== 'ALL' && doc.status !== statusFilter) return false;
      if (!q) return true;
      return (
        doc.title.toLowerCase().includes(q) ||
        doc.issuingAuthority.toLowerCase().includes(q) ||
        doc.category.toLowerCase().includes(q) ||
        (doc.summary || '').toLowerCase().includes(q)
      );
    });
  }, [mergedDocs, search, categoryFilter, statusFilter]);

  return (
    <div className="bg-[#F7FAF9] pb-16">
      <section className="bg-[#061326] text-white py-14 lg:py-16 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
            <BookOpen className="w-4 h-4" />
            <span>SWM Rules, 2026 · Curated Regulatory Reference Repository</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight max-w-3xl">
            SWM Regulatory Library
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Search verified regulatory references, CPCB fee guidelines, BWG compliance notes, and
            SPCB guidance maintained by authorized Nyanvi EcoClean compliance staff. Always verify
            effective dates directly against official government gazettes and portals.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('/swm-fee-calculator')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
            >
              <Calculator className="w-4 h-4" />
              <span>Open SWM Registration Fee Calculator</span>
            </button>
          </div>
        </div>
      </section>

      <section className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 mt-8 space-y-6">
        {/* Search & Filter Bar */}
        <div className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search guidelines, rules, issuing authority..."
              className="w-full pl-10 pr-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div className="md:col-span-4">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white"
            >
              <option value="ALL">All Categories ({REGULATORY_CATEGORIES.length})</option>
              {REGULATORY_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white"
            >
              <option value="ALL">All Statuses</option>
              {REGULATORY_DOC_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Verification Notice */}
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Independent Reference Disclaimer:</strong> SWM EPR BAZAAR does not publish
            official government gazettes. Statutory notifications, effective dates, and portal fee
            schedules listed here are curated reference entries and must be verified against
            official CPCB, MoEFCC, or SPCB publications before submission.
          </p>
        </div>

        {/* Results List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center space-y-2">
            <FileText className="w-8 h-8 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-[#0B1F3A]">No matching regulatory entries</p>
            <p className="text-xs text-slate-500">
              Try adjusting your search keywords or category filter. Additional verified references
              are added by authorized compliance staff as official notifications are published.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((doc) => (
              <article
                key={doc.id}
                className="bg-white rounded-2xl border border-[#0B1F3A]/10 p-5 sm:p-6 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
                      <span className="px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                        {doc.category}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded border ${
                          doc.status === 'Current'
                            ? 'bg-sky-50 text-sky-800 border-sky-200'
                            : doc.status === 'Superseded'
                              ? 'bg-slate-100 text-slate-600 border-slate-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        {doc.status}
                      </span>
                      <span className="font-mono-tabular text-slate-400">{doc.docId}</span>
                    </div>
                    <h2 className="font-display text-base sm:text-lg font-bold text-[#0B1F3A] leading-snug">
                      {doc.title}
                    </h2>
                  </div>

                  {isSafeExternalUrl(doc.officialSourceUrl) && (
                    <a
                      href={doc.officialSourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg shrink-0"
                    >
                      <span>Official Portal / Source</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>

                {doc.summary && (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{doc.summary}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <p className="text-slate-400">Issuing Authority</p>
                    <p className="font-semibold text-[#0B1F3A]">{doc.issuingAuthority}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Publication Date / Month</p>
                    <p className="font-semibold text-[#0B1F3A]">{doc.publicationDate}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Verified Effective Date</p>
                    <p className="font-semibold text-[#0B1F3A]">
                      {doc.verifiedEffectiveDate || 'Verify via official source'}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400">Last Reviewed</p>
                    <p className="font-mono-tabular font-semibold text-[#0B1F3A]">
                      {doc.lastReviewedDate}
                    </p>
                  </div>
                </div>

                {(doc.verificationNotice || doc.hasStaffReferenceFile) && (
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                    <span>
                      {doc.verificationNotice ||
                        'Uploaded reference — verify against current official publication before relying on it.'}
                    </span>
                    <span className="inline-flex items-center gap-1 font-semibold text-[#0B1F3A]">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>
                        {doc.hasStaffReferenceFile
                          ? `Source reference file (${doc.referenceFileName}) available to authorized staff`
                          : 'Source document access restricted to authorized staff'}
                      </span>
                    </span>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
