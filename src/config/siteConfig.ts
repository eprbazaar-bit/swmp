/**
 * Centralized static constants, routes, partner links, and media paths for SWM EPR BAZAAR.
 * Editable business contact & WhatsApp destination defaults live in SettingsContext.tsx.
 */

export const SITE_CONFIG = {
  brandName: 'SWM EPR BAZAAR',
  shortBrandLockup: 'EPR Bazaar | SWM',
  companyName: 'Nyanvi EcoClean Private Limited',
  domain: 'https://swm.eprbazaar.com',
  officialRegistrationUrl: 'https://swmp.cpcb.gov.in/en/login?tenant=cpcb',
  logoImageUrl:
    '/assets/aistudio/Screenshot_2026-07-30-10-16-54-282_com.onyx.galaxy.global.note__1__d250a35b.png',
  partner: {
    name: 'ScrapLine.in',
    heading: 'Our Waste Channel Partner – ScrapLine.in',
    role: 'Waste Channel Partner',
    url: 'https://scrapline.in',
    description:
      'ScrapLine.in is our Waste Channel Partner, supporting waste collection, recycling connections and resource recovery.',
  },
  // Official default contact values (editable live via /admin-settings)
  contact: {
    phoneDisplay: '+91 7439103014',
    phoneHref: 'tel:+917439103014',
    emailDisplay: 'info@eprbazaar.com',
    emailHref: 'mailto:info@eprbazaar.com',
    whatsappDestination: '9197439103014',
    whatsappDisplay: '+91 7439103014',
    whatsappHref:
      'https://wa.me/9197439103014?text=Hello%20EPR%20Bazaar%20(Nyanvi%20EcoClean%20Private%20Limited)%2C%20I%20would%20like%20assistance%20with%20SWM%20Registration%20via%20SWM.EPRBAZAAR.COM.',
    officeLocation:
      '4th Floor, Saket Building, 44 Park Street, Mullick Bazar, Kolkata, West Bengal 700016.',
    workingHours: 'Monday to Saturday, 09:30 AM – 06:30 PM IST',
  },
  footerDisclaimer:
    'SWM EPR Bazaar is an independently operated private platform by Nyanvi EcoClean Private Limited. It is not affiliated with CPCB, MoEFCC, SPCB or any government authority. We provide independent professional assistance. Official registration and approvals are subject to the concerned government authorities.',
  images: {
    mrfFacility: '/src/assets/images/mrf_sorting_facility_1795764098130.jpg',
    compostingBiogas: '/src/assets/images/composting_biogas_plant_1795764099114.jpg',
    scraplineLogistics: '/src/assets/images/scrapline_recovery_logistics_1795764100050.jpg',
    bwgCampus: '/src/assets/images/bwg_smart_campus_1795764100567.jpg',
  },
} as const;

export type AppRoute =
  | '/'
  | '/about'
  | '/swm-registration'
  | '/bwg-registration'
  | '/waste-facilities'
  | '/swm-compliance'
  | '/resources'
  | '/regulatory-library'
  | '/swm-fee-calculator'
  | '/scrapline-partnership'
  | '/contact'
  | '/login'
  | '/admin/login'
  | '/admin/dashboard'
  | '/customer/dashboard'
  | '/admin-settings'
  | '/privacy-policy'
  | '/terms-and-conditions'
  | '/disclaimer';

export interface RouteSeoMeta {
  title: string;
  description: string;
  canonicalPath: AppRoute;
}

