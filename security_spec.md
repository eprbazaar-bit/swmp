# SWM EPR BAZAAR – Phase 3 Security Specification

## 1. Core Data Invariants
1. **Default-Deny Everywhere**: All unauthenticated requests to any collection are denied. Public WhatsApp lead forms never write to Firestore.
2. **Strict Role-Based Access Control (RBAC)**:
   - Bootstrapped Super Admin (`ajaykumartiwari609@gmail.com` with `email_verified == true`) and active staff records in `users/{uid}` with staff roles (`SUPER_ADMIN`, `ADMIN`, `COMPLIANCE_MANAGER`, `DOCUMENTATION_EXECUTIVE`, `CUSTOMER_SUPPORT`, `FINANCE_MANAGER`) have scoped access.
   - `CUSTOMER` accounts can ONLY read/list documents where `resource.data.customerUid == request.auth.uid` (or `recipientUid == request.auth.uid` for notifications).
   - No self-assigned admin role escalation is permitted on `/users/{userId}` create or update.
3. **Official Authority Status Protection (Statuses 9–12)**:
   - Setting an application status to `Submitted to Government Authority`, `Under Official Authority Review`, `Officially Approved`, or `Officially Rejected` requires an authorized staff role (`SUPER_ADMIN`, `ADMIN`, or `COMPLIANCE_MANAGER`) AND a non-empty `officialEvidenceRef` string.
4. **Private Document Isolation**:
   - Customer documents in `documents/{docId}` and `documents/{docId}/versions/{versionId}` are strictly restricted to active staff or the owning customer (`customerUid == request.auth.uid`).
   - Customers may only upload into their own existing document record (`status` transitions to `Uploaded`) and can NEVER mark documents `Verified` or edit `internalComments`.
5. **Immutable Audit Trail**:
   - `auditLogs` is append-only (`allow update, delete: if false;`), readable only by `SUPER_ADMIN` and `ADMIN`.
6. **Temporal & Structural Integrity**:
   - Every string enforces `.size()` upper bounds, document IDs enforce `isValidId()`, `createdAt` is immutable on update, and `request.time` is enforced on server timestamps.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Customer Read**: `GET /customers/cust_1` with `auth == null`.
2. **Self-Assigned SUPER_ADMIN Escalation**: `CREATE /users/{uid}` with `role: "SUPER_ADMIN"` by non-bootstrap user.
3. **Role Tampering on Profile Update**: `UPDATE /users/{uid}` changing `role` from `"CUSTOMER"` to `"ADMIN"`.
4. **Shadow Ghost Field Injection**: `CREATE /customers/cust_2` with extra field `isApprovedByGov: true`.
5. **Cross-Tenant Customer Read**: Customer A (`uid_A`) attempting `GET /applications/app_B` where `customerUid == "uid_B"`.
6. **Unfiltered Collection Scraping**: Customer A attempting `LIST /customers` without `customerUid == uid_A`.
7. **Official Status Without Evidence**: Staff updating `/applications/app_1` to `status: "Officially Approved"` with empty `officialEvidenceRef: ""`.
8. **Customer Marking Own Document Verified**: Customer A updating `/documents/doc_1` with `status: "Verified"`.
9. **Unauthorized Invoice Creation**: `CUSTOMER_SUPPORT` or `CUSTOMER` creating `/invoices/inv_1` (only `SUPER_ADMIN`, `ADMIN`, `FINANCE_MANAGER` allowed).
10. **Audit Log Tampering / Deletion**: Any user attempting `UPDATE` or `DELETE` on `/auditLogs/log_1`.
11. **Oversized Document ID Poisoning**: `CREATE /tasks/{200-char-invalid-id}` with special characters.
12. **Spoofed Email Unverified Bootstrap**: User with matching admin email but `email_verified: false` attempting admin write.
