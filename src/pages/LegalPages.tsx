import React from 'react';
import { SITE_CONFIG } from '../config/siteConfig';

interface LegalPageProps {
  variant: 'privacy' | 'terms' | 'disclaimer';
}

export const LegalPage: React.FC<LegalPageProps> = ({ variant }) => {
  if (variant === 'privacy') {
    return (
      <article className="bg-[#F7FAF9] py-16">
        <div className="max-w-[880px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl p-7 sm:p-10 border border-[#0B1F3A]/10 space-y-6">
            <div className="space-y-2 border-b border-[#0B1F3A]/10 pb-5">
              <p className="text-xs font-semibold text-emerald-700">
                {SITE_CONFIG.companyName} · Legal Governance
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
                Privacy Policy
              </h1>
              <p className="text-xs text-slate-500">
                Platform: {SITE_CONFIG.brandName} ({SITE_CONFIG.domain})
              </p>
            </div>

            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  1. Information You Provide
                </h2>
                <p>
                  When you submit an inquiry or request Solid Waste Management registration
                  assistance on {SITE_CONFIG.brandName}, operated by {SITE_CONFIG.companyName}, we
                  collect the business contact details you voluntarily provide—such as your name,
                  organization name, email address, phone number, facility category, and project
                  requirements.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  2. How We Use Information
                </h2>
                <p>
                  Information shared with our private compliance desk is used solely to assess SWM
                  applicability, coordinate document checklists, deliver registration or annual
                  return advisory, and—where requested—facilitate dry waste collection or recycling
                  connections with our Waste Channel Partner, {SITE_CONFIG.partner.name}.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  3. External Portals & Third-Party Links
                </h2>
                <p>
                  Links on this site that open external websites (including the official SWM
                  registration portal and {SITE_CONFIG.partner.name}) are governed by those external
                  websites’ respective privacy policies. {SITE_CONFIG.companyName} does not control
                  external government portals or third-party platforms.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  4. Data Confidentiality & Contact
                </h2>
                <p>
                  We do not sell client contact or facility documentation data. To request updates
                  or removal of inquiry records, contact our compliance desk via the details listed
                  on our Contact Us page.
                </p>
              </section>
            </div>
          </div>
        </div>
      </article>
    );
  }

  if (variant === 'terms') {
    return (
      <article className="bg-[#F7FAF9] py-16">
        <div className="max-w-[880px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white rounded-2xl p-7 sm:p-10 border border-[#0B1F3A]/10 space-y-6">
            <div className="space-y-2 border-b border-[#0B1F3A]/10 pb-5">
              <p className="text-xs font-semibold text-emerald-700">
                {SITE_CONFIG.companyName} · Legal Governance
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
                Terms and Conditions
              </h1>
              <p className="text-xs text-slate-500">
                Platform: {SITE_CONFIG.brandName} ({SITE_CONFIG.domain})
              </p>
            </div>

            <div className="space-y-5 text-sm text-slate-700 leading-relaxed">
              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  1. Independent Private Platform
                </h2>
                <p>
                  {SITE_CONFIG.brandName} is a private digital platform owned and operated by{' '}
                  {SITE_CONFIG.companyName}. By accessing this website, you acknowledge that this is
                  not a government portal and that all advisory, documentation, and onboarding
                  services offered here are independent private-sector professional services.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  2. Scope of Advisory & Approvals
                </h2>
                <p>
                  Our team assists with applicability guidance, documentation structuring, SWM
                  Annual Return preparation, and waste channel connections. Official registrations,
                  authorizations, consents, and statutory approvals remain strictly subject to
                  verification and decision by the concerned government authorities.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  3. Accuracy of Information & Sample Previews
                </h2>
                <p>
                  Workflow previews, checklists, and illustrative calendars displayed on this
                  platform are provided for general operational guidance and clearly labelled where
                  sample data is shown. Clients are responsible for verifying the accuracy of their
                  entity records prior to statutory submission.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
                  4. Waste Channel Partner Services
                </h2>
                <p>
                  Physical waste collection, recycling connections, and resource recovery logistics
                  may be supported in coordination with our Waste Channel Partner,{' '}
                  {SITE_CONFIG.partner.name}, subject to separate commercial service terms and site
                  eligibility.
                </p>
              </section>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="bg-[#F7FAF9] py-16">
      <div className="max-w-[880px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white rounded-2xl p-7 sm:p-10 border border-[#0B1F3A]/10 space-y-6">
          <div className="space-y-2 border-b border-[#0B1F3A]/10 pb-5">
            <p className="text-xs font-semibold text-emerald-700">
              {SITE_CONFIG.companyName} · Official Independence Notice
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#0B1F3A]">
              Disclaimer
            </h1>
            <p className="text-xs text-slate-500">
              Platform: {SITE_CONFIG.brandName} ({SITE_CONFIG.domain})
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0B1F3A] text-white space-y-2">
            <p className="text-xs font-semibold text-emerald-300">Mandatory Platform Statement</p>
            <p className="text-sm leading-relaxed text-slate-100">{SITE_CONFIG.footerDisclaimer}</p>
          </div>

          <div className="space-y-4 text-sm text-slate-700 leading-relaxed">
            <p>
              All trademarks, brand marks, and workflow designs on {SITE_CONFIG.brandName} are the
              original private intellectual property of {SITE_CONFIG.companyName}. We do not display
              government emblems, seals, or official insignia, and we make no claim of government
              endorsement or authorization.
            </p>
            <p>
              When you click the <strong>Register</strong> or <strong>Register Now</strong> button
              on our website, you are directed to the external official portal (
              <span className="font-mono-tabular text-xs break-all">
                {SITE_CONFIG.officialRegistrationUrl}
              </span>
              ) in a new browser tab. Users may always complete registration directly without
              engaging private consultancy services.
            </p>
            <p>
              Where users choose to click{' '}
              <strong>&ldquo;Want Us to Complete Your Registration?&rdquo;</strong>, they are
              requesting independent private documentation and compliance assistance from{' '}
              {SITE_CONFIG.companyName}.
            </p>
          </div>
        </div>
      </div>
    </article>
  );
};
