import {
  BwgSubcategory,
  FeeEntityGroup,
  ProcessingFacilityType,
  RegulatoryLibraryRecord,
  ServiceFeeType,
} from '../types/phase4';
import { SITE_CONFIG } from '../config/siteConfig';

export const CPCB_FEE_GUIDELINE_SOURCE = 'Central Pollution Control Board (CPCB), September 2026';

export const CPCB_FEE_CALCULATOR_DISCLAIMER =
  'Government portal registration, annual processing and amendment fees shown above are based on the Central Pollution Control Board (CPCB) guidelines (September 2026) under the Solid Waste Management Rules, 2026, and are payable directly on the official CPCB portal. SWM.EPRBAZAAR.COM (Nyanvi EcoClean Private Limited) is an independent private platform and does not collect CPCB portal fees. Applicable fees must be verified on the official CPCB portal prior to submission.';

export const CPCB_SEP_2026_REFERENCE_ENTRY: Omit<
  RegulatoryLibraryRecord,
  'id' | 'createdAt' | 'updatedAt'
> = {
  docId: 'REG-CPCB-SWM-FEE-SEP2026',
  title:
    'Guidelines for levy of fees for use of the Centralized Online Portal for registration and filing of annual returns by obligated entities under Solid Waste Management Rules, 2026',
  category: 'CPCB Guidelines',
  issuingAuthority: 'Central Pollution Control Board',
  publicationDate: 'September 2026',
  verifiedEffectiveDate: 'Verify against official CPCB portal notification before reliance',
  officialSourceUrl: 'https://swmp.cpcb.gov.in/en/login?tenant=cpcb',
  lastReviewedDate: '2026-09-01',
  status: 'Current',
  verificationNotice:
    'Uploaded reference – verify against current official publication before relying on it. Source document available to authorized staff.',
  summary:
    'CPCB fee guidelines specifying Centralized Online Portal registration fees, annual processing fees (25% of registration fee), and amendment fees for Bulk Waste Generators (Residential, Institutional, Commercial), Solid Waste Processing Facilities, and Sanitary Landfills under the Solid Waste Management Rules, 2026.',
  hasStaffReferenceFile: false,
  referenceFileName: '',
  createdBy: 'system_reference',
};

export interface SwmFeeCalculationInput {
  entityGroup: FeeEntityGroup;
  bwgSubcategory?: BwgSubcategory;
  processingFacilityType?: ProcessingFacilityType;
  quantity: number; // kg/day for BWG, TPD for Processing Facility and SLF
}

export interface SwmFeeCalculationResult {
  valid: boolean;
  manualVerificationRequired: boolean;
  manualVerificationReason?: string;
  entityGroup: FeeEntityGroup;
  entityCategoryLabel: string;
  inputValue: number;
  inputUnit: 'kg/day' | 'TPD';
  slabLabel: string;
  registrationFeeInr: number;
  annualProcessingFeeInr: number;
  totalPortalFeeInr: number;
  amendmentFeePerTypeInr: number;
  amendmentConditions: string;
  guidelineSource: string;
  mappedServiceType: ServiceFeeType;
}

