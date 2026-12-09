import React, { useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileCheck2,
  Headphones,
  Layers,
  Recycle,
  Truck,
} from 'lucide-react';
import { AppRoute, SITE_CONFIG } from '../config/siteConfig';
import {
  SAMPLE_WORKFLOW_PRESETS,
  SERVICE_MODULES,
  ServiceCategory,
} from '../data/servicesData';
import { CircularEco3DScene } from '../components/CircularEco3DScene';
import { SafeImage } from '../components/SafeImage';
import { MultiStepRegistrationForm } from '../components/MultiStepRegistrationForm';

interface HomePageProps {
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenAssistModal: () => void;
}

const SERVICE_CATEGORIES: ServiceCategory[] = [
  'All',
  'Generator Compliance',
  'Processing Facilities',
  'Documentation & Advisory',
];

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onOpenAssistModal }) => {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategory>('All');
  const [activePresetId, setActivePresetId] = useState<string>(SAMPLE_WORKFLOW_PRESETS[0].id);

  const filteredModules =
    selectedCategory === 'All'
      ? SERVICE_MODULES
      : SERVICE_MODULES.filter((m) => m.category === selectedCategory);

  const activePreset =
    SAMPLE_WORKFLOW_PRESETS.find((p) => p.id === activePresetId) || SAMPLE_WORKFLOW_PRESETS[0];

  return (
    <div>
      {/* HERO SECTION: Navy Architectural Split with Interactive 3D Ecosystem */}
      <section className="relative bg-[#061326] text-white overflow-hidden bg-eco-grid-dark">
        {/* Subtle atmospheric emerald radial accent */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -right-24 w-[520px] h-[520px] rounded-full bg-emerald-500/12 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-32 -left-24 w-[460px] h-[460px] rounded-full bg-sky-500/10 blur-3xl"
        />

        <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-11 sm:pt-12 sm:pb-14 lg:pt-16 lg:pb-18">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-stretch">
            {/* Left Column: Proposition & Action Hierarchy */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-5 sm:space-y-6">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-emerald-300">
                <span>{SITE_CONFIG.companyName}</span>
                <span aria-hidden="true" className="text-white/30">
                  ·
                </span>
                <span className="text-slate-300">Independent Private SWM Platform</span>
              </div>

              <h1 className="font-display text-[30px] sm:text-5xl lg:text-[54px] font-bold tracking-tight leading-[1.1] text-white">
                Smart Solid Waste Management Starts Here.
              </h1>

              <p className="text-[15px] sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Your private digital platform for SWM registration assistance, Bulk Waste Generator
                compliance, waste facility documentation and waste management solutions.
              </p>

              {/* Primary & Secondary Action Cluster */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
                <a
                  href={SITE_CONFIG.officialRegistrationUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] sm:min-h-[44px] text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 shadow-sm"
                >
                  <span>Register Now</span>
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={onOpenAssistModal}
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[46px] sm:min-h-[44px] text-sm font-semibold text-white bg-white/10 hover:bg-white/18 border border-white/20 rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0"
                >
                  <span>Get Registration Assistance</span>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('/', 'service-modules')}
                  className="inline-flex items-center justify-center sm:justify-start gap-1.5 px-4 min-h-[44px] text-sm font-medium text-emerald-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Explore Services</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Dedicated Separate Button: Want Us to Complete Your Registration? */}
              <div className="pt-2 border-t border-white/10">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-white/[0.05] border border-white/12">
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-white">
                      Prefer guided filing &amp; document preparation?
                    </p>
                    <p className="text-xs text-slate-300">
                      Connect with Nyanvi EcoClean Private Limited via Call, Email, or WhatsApp.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenAssistModal}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] text-xs sm:text-sm font-semibold text-[#061326] bg-white hover:bg-emerald-50 rounded-lg transition-colors sm:whitespace-nowrap shrink-0 text-center"
                  >
                    <Headphones className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                    <span>Want Us to Complete Your Registration?</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Interactive 3D Solid Waste Management Architecture */}
            <div className="lg:col-span-6 flex flex-col">
              <CircularEco3DScene />
            </div>
          </div>

          {/* Full-width 4-Column Structural Highlights Strip Below Hero Split */}
          <div className="mt-8 sm:mt-10 pt-7 sm:pt-8 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
            <div className="space-y-1">
              <p className="font-mono-tabular text-lg sm:text-xl font-semibold text-emerald-400">10 Modules</p>
              <p className="text-xs sm:text-sm font-semibold text-white">Complete SWM Coverage</p>
              <p className="text-[11px] sm:text-xs text-slate-400">
                BWG registration, MRF, RDF, Composting, Biogas/CBG, WtE, and Annual Returns.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono-tabular text-lg sm:text-xl font-semibold text-emerald-400">ScrapLine.in</p>
              <p className="text-xs sm:text-sm font-semibold text-white">Waste Channel Partner</p>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Supporting organized dry waste collection, recycling connections, and recovery.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono-tabular text-lg sm:text-xl font-semibold text-emerald-400">Pan-India</p>
              <p className="text-xs sm:text-sm font-semibold text-white">Documentation Readiness</p>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Structured dossiers, weighment registers, and pre-filing verification workflows.
              </p>
            </div>
            <div className="space-y-1">
              <p className="font-mono-tabular text-lg sm:text-xl font-semibold text-emerald-400">Private Desk</p>
              <p className="text-xs sm:text-sm font-semibold text-white">Independent Platform</p>
              <p className="text-[11px] sm:text-xs text-slate-400">
                Operated by Nyanvi EcoClean Private Limited. Not a government department.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: GLASSMORPHISM COMPLIANCE WORKFLOW DASHBOARD (Clearly Labelled Sample Data) */}
      <section className="py-16 lg:py-22 bg-[#F7FAF9] bg-eco-grid border-b border-[#0B1F3A]/8">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-semibold text-emerald-700">
                Interactive Compliance Workspace · Sample Workflow Preview
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight">
                Structured Registration & Return Readiness
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Preview how SWM EPR BAZAAR organizes facility profiles, waste stream logs, and
                annual return documents before submission. Select an entity profile below to inspect
                its checklist.
              </p>
            </div>

            {/* Interactive Entity Selector Segmented Tabs */}
            <div
              role="tablist"
              aria-label="Select sample entity workflow"
              className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 p-1.5 rounded-xl bg-white border border-[#0B1F3A]/10 shadow-xs"
            >
              {SAMPLE_WORKFLOW_PRESETS.map((preset) => {
                const active = preset.id === activePreset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActivePresetId(preset.id)}
                    className={`px-3.5 min-h-[40px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-[#0B1F3A] text-white'
                        : 'text-slate-600 hover:text-[#0B1F3A] hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Glassmorphism Dashboard Panel */}
          <div className="glass-card-light rounded-2xl p-6 sm:p-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-[#0B1F3A]/8">
              <div>
                <p className="text-xs font-medium text-slate-500">
                  Illustrative Sample Dashboard Data · Not Live Government Portal Records
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-bold text-[#0B1F3A] mt-0.5">
                  {activePreset.entityType}
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-6 text-sm">
                <div>
                  <span className="block text-xs text-slate-500">Estimated Volume</span>
                  <span className="font-mono-tabular font-semibold text-[#0B1F3A]">
                    {activePreset.sampleVolume}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Dossier Status</span>
                  <span className="font-mono-tabular font-semibold text-emerald-700">
                    {activePreset.readinessScore}
                  </span>
                </div>
                <div>
                  <span className="block text-xs text-slate-500">Current Stage</span>
                  <span className="font-semibold text-[#0B1F3A]">{activePreset.activeStage}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
              {/* Left: 4-Stage Workflow Tracker */}
              <div className="lg:col-span-7 space-y-4">
                <h4 className="font-display text-sm font-semibold text-[#0B1F3A]">
                  Workflow Milestones (Sample Schedule)
                </h4>
                <div className="divide-y divide-[#0B1F3A]/8 border border-[#0B1F3A]/8 rounded-xl bg-white/80">
                  {activePreset.steps.map((step, idx) => (
                    <div
                      key={step.name}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-[#0B1F3A]">
                          <span className="font-mono-tabular text-emerald-700 mr-2">
                            0{idx + 1}.
                          </span>
                          {step.name}
                        </p>
                        <p className="text-xs text-slate-600 pl-7">{step.detail}</p>
                      </div>
                      <span
                        className={`text-xs font-semibold whitespace-nowrap shrink-0 pl-7 sm:pl-0 ${
                          step.status === 'Prepared'
                            ? 'text-emerald-700'
                            : step.status === 'In Review'
                            ? 'text-[#1D4273]'
                            : 'text-slate-500'
                        }`}
                      >
                        {step.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right: Document Pack & Animated Recycling Loop Visual */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-5">
                <div className="space-y-3">
                  <h4 className="font-display text-sm font-semibold text-[#0B1F3A]">
                    Key Registration Documents Checked
                  </h4>
                  <ul className="space-y-2.5">
                    {activePreset.requiredDocs.map((doc) => (
                      <li key={doc} className="flex items-start gap-2.5 text-sm text-slate-700">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Subtle Animated Circular Material Flow Graphic */}
                <div className="p-4 rounded-xl bg-[#0B1F3A] text-white space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-emerald-300">
                      Circular Waste Traceability Loop
                    </span>
                    <span className="text-[11px] text-slate-300">BWG → MRF / CBG → Return</span>
                  </div>
                  <svg
                    viewBox="0 0 360 44"
                    className="w-full h-11"
                    role="img"
                    aria-label="Animated circular solid waste flow from segregation to recovery and reporting"
                  >
                    <line
                      x1="28"
                      y1="22"
                      x2="332"
                      y2="22"
                      stroke="rgba(255,255,255,0.16)"
                      strokeWidth="2"
                    />
                    <line
                      x1="28"
                      y1="22"
                      x2="332"
                      y2="22"
                      stroke="#10B981"
                      strokeWidth="2.5"
                      className="animate-recycle-flow"
                    />
                    {[
                      { x: 28, label: 'Source' },
                      { x: 130, label: 'Segregate' },
                      { x: 232, label: 'Process' },
                      { x: 332, label: 'Report' },
                    ].map((node) => (
                      <g key={node.label}>
                        <circle cx={node.x} cy="22" r="6" fill="#0B1F3A" stroke="#34D399" strokeWidth="2.5" />
                        <text
                          x={node.x}
                          y="40"
                          textAnchor="middle"
                          fill="#CBD5E1"
                          fontSize="9.5"
                          fontFamily="DM Sans, sans-serif"
                        >
                          {node.label}
                        </text>
                      </g>
                    ))}
                  </svg>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onOpenAssistModal}
                      className="text-xs font-semibold text-white hover:text-emerald-300 inline-flex items-center gap-1 transition-colors"
                    >
                      <span>Get Assistance Preparing These Files</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: ALL 10 SERVICE MODULES */}
      <section id="service-modules" className="py-18 lg:py-24 bg-white">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="space-y-2.5 max-w-2xl">
              <p className="text-xs font-semibold text-emerald-700">
                Solid Waste Management Solutions India · 10 Core Modules
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight">
                Comprehensive SWM Registration & Facility Services
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                From Bulk Waste Generator registration to Material Recovery, Composting, Biogas/CBG,
                RDF, Waste-to-Energy documentation, and Annual Return assistance.
              </p>
            </div>

            {/* Category Filter Bar */}
            <div
              role="tablist"
              aria-label="Filter service modules by category"
              className="flex overflow-x-auto no-scrollbar sm:flex-wrap gap-1.5 p-1.5 bg-slate-100 rounded-xl"
            >
              {SERVICE_CATEGORIES.map((category) => {
                const isSelected = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3.5 min-h-[40px] text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      isSelected
                        ? 'bg-white text-[#0B1F3A] shadow-xs'
                        : 'text-slate-600 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Asymmetric Bento Grid of All 10 Service Modules */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredModules.map((mod) => {
              const isFeatured = Boolean(mod.featuredImage && selectedCategory === 'All');
              return (
                <article
                  key={mod.id}
                  className={`group rounded-2xl border border-[#0B1F3A]/10 bg-[#FBFDFC] hover:border-emerald-600/40 transition-colors duration-200 overflow-hidden flex flex-col justify-between ${
                    isFeatured && mod.id === 'mrf-facility' ? 'lg:col-span-2' : ''
                  }`}
                >
                  <div>
                    {mod.featuredImage && (
                      <div className="h-48 sm:h-52 w-full overflow-hidden bg-[#0B1F3A]">
                        <SafeImage
                          src={mod.featuredImage}
                          alt={mod.imageAlt || mod.title}
                          fallbackTitle={mod.title}
                          className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                        />
                      </div>
                    )}

                    <div className="p-6 space-y-3.5">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono-tabular font-semibold text-emerald-700">
                          {mod.index}.
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="flex-1 truncate">{mod.category}</span>
                      </div>

                      <h3 className="font-display text-lg sm:text-xl font-bold text-[#0B1F3A]">
                        {mod.title}
                      </h3>

                      <p className="text-sm text-slate-600 leading-relaxed">{mod.summary}</p>

                      <ul className="space-y-1.5 pt-1">
                        {mod.deliverables.map((item) => (
                          <li
                            key={item}
                            className="text-xs text-slate-700 flex items-start gap-2 leading-relaxed"
                          >
                            <span
                              aria-hidden="true"
                              className="text-emerald-600 font-bold select-none"
                            >
                              —
                            </span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-[#0B1F3A]/8 bg-white/70 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onNavigate(mod.route)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1F3A] hover:text-emerald-700 transition-colors whitespace-nowrap"
                    >
                      <span>View Workflow</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={onOpenAssistModal}
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 underline underline-offset-4 whitespace-nowrap"
                    >
                      Get Assistance
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 4: DEDICATED SCRAPLINE.IN PARTNERSHIP SECTION */}
      <section className="py-18 lg:py-24 bg-[#0B1F3A] text-white relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 w-[440px] h-[440px] rounded-full bg-emerald-500/10 blur-3xl"
        />

        <div className="relative max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            {/* Left Content */}
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="text-xs font-semibold text-emerald-300">
                Waste Channel Partner · Circular Resource Recovery Network
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
                {SITE_CONFIG.partner.heading}
              </h2>

              <div className="space-y-3">
                <p className="text-base text-slate-200 leading-relaxed max-w-xl">
                  {SITE_CONFIG.partner.description}
                </p>
                <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                  Supporting end-to-end dry waste collection, verified recycling connections, and
                  traceable resource recovery for Bulk Waste Generators and waste processing
                  facilities across India.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div className="glass-card-navy rounded-xl p-4 space-y-1.5">
                  <Truck className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-white">
                    Waste Collection
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Structured segregated pickup logistics for commercial and institutional sites.
                  </p>
                </div>
                <div className="glass-card-navy rounded-xl p-4 space-y-1.5">
                  <Recycle className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-white">
                    Recycling Connections
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Direct dry-waste routing to verified MRFs and authorized downstream recyclers.
                  </p>
                </div>
                <div className="glass-card-navy rounded-xl p-4 space-y-1.5">
                  <Layers className="w-5 h-5 text-emerald-400" aria-hidden="true" />
                  <h3 className="font-display text-sm font-semibold text-white">
                    Resource Recovery
                  </h3>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Traceable weighment documentation supporting SWM compliance and annual returns.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-2">
                <a
                  href={SITE_CONFIG.partner.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 min-h-[44px] text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Visit ScrapLine.in</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <button
                  type="button"
                  onClick={() => onNavigate('/scrapline-partnership')}
                  className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[44px] text-sm font-semibold text-white border border-white/25 hover:bg-white/10 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>View Partnership Details</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right Visual: Generated Recovery Logistics Facility */}
            <div className="lg:col-span-6 flex flex-col">
              <div className="relative flex-1 min-h-[300px] lg:h-full rounded-2xl overflow-hidden border border-white/15">
                <SafeImage
                  src={SITE_CONFIG.images.scraplineLogistics}
                  alt="ScrapLine.in waste channel partner resource recovery logistics center with neatly baled recyclable paper, PET plastics, and metals"
                  fallbackTitle="ScrapLine.in Resource Recovery Logistics"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-[#061326]/90 via-[#061326]/55 to-transparent">
                  <p className="text-xs font-medium text-emerald-300">
                    ScrapLine.in × Nyanvi EcoClean Private Limited
                  </p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    Connecting Bulk Waste Generators & MRFs to Circular Material Recovery
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5: HOW PRIVATE ASSISTANCE WORKS + CONVERSION BLOCK */}
      <section className="py-18 lg:py-22 bg-[#F7FAF9]">
        <div className="max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div className="max-w-2xl space-y-2.5">
            <p className="text-xs font-semibold text-emerald-700">
              End-to-End Private Support Workflow
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A] tracking-tight">
              How Nyanvi EcoClean Supports Your SWM Compliance
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                step: '01',
                icon: ClipboardCheck,
                title: 'Applicability & Scope',
                body: 'Evaluate BWG thresholds, facility category (MRF, RDF, Composting, CBG, WtE), and state-specific compliance requirements.',
              },
              {
                step: '02',
                icon: FileCheck2,
                title: 'Documentation Prep',
                body: 'Assemble entity KYC, site capacity sheets, segregation plans, and vendor agreements into an audit-ready digital pack.',
              },
              {
                step: '03',
                icon: ExternalLink,
                title: 'Guided Registration',
                body: 'Register directly on the official external portal or let our independent desk guide every form field and upload.',
              },
              {
                step: '04',
                icon: Recycle,
                title: 'Channel & Annual Return',
                body: 'Connect dry waste streams through ScrapLine.in and maintain accurate annual return reconciliation throughout the year.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.step}
                  className="bg-white rounded-2xl p-6 border border-[#0B1F3A]/10 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-tabular text-sm font-semibold text-emerald-700">
                      {item.step}.
                    </span>
                    <Icon className="w-5 h-5 text-[#0B1F3A]/70" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-lg font-bold text-[#0B1F3A]">{item.title}</h3>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.body}</p>
                </div>
              );
            })}
          </div>

          {/* Phase 2: Dedicated Multi-Step SWM Registration Assistance Form (WhatsApp-Only) */}
          <div id="whatsapp-registration-desk" className="space-y-6 pt-2">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-emerald-700">
                Direct WhatsApp Registration Desk · Zero Email or CRM Storage
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#0B1F3A] tracking-tight">
                Start Your SWM Registration Assistance Enquiry
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                Complete the 4-step form below to prepare your structured enquiry and open WhatsApp
                directly to Nyanvi EcoClean Private Limited.
              </p>
            </div>
            <MultiStepRegistrationForm />
          </div>

          {/* Bottom Action Strip */}
          <div className="rounded-2xl bg-white border border-[#0B1F3A]/12 p-5 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
            <div className="space-y-2 max-w-2xl">
              <h2 className="font-display text-xl sm:text-3xl font-bold text-[#0B1F3A]">
                Ready to Start Your SWM Registration or Annual Return?
              </h2>
              <p className="text-sm sm:text-base text-slate-600">
                Proceed directly to the official registration portal or speak with{' '}
                <strong className="text-[#0B1F3A]">{SITE_CONFIG.companyName}</strong> for dedicated
                private registration and documentation assistance.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={onOpenAssistModal}
                className="inline-flex items-center justify-center px-5 py-3 min-h-[44px] text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors sm:whitespace-nowrap text-center"
              >
                Want Us to Complete Your Registration?
              </button>
              <a
                href={SITE_CONFIG.officialRegistrationUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-5 py-3 min-h-[44px] text-sm font-semibold text-[#0B1F3A] border border-[#0B1F3A]/20 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Register Now</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
