import { Timestamp } from 'firebase/firestore';

export type StaffRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'COMPLIANCE_MANAGER'
  | 'DOCUMENTATION_EXECUTIVE'
  | 'CUSTOMER_SUPPORT'
  | 'FINANCE_MANAGER';

export type UserRole = StaffRole | 'CUSTOMER';

export const STAFF_ROLES: StaffRole[] = [
  'SUPER_ADMIN',
  'ADMIN',
  'COMPLIANCE_MANAGER',
  'DOCUMENTATION_EXECUTIVE',
  'CUSTOMER_SUPPORT',
  'FINANCE_MANAGER',
];

export const STAFF_ROLE_LABELS: Record<UserRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  COMPLIANCE_MANAGER: 'Compliance Manager',
  DOCUMENTATION_EXECUTIVE: 'Documentation Executive',
  CUSTOMER_SUPPORT: 'Customer Support',
  FINANCE_MANAGER: 'Finance Manager',
  CUSTOMER: 'Customer',
};

export const BOOTSTRAP_SUPER_ADMIN_EMAIL = 'ajaykumartiwari609@gmail.com';

export function isStaffRole(role: UserRole | null | undefined): role is StaffRole {
  return Boolean(role && STAFF_ROLES.includes(role as StaffRole));
}

export function canManageStaff(role: UserRole | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export function canCreateCustomer(role: UserRole | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export function canEditCustomer(role: UserRole | null | undefined): boolean {
  return (
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'COMPLIANCE_MANAGER' ||
    role === 'CUSTOMER_SUPPORT'
  );
}

export function canManageApplications(role: UserRole | null | undefined): boolean {
  return (
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'COMPLIANCE_MANAGER' ||
    role === 'DOCUMENTATION_EXECUTIVE'
  );
}

export function canSetOfficialStatus(role: UserRole | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'COMPLIANCE_MANAGER';
}

export function canManageDocuments(role: UserRole | null | undefined): boolean {
  return (
    role === 'SUPER_ADMIN' ||
    role === 'ADMIN' ||
    role === 'COMPLIANCE_MANAGER' ||
    role === 'DOCUMENTATION_EXECUTIVE'
  );
}

export function canManageFinance(role: UserRole | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN' || role === 'FINANCE_MANAGER';
}

export function canViewAuditLogs(role: UserRole | null | undefined): boolean {
  return role === 'SUPER_ADMIN' || role === 'ADMIN';
}

export type ApplicationCategory =
  | 'Bulk Waste Generator'
  | 'Waste Processing Facility'
  | 'MRF'
  | 'RDF'
  | 'Composting Facility'
  | 'Biogas / CBG'
  | 'Waste-to-Energy'
  | 'Integrated SWM'
  | 'Other';

export const APPLICATION_CATEGORIES: ApplicationCategory[] = [
  'Bulk Waste Generator',
  'Waste Processing Facility',
  'MRF',
  'RDF',
  'Composting Facility',
  'Biogas / CBG',
  'Waste-to-Energy',
  'Integrated SWM',
  'Other',
];

export type ApplicationStatus =
  | 'New Enquiry'
  | 'Customer Created'
  | 'Documentation Pending'
  | 'Documents Received'
  | 'Under Internal Review'
  | 'Correction Required'
  | 'Ready for Customer Confirmation'
  | 'Ready for Official Submission'
  | 'Submitted to Government Authority'
  | 'Under Official Authority Review'
  | 'Officially Approved'
  | 'Officially Rejected'
  | 'Assistance Completed';

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  'New Enquiry',
  'Customer Created',
  'Documentation Pending',
  'Documents Received',
  'Under Internal Review',
  'Correction Required',
  'Ready for Customer Confirmation',
  'Ready for Official Submission',
  'Submitted to Government Authority',
  'Under Official Authority Review',
  'Officially Approved',
  'Officially Rejected',
  'Assistance Completed',
];

export const OFFICIAL_AUTHORITY_STATUSES: ApplicationStatus[] = [
  'Submitted to Government Authority',
  'Under Official Authority Review',
  'Officially Approved',
  'Officially Rejected',
];

export function isOfficialAuthorityStatus(status: ApplicationStatus): boolean {
  return OFFICIAL_AUTHORITY_STATUSES.includes(status);
}

export type StatusTrack = 'Internal Assistance' | 'Official Authority';

export type DocumentCategory =
  | 'PAN Card'
  | 'GST Certificate'
  | 'CIN Certificate'
  | 'Company Incorporation Certificate'
  | 'Address Proof'
  | 'Authorization Letter'
  | 'Consent to Establish'
  | 'Consent to Operate'
  | 'SPCB/PCC Authorization'
  | 'Environmental Clearance'
  | 'Facility Layout'
  | 'Machinery Details'
  | 'Waste Management Agreement'
  | 'Other Supporting Documents';

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'PAN Card',
  'GST Certificate',
  'CIN Certificate',
  'Company Incorporation Certificate',
  'Address Proof',
  'Authorization Letter',
  'Consent to Establish',
  'Consent to Operate',
  'SPCB/PCC Authorization',
  'Environmental Clearance',
  'Facility Layout',
  'Machinery Details',
  'Waste Management Agreement',
  'Other Supporting Documents',
];

export type DocumentStatus =
  | 'Not Uploaded'
  | 'Uploaded'
  | 'Under Review'
  | 'Verified'
  | 'Correction Required'
  | 'Rejected';

