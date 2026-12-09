import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  deleteDoc,
  where,
  limit,
  Unsubscribe,
  QueryConstraint,
} from 'firebase/firestore';
import { ref, uploadBytes, getBlob } from 'firebase/storage';
import { db, storage, OperationType, handleFirestoreError } from '../firebase';
import {
  ApplicationCategory,
  ApplicationRecord,
  ApplicationStatus,
  AuditLogRecord,
  CustomerRecord,
  DocumentCategory,
  DocumentRecordItem,
  DocumentStatus,
  DocumentVersionRecord,
  EmployeeRecord,
  InvoiceRecord,
  InvoiceStatus,
  NotificationKind,
  NotificationRecord,
  PaymentEntryType,
  PaymentMode,
  PaymentRecord,
  StaffRole,
  TaskPriority,
  TaskRecord,
  TaskStatus,
  UserProfileRecord,
  UserRole,
  isOfficialAuthorityStatus,
} from '../types/phase3';

function randomToken(len = 6): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(len);
  crypto.getRandomValues(bytes);
  let out = '';
  for (let i = 0; i < len; i += 1) {
    out += chars[bytes[i] % chars.length];
  }
  return out;
}

export function generateEntityId(prefix: string): string {
  const year = new Date().getFullYear();
  return `${prefix}-${year}-${randomToken(6)}`;
}

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      result[k] = v;
    }
  }
  return result;
}

// ---------------------------------------------------------------------------
// Audit Logging (Append-Only)
// ---------------------------------------------------------------------------
export async function recordAuditLog(params: {
  actorUid: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
}): Promise<void> {
  const logId = generateEntityId('LOG');
  const path = `auditLogs/${logId}`;
  try {
    await setDoc(
      doc(db, 'auditLogs', logId),
      stripUndefined({
        actorUid: params.actorUid,
        actorEmail: params.actorEmail || '',
        actorRole: params.actorRole,
        action: params.action.slice(0, 120),
        entityType: params.entityType.slice(0, 64),
        entityId: params.entityId.slice(0, 128),
        summary: params.summary.slice(0, 600),
        createdAt: serverTimestamp(),
      })
    );
  } catch (err) {
    // Do not crash user flow if audit write fails due to offline/transient issue, but log structured error
    console.error('Audit log write failed:', path, err);
  }
}

// ---------------------------------------------------------------------------
// Generic Collection Subscription Helper
// ---------------------------------------------------------------------------
function subscribeQuery<T>(
  collectionName: string,
  constraints: QueryConstraint[],
  onData: (items: T[]) => void,
  onError?: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, collectionName), ...constraints);
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Record<string, unknown>),
      })) as T[];
      onData(items);
    },
    (error) => {
      if (onError) {
        onError(error);
      } else {
        handleFirestoreError(error, OperationType.LIST, collectionName);
      }
    }
  );
}

