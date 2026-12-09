import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  QueryConstraint,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
} from 'firebase/firestore';
import { getBlob, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from '../firebase';
import {
  AnnualReturnRecord,
  AnnualReturnStatus,
  ComplianceCategory,
  ComplianceEventRecord,
  ComplianceEventStatus,
  DocumentReviewFinding,
  DocumentReviewKeyField,
  DocumentReviewOverallStatus,
  DocumentReviewRecord,
  FeeCalculatorRecord,
  QuotationStatus,
  RegulatoryCategory,
  RegulatoryDocStatus,
  RegulatoryLibraryRecord,
  RegulatoryReferenceFileRecord,
  ServiceFeeSettingRecord,
  ServiceFeeType,
  ServiceQuotationRecord,
} from '../types/phase4';
import { TaskPriority } from '../types/phase3';
import { createNotification, generateEntityId, recordAuditLog } from './firestoreService';
import { CPCB_SEP_2026_REFERENCE_ENTRY, SwmFeeCalculationResult } from '../utils/swmFeeCalculator';

function stripUndefined<T extends Record<string, unknown>>(obj: T): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v !== undefined) {
      out[k] = v;
    }
  }
  return out;
}

function subscribeCollection<T>(
  collectionName: string,
  constraints: QueryConstraint[],
  onData: (items: T[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, collectionName), ...constraints);
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Record<string, unknown>),
        })) as T[]
      );
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, collectionName);
    }
  );
}

// ---------------------------------------------------------------------------
// 1. Compliance Calendar Events
// ---------------------------------------------------------------------------
export function subscribeComplianceEvents(
  onData: (items: ComplianceEventRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(150)]
    : [orderBy('dueDate', 'asc'), limit(500)];
  return subscribeCollection<ComplianceEventRecord>('complianceEvents', constraints, onData, onError);
}

