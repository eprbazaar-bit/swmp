import { Timestamp } from 'firebase/firestore';
import { TaskPriority } from './phase3';

// ---------------------------------------------------------------------------
// Module 1: Compliance Calendar
// ---------------------------------------------------------------------------
export type ComplianceCategory =
  | 'BWG Registration'
  | 'SWM Registration'
  | 'Annual Returns'
  | 'Authorization Renewals'
  | 'Consent Renewals'
  | 'Document Updates';

export const COMPLIANCE_CATEGORIES: ComplianceCategory[] = [
  'BWG Registration',
  'SWM Registration',
  'Annual Returns',
  'Authorization Renewals',
  'Consent Renewals',
  'Document Updates',
];

export type ComplianceEventStatus = 'Upcoming' | 'Overdue' | 'Completed';

export interface ComplianceEventRecord {
  id: string;
  eventId: string;
  title: string;
  category: ComplianceCategory;
  priority: TaskPriority;
  dueDate: string; // YYYY-MM-DD configured by authorized admin from official notification
  financialYear: string;
  customerId: string;
  customerUid?: string;
  companyName: string;
  applicationId?: string;
  assignedStaffUid?: string;
  assignedStaffName?: string;
  status: ComplianceEventStatus;
  notificationSourceRef?: string;
  notes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export function getEffectiveComplianceStatus(
  event: Pick<ComplianceEventRecord, 'status' | 'dueDate'>
): ComplianceEventStatus {
  if (event.status === 'Completed') return 'Completed';
  const todayIso = new Date().toISOString().slice(0, 10);
  if (event.dueDate && event.dueDate < todayIso) return 'Overdue';
  return 'Upcoming';
}

// ---------------------------------------------------------------------------
// Module 2: Annual Return Management
// ---------------------------------------------------------------------------
export const FINANCIAL_YEARS: string[] = [
  'FY 2024-25',
  'FY 2025-26',
  'FY 2026-27',
  'FY 2027-28',
];

export type AnnualReturnStatus =
  | 'Draft In Progress'
  | 'Under Internal Review'
  | 'Correction Required'
  | 'Draft Ready for Customer Review'
  | 'Ready for Official Filing'
  | 'Officially Submitted';

export const ANNUAL_RETURN_STATUSES: AnnualReturnStatus[] = [
  'Draft In Progress',
  'Under Internal Review',
  'Correction Required',
  'Draft Ready for Customer Review',
  'Ready for Official Filing',
  'Officially Submitted',
];

export interface AnnualReturnRecord {
  id: string;
  returnId: string;
  customerId: string;
  customerUid?: string;
  companyName: string;
  applicationId?: string;
  financialYear: string;
  entityCategory: string;
  wasteGeneratedMT: number;
  wasteProcessedMT: number;
  wasteRecycledMT: number;
  wasteDisposedMT: number;
  otherWasteDetails?: string;
  supportingDocIds?: string[];
  status: AnnualReturnStatus;
  isDraft: boolean;
  officialEvidenceRef?: string;
  officialSubmissionDate?: string;
  internalReviewNotes?: string;
  customerReviewNotes?: string;
  assignedExecutiveName?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// ---------------------------------------------------------------------------
// Module 3: AI Document Checking
// ---------------------------------------------------------------------------
export type AiFindingCategory =
  | 'Missing'
  | 'Unclear'
  | 'Expired'
  | 'Inconsistent'
  | 'Observation';

export type AiFindingSeverity = 'Low' | 'Medium' | 'High';

export type StaffFindingDecision =
  | 'Pending Staff Review'
  | 'Verified'
  | 'Correction Required'
  | 'Not Applicable';

export const STAFF_FINDING_DECISIONS: StaffFindingDecision[] = [
  'Pending Staff Review',
  'Verified',
  'Correction Required',
  'Not Applicable',
];

export interface DocumentReviewKeyField {
  label: string;
  value: string;
  pageNumber: number;
  evidence: string;
}

export interface DocumentReviewFinding {
  id: string;
  category: AiFindingCategory;
  severity: AiFindingSeverity;
  field: string;
  issue: string;
  pageNumber: number;
  evidenceQuote: string;
  staffStatus: StaffFindingDecision;
  staffNote?: string;
}

export type DocumentReviewOverallStatus =
  | 'Preliminary AI Check Complete'
  | 'Staff Verified'
  | 'Correction Required';

export interface DocumentReviewRecord {
  id: string;
  reviewId: string;
  customerId?: string;
  customerUid?: string;
  companyName?: string;
  applicationId?: string;
  linkedDocumentId?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  expectedCategory?: string;
  detectedDocumentType: string;
  confidenceNote: string;
  extractedTextSummary: string;
  keyFields: DocumentReviewKeyField[];
  findings: DocumentReviewFinding[];
  overallStatus: DocumentReviewOverallStatus;
  reviewerNotes?: string;
  sharedWithCustomer: boolean;
  checkedByUid: string;
  checkedByName: string;
  reviewedByUid?: string;
  reviewedByName?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

// ---------------------------------------------------------------------------
// Module 4: Regulatory Library
// ---------------------------------------------------------------------------
export type RegulatoryCategory =
  | 'Solid Waste Management Rules, 2026'
  | 'BWG Compliance'
  | 'Waste Processing Facility Requirements'
  | 'Annual Return Guidance'
  | 'CPCB Guidelines'
  | 'State Pollution Control Board Guidance'
  | 'Official Forms and Notifications';

export const REGULATORY_CATEGORIES: RegulatoryCategory[] = [
  'Solid Waste Management Rules, 2026',
  'BWG Compliance',
  'Waste Processing Facility Requirements',
  'Annual Return Guidance',
  'CPCB Guidelines',
  'State Pollution Control Board Guidance',
  'Official Forms and Notifications',
];

export type RegulatoryDocStatus = 'Current' | 'Superseded' | 'Draft';
export const REGULATORY_DOC_STATUSES: RegulatoryDocStatus[] = [
  'Current',
  'Superseded',
  'Draft',
];

export interface RegulatoryLibraryRecord {
  id: string;
  docId: string;
  title: string;
  category: RegulatoryCategory;
  issuingAuthority: string;
  publicationDate: string;
  verifiedEffectiveDate?: string;
  officialSourceUrl?: string;
  lastReviewedDate: string;
  status: RegulatoryDocStatus;
  verificationNotice?: string;
  summary?: string;
  hasStaffReferenceFile?: boolean;
  referenceFileName?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface RegulatoryReferenceFileRecord {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageType: 'firebase_storage' | 'private_vault';
  storagePath?: string;
  vaultDataUrl?: string;
  uploadedByUid: string;
  uploadedByName?: string;
  createdAt?: Timestamp | null;
}

// ---------------------------------------------------------------------------
// Module 5: SWM Fee Calculator, Service Fee Settings & Quotations
// ---------------------------------------------------------------------------
export type FeeEntityGroup = 'BWG' | 'PROCESSING_FACILITY' | 'SANITARY_LANDFILL';

export type BwgSubcategory =
  | 'Residential Society'
  | 'Institutional User'
  | 'Commercial User';

export const BWG_SUBCATEGORIES: BwgSubcategory[] = [
  'Residential Society',
  'Institutional User',
  'Commercial User',
];

export type ProcessingFacilityType =
  | 'Composting'
  | 'Material Recovery Facility (MRF)'
  | 'MRF cum RDF'
  | 'RDF Plant'
  | 'Common Biomedical Waste Facility'
  | 'Waste-to-Energy Plant'
  | 'Other eligible solid waste processing facility'
  | 'Eligible industrial unit utilizing RDF, SCF or agri-residue';

export const PROCESSING_FACILITY_TYPES: ProcessingFacilityType[] = [
  'Composting',
  'Material Recovery Facility (MRF)',
  'MRF cum RDF',
  'RDF Plant',
  'Common Biomedical Waste Facility',
  'Waste-to-Energy Plant',
  'Other eligible solid waste processing facility',
  'Eligible industrial unit utilizing RDF, SCF or agri-residue',
];

export interface FeeCalculatorRecord {
  id: string;
  recordId: string;
  customerId?: string;
  customerUid: string;
  companyName?: string;
  entityGroup: FeeEntityGroup;
  entityCategoryLabel: string;
  inputValue: number;
  inputUnit: 'kg/day' | 'TPD';
  slabLabel: string;
  manualVerificationRequired: boolean;
  registrationFeeInr: number;
  annualProcessingFeeInr: number;
  totalPortalFeeInr: number;
  amendmentFeePerTypeInr: number;
  guidelineSource: string;
  createdByUid: string;
  createdAt?: Timestamp | null;
}

export type ServiceFeeType =
  | 'BWG registration assistance'
  | 'Waste Processing Facility registration assistance'
  | 'MRF / RDF assistance'
  | 'Sanitary Landfill assistance'
  | 'Annual Return preparation assistance'
  | 'Document checking assistance'
  | 'Other professional services';

export const SERVICE_FEE_TYPES: ServiceFeeType[] = [
  'BWG registration assistance',
  'Waste Processing Facility registration assistance',
  'MRF / RDF assistance',
  'Sanitary Landfill assistance',
  'Annual Return preparation assistance',
  'Document checking assistance',
  'Other professional services',
];

export interface ServiceFeeSettingRecord {
  id: string;
  serviceKey: string;
  serviceName: ServiceFeeType;
  fixedServiceChargeInr: number | null; // null => "Contact for quotation"
  gstPercent?: number | null;
  customQuotationRequired: boolean;
  serviceDescription: string;
  active: boolean;
  updatedBy: string;
  updatedAt?: Timestamp | null;
}

export type QuotationStatus =
  | 'Requested'
  | 'Quoted'
  | 'Approved'
  | 'Declined'
  | 'Converted to Invoice';

export const QUOTATION_STATUSES: QuotationStatus[] = [
  'Requested',
  'Quoted',
  'Approved',
  'Declined',
  'Converted to Invoice',
];

export interface ServiceQuotationRecord {
  id: string;
  quotationNumber: string;
  customerId?: string;
  customerUid: string;
  companyName: string;
  contactEmail?: string;
  contactPhone?: string;
  serviceName: string;
  calculatorSummary?: string;
  estimatedPortalFeeInr?: number;
  eprServiceChargeInr: number | null; // null => Pending custom quotation
  gstPercent?: number;
  gstAmountInr?: number;
  totalServiceQuotationInr: number | null;
  status: QuotationStatus;
  notes?: string;
  createdByUid: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}