export function calculateSwmPortalFee(input: SwmFeeCalculationInput): SwmFeeCalculationResult {
  const value = Number(input.quantity);

  if (input.entityGroup === 'BWG') {
    const sub = input.bwgSubcategory || 'Commercial User';
    const label = `Bulk Waste Generator (BWG) — ${sub}`;

    if (!Number.isFinite(value) || value <= 0) {
      return {
        valid: false,
        manualVerificationRequired: true,
        manualVerificationReason:
          'Enter a valid positive daily solid waste generation quantity in kg/day to compute the applicable CPCB slab.',
        entityGroup: 'BWG',
        entityCategoryLabel: label,
        inputValue: Number.isFinite(value) ? value : 0,
        inputUnit: 'kg/day',
        slabLabel: 'Manual verification required',
        registrationFeeInr: 0,
        annualProcessingFeeInr: 0,
        totalPortalFeeInr: 0,
        amendmentFeePerTypeInr: 250,
        amendmentConditions:
          '₹250 per amendment type (wherever applicable), subject to CPCB Centralized Online Portal guidelines.',
        guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
        mappedServiceType: 'BWG registration assistance',
      };
    }

    let slabLabel = '';
    let registrationFeeInr = 0;

    if (value < 500) {
      slabLabel = 'Below 500 kg/day';
      registrationFeeInr =
        sub === 'Residential Society' ? 1000 : sub === 'Institutional User' ? 1500 : 2000;
    } else if (value <= 2000) {
      slabLabel = '500 – 2,000 kg/day';
      registrationFeeInr =
        sub === 'Residential Society' ? 2500 : sub === 'Institutional User' ? 3750 : 5000;
    } else {
      slabLabel = 'Above 2,000 kg/day';
      registrationFeeInr =
        sub === 'Residential Society' ? 5000 : sub === 'Institutional User' ? 7500 : 10000;
    }

    const annualProcessingFeeInr = Math.round(registrationFeeInr * 0.25 * 100) / 100;
    const totalPortalFeeInr = Math.round((registrationFeeInr + annualProcessingFeeInr) * 100) / 100;

    return {
      valid: true,
      manualVerificationRequired: false,
      entityGroup: 'BWG',
      entityCategoryLabel: label,
      inputValue: value,
      inputUnit: 'kg/day',
      slabLabel,
      registrationFeeInr,
      annualProcessingFeeInr,
      totalPortalFeeInr,
      amendmentFeePerTypeInr: 250,
      amendmentConditions:
        '₹250 per amendment type (wherever applicable) for Bulk Waste Generators, subject to CPCB guidelines and portal conditions.',
      guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
      mappedServiceType: 'BWG registration assistance',
    };
  }

  if (input.entityGroup === 'PROCESSING_FACILITY') {
    const facilityType = input.processingFacilityType || 'Material Recovery Facility (MRF)';
    const label = `Solid Waste Processing Facility — ${facilityType}`;
    const mappedServiceType: ServiceFeeType =
      facilityType === 'Material Recovery Facility (MRF)' ||
      facilityType === 'MRF cum RDF' ||
      facilityType === 'RDF Plant'
        ? 'MRF / RDF assistance'
        : 'Waste Processing Facility registration assistance';

    if (!Number.isFinite(value) || value <= 0) {
      return {
        valid: false,
        manualVerificationRequired: true,
        manualVerificationReason:
          'Enter a valid positive installed capacity in TPD (Tonnes Per Day) to compute the applicable CPCB slab.',
        entityGroup: 'PROCESSING_FACILITY',
        entityCategoryLabel: label,
        inputValue: Number.isFinite(value) ? value : 0,
        inputUnit: 'TPD',
        slabLabel: 'Manual verification required',
        registrationFeeInr: 0,
        annualProcessingFeeInr: 0,
        totalPortalFeeInr: 0,
        amendmentFeePerTypeInr: 500,
        amendmentConditions:
          '₹500 per amendment type for Solid Waste Processing Facilities, subject to CPCB guidelines.',
        guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
        mappedServiceType,
      };
    }

    // Explicitly flag fractional boundary values between 50 and 51 TPD instead of inventing a fee
    if (value > 50 && value < 51) {
      return {
        valid: true,
        manualVerificationRequired: true,
        manualVerificationReason:
          'The entered capacity falls between the published 5–50 TPD and 51–200 TPD slabs. Manual verification on the official CPCB portal is required.',
        entityGroup: 'PROCESSING_FACILITY',
        entityCategoryLabel: label,
        inputValue: value,
        inputUnit: 'TPD',
        slabLabel: 'Manual verification required (50–51 TPD boundary)',
        registrationFeeInr: 0,
        annualProcessingFeeInr: 0,
        totalPortalFeeInr: 0,
        amendmentFeePerTypeInr: 500,
        amendmentConditions:
          '₹500 per amendment type for Solid Waste Processing Facilities, subject to CPCB guidelines.',
        guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
        mappedServiceType,
      };
    }

    let slabLabel = '';
    let registrationFeeInr = 0;

    if (value < 5) {
      slabLabel = 'Below 5 TPD';
      registrationFeeInr = 1500;
    } else if (value <= 50) {
      slabLabel = '5 – 50 TPD';
      registrationFeeInr = 2500;
    } else if (value <= 200) {
      slabLabel = '51 – 200 TPD';
      registrationFeeInr = 5000;
    } else {
      slabLabel = 'Above 200 TPD';
      registrationFeeInr = 7500;
    }

    const annualProcessingFeeInr = Math.round(registrationFeeInr * 0.25 * 100) / 100;
    const totalPortalFeeInr = Math.round((registrationFeeInr + annualProcessingFeeInr) * 100) / 100;

    return {
      valid: true,
      manualVerificationRequired: false,
      entityGroup: 'PROCESSING_FACILITY',
      entityCategoryLabel: label,
      inputValue: value,
      inputUnit: 'TPD',
      slabLabel,
      registrationFeeInr,
      annualProcessingFeeInr,
      totalPortalFeeInr,
      amendmentFeePerTypeInr: 500,
      amendmentConditions:
        '₹500 per amendment type for Solid Waste Processing Facilities, subject to CPCB guidelines and portal conditions.',
      guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
      mappedServiceType,
    };
  }

  // Sanitary Landfill (SLF)
  const label = 'Sanitary Landfill (SLF)';
  if (!Number.isFinite(value) || value <= 0) {
    return {
      valid: false,
      manualVerificationRequired: true,
      manualVerificationReason:
        'Enter a valid positive Sanitary Landfill capacity in TPD to compute the applicable CPCB slab.',
      entityGroup: 'SANITARY_LANDFILL',
      entityCategoryLabel: label,
      inputValue: Number.isFinite(value) ? value : 0,
      inputUnit: 'TPD',
      slabLabel: 'Manual verification required',
      registrationFeeInr: 0,
      annualProcessingFeeInr: 0,
      totalPortalFeeInr: 0,
      amendmentFeePerTypeInr: 500,
      amendmentConditions:
        '₹500 per amendment type for Sanitary Landfills, subject to CPCB guidelines.',
      guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
      mappedServiceType: 'Sanitary Landfill assistance',
    };
  }

  // Explicitly flag fractional boundary values between 500 and 501 TPD instead of inventing a fee
  if (value > 500 && value < 501) {
    return {
      valid: true,
      manualVerificationRequired: true,
      manualVerificationReason:
        'The entered capacity falls between the published 100–500 TPD and 501–1,500 TPD slabs. Manual verification on the official CPCB portal is required.',
      entityGroup: 'SANITARY_LANDFILL',
      entityCategoryLabel: label,
      inputValue: value,
      inputUnit: 'TPD',
      slabLabel: 'Manual verification required (500–501 TPD boundary)',
      registrationFeeInr: 0,
      annualProcessingFeeInr: 0,
      totalPortalFeeInr: 0,
      amendmentFeePerTypeInr: 500,
      amendmentConditions:
        '₹500 per amendment type for Sanitary Landfills, subject to CPCB guidelines.',
      guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
      mappedServiceType: 'Sanitary Landfill assistance',
    };
  }

  let slabLabel = '';
  let registrationFeeInr = 0;
  if (value < 100) {
    slabLabel = 'Below 100 TPD';
    registrationFeeInr = 2000;
  } else if (value <= 500) {
    slabLabel = '100 – 500 TPD';
    registrationFeeInr = 3500;
  } else if (value <= 1500) {
    slabLabel = '501 – 1,500 TPD';
    registrationFeeInr = 5000;
  } else {
    slabLabel = 'Above 1,500 TPD';
    registrationFeeInr = 7000;
  }

  const annualProcessingFeeInr = Math.round(registrationFeeInr * 0.25 * 100) / 100;
  const totalPortalFeeInr = Math.round((registrationFeeInr + annualProcessingFeeInr) * 100) / 100;

  return {
    valid: true,
    manualVerificationRequired: false,
    entityGroup: 'SANITARY_LANDFILL',
    entityCategoryLabel: label,
    inputValue: value,
    inputUnit: 'TPD',
    slabLabel,
    registrationFeeInr,
    annualProcessingFeeInr,
    totalPortalFeeInr,
    amendmentFeePerTypeInr: 500,
    amendmentConditions:
      '₹500 per amendment type for Sanitary Landfills, subject to CPCB guidelines and portal conditions.',
    guidelineSource: CPCB_FEE_GUIDELINE_SOURCE,
    mappedServiceType: 'Sanitary Landfill assistance',
  };
}

