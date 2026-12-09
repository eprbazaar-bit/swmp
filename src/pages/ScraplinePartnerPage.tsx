import React from 'react';
import { ArrowUpRight, CheckCircle2, Layers, Recycle, Truck } from 'lucide-react';
import { SITE_CONFIG } from '../config/siteConfig';
import { SafeImage } from '../components/SafeImage';

interface ScraplinePartnerPageProps {
  onOpenAssistModal: () => void;
}

export const ScraplinePartnerPage: React.FC<ScraplinePartnerPageProps> = ({
  onOpenAssistModal,
}) => {
  return (
    <div className="bg-[#F7FAF9]">
      <section className="bg-[#061326] text-white py-16 lg:py-20 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold text-emerald-300">
              Our Waste Channel Partner · Circular Recovery Alliance
            </p>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight">
              {SITE_CONFIG.partner.heading}
            </h1>
            <p className="text-base text-slate-200 leading-relaxed">
              {SITE_CONFIG.partner.description}
            </p>
            <p className="text-sm text-slate-300 leading-relaxed">
              Together, <strong className="text-white">{SITE_CONFIG.companyName}</strong> and{' '}
              <strong className="text-emerald-300">{SITE_CONFIG.partner.name}</strong> bridge the
              gap between digital Solid Waste Management compliance documentation and real-world
              material collection and recycling execution.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <a
                href={SITE_CONFIG.partner.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Visit ScrapLine.in</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenAssistModal}
                className="px-5 py-3 text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                Request Channel Linkage Assistance
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-white/15 h-72 sm:h-80">
              <SafeImage
                src={SITE_CONFIG.images.scraplineLogistics}
                alt="ScrapLine.in circular recycling and resource recovery logistics center with compressed recyclable paper, PET plastic, and metal bales"
                fallbackTitle="ScrapLine.in Resource Recovery Network"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <Truck className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Organized Waste Collection
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Supports Bulk Waste Generators, commercial parks, and institutions with dependable
                segregated dry recyclable pickup scheduling.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <Recycle className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Verified Recycling Connections
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Routes sorted paper, cardboard, plastics, metals, and dry packaging streams to
                processing and recycling facilities instead of landfills.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <Layers className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                Traceable Resource Recovery
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Provides clear material handover records that align directly with SWM compliance
                documentation and annual return reconciliations.
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl p-7 sm:p-9 border border-[#0B1F3A]/10 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#0B1F3A]">
              How SWM EPR BAZAAR & ScrapLine.in Work Together
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                'BWG dry waste profiling and recyclable volume assessment',
                'Direct channel connection with ScrapLine.in collection & recovery network',
                'MRF and aggregator off-take coordination for baled dry streams',
                'Structured handover proofs supporting SWM Annual Return documentation',
              ].map((pt) => (
                <div
                  key={pt}
                  className="p-4 rounded-xl bg-[#F7FAF9] border border-[#0B1F3A]/8 flex items-start gap-2.5 text-sm text-slate-700"
                >
                  <CheckCircle2
                    className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{pt}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
