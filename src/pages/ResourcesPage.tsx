import React, { useState } from 'react';
import { BookOpen, Calendar, ChevronDown, ChevronUp, Headphones } from 'lucide-react';
import { RESOURCE_FAQS } from '../data/servicesData';
import { AppRoute } from '../config/siteConfig';

interface ResourcesPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenAssistModal: () => void;
}

const SAMPLE_CALENDAR = [
  {
    period: 'Monthly (Sample)',
    task: 'Waste Stream Weighment & Segregation Log Update',
    appliesTo: 'BWGs & All Processing Facilities',
  },
  {
    period: 'Quarterly (Sample)',
    task: 'Dry Waste Recycler & ScrapLine.in Manifest Reconciliation',
    appliesTo: 'BWGs, MRFs, RDF Units',
  },
  {
    period: 'Half-Yearly (Sample)',
    task: 'Compost / Biogas Quality & Equipment Capacity Audit',
    appliesTo: 'Composting & Biogas/CBG Plants',
  },
  {
    period: 'Annual Cycle (Sample)',
    task: 'SWM Annual Return Compilation & Filing Verification',
    appliesTo: 'All Registered Entities',
  },
];

export const ResourcesPage: React.FC<ResourcesPageProps> = ({ onNavigate, onOpenAssistModal }) => {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="bg-[#F7FAF9]">
      <section className="bg-[#061326] text-white py-16 lg:py-20 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-semibold text-emerald-300">
            Resources · Checklists · Solid Waste Management Guides
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            SWM Compliance Resources & Frequently Asked Questions
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            Practical guides, sample operational schedules, and clear answers for Bulk Waste
            Generators and Waste Processing Facilities across India.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          {/* Phase 4 Compliance Tools: Fee Calculator & Regulatory Library */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-[#0B1F3A] text-white rounded-2xl p-6 sm:p-7 border border-emerald-500/20 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-300">
                  CPCB Guidelines · September 2026
                </p>
                <h2 className="font-display text-xl font-bold">SWM Registration Fee Calculator</h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Calculate indicative CPCB portal registration, annual processing (25%), and
                  amendment fees for Bulk Waste Generators, Processing Facilities, and Sanitary
                  Landfills — with PDF export.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/swm-fee-calculator')}
                className="self-start inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B1F3A] bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors"
              >
                Open SWM Fee Calculator →
              </button>
            </div>

            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-[#0B1F3A]/12 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-emerald-700">
                  Searchable Reference Repository
                </p>
                <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                  SWM Regulatory Library
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Browse Solid Waste Management Rules, 2026 guidance, CPCB fee guidelines
                  (September 2026), BWG compliance references, and SPCB notifications curated by
                  authorized staff.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/regulatory-library')}
                className="self-start inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors"
              >
                Browse Regulatory Library →
              </button>
            </div>
          </div>

          {/* Quick Reference Guides */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                title: 'BWG Segregation & Onboarding Guide',
                desc: 'Understand wet/dry/reject bin planning, daily weight estimation, and registration dossier essentials.',
                route: '/bwg-registration' as AppRoute,
                cta: 'Open BWG Guide',
              },
              {
                title: 'MRF, RDF, CBG & WtE Documentation Matrix',
                desc: 'Review plant capacity records, mass-balance formats, and off-take logs across 6 facility categories.',
                route: '/waste-facilities' as AppRoute,
                cta: 'Explore Facility Matrix',
              },
              {
                title: 'SWM Annual Return Preparation Checklist',
                desc: 'Prepare 12-month weighment summaries and recycler handover proofs without last-minute bottlenecks.',
                route: '/swm-compliance' as AppRoute,
                cta: 'View Compliance Checklist',
              },
            ].map((guide) => (
              <div
                key={guide.title}
                className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <BookOpen className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                  <h2 className="font-display text-lg font-bold text-[#0B1F3A]">{guide.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{guide.desc}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(guide.route)}
                  className="text-left text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4"
                >
                  {guide.cta} →
                </button>
              </div>
            ))}
          </div>

          {/* Clearly Labelled Sample Compliance Calendar */}
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#0B1F3A]/10 space-y-5">
            <div className="flex items-start gap-3">
              <Calendar className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
                  Illustrative SWM Compliance Schedule (Sample Calendar)
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1">
                  Sample internal cadence used by facility managers to keep records organized.
                  Official statutory due dates are notified by concerned government authorities.
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-[#0B1F3A]/12 text-xs text-slate-500">
                    <th className="py-3 pr-4 font-semibold">Cadence</th>
                    <th className="py-3 px-4 font-semibold">Compliance Activity</th>
                    <th className="py-3 pl-4 font-semibold">Applicable Entities</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#0B1F3A]/8">
                  {SAMPLE_CALENDAR.map((row) => (
                    <tr key={row.period}>
                      <td className="py-3.5 pr-4 font-mono-tabular font-semibold text-emerald-700 whitespace-nowrap">
                        {row.period}
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#0B1F3A]">{row.task}</td>
                      <td className="py-3.5 pl-4 text-slate-600">{row.appliesTo}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive FAQ Accordion */}
          <div className="space-y-4">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
              Frequently Asked Questions
            </h2>
            <div className="divide-y divide-[#0B1F3A]/10 border border-[#0B1F3A]/10 rounded-2xl bg-white overflow-hidden">
              {RESOURCE_FAQS.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={faq.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 hover:bg-slate-50/80 transition-colors"
                    >
                      <span className="font-display text-base font-semibold text-[#0B1F3A]">
                        {faq.q}
                      </span>
                      {isOpen ? (
                        <ChevronUp className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <div className="px-6 pb-5 text-sm text-slate-600 leading-relaxed">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Assistance Banner */}
          <div className="rounded-2xl bg-[#0B1F3A] text-white p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-display text-xl font-bold">Have a site-specific SWM question?</h3>
              <p className="text-sm text-slate-300 mt-0.5">
                Connect with our private advisory desk at Nyanvi EcoClean Private Limited.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenAssistModal}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
              <span>Want Us to Complete Your Registration?</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