export const DOCUMENT_STATUSES: DocumentStatus[] = [
  'Not Uploaded',
  'Uploaded',
  'Under Review',
  'Verified',
  'Correction Required',
  'Rejected',
];

export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export const TASK_PRIORITIES: TaskPriority[] = ['Low', 'Medium', 'High', 'Urgent'];

export type TaskStatus = 'Pending' | 'In Progress' | 'Waiting for Customer' | 'Completed';
export const TASK_STATUSES: TaskStatus[] = [
  'Pending',
  'In Progress',
  'Waiting for Customer',
  'Completed',
];

export type InvoiceStatus = 'Pending' | 'Partially Paid' | 'Paid' | 'Refunded';
export type PaymentEntryType = 'Payment' | 'Refund';
export type PaymentMode = 'Bank Transfer / NEFT' | 'UPI' | 'Cheque' | 'Card' | 'Other';
export const PAYMENT_MODES: PaymentMode[] = [
  'Bank Transfer / NEFT',
  'UPI',
  'Cheque',
  'Card',
  'Other',
];

export type NotificationKind =
  | 'Status Update'
  | 'Document Request'
  | 'Compliance Reminder'
  | 'Support Request'
  | 'Payment Reminder'
  | 'Annual Return Update'
  | 'Quotation Update'
  | 'Deadline Alert';

export const INDIAN_STATES: string[] = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Chandigarh',
  'Puducherry',
];

export interface UserProfileRecord {
  id: string;
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  active: boolean;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  customerId?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface EmployeeRecord {
  id: string;
  employeeId: string;
  uid?: string;
  fullName: string;
  email: string;
  phone?: string;
  role: StaffRole;
  department?: string;
  active: boolean;
  twoFactorRequired?: boolean;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface CustomerRecord {
  id: string;
  customerId: string;
  customerUid?: string;
  companyName: string;
  contactPerson: string;
  mobileNumber: string;
  email: string;
  gstNumber?: string;
  panNumber?: string;
  businessType: string;
  state: string;
  district: string;
  city: string;
  registrationCategory: string;
  assignedExecutiveId?: string;
  assignedExecutiveName?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface ApplicationRecord {
  id: string;
  applicationId: string;
  customerId: string;
  customerUid?: string;
  companyName: string;
  state: string;
  applicationCategory: ApplicationCategory;
  assignedExecutiveId?: string;
  assignedExecutiveName?: string;
  targetCompletionDate?: string;
  internalNotes?: string;
  status: ApplicationStatus;
  statusTrack: StatusTrack;
  officialEvidenceRef?: string;
  officialEvidenceNote?: string;
  checklist?: string[];
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DocumentRecordItem {
  id: string;
  documentId: string;
  applicationId: string;
  customerId: string;
  customerUid?: string;
  companyName: string;
  category: DocumentCategory;
  status: DocumentStatus;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  storageType: 'firebase_storage' | 'private_vault' | 'none';
  storagePath?: string;
  malwareScanStatus: 'Pending Scan' | 'Verified Clean' | 'Flagged';
  currentVersion: number;
  internalComments?: string;
  customerFeedback?: string;
  uploadedByUid?: string;
  verifiedByUid?: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface DocumentVersionRecord {
  id: string;
  versionNumber: number;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageType: 'firebase_storage' | 'private_vault';
  storagePath?: string;
  vaultDataUrl?: string;
  uploadedByUid: string;
  uploadedByName?: string;
  customerUid?: string;
  note?: string;
  createdAt?: Timestamp | null;
}

export interface TaskRecord {
  id: string;
  title: string;
  applicationId?: string;
  customerId?: string;
  assignedToUid?: string;
  assignedToName: string;
  priority: TaskPriority;
  dueDate: string;
  description?: string;
  status: TaskStatus;
  completionNotes?: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface InvoiceRecord {
  id: string;
  invoiceNumber: string;
  customerId: string;
  customerUid?: string;
  applicationId?: string;
  companyName: string;
  serviceDescription: string;
  professionalServiceFee: number;
  gstAmount: number;
  estimatedGovFeeNote?: number;
  totalAmount: number;
  paidAmount: number;
  refundedAmount: number;
  status: InvoiceStatus;
  dueDate: string;
  createdBy: string;
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface PaymentRecord {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerUid?: string;
  companyName: string;
  entryType: PaymentEntryType;
  amount: number;
  paymentMode: PaymentMode;
  referenceNo?: string;
  paymentDate: string;
  notes?: string;
  recordedBy: string;
  createdAt?: Timestamp | null;
}

export interface NotificationRecord {
  id: string;
  recipientUid?: string;
  customerId?: string;
  applicationId?: string;
  kind: NotificationKind;
  title: string;
  message: string;
  read: boolean;
  status: 'Open' | 'Resolved';
  createdByUid: string;
  createdByName?: string;
  createdAt?: Timestamp | null;
}

export interface AuditLogRecord {
  id: string;
  actorUid: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: Timestamp | null;
}

export function formatTimestampDate(ts?: Timestamp | null): string {
  if (!ts) return '—';
  try {
    const d = ts.toDate();
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

export function formatTimestampDateTime(ts?: Timestamp | null): string {
  if (!ts) return '—';
  try {
    const d = ts.toDate();
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount || 0);
}
