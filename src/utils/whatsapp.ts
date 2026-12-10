/**
 * WhatsApp-only enquiry formatting, validation, and wa.me link utilities.
 * No lead data is ever persisted, emailed, or sent to any CRM or analytics service.
 */

export const WHATSAPP_CONFIRMATION_MESSAGE =
  'Your enquiry details are ready in WhatsApp. Please press SEND to share your enquiry with EPR Bazaar.';

export const WHATSAPP_CONSENT_LABEL =
  'I agree to share my enquiry details with Nyanvi EcoClean Private Limited through WhatsApp for registration assistance.';

export interface RegistrationEnquiryData {
  companyName: string;
  contactPerson: string;
  businessType: string;
  mobileNumber: string;
  email: string;
  state: string;
  district: string;
  city: string;
  registrationCategory: string;
  gstNumber: string;
  panNumber: string;
  facilityName: string;
  dailyWasteGeneration: string;
  processingCapacity: string;
  existingRegistrationStatus: string;
  additionalRequirements: string;
}

export interface BwgEnquiryData {
  organizationName: string;
  contactPerson: string;
  premisesType: string;
  mobileNumber: string;
  email: string;
  state: string;
  city: string;
  estimatedDailyWaste: string;
  existingStatus: string;
  additionalRequirements: string;
}

export interface FacilityEnquiryData {
  facilityType: string;
  facilityName: string;
  contactPerson: string;
  mobileNumber: string;
  email: string;
  facilityCapacity: string;
  wasteCategory: string;
  state: string;
  district: string;
  city: string;
  existingStatus: string;
  additionalRequirements: string;
}

export interface ContactEnquiryData {
  fullName: string;
  organization: string;
  mobileNumber: string;
  email: string;
  topic: string;
  location: string;
  message: string;
}

/**
 * Normalizes a WhatsApp destination to digits only for official wa.me links.
 */
export function sanitizeWhatsAppDestination(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (!digits || digits === '9197439103014') {
    return '917439103014';
  }
  return digits;
}

/**
 * Validates an Indian mobile number (10 digits starting with 6-9, optional +91/91/0 prefix).
 */
export function validateMobileNumber(raw: string): { valid: boolean; normalized: string; error?: string } {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (!cleaned) {
    return { valid: false, normalized: '', error: 'Mobile number is required.' };
  }

  let digits = cleaned.replace(/^\+/, '');
  if (digits.startsWith('91') && digits.length === 12) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length === 11) {
    digits = digits.slice(1);
  }

  if (!/^[6-9]\d{9}$/.test(digits)) {
    return {
      valid: false,
      normalized: cleaned,
      error: 'Enter a valid 10-digit Indian mobile number (e.g., 9876543210 or +91 9876543210).',
    };
  }

  return { valid: true, normalized: `+91 ${digits}` };
}

export function validateEmailAddress(raw: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw.trim());
}

export function validateOptionalGst(raw: string): boolean {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return true;
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(trimmed);
}

export function validateOptionalPan(raw: string): boolean {
  const trimmed = raw.trim().toUpperCase();
  if (!trimmed) return true;
  return /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(trimmed);
}

function fieldValue(value: string, fallback = 'N/A'): string {
  const v = value.trim();
  return v ? v : fallback;
}

/**
 * Generates the exact required WhatsApp message format for the multi-step registration form.
 */
export function buildRegistrationWhatsAppMessage(
  data: RegistrationEnquiryData,
  companyName: string
): string {
  return [
    'NEW SWM REGISTRATION ENQUIRY',
    '',
    `Company Name: ${fieldValue(data.companyName)}`,
    `Contact Person: ${fieldValue(data.contactPerson)}`,
    `Mobile Number: ${fieldValue(data.mobileNumber)}`,
    `Email: ${fieldValue(data.email)}`,
    `Business Type: ${fieldValue(data.businessType)}`,
    `State: ${fieldValue(data.state)}`,
    `District: ${fieldValue(data.district)}`,
    `City: ${fieldValue(data.city)}`,
    '',
    `REGISTRATION CATEGORY: ${fieldValue(data.registrationCategory)}`,
    '',
    `GST Number: ${fieldValue(data.gstNumber)}`,
    `PAN Number: ${fieldValue(data.panNumber)}`,
    `Facility Name: ${fieldValue(data.facilityName)}`,
    `Daily Waste Generation: ${fieldValue(data.dailyWasteGeneration)}`,
    `Processing Capacity: ${fieldValue(data.processingCapacity)}`,
    `Existing Registration Status: ${fieldValue(data.existingRegistrationStatus)}`,
    '',
    `Additional Requirements: ${fieldValue(data.additionalRequirements)}`,
    '',
    'Source: SWM.EPRBAZAAR.COM',
    '',
    '---',
    '',
    'EPR BAZAAR',
    companyName,
  ].join('\n');
}