// ---------------------------------------------------------------------------
// 1. Users & Staff / Employees
// ---------------------------------------------------------------------------
export function subscribeUsers(
  onData: (items: UserProfileRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return subscribeQuery<UserProfileRecord>(
    'users',
    [orderBy('createdAt', 'desc'), limit(200)],
    onData,
    onError
  );
}

export async function updateUserRoleAndStatus(
  userId: string,
  updates: { role: UserRole; active: boolean; customerId?: string },
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `users/${userId}`;
  try {
    await updateDoc(
      doc(db, 'users', userId),
      stripUndefined({
        role: updates.role,
        active: updates.active,
        customerId: updates.customerId ?? '',
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_USER_ROLE',
      entityType: 'users',
      entityId: userId,
      summary: `Set user ${userId} role to ${updates.role} (active: ${updates.active})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeEmployees(
  onData: (items: EmployeeRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return subscribeQuery<EmployeeRecord>(
    'employees',
    [orderBy('createdAt', 'desc'), limit(200)],
    onData,
    onError
  );
}

export async function createEmployee(
  input: {
    fullName: string;
    email: string;
    phone?: string;
    role: StaffRole;
    department?: string;
    uid?: string;
    twoFactorRequired?: boolean;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const employeeId = generateEntityId('EMP');
  const path = `employees/${employeeId}`;
  try {
    await setDoc(
      doc(db, 'employees', employeeId),
      stripUndefined({
        employeeId,
        uid: input.uid?.trim() || '',
        fullName: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone: input.phone?.trim() || '',
        role: input.role,
        department: input.department?.trim() || 'Compliance Operations',
        active: true,
        twoFactorRequired: Boolean(input.twoFactorRequired),
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_EMPLOYEE',
      entityType: 'employees',
      entityId: employeeId,
      summary: `Added staff member ${input.fullName.trim()} (${input.role})`,
    });
    return employeeId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateEmployee(
  employeeId: string,
  updates: {
    uid?: string;
    fullName?: string;
    email?: string;
    phone?: string;
    role?: StaffRole;
    department?: string;
    active?: boolean;
    twoFactorRequired?: boolean;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `employees/${employeeId}`;
  try {
    await updateDoc(
      doc(db, 'employees', employeeId),
      stripUndefined({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_EMPLOYEE',
      entityType: 'employees',
      entityId: employeeId,
      summary: `Updated staff member ${employeeId} (${updates.role || 'details'})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteEmployee(
  employeeId: string,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `employees/${employeeId}`;
  try {
    await deleteDoc(doc(db, 'employees', employeeId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_EMPLOYEE',
      entityType: 'employees',
      entityId: employeeId,
      summary: `Removed employee record ${employeeId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 2. Customers (Staff-created manually after WhatsApp enquiry)
// ---------------------------------------------------------------------------
export function subscribeCustomers(
  onData: (items: CustomerRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(20)]
    : [orderBy('createdAt', 'desc'), limit(500)];
  return subscribeQuery<CustomerRecord>('customers', constraints, onData, onError);
}

export async function createCustomer(
  input: {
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
    customerUid?: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const customerId = generateEntityId('CUST');
  const path = `customers/${customerId}`;
  try {
    await setDoc(
      doc(db, 'customers', customerId),
      stripUndefined({
        customerId,
        customerUid: input.customerUid?.trim() || '',
        companyName: input.companyName.trim(),
        contactPerson: input.contactPerson.trim(),
        mobileNumber: input.mobileNumber.trim(),
        email: input.email.trim().toLowerCase(),
        gstNumber: input.gstNumber?.trim().toUpperCase() || '',
        panNumber: input.panNumber?.trim().toUpperCase() || '',
        businessType: input.businessType.trim(),
        state: input.state.trim(),
        district: input.district.trim(),
        city: input.city.trim(),
        registrationCategory: input.registrationCategory.trim(),
        assignedExecutiveId: input.assignedExecutiveId?.trim() || '',
        assignedExecutiveName: input.assignedExecutiveName?.trim() || '',
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_CUSTOMER',
      entityType: 'customers',
      entityId: customerId,
      summary: `Created customer ${customerId} — ${input.companyName.trim()} (${input.state})`,
    });
    return customerId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateCustomer(
  customerId: string,
  updates: Partial<{
    customerUid: string;
    companyName: string;
    contactPerson: string;
    mobileNumber: string;
    email: string;
    gstNumber: string;
    panNumber: string;
    businessType: string;
    state: string;
    district: string;
    city: string;
    registrationCategory: string;
    assignedExecutiveId: string;
    assignedExecutiveName: string;
  }>,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `customers/${customerId}`;
  try {
    await updateDoc(
      doc(db, 'customers', customerId),
      stripUndefined({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_CUSTOMER',
      entityType: 'customers',
      entityId: customerId,
      summary: `Updated customer ${customerId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 3. Applications (13-Stage Workflow Separating Internal vs. Official Authority)
// ---------------------------------------------------------------------------
export function subscribeApplications(
  onData: (items: ApplicationRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(100)]
    : [orderBy('createdAt', 'desc'), limit(500)];
  return subscribeQuery<ApplicationRecord>('applications', constraints, onData, onError);
}

export async function createApplication(
  input: {
    customer: CustomerRecord;
    applicationCategory: ApplicationCategory;
    assignedExecutiveId?: string;
    assignedExecutiveName?: string;
    targetCompletionDate?: string;
    internalNotes?: string;
    status?: ApplicationStatus;
    officialEvidenceRef?: string;
    officialEvidenceNote?: string;
    checklist?: string[];
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const applicationId = generateEntityId('APP');
  const status: ApplicationStatus = input.status || 'Customer Created';
  const isOfficial = isOfficialAuthorityStatus(status);
  const statusTrack = isOfficial ? 'Official Authority' : 'Internal Assistance';
  const path = `applications/${applicationId}`;

  try {
    await setDoc(
      doc(db, 'applications', applicationId),
      stripUndefined({
        applicationId,
        customerId: input.customer.customerId,
        customerUid: input.customer.customerUid || '',
        companyName: input.customer.companyName,
        state: input.customer.state,
        applicationCategory: input.applicationCategory,
        assignedExecutiveId:
          input.assignedExecutiveId || input.customer.assignedExecutiveId || '',
        assignedExecutiveName:
          input.assignedExecutiveName || input.customer.assignedExecutiveName || '',
        targetCompletionDate: input.targetCompletionDate || '',
        internalNotes: input.internalNotes?.trim() || '',
        status,
        statusTrack,
        officialEvidenceRef: input.officialEvidenceRef?.trim() || '',
        officialEvidenceNote: input.officialEvidenceNote?.trim() || '',
        checklist: input.checklist || ['PAN Card', 'GST Certificate', 'Address Proof', 'Authorization Letter'],
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_APPLICATION',
      entityType: 'applications',
      entityId: applicationId,
      summary: `Created application ${applicationId} for ${input.customer.companyName} (${input.applicationCategory})`,
    });
    return applicationId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateApplication(
  applicationId: string,
  updates: {
    applicationCategory?: ApplicationCategory;
    assignedExecutiveId?: string;
    assignedExecutiveName?: string;
    targetCompletionDate?: string;
    internalNotes?: string;
    status?: ApplicationStatus;
    officialEvidenceRef?: string;
    officialEvidenceNote?: string;
    checklist?: string[];
    customerUid?: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `applications/${applicationId}`;
  const payload: Record<string, unknown> = { ...updates, updatedAt: serverTimestamp() };
  if (updates.status) {
    payload.statusTrack = isOfficialAuthorityStatus(updates.status)
      ? 'Official Authority'
      : 'Internal Assistance';
  }
  try {
    await updateDoc(doc(db, 'applications', applicationId), stripUndefined(payload));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_APPLICATION',
      entityType: 'applications',
      entityId: applicationId,
      summary: updates.status
        ? `Updated application ${applicationId} status to "${updates.status}"`
        : `Updated application ${applicationId} details`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 4. Documents & Private Version History (Zero Public URLs)
// ---------------------------------------------------------------------------
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
]);
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB
const MAX_VAULT_FALLBACK_BYTES = 650 * 1024; // 650 KB for Firestore doc safety

async function validateAndScanFile(file: File): Promise<{
  clean: boolean;
  reason?: string;
}> {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return {
      clean: false,
      reason: 'Only PDF, PNG, JPG, and WEBP compliance documents are permitted.',
    };
  }
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    return {
      clean: false,
      reason: 'File size must be between 1 byte and 10 MB.',
    };
  }

  // Magic-byte header verification to block disguised executables or scripts
  const headerBuf = await file.slice(0, 12).arrayBuffer();
  const bytes = new Uint8Array(headerBuf);
  const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50;

  if (
    (file.type === 'application/pdf' && !isPdf) ||
    (file.type === 'image/png' && !isPng) ||
    (file.type === 'image/jpeg' && !isJpeg) ||
    (file.type === 'image/webp' && !isWebp)
  ) {
    return {
      clean: false,
      reason: 'File signature mismatch detected during security scan. Upload blocked.',
    };
  }

  return { clean: true };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file contents.'));
    reader.readAsDataURL(file);
  });
}

export function subscribeDocuments(
  onData: (items: DocumentRecordItem[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(200)]
    : [orderBy('updatedAt', 'desc'), limit(500)];
  return subscribeQuery<DocumentRecordItem>('documents', constraints, onData, onError);
}

export async function createDocumentRequestSlot(
  input: {
    application: ApplicationRecord;
    category: DocumentCategory;
    internalComments?: string;
    customerFeedback?: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const documentId = generateEntityId('DOC');
  const path = `documents/${documentId}`;
  try {
    await setDoc(
      doc(db, 'documents', documentId),
      stripUndefined({
        documentId,
        applicationId: input.application.applicationId,
        customerId: input.application.customerId,
        customerUid: input.application.customerUid || '',
        companyName: input.application.companyName,
        category: input.category,
        status: 'Not Uploaded',
        fileName: '',
        mimeType: '',
        fileSize: 0,
        storageType: 'none',
        storagePath: '',
        malwareScanStatus: 'Pending Scan',
        currentVersion: 0,
        internalComments: input.internalComments?.trim() || '',
        customerFeedback: input.customerFeedback?.trim() || '',
        uploadedByUid: '',
        verifiedByUid: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'REQUEST_DOCUMENT',
      entityType: 'documents',
      entityId: documentId,
      summary: `Requested ${input.category} for ${input.application.applicationId}`,
    });
    return documentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function uploadPrivateComplianceDocument(params: {
  existingDoc?: DocumentRecordItem;
  application: ApplicationRecord;
  category: DocumentCategory;
  file: File;
  note?: string;
  actor: { uid: string; email?: string; displayName: string; role: string };
}): Promise<string> {
  const scan = await validateAndScanFile(params.file);
  if (!scan.clean) {
    throw new Error(scan.reason || 'File rejected by security validation.');
  }

  const documentId = params.existingDoc?.documentId || generateEntityId('DOC');
  const nextVersion = (params.existingDoc?.currentVersion || 0) + 1;
  const safeName = params.file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
  const ownerFolder = params.application.customerUid || params.application.customerId;
  const storagePath = `private_documents/${ownerFolder}/${params.application.applicationId}/${documentId}/v${nextVersion}_${safeName}`;

  let storageType: 'firebase_storage' | 'private_vault' = 'firebase_storage';
  let vaultDataUrl = '';

  // Attempt private authenticated Firebase Storage first; fall back to private Firestore vault for <= 650KB
  try {
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, params.file, {
      contentType: params.file.type,
      customMetadata: {
        applicationId: params.application.applicationId,
        customerId: params.application.customerId,
        uploadedByUid: params.actor.uid,
      },
    });
  } catch (storageErr) {
    console.warn('Firebase Storage unavailable, attempting private authenticated vault:', storageErr);
    if (params.file.size > MAX_VAULT_FALLBACK_BYTES) {
      throw new Error(
        'Cloud Storage bucket is not active on this Firebase project yet. Please upload a PDF/image under 650 KB for the Private Encrypted Vault, or enable Firebase Storage in your Firebase Console.'
      );
    }
    storageType = 'private_vault';
    vaultDataUrl = await readFileAsDataUrl(params.file);
  }

  const docPath = `documents/${documentId}`;
  try {
    if (params.existingDoc) {
      await updateDoc(
        doc(db, 'documents', documentId),
        stripUndefined({
          status: 'Uploaded',
          fileName: safeName,
          mimeType: params.file.type,
          fileSize: params.file.size,
          storageType,
          storagePath: storageType === 'firebase_storage' ? storagePath : '',
          malwareScanStatus: 'Verified Clean',
          currentVersion: nextVersion,
          uploadedByUid: params.actor.uid,
          updatedAt: serverTimestamp(),
        })
      );
    } else {
      await setDoc(
        doc(db, 'documents', documentId),
        stripUndefined({
          documentId,
          applicationId: params.application.applicationId,
          customerId: params.application.customerId,
          customerUid: params.application.customerUid || '',
          companyName: params.application.companyName,
          category: params.category,
          status: 'Uploaded',
          fileName: safeName,
          mimeType: params.file.type,
          fileSize: params.file.size,
          storageType,
          storagePath: storageType === 'firebase_storage' ? storagePath : '',
          malwareScanStatus: 'Verified Clean',
          currentVersion: nextVersion,
          internalComments: '',
          customerFeedback: '',
          uploadedByUid: params.actor.uid,
          verifiedByUid: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        })
      );
    }

    const versionId = `v${nextVersion}`;
    await setDoc(
      doc(db, 'documents', documentId, 'versions', versionId),
      stripUndefined({
        versionNumber: nextVersion,
        fileName: safeName,
        mimeType: params.file.type,
        fileSize: params.file.size,
        storageType,
        storagePath: storageType === 'firebase_storage' ? storagePath : '',
        vaultDataUrl: storageType === 'private_vault' ? vaultDataUrl : '',
        uploadedByUid: params.actor.uid,
        uploadedByName: params.actor.displayName,
        customerUid: params.application.customerUid || '',
        note: params.note?.trim() || `Version ${nextVersion} uploaded`,
        createdAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: params.actor.uid,
      actorEmail: params.actor.email,
      actorRole: params.actor.role,
      action: 'UPLOAD_DOCUMENT',
      entityType: 'documents',
      entityId: documentId,
      summary: `Uploaded v${nextVersion} of ${params.category} (${safeName}) for ${params.application.applicationId}`,
    });

    return documentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

export async function updateDocumentReviewStatus(
  documentId: string,
  updates: {
    status: DocumentStatus;
    internalComments?: string;
    customerFeedback?: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `documents/${documentId}`;
  try {
    await updateDoc(
      doc(db, 'documents', documentId),
      stripUndefined({
        status: updates.status,
        internalComments: updates.internalComments ?? '',
        customerFeedback: updates.customerFeedback ?? '',
        verifiedByUid: updates.status === 'Verified' ? actor.uid : '',
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'REVIEW_DOCUMENT',
      entityType: 'documents',
      entityId: documentId,
      summary: `Marked document ${documentId} as ${updates.status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function fetchDocumentVersions(
  documentId: string
): Promise<DocumentVersionRecord[]> {
  const path = `documents/${documentId}/versions`;
  try {
    const snap = await getDocs(
      query(collection(db, 'documents', documentId, 'versions'), orderBy('versionNumber', 'desc'))
    );
    return snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<DocumentVersionRecord, 'id'>),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

/**
 * Resolves a private authenticated preview/download object URL (never a public URL).
 */
export async function resolvePrivateVersionUrl(
  docItem: DocumentRecordItem,
  version?: DocumentVersionRecord
): Promise<{ objectUrl: string; fileName: string; mimeType: string; isObjectUrl: boolean }> {
  const targetVersion =
    version ||
    (await (async () => {
      const snap = await getDoc(
        doc(db, 'documents', docItem.documentId, 'versions', `v${docItem.currentVersion}`)
      );
      if (!snap.exists()) return null;
      return { id: snap.id, ...(snap.data() as Omit<DocumentVersionRecord, 'id'>) };
    })());

  if (!targetVersion) {
    throw new Error('Document version payload not found.');
  }

  if (targetVersion.storageType === 'private_vault' && targetVersion.vaultDataUrl) {
    return {
      objectUrl: targetVersion.vaultDataUrl,
      fileName: targetVersion.fileName,
      mimeType: targetVersion.mimeType,
      isObjectUrl: false,
    };
  }

  if (targetVersion.storageType === 'firebase_storage' && targetVersion.storagePath) {
    const blob = await getBlob(ref(storage, targetVersion.storagePath));
    const objectUrl = URL.createObjectURL(blob);
    return {
      objectUrl,
      fileName: targetVersion.fileName,
      mimeType: targetVersion.mimeType || blob.type,
      isObjectUrl: true,
    };
  }

  throw new Error('Private document binary is unavailable.');
}

// ---------------------------------------------------------------------------
// 5. Internal Tasks
// ---------------------------------------------------------------------------
export function subscribeTasks(
  onData: (items: TaskRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return subscribeQuery<TaskRecord>(
    'tasks',
    [orderBy('createdAt', 'desc'), limit(300)],
    onData,
    onError
  );
}

export async function createTask(
  input: {
    title: string;
    applicationId?: string;
    customerId?: string;
    assignedToUid?: string;
    assignedToName: string;
    priority: TaskPriority;
    dueDate: string;
    description?: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const taskId = generateEntityId('TASK');
  const path = `tasks/${taskId}`;
  try {
    await setDoc(
      doc(db, 'tasks', taskId),
      stripUndefined({
        title: input.title.trim(),
        applicationId: input.applicationId?.trim() || '',
        customerId: input.customerId?.trim() || '',
        assignedToUid: input.assignedToUid?.trim() || '',
        assignedToName: input.assignedToName.trim(),
        priority: input.priority,
        dueDate: input.dueDate,
        description: input.description?.trim() || '',
        status: 'Pending',
        completionNotes: '',
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_TASK',
      entityType: 'tasks',
      entityId: taskId,
      summary: `Assigned task "${input.title.trim()}" to ${input.assignedToName.trim()}`,
    });
    return taskId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateTask(
  taskId: string,
  updates: Partial<{
    status: TaskStatus;
    completionNotes: string;
    priority: TaskPriority;
    dueDate: string;
    description: string;
    assignedToName: string;
    assignedToUid: string;
  }>,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await updateDoc(
      doc(db, 'tasks', taskId),
      stripUndefined({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_TASK',
      entityType: 'tasks',
      entityId: taskId,
      summary: `Updated task ${taskId}${updates.status ? ` -> ${updates.status}` : ''}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteTask(
  taskId: string,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `tasks/${taskId}`;
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_TASK',
      entityType: 'tasks',
      entityId: taskId,
      summary: `Deleted task ${taskId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 6. Finance: Invoices & Payments (Internal Service Charges Only)
// ---------------------------------------------------------------------------
export function subscribeInvoices(
  onData: (items: InvoiceRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(100)]
    : [orderBy('createdAt', 'desc'), limit(500)];
  return subscribeQuery<InvoiceRecord>('invoices', constraints, onData, onError);
}

export function subscribePayments(
  onData: (items: PaymentRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(100)]
    : [orderBy('createdAt', 'desc'), limit(500)];
  return subscribeQuery<PaymentRecord>('payments', constraints, onData, onError);
}

export async function createInvoice(
  input: {
    customer: CustomerRecord;
    applicationId?: string;
    serviceDescription: string;
    professionalServiceFee: number;
    gstAmount: number;
    estimatedGovFeeNote?: number;
    dueDate: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const invoiceNumber = generateEntityId('INV');
  const totalAmount = Number(input.professionalServiceFee) + Number(input.gstAmount);
  const path = `invoices/${invoiceNumber}`;
  try {
    await setDoc(
      doc(db, 'invoices', invoiceNumber),
      stripUndefined({
        invoiceNumber,
        customerId: input.customer.customerId,
        customerUid: input.customer.customerUid || '',
        applicationId: input.applicationId?.trim() || '',
        companyName: input.customer.companyName,
        serviceDescription: input.serviceDescription.trim(),
        professionalServiceFee: Number(input.professionalServiceFee),
        gstAmount: Number(input.gstAmount),
        estimatedGovFeeNote: Number(input.estimatedGovFeeNote || 0),
        totalAmount,
        paidAmount: 0,
        refundedAmount: 0,
        status: 'Pending',
        dueDate: input.dueDate,
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_INVOICE',
      entityType: 'invoices',
      entityId: invoiceNumber,
      summary: `Created service invoice ${invoiceNumber} for ${input.customer.companyName} (INR ${totalAmount})`,
    });
    return invoiceNumber;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function recordPaymentOrRefund(
  input: {
    invoice: InvoiceRecord;
    entryType: PaymentEntryType;
    amount: number;
    paymentMode: PaymentMode;
    referenceNo?: string;
    paymentDate: string;
    notes?: string;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const paymentId = generateEntityId(input.entryType === 'Refund' ? 'REF' : 'PAY');
  const payPath = `payments/${paymentId}`;
  const amt = Number(input.amount);
  const newPaid =
    input.entryType === 'Payment'
      ? input.invoice.paidAmount + amt
      : input.invoice.paidAmount;
  const newRefunded =
    input.entryType === 'Refund'
      ? input.invoice.refundedAmount + amt
      : input.invoice.refundedAmount;

  let nextStatus: InvoiceStatus = 'Pending';
  if (newRefunded > 0 && newRefunded >= newPaid) {
    nextStatus = 'Refunded';
  } else if (newPaid >= input.invoice.totalAmount && input.invoice.totalAmount > 0) {
    nextStatus = 'Paid';
  } else if (newPaid > 0) {
    nextStatus = 'Partially Paid';
  }

  try {
    await setDoc(
      doc(db, 'payments', paymentId),
      stripUndefined({
        invoiceId: input.invoice.id,
        invoiceNumber: input.invoice.invoiceNumber,
        customerId: input.invoice.customerId,
        customerUid: input.invoice.customerUid || '',
        companyName: input.invoice.companyName,
        entryType: input.entryType,
        amount: amt,
        paymentMode: input.paymentMode,
        referenceNo: input.referenceNo?.trim() || '',
        paymentDate: input.paymentDate,
        notes: input.notes?.trim() || '',
        recordedBy: actor.uid,
        createdAt: serverTimestamp(),
      })
    );

    await updateDoc(doc(db, 'invoices', input.invoice.id), {
      paidAmount: newPaid,
      refundedAmount: newRefunded,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: input.entryType === 'Refund' ? 'RECORD_REFUND' : 'RECORD_PAYMENT',
      entityType: 'payments',
      entityId: paymentId,
      summary: `Recorded ${input.entryType} of INR ${amt} against ${input.invoice.invoiceNumber} (${nextStatus})`,
    });
    return paymentId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, payPath);
  }
}

// ---------------------------------------------------------------------------
// 7. Notifications, Compliance Reminders & Customer Support Requests
// ---------------------------------------------------------------------------
export function subscribeNotifications(
  onData: (items: NotificationRecord[]) => void,
  onError?: (err: Error) => void,
  recipientUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = recipientUidFilter
    ? [where('recipientUid', '==', recipientUidFilter), limit(100)]
    : [orderBy('createdAt', 'desc'), limit(200)];
  return subscribeQuery<NotificationRecord>('notifications', constraints, onData, onError);
}

export async function createNotification(
  input: {
    recipientUid?: string;
    customerId?: string;
    applicationId?: string;
    kind: NotificationKind;
    title: string;
    message: string;
  },
  actor: { uid: string; email?: string; displayName: string; role: string }
): Promise<string> {
  const notificationId = generateEntityId('NTF');
  const path = `notifications/${notificationId}`;
  try {
    await setDoc(
      doc(db, 'notifications', notificationId),
      stripUndefined({
        recipientUid: input.recipientUid || '',
        customerId: input.customerId || '',
        applicationId: input.applicationId || '',
        kind: input.kind,
        title: input.title.trim(),
        message: input.message.trim(),
        read: false,
        status: 'Open',
        createdByUid: actor.uid,
        createdByName: actor.displayName,
        createdAt: serverTimestamp(),
      })
    );
    return notificationId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function markNotificationRead(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { read: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function resolveNotification(notificationId: string): Promise<void> {
  const path = `notifications/${notificationId}`;
  try {
    await updateDoc(doc(db, 'notifications', notificationId), {
      status: 'Resolved',
      read: true,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 8. Audit Logs Subscription
// ---------------------------------------------------------------------------
export function subscribeAuditLogs(
  onData: (items: AuditLogRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return subscribeQuery<AuditLogRecord>(
    'auditLogs',
    [orderBy('createdAt', 'desc'), limit(200)],
    onData,
    onError
  );
}
