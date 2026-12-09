import React, { useState } from 'react';
import { CheckSquare, ClipboardList, FileCheck, Headphones, Square } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';

interface SwmCompliancePageProps {
  onOpenAssistModal: () => void;
}

const READINESS_ITEMS = [
  'Three-stream waste segregation (Wet, Dry, Domestic Hazardous) active on site',
  'Monthly weighment registers maintained for outbound dry recyclables & wet waste',
  'Written MoU or handover logs with authorized recyclers / ScrapLine.in channel',
  'Valid entity KYC, GST, and site capacity / floor-area records archived digitally',
  'Annual waste reconciliation verified prior to SWM Annual Return submission window',
  'Staff housekeeping SOPs and visitor segregation signage deployed across zones',
];

export const SwmCompliancePage: React.FC<SwmCompliancePageProps> = ({ onOpenAssistModal }) => {
  const [checked, setChecked] = useState<Record<number, boolean>>({ 0: true, 1: true });

  const toggleItem = (idx: number) => {
    setChecked((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const completedCount = Object.values(checked).filter(Boolean).length;
  const pct = Math.round((completedCount / READINESS_ITEMS.length) * 100);

  return (
    <div className="bg-[#F7FAF9]">
      <section className="bg-[#061326] text-white py-16 lg:py-20 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
          <p className="text-xs font-semibold text-emerald-300">
            SWM Compliance · SWM Annual Return · Documentation & Consultation
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            SWM Annual Return, Documentation & Compliance Advisory
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            Stay audit-ready year-round. Nyanvi EcoClean Private Limited provides structured waste
            management documentation, annual return reconciliation, and independent compliance
            consultation across India.
          </p>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Three Core Compliance Services */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <FileCheck className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                08. SWM Annual Return Assistance
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                End-to-end annual waste data consolidation, weighment cross-checking, recycler
                manifest matching, and submission preparation for BWGs and processing facilities.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <ClipboardList className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                09. Waste Management Documentation
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Standardized SOP manuals, daily waste logs, recycler agreements, and mass-balance
                dossiers organized for smooth inspections and corporate ESG reporting.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <Headphones className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-[#0B1F3A]">
                10. Compliance Consultation
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated private consulting by {SITE_CONFIG.companyName} for multi-location
                enterprises seeking gap assessments and circular recovery optimization.
              </p>
            </div>
          </div>

          {/* Interactive Compliance Self-Audit Checklist */}
          <div className="bg-white rounded-2xl p-6 sm:p-9 border border-[#0B1F3A]/10 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#0B1F3A]/8 pb-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
                  Interactive SWM Compliance Readiness Self-Check
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  Tick the controls currently active at your site to gauge documentation readiness.
                </p>
              </div>
              <div className="text-left sm:text-right shrink-0">
                <p className="font-mono-tabular text-2xl font-bold text-emerald-700">{pct}%</p>
                <p className="text-xs text-slate-500 font-mono-tabular">
                  {completedCount} / {READINESS_ITEMS.length} Controls Checked
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {READINESS_ITEMS.map((item, idx) => {
                const isDone = Boolean(checked[idx]);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(idx)}
                    className={`w-full text-left p-4 rounded-xl border transition-colors flex items-start gap-3 ${
                      isDone
                        ? 'bg-emerald-50/70 border-emerald-600/30 text-[#0B1F3A]'
                        : 'bg-[#F7FAF9] border-[#0B1F3A]/8 text-slate-700 hover:border-[#0B1F3A]/20'
                    }`}
                  >
                    {isDone ? (
                      <CheckSquare className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                    )}
                    <span className="text-sm font-medium">{item}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <p className="text-xs text-slate-500">
                Need help closing missing compliance items before your next filing cycle?
              </p>
              <button
                type="button"
                onClick={onOpenAssistModal}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B1F3A] hover:bg-[#122E53] rounded-lg transition-colors whitespace-nowrap"
              >
                Schedule Compliance Consultation
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