export function buildBwgWhatsAppMessage(data: BwgEnquiryData, companyName: string): string {
  return [
    'NEW SWM REGISTRATION ENQUIRY',
    '',
    `Company Name: ${fieldValue(data.organizationName)}`,
    `Contact Person: ${fieldValue(data.contactPerson)}`,
    `Mobile Number: ${fieldValue(data.mobileNumber)}`,
    `Email: ${fieldValue(data.email)}`,
    `Business Type: ${fieldValue(data.premisesType)}`,
    `State: ${fieldValue(data.state)}`,
    `District: ${fieldValue(data.city)}`,
    `City: ${fieldValue(data.city)}`,
    '',
    'REGISTRATION CATEGORY: Bulk Waste Generator (BWG)',
    '',
    'GST Number: N/A',
    'PAN Number: N/A',
    `Facility Name: ${fieldValue(data.organizationName)}`,
    `Daily Waste Generation: ${fieldValue(data.estimatedDailyWaste)}`,
    'Processing Capacity: N/A',
    `Existing Registration Status: ${fieldValue(data.existingStatus)}`,
    '',
    `Additional Requirements: ${fieldValue(data.additionalRequirements)}`,
    '',
    'Source: SWM.EPRBAZAAR.COM',
    '',
    '---',
    '',
    'EPR BAZAAR',
    companyName,
  ].join('\n');
}

export function buildFacilityWhatsAppMessage(
  data: FacilityEnquiryData,
  companyName: string
): string {
  return [
    'NEW SWM REGISTRATION ENQUIRY',
    '',
    `Company Name: ${fieldValue(data.facilityName)}`,
    `Contact Person: ${fieldValue(data.contactPerson)}`,
    `Mobile Number: ${fieldValue(data.mobileNumber)}`,
    `Email: ${fieldValue(data.email)}`,
    `Business Type: Waste Category - ${fieldValue(data.wasteCategory)}`,
    `State: ${fieldValue(data.state)}`,
    `District: ${fieldValue(data.district)}`,
    `City: ${fieldValue(data.city)}`,
    '',
    `REGISTRATION CATEGORY: ${fieldValue(data.facilityType)}`,
    '',
    'GST Number: N/A',
    'PAN Number: N/A',
    `Facility Name: ${fieldValue(data.facilityName)}`,
    'Daily Waste Generation: N/A',
    `Processing Capacity: ${fieldValue(data.facilityCapacity)}`,
    `Existing Registration Status: ${fieldValue(data.existingStatus)}`,
    '',
    `Additional Requirements: ${fieldValue(data.additionalRequirements)}`,
    '',
    'Source: SWM.EPRBAZAAR.COM',
    '',
    '---',
    '',
    'EPR BAZAAR',
    companyName,
  ].join('\n');
}

export function buildContactWhatsAppMessage(
  data: ContactEnquiryData,
  companyName: string
): string {
  return [
    'NEW SWM REGISTRATION ENQUIRY',
    '',
    `Company Name: ${fieldValue(data.organization, data.fullName)}`,
    `Contact Person: ${fieldValue(data.fullName)}`,
    `Mobile Number: ${fieldValue(data.mobileNumber)}`,
    `Email: ${fieldValue(data.email)}`,
    `Business Type: General SWM Enquiry`,
    `State: ${fieldValue(data.location)}`,
    `District: N/A`,
    `City: ${fieldValue(data.location)}`,
    '',
    `REGISTRATION CATEGORY: ${fieldValue(data.topic)}`,
    '',
    `Additional Requirements: ${fieldValue(data.message)}`,
    '',
    'Source: SWM.EPRBAZAAR.COM',
    '',
    '---',
    '',
    'EPR BAZAAR',
    companyName,
  ].join('\n');
}

export function buildWhatsAppUrl(destination: string, message: string): string {
  const number = sanitizeWhatsAppDestination(destination);
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

/**
 * Triggers the official wa.me link via a user-initiated anchor element click,
 * supporting both mobile WhatsApp app deep-linking and desktop WhatsApp Web safely.
 */
export function launchWhatsAppLink(url: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