export async function createComplianceEvent(
  input: {
    title: string;
    category: ComplianceCategory;
    priority: TaskPriority;
    dueDate: string;
    financialYear: string;
    customerId: string;
    customerUid?: string;
    companyName: string;
    applicationId?: string;
    assignedStaffUid?: string;
    assignedStaffName?: string;
    notificationSourceRef?: string;
    notes?: string;
  },
  actor: { uid: string; email?: string; displayName: string; role: string }
): Promise<string> {
  const eventId = generateEntityId('CMP');
  const path = `complianceEvents/${eventId}`;
  try {
    await setDoc(
      doc(db, 'complianceEvents', eventId),
      stripUndefined({
        eventId,
        title: input.title.trim(),
        category: input.category,
        priority: input.priority,
        dueDate: input.dueDate,
        financialYear: input.financialYear,
        customerId: input.customerId,
        customerUid: input.customerUid || '',
        companyName: input.companyName,
        applicationId: input.applicationId || '',
        assignedStaffUid: input.assignedStaffUid || '',
        assignedStaffName: input.assignedStaffName || '',
        status: 'Upcoming' as ComplianceEventStatus,
        notificationSourceRef: input.notificationSourceRef?.trim() || '',
        notes: input.notes?.trim() || '',
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    if (input.customerUid) {
      await createNotification(
        {
          recipientUid: input.customerUid,
          customerId: input.customerId,
          applicationId: input.applicationId || '',
          kind: 'Deadline Alert',
          title: `Compliance Deadline Scheduled: ${input.title.trim()}`,
          message: `${input.category} deadline set for ${input.dueDate} (${input.priority} priority). Configured per verified official notification.`,
        },
        actor
      );
    }

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_COMPLIANCE_EVENT',
      entityType: 'complianceEvents',
      entityId: eventId,
      summary: `Scheduled ${input.category} deadline "${input.title.trim()}" for ${input.companyName} (Due ${input.dueDate})`,
    });

    return eventId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateComplianceEvent(
  eventId: string,
  updates: Partial<{
    title: string;
    category: ComplianceCategory;
    priority: TaskPriority;
    dueDate: string;
    financialYear: string;
    applicationId: string;
    assignedStaffUid: string;
    assignedStaffName: string;
    status: ComplianceEventStatus;
    notificationSourceRef: string;
    notes: string;
  }>,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `complianceEvents/${eventId}`;
  try {
    await updateDoc(
      doc(db, 'complianceEvents', eventId),
      stripUndefined({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_COMPLIANCE_EVENT',
      entityType: 'complianceEvents',
      entityId: eventId,
      summary: `Updated compliance deadline ${eventId}${updates.status ? ` -> ${updates.status}` : ''}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteComplianceEvent(
  eventId: string,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `complianceEvents/${eventId}`;
  try {
    await deleteDoc(doc(db, 'complianceEvents', eventId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_COMPLIANCE_EVENT',
      entityType: 'complianceEvents',
      entityId: eventId,
      summary: `Deleted compliance deadline ${eventId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// 2. Annual Return Management
// ---------------------------------------------------------------------------
export function subscribeAnnualReturns(
  onData: (items: AnnualReturnRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(100)]
    : [orderBy('updatedAt', 'desc'), limit(400)];
  return subscribeCollection<AnnualReturnRecord>('annualReturns', constraints, onData, onError);
}

export async function createAnnualReturn(
  input: {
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
    internalReviewNotes?: string;
    customerReviewNotes?: string;
    assignedExecutiveName?: string;
  },
  actor: { uid: string; email?: string; displayName: string; role: string }
): Promise<string> {
  const returnId = generateEntityId('AR');
  const path = `annualReturns/${returnId}`;
  try {
    await setDoc(
      doc(db, 'annualReturns', returnId),
      stripUndefined({
        returnId,
        customerId: input.customerId,
        customerUid: input.customerUid || '',
        companyName: input.companyName,
        applicationId: input.applicationId || '',
        financialYear: input.financialYear,
        entityCategory: input.entityCategory,
        wasteGeneratedMT: Number(input.wasteGeneratedMT || 0),
        wasteProcessedMT: Number(input.wasteProcessedMT || 0),
        wasteRecycledMT: Number(input.wasteRecycledMT || 0),
        wasteDisposedMT: Number(input.wasteDisposedMT || 0),
        otherWasteDetails: input.otherWasteDetails?.trim() || '',
        supportingDocIds: input.supportingDocIds || [],
        status: 'Draft In Progress' as AnnualReturnStatus,
        isDraft: true,
        officialEvidenceRef: '',
        officialSubmissionDate: '',
        internalReviewNotes: input.internalReviewNotes?.trim() || '',
        customerReviewNotes: input.customerReviewNotes?.trim() || '',
        assignedExecutiveName: input.assignedExecutiveName || actor.displayName,
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_ANNUAL_RETURN',
      entityType: 'annualReturns',
      entityId: returnId,
      summary: `Created Annual Return ${returnId} (${input.financialYear}) for ${input.companyName}`,
    });

    return returnId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateAnnualReturn(
  returnId: string,
  updates: Partial<{
    financialYear: string;
    entityCategory: string;
    wasteGeneratedMT: number;
    wasteProcessedMT: number;
    wasteRecycledMT: number;
    wasteDisposedMT: number;
    otherWasteDetails: string;
    supportingDocIds: string[];
    status: AnnualReturnStatus;
    isDraft: boolean;
    officialEvidenceRef: string;
    officialSubmissionDate: string;
    internalReviewNotes: string;
    customerReviewNotes: string;
    assignedExecutiveName: string;
  }>,
  actor: { uid: string; email?: string; displayName: string; role: string },
  notifyCustomerUid?: string,
  customerId?: string
): Promise<void> {
  if (
    updates.status === 'Officially Submitted' &&
    (!updates.officialEvidenceRef || updates.officialEvidenceRef.trim().length < 3)
  ) {
    throw new Error(
      'Verified official portal filing reference / acknowledgement number is mandatory before marking an Annual Return as Officially Submitted.'
    );
  }

  const nextIsDraft =
    updates.status === 'Officially Submitted'
      ? false
      : updates.status !== undefined
        ? true
        : updates.isDraft;

  const path = `annualReturns/${returnId}`;
  try {
    await updateDoc(
      doc(db, 'annualReturns', returnId),
      stripUndefined({
        ...updates,
        isDraft: nextIsDraft,
        updatedAt: serverTimestamp(),
      })
    );

    if (
      notifyCustomerUid &&
      updates.status &&
      (updates.status === 'Draft Ready for Customer Review' ||
        updates.status === 'Correction Required' ||
        updates.status === 'Officially Submitted')
    ) {
      await createNotification(
        {
          recipientUid: notifyCustomerUid,
          customerId: customerId || '',
          kind: 'Annual Return Update',
          title: `Annual Return ${returnId}: ${updates.status}`,
          message:
            updates.status === 'Officially Submitted'
              ? `Your SWM Annual Return has been recorded as Officially Submitted (Ref: ${updates.officialEvidenceRef}).`
              : `Your SWM Annual Return status is now "${updates.status}". Review your draft summary in the Customer Portal.`,
        },
        actor
      );
    }

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_ANNUAL_RETURN',
      entityType: 'annualReturns',
      entityId: returnId,
      summary: `Updated Annual Return ${returnId}${updates.status ? ` -> ${updates.status}` : ''}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 3. AI Document Reviews
// ---------------------------------------------------------------------------
export function subscribeDocumentReviews(
  onData: (items: DocumentReviewRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [
        where('customerUid', '==', customerUidFilter),
        where('sharedWithCustomer', '==', true),
        limit(100),
      ]
    : [orderBy('createdAt', 'desc'), limit(250)];
  return subscribeCollection<DocumentReviewRecord>('documentReviews', constraints, onData, onError);
}

export async function saveDocumentReview(
  input: {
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
    reviewerNotes?: string;
  },
  actor: { uid: string; email?: string; displayName: string; role: string }
): Promise<string> {
  const reviewId = generateEntityId('AIRV');
  const path = `documentReviews/${reviewId}`;
  try {
    await setDoc(
      doc(db, 'documentReviews', reviewId),
      stripUndefined({
        reviewId,
        customerId: input.customerId || '',
        customerUid: input.customerUid || '',
        companyName: input.companyName || '',
        applicationId: input.applicationId || '',
        linkedDocumentId: input.linkedDocumentId || '',
        fileName: input.fileName.slice(0, 240),
        mimeType: input.mimeType,
        fileSize: input.fileSize,
        expectedCategory: input.expectedCategory || '',
        detectedDocumentType: input.detectedDocumentType.slice(0, 180),
        confidenceNote: input.confidenceNote.slice(0, 1000),
        extractedTextSummary: input.extractedTextSummary.slice(0, 6000),
        keyFields: input.keyFields.slice(0, 40),
        findings: input.findings.slice(0, 40),
        overallStatus: 'Preliminary AI Check Complete' as DocumentReviewOverallStatus,
        reviewerNotes: input.reviewerNotes?.trim() || '',
        sharedWithCustomer: false,
        checkedByUid: actor.uid,
        checkedByName: actor.displayName,
        reviewedByUid: '',
        reviewedByName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_AI_DOCUMENT_REVIEW',
      entityType: 'documentReviews',
      entityId: reviewId,
      summary: `Ran preliminary AI check on "${input.fileName}" (${input.detectedDocumentType}, ${input.findings.length} findings)`,
    });
    return reviewId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDocumentReviewDecisions(
  reviewId: string,
  updates: {
    findings: DocumentReviewFinding[];
    overallStatus: DocumentReviewOverallStatus;
    reviewerNotes?: string;
    sharedWithCustomer?: boolean;
  },
  actor: { uid: string; email?: string; displayName: string; role: string },
  notifyCustomer?: { customerUid?: string; customerId?: string; applicationId?: string; fileName: string }
): Promise<void> {
  const path = `documentReviews/${reviewId}`;
  try {
    await updateDoc(
      doc(db, 'documentReviews', reviewId),
      stripUndefined({
        findings: updates.findings.slice(0, 40),
        overallStatus: updates.overallStatus,
        reviewerNotes: updates.reviewerNotes?.trim() || '',
        sharedWithCustomer: Boolean(updates.sharedWithCustomer),
        reviewedByUid: actor.uid,
        reviewedByName: actor.displayName,
        updatedAt: serverTimestamp(),
      })
    );

    if (
      updates.overallStatus === 'Correction Required' &&
      notifyCustomer?.customerUid
    ) {
      await createNotification(
        {
          recipientUid: notifyCustomer.customerUid,
          customerId: notifyCustomer.customerId || '',
          applicationId: notifyCustomer.applicationId || '',
          kind: 'Document Request',
          title: `Document Correction Required: ${notifyCustomer.fileName}`,
          message:
            updates.reviewerNotes?.trim() ||
            'Our compliance team identified items requiring correction on your uploaded document. Please review and re-upload.',
        },
        actor
      );
    }

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_AI_DOCUMENT_REVIEW',
      entityType: 'documentReviews',
      entityId: reviewId,
      summary: `Reviewed AI document findings for ${reviewId} -> ${updates.overallStatus}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// 4. Regulatory Library & Staff-Only Reference Files
// ---------------------------------------------------------------------------
export function subscribeRegulatoryLibrary(
  onData: (items: RegulatoryLibraryRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return subscribeCollection<RegulatoryLibraryRecord>(
    'regulatoryLibrary',
    [orderBy('updatedAt', 'desc'), limit(250)],
    onData,
    onError
  );
}

export async function createRegulatoryDoc(
  input: {
    docId?: string;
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
  },
  actor: { uid: string; email?: string; role: string }
): Promise<string> {
  const docId = input.docId || generateEntityId('REG');
  const path = `regulatoryLibrary/${docId}`;
  try {
    await setDoc(
      doc(db, 'regulatoryLibrary', docId),
      stripUndefined({
        docId,
        title: input.title.trim(),
        category: input.category,
        issuingAuthority: input.issuingAuthority.trim(),
        publicationDate: input.publicationDate.trim(),
        verifiedEffectiveDate: input.verifiedEffectiveDate?.trim() || '',
        officialSourceUrl: input.officialSourceUrl?.trim() || '',
        lastReviewedDate: input.lastReviewedDate.trim(),
        status: input.status,
        verificationNotice: input.verificationNotice?.trim() || '',
        summary: input.summary?.trim() || '',
        hasStaffReferenceFile: false,
        referenceFileName: '',
        createdBy: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'CREATE_REGULATORY_DOC',
      entityType: 'regulatoryLibrary',
      entityId: docId,
      summary: `Added regulatory library entry "${input.title.trim()}" (${input.status})`,
    });
    return docId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function seedCpcbSep2026ReferenceDoc(actor: {
  uid: string;
  email?: string;
  role: string;
}): Promise<string> {
  return createRegulatoryDoc(
    {
      docId: CPCB_SEP_2026_REFERENCE_ENTRY.docId,
      title: CPCB_SEP_2026_REFERENCE_ENTRY.title,
      category: CPCB_SEP_2026_REFERENCE_ENTRY.category,
      issuingAuthority: CPCB_SEP_2026_REFERENCE_ENTRY.issuingAuthority,
      publicationDate: CPCB_SEP_2026_REFERENCE_ENTRY.publicationDate,
      verifiedEffectiveDate: CPCB_SEP_2026_REFERENCE_ENTRY.verifiedEffectiveDate,
      officialSourceUrl: CPCB_SEP_2026_REFERENCE_ENTRY.officialSourceUrl,
      lastReviewedDate: CPCB_SEP_2026_REFERENCE_ENTRY.lastReviewedDate,
      status: CPCB_SEP_2026_REFERENCE_ENTRY.status,
      verificationNotice: CPCB_SEP_2026_REFERENCE_ENTRY.verificationNotice,
      summary: CPCB_SEP_2026_REFERENCE_ENTRY.summary,
    },
    actor
  );
}

export async function updateRegulatoryDoc(
  docId: string,
  updates: Partial<{
    title: string;
    category: RegulatoryCategory;
    issuingAuthority: string;
    publicationDate: string;
    verifiedEffectiveDate: string;
    officialSourceUrl: string;
    lastReviewedDate: string;
    status: RegulatoryDocStatus;
    verificationNotice: string;
    summary: string;
    hasStaffReferenceFile: boolean;
    referenceFileName: string;
  }>,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `regulatoryLibrary/${docId}`;
  try {
    await updateDoc(
      doc(db, 'regulatoryLibrary', docId),
      stripUndefined({
        ...updates,
        updatedAt: serverTimestamp(),
      })
    );
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_REGULATORY_DOC',
      entityType: 'regulatoryLibrary',
      entityId: docId,
      summary: `Updated regulatory library entry ${docId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRegulatoryDoc(
  docId: string,
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const path = `regulatoryLibrary/${docId}`;
  try {
    await deleteDoc(doc(db, 'regulatoryLibrary', docId));
    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'DELETE_REGULATORY_DOC',
      entityType: 'regulatoryLibrary',
      entityId: docId,
      summary: `Deleted regulatory library entry ${docId}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(file);
  });
}

export async function uploadStaffRegulatoryReferenceFile(
  docId: string,
  file: File,
  actor: { uid: string; email?: string; displayName: string; role: string }
): Promise<void> {
  const allowed = new Set(['application/pdf', 'image/png', 'image/jpeg']);
  if (!allowed.has(file.type)) {
    throw new Error('Only PDF, PNG, or JPG reference files are permitted.');
  }
  if (file.size <= 0 || file.size > 10 * 1024 * 1024) {
    throw new Error('Reference file must be between 1 byte and 10 MB.');
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 180);
  const fileId = generateEntityId('REFF');
  const storagePath = `regulatory_staff_references/${docId}/${fileId}_${safeName}`;
  let storageType: 'firebase_storage' | 'private_vault' = 'firebase_storage';
  let vaultDataUrl = '';

  try {
    await uploadBytes(ref(storage, storagePath), file, { contentType: file.type });
  } catch {
    if (file.size > 650 * 1024) {
      throw new Error(
        'Cloud Storage bucket is not active yet. Upload a PDF/image under 650 KB for the Private Vault, or activate Firebase Storage.'
      );
    }
    storageType = 'private_vault';
    vaultDataUrl = await readAsDataUrl(file);
  }

  await setDoc(
    doc(db, 'regulatoryLibrary', docId, 'files', fileId),
    stripUndefined({
      fileName: safeName,
      mimeType: file.type,
      fileSize: file.size,
      storageType,
      storagePath: storageType === 'firebase_storage' ? storagePath : '',
      vaultDataUrl: storageType === 'private_vault' ? vaultDataUrl : '',
      uploadedByUid: actor.uid,
      uploadedByName: actor.displayName,
      createdAt: serverTimestamp(),
    })
  );

  await updateRegulatoryDoc(
    docId,
    { hasStaffReferenceFile: true, referenceFileName: safeName },
    actor
  );
}

export async function fetchStaffRegulatoryFiles(
  docId: string
): Promise<RegulatoryReferenceFileRecord[]> {
  const snap = await getDocs(
    query(collection(db, 'regulatoryLibrary', docId, 'files'), orderBy('createdAt', 'desc'))
  );
  return snap.docs.map((d) => ({
    id: d.id,
    ...(d.data() as Omit<RegulatoryReferenceFileRecord, 'id'>),
  }));
}

export async function resolveStaffRegulatoryFileUrl(
  fileRec: RegulatoryReferenceFileRecord
): Promise<{ url: string; isObjectUrl: boolean }> {
  if (fileRec.storageType === 'private_vault' && fileRec.vaultDataUrl) {
    return { url: fileRec.vaultDataUrl, isObjectUrl: false };
  }
  if (fileRec.storageType === 'firebase_storage' && fileRec.storagePath) {
    const blob = await getBlob(ref(storage, fileRec.storagePath));
    return { url: URL.createObjectURL(blob), isObjectUrl: true };
  }
  throw new Error('Staff reference file content unavailable.');
}

// ---------------------------------------------------------------------------
// 5. SWM Fee Calculator Records, Service Fee Settings & Quotations
// ---------------------------------------------------------------------------
export function subscribeFeeCalculatorRecords(
  onData: (items: FeeCalculatorRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(100)]
    : [orderBy('createdAt', 'desc'), limit(400)];
  return subscribeCollection<FeeCalculatorRecord>('feeCalculatorRecords', constraints, onData, onError);
}

export async function saveFeeCalculatorRecord(
  result: SwmFeeCalculationResult,
  actor: { uid: string; customerId?: string; companyName?: string }
): Promise<string> {
  const recordId = generateEntityId('FEE');
  const path = `feeCalculatorRecords/${recordId}`;
  try {
    await setDoc(
      doc(db, 'feeCalculatorRecords', recordId),
      stripUndefined({
        recordId,
        customerId: actor.customerId || '',
        customerUid: actor.uid,
        companyName: actor.companyName || '',
        entityGroup: result.entityGroup,
        entityCategoryLabel: result.entityCategoryLabel,
        inputValue: result.inputValue,
        inputUnit: result.inputUnit,
        slabLabel: result.slabLabel,
        manualVerificationRequired: result.manualVerificationRequired,
        registrationFeeInr: result.registrationFeeInr,
        annualProcessingFeeInr: result.annualProcessingFeeInr,
        totalPortalFeeInr: result.totalPortalFeeInr,
        amendmentFeePerTypeInr: result.amendmentFeePerTypeInr,
        guidelineSource: result.guidelineSource,
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
      })
    );
    return recordId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeServiceFeeSettings(
  onData: (items: ServiceFeeSettingRecord[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  return subscribeCollection<ServiceFeeSettingRecord>(
    'serviceFeeSettings',
    [limit(50)],
    onData,
    onError
  );
}

export function toServiceKey(serviceName: ServiceFeeType): string {
  return serviceName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export async function upsertServiceFeeSetting(
  input: {
    serviceName: ServiceFeeType;
    fixedServiceChargeInr: number | null;
    gstPercent: number | null;
    customQuotationRequired: boolean;
    serviceDescription: string;
    active: boolean;
  },
  actor: { uid: string; email?: string; role: string }
): Promise<void> {
  const serviceKey = toServiceKey(input.serviceName);
  const path = `serviceFeeSettings/${serviceKey}`;
  try {
    await setDoc(
      doc(db, 'serviceFeeSettings', serviceKey),
      stripUndefined({
        serviceKey,
        serviceName: input.serviceName,
        fixedServiceChargeInr: input.customQuotationRequired ? null : input.fixedServiceChargeInr,
        gstPercent: input.gstPercent,
        customQuotationRequired: input.customQuotationRequired,
        serviceDescription: input.serviceDescription.trim(),
        active: input.active,
        updatedBy: actor.uid,
        updatedAt: serverTimestamp(),
      })
    );

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_SERVICE_FEE_SETTING',
      entityType: 'serviceFeeSettings',
      entityId: serviceKey,
      summary: `Updated EPR Bazaar service fee setting for "${input.serviceName}"`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeServiceQuotations(
  onData: (items: ServiceQuotationRecord[]) => void,
  onError?: (err: Error) => void,
  customerUidFilter?: string
): Unsubscribe {
  const constraints: QueryConstraint[] = customerUidFilter
    ? [where('customerUid', '==', customerUidFilter), limit(100)]
    : [orderBy('updatedAt', 'desc'), limit(400)];
  return subscribeCollection<ServiceQuotationRecord>('serviceQuotations', constraints, onData, onError);
}

export async function createServiceQuotationRequest(
  input: {
    customerId?: string;
    customerUid: string;
    companyName: string;
    contactEmail?: string;
    contactPhone?: string;
    serviceName: string;
    calculatorSummary?: string;
    estimatedPortalFeeInr?: number;
    notes?: string;
  },
  actor: { uid: string; displayName: string; role: string }
): Promise<string> {
  const quotationNumber = generateEntityId('QTN');
  const path = `serviceQuotations/${quotationNumber}`;
  try {
    await setDoc(
      doc(db, 'serviceQuotations', quotationNumber),
      stripUndefined({
        quotationNumber,
        customerId: input.customerId || '',
        customerUid: input.customerUid,
        companyName: input.companyName.trim(),
        contactEmail: input.contactEmail?.trim() || '',
        contactPhone: input.contactPhone?.trim() || '',
        serviceName: input.serviceName,
        calculatorSummary: input.calculatorSummary?.trim() || '',
        estimatedPortalFeeInr: Number(input.estimatedPortalFeeInr || 0),
        eprServiceChargeInr: null,
        gstPercent: 0,
        gstAmountInr: 0,
        totalServiceQuotationInr: null,
        status: 'Requested' as QuotationStatus,
        notes: input.notes?.trim() || '',
        createdByUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      })
    );
    return quotationNumber;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateServiceQuotation(
  quotationId: string,
  updates: {
    eprServiceChargeInr: number | null;
    gstPercent?: number;
    status: QuotationStatus;
    notes?: string;
  },
  actor: { uid: string; email?: string; displayName: string; role: string },
  notifyCustomer?: { customerUid?: string; customerId?: string; quotationNumber: string }
): Promise<void> {
  const base = updates.eprServiceChargeInr;
  const gstPct = Number(updates.gstPercent || 0);
  const gstAmt = base !== null ? Math.round(base * (gstPct / 100) * 100) / 100 : 0;
  const total = base !== null ? Math.round((base + gstAmt) * 100) / 100 : null;
  const path = `serviceQuotations/${quotationId}`;

  try {
    await updateDoc(
      doc(db, 'serviceQuotations', quotationId),
      stripUndefined({
        eprServiceChargeInr: base,
        gstPercent: gstPct,
        gstAmountInr: gstAmt,
        totalServiceQuotationInr: total,
        status: updates.status,
        notes: updates.notes?.trim() || '',
        updatedAt: serverTimestamp(),
      })
    );

    if (notifyCustomer?.customerUid) {
      await createNotification(
        {
          recipientUid: notifyCustomer.customerUid,
          customerId: notifyCustomer.customerId || '',
          kind: 'Quotation Update',
          title: `Service Quotation ${notifyCustomer.quotationNumber}: ${updates.status}`,
          message:
            total !== null
              ? `Your EPR Bazaar professional service quotation has been updated to ₹${total.toLocaleString('en-IN')} (${updates.status}). Government CPCB portal fees remain separate.`
              : `Your service quotation status has been updated to ${updates.status}.`,
        },
        actor
      );
    }

    await recordAuditLog({
      actorUid: actor.uid,
      actorEmail: actor.email,
      actorRole: actor.role,
      action: 'UPDATE_SERVICE_QUOTATION',
      entityType: 'serviceQuotations',
      entityId: quotationId,
      summary: `Updated quotation ${quotationId} -> ${updates.status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