export const ROUTE_SEO: Record<AppRoute, RouteSeoMeta> = {
  '/': {
    title: 'SWM EPR BAZAAR | SWM Registration, BWG Compliance & Waste Management Services India',
    description:
      'Smart Solid Waste Management platform by Nyanvi EcoClean Private Limited for SWM registration assistance, Bulk Waste Generator compliance, waste facilities, and annual return support.',
    canonicalPath: '/',
  },
  '/about': {
    title: 'About Us | Nyanvi EcoClean Private Limited – SWM EPR BAZAAR',
    description:
      'Learn about Nyanvi EcoClean Private Limited, the private environmental technology firm operating SWM EPR BAZAAR with Waste Channel Partner ScrapLine.in.',
    canonicalPath: '/about',
  },
  '/swm-registration': {
    title: 'SWM Registration Assistance India | SWM EPR BAZAAR',
    description:
      'Multi-step Solid Waste Management (SWM) registration assistance form with direct WhatsApp submission by Nyanvi EcoClean Private Limited.',
    canonicalPath: '/swm-registration',
  },
  '/bwg-registration': {
    title: 'BWG Registration & Bulk Waste Generator Assistance | SWM EPR BAZAAR',
    description:
      'Dedicated Bulk Waste Generator (BWG) registration assistance, eligibility guidance, documentation checklist, FAQs, and WhatsApp enquiry form.',
    canonicalPath: '/bwg-registration',
  },
  '/waste-facilities': {
    title: 'Waste Processing Facilities – MRF, RDF, Composting, CBG & WtE | SWM EPR BAZAAR',
    description:
      'Dedicated WhatsApp enquiry forms and documentation workflows for MRF, RDF, Composting, Biogas/CBG, Waste-to-Energy, and Integrated SWM facilities.',
    canonicalPath: '/waste-facilities',
  },
  '/swm-compliance': {
    title: 'SWM Compliance, Annual Return & Documentation | SWM EPR BAZAAR',
    description:
      'Independent SWM Annual Return assistance, waste management documentation preparation, audit readiness, and compliance consultation across India.',
    canonicalPath: '/swm-compliance',
  },
  '/resources': {
    title: 'SWM Resources, Checklists & Compliance Guides | SWM EPR BAZAAR',
    description:
      'Practical Solid Waste Management checklists, Bulk Waste Generator guides, facility documentation templates, and frequently asked questions.',
    canonicalPath: '/resources',
  },
  '/regulatory-library': {
    title: 'SWM Regulatory Library & CPCB Guidelines | SWM EPR BAZAAR',
    description:
      'Searchable Solid Waste Management Rules, 2026 regulatory library including CPCB September 2026 fee guidelines reference and verified official sources.',
    canonicalPath: '/regulatory-library',
  },
  '/swm-fee-calculator': {
    title: 'SWM Registration Fee Calculator (CPCB September 2026 Guidelines) | SWM EPR BAZAAR',
    description:
      'Calculate indicative CPCB portal registration, annual processing, and amendment fees for Bulk Waste Generators, Processing Facilities, and Sanitary Landfills under SWM Rules, 2026.',
    canonicalPath: '/swm-fee-calculator',
  },
  '/scrapline-partnership': {
    title: 'Our Waste Channel Partner – ScrapLine.in | SWM EPR BAZAAR',
    description:
      'Discover how Waste Channel Partner ScrapLine.in supports waste collection, recycling connections, and resource recovery alongside SWM EPR BAZAAR.',
    canonicalPath: '/scrapline-partnership',
  },
  '/contact': {
    title: 'Contact Nyanvi EcoClean Private Limited | SWM EPR BAZAAR',
    description:
      'Reach Nyanvi EcoClean Private Limited in Kolkata at +91 7439103014 or info@eprbazaar.com, or submit a direct WhatsApp SWM enquiry.',
    canonicalPath: '/contact',
  },
  '/login': {
    title: 'Customer Portal Login & Official Portal Access | SWM EPR BAZAAR',
    description:
      'Sign in to your private Nyanvi EcoClean Customer Dashboard to track applications and upload documents, or proceed directly to the official external SWM portal.',
    canonicalPath: '/login',
  },
  '/admin/login': {
    title: 'Authorized Staff Admin Login | SWM EPR BAZAAR',
    description:
      'Restricted staff administration sign-in for Nyanvi EcoClean Private Limited SWM compliance operations.',
    canonicalPath: '/admin/login',
  },
  '/admin/dashboard': {
    title: 'Admin Operations Dashboard | SWM EPR BAZAAR',
    description:
      'Live SWM customer, application tracking, private document vault, finance, and reporting dashboard for authorized Nyanvi EcoClean staff.',
    canonicalPath: '/admin/dashboard',
  },
  '/customer/dashboard': {
    title: 'Customer Compliance Dashboard | SWM EPR BAZAAR',
    description:
      'Track your SWM registration applications, upload requested compliance documents privately, and view professional service invoices.',
    canonicalPath: '/customer/dashboard',
  },
  '/admin-settings': {
    title: 'Platform Admin Settings | SWM EPR BAZAAR',
    description:
      'Configure WhatsApp business destination, company details, registration categories, form fields, and BWG reference rules for SWM EPR BAZAAR.',
    canonicalPath: '/admin-settings',
  },
  '/privacy-policy': {
    title: 'Privacy Policy | SWM EPR BAZAAR – Nyanvi EcoClean Private Limited',
    description:
      'Privacy policy detailing WhatsApp-only enquiry handling by Nyanvi EcoClean Private Limited on SWM EPR BAZAAR.',
    canonicalPath: '/privacy-policy',
  },
  '/terms-and-conditions': {
    title: 'Terms and Conditions | SWM EPR BAZAAR – Nyanvi EcoClean Private Limited',
    description:
      'Terms and conditions governing the use of the private SWM EPR BAZAAR platform and independent advisory services.',
    canonicalPath: '/terms-and-conditions',
  },
  '/disclaimer': {
    title: 'Independent Platform Disclaimer | SWM EPR BAZAAR',
    description:
      'Official disclaimer confirming SWM EPR BAZAAR is an independent private platform by Nyanvi EcoClean Private Limited with no government affiliation.',
    canonicalPath: '/disclaimer',
  },
};