export function formatInrExact(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount || 0);
}

export function buildFeeCalculatorWhatsAppMessage(
  result: SwmFeeCalculationResult,
  companyOrName?: string
): string {
  const lines = [
    `Hello ${SITE_CONFIG.companyName} (${SITE_CONFIG.brandName}),`,
    'I used the SWM Registration Fee Calculator on SWM.EPRBAZAAR.COM and would like independent registration assistance:',
    '',
    companyOrName ? `Applicant / Company: ${companyOrName}` : '',
    `Entity Category: ${result.entityCategoryLabel}`,
    `Capacity / Daily Waste: ${result.inputValue} ${result.inputUnit}`,
    `CPCB Slab: ${result.slabLabel}`,
    result.manualVerificationRequired
      ? 'Estimated CPCB Portal Fee: Manual verification required'
      : `Estimated CPCB Registration Fee: Rs. ${result.registrationFeeInr.toLocaleString('en-IN')}`,
    result.manualVerificationRequired
      ? ''
      : `Estimated Annual Processing Fee (25%): Rs. ${result.annualProcessingFeeInr.toLocaleString('en-IN')}`,
    result.manualVerificationRequired
      ? ''
      : `Estimated Portal Total (Reg. + Annual): Rs. ${result.totalPortalFeeInr.toLocaleString('en-IN')}`,
    `Amendment Fee Reference: Rs. ${result.amendmentFeePerTypeInr} per amendment type`,
    `Guideline Source: ${result.guidelineSource}`,
    '',
    'Please share your independent EPR Bazaar professional service quotation and next steps.',
  ].filter((line, idx, arr) => !(line === '' && arr[idx - 1] === ''));

  return lines.join('\n');
}
