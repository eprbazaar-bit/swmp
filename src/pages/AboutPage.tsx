import React from 'react';
import { ArrowRight, ArrowUpRight, Building2, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import { SafeImage } from '../components/SafeImage';

interface AboutPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenAssistModal: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate, onOpenAssistModal }) => {
  return (
    <div className="bg-[#F7FAF9]">
      {/* Page Hero */}
      <section className="bg-[#061326] text-white py-16 lg:py-20 bg-eco-grid-dark">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-4">
          <p className="text-xs font-semibold text-emerald-300">
            About Us · {SITE_CONFIG.companyName}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight max-w-3xl">
            Private Environmental Technology for Smart Solid Waste Management
          </h1>
          <p className="text-base text-slate-300 max-w-2xl leading-relaxed">
            SWM EPR BAZAAR (swm.eprbazaar.com) is an independently operated digital platform built
            by Nyanvi EcoClean Private Limited to simplify Solid Waste Management documentation,
            Bulk Waste Generator readiness, and facility compliance workflows across India.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 lg:py-20">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 space-y-5 flex flex-col justify-center">
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A]">
                Who We Are & How We Operate
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Solid Waste Management in India involves rigorous operational coordination between
                Bulk Waste Generators, Material Recovery Facilities, composting and biomethanation
                plants, thermal recovery units, and authorized recycling channels.
              </p>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                <strong className="text-[#0B1F3A]">{SITE_CONFIG.companyName}</strong> created{' '}
                <strong className="text-[#0B1F3A]">{SITE_CONFIG.brandName}</strong> as an
                independent private-sector workspace where businesses and facility operators can
                prepare accurate compliance records, verify eligibility, coordinate dry-waste
                recovery with <strong className="text-[#0B1F3A]">ScrapLine.in</strong>, and get
                guided assistance for registration and annual return filing.
              </p>

              <div className="p-5 rounded-xl bg-white border border-[#0B1F3A]/10 space-y-2">
                <p className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                  <span>Clear Private-Sector Independence</span>
                </p>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {SITE_CONFIG.footerDisclaimer}
                </p>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-2xl overflow-hidden border border-[#0B1F3A]/10 h-full min-h-[300px]">
                <SafeImage
                  src={SITE_CONFIG.images.bwgCampus}
                  alt="Sustainable Indian commercial campus managed with clean solid waste segregation infrastructure"
                  fallbackTitle="Nyanvi EcoClean Private Limited"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>

          {/* 3 Core Pillars */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <Building2 className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Compliance Clarity for BWGs & Facilities
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Plain-language checklists, document organization, and annual mass-balance guidance
                covering all major SWM generator and processing categories.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <Globe2 className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Circular Synergy with ScrapLine.in
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Our Waste Channel Partner ScrapLine.in supports on-ground dry waste collection,
                recycler matchmaking, and documented resource recovery.
              </p>
            </div>
            <div className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-600" aria-hidden="true" />
              <h3 className="font-display text-lg font-bold text-[#0B1F3A]">
                Transparent Dual Pathway
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Users are always free to register directly on the official external portal or
                request professional private filing assistance from our team.
              </p>
            </div>
          </div>

          {/* Bottom CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 p-7 rounded-2xl bg-[#0B1F3A] text-white">
            <div className="space-y-1">
              <h2 className="font-display text-xl sm:text-2xl font-bold">
                Work With Nyanvi EcoClean Private Limited
              </h2>
              <p className="text-sm text-slate-300">
                Need help with SWM registration, BWG documentation, or ScrapLine waste channel setup?
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenAssistModal}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
              >
                Want Us to Complete Your Registration?
              </button>
              <a
                href={SITE_CONFIG.partner.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Visit ScrapLine.in</span>
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={() => onNavigate('/contact')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-emerald-300 hover:text-white transition-colors whitespace-nowrap"
              >
                <span>Contact Us</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
