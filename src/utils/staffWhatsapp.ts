import { buildWhatsAppUrl } from './whatsapp';
import {
  ApplicationRecord,
  CustomerRecord,
  InvoiceRecord,
  formatInr,
} from '../types/phase3';

/**
 * Normalizes an Indian mobile number to digits-only international format (91XXXXXXXXXX).
 */
export function normalizeWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) {
    return `91${digits}`;
  }
  return digits;
}

export function buildContactCustomerWhatsAppLink(
  customer: Pick<CustomerRecord, 'companyName' | 'contactPerson' | 'mobileNumber' | 'customerId'>,
  companyName = 'Nyanvi EcoClean Private Limited'
): string {
  const message = [
    `Hello ${customer.contactPerson},`,
    '',
    `Greetings from SWM EPR BAZAAR (${companyName}).`,
    `We are reaching out regarding your SWM compliance account (${customer.customerId} – ${customer.companyName}).`,
    '',
    'Please let us know a convenient time to connect regarding your registration assistance.',
    '',
    'Regards,',
    'SWM EPR BAZAAR Desk',
    'https://swm.eprbazaar.com',
  ].join('\n');

  return buildWhatsAppUrl(normalizeWhatsAppNumber(customer.mobileNumber), message);
}

export function buildDocumentReminderWhatsAppLink(
  customer: Pick<CustomerRecord, 'companyName' | 'contactPerson' | 'mobileNumber'>,
  application: Pick<ApplicationRecord, 'applicationId' | 'applicationCategory'>,
  pendingDocuments: string[]
): string {
  const docList =
    pendingDocuments.length > 0
      ? pendingDocuments.map((d, idx) => `${idx + 1}. ${d}`).join('\n')
      : 'Pending mandatory compliance documents (please check your Customer Dashboard).';

  const message = [
    `SWM DOCUMENT REMINDER – ${application.applicationId}`,
    '',
    `Dear ${customer.contactPerson} (${customer.companyName}),`,
    '',
    `To progress your ${application.applicationCategory} assistance case (${application.applicationId}), please upload the following document(s) on your SWM EPR BAZAAR Customer Dashboard:`,
    '',
    docList,
    '',
    'Note: SWM EPR BAZAAR (Nyanvi EcoClean Private Limited) provides independent documentation assistance.',
    'Portal: https://swm.eprbazaar.com/customer/dashboard',
  ].join('\n');

  return buildWhatsAppUrl(normalizeWhatsAppNumber(customer.mobileNumber), message);
}

export function buildStatusUpdateWhatsAppLink(
  customer: Pick<CustomerRecord, 'companyName' | 'contactPerson' | 'mobileNumber'>,
  application: Pick<
    ApplicationRecord,
    'applicationId' | 'applicationCategory' | 'status' | 'statusTrack' | 'officialEvidenceRef'
  >
): string {
  const lines = [
    `SWM APPLICATION STATUS UPDATE – ${application.applicationId}`,
    '',
    `Dear ${customer.contactPerson} (${customer.companyName}),`,
    '',
    `Category: ${application.applicationCategory}`,
    `Track: ${application.statusTrack}`,
    `Current Status: ${application.status}`,
  ];

  if (application.officialEvidenceRef) {
    lines.push(`Official Reference / Acknowledgement: ${application.officialEvidenceRef}`);
  }

  lines.push(
    '',
    'You can view complete details anytime in your Customer Dashboard:',
    'https://swm.eprbazaar.com/customer/dashboard',
    '',
    'Regards,',
    'SWM EPR BAZAAR – Nyanvi EcoClean Private Limited'
  );

  return buildWhatsAppUrl(normalizeWhatsAppNumber(customer.mobileNumber), lines.join('\n'));
}

export function buildPaymentReminderWhatsAppLink(
  customer: Pick<CustomerRecord, 'companyName' | 'contactPerson' | 'mobileNumber'>,
  invoice: Pick<
    InvoiceRecord,
    'invoiceNumber' | 'serviceDescription' | 'totalAmount' | 'paidAmount' | 'dueDate'
  >
): string {
  const balance = Math.max(0, invoice.totalAmount - invoice.paidAmount);
  const message = [
    `PROFESSIONAL SERVICE FEE REMINDER – ${invoice.invoiceNumber}`,
    '',
    `Dear ${customer.contactPerson} (${customer.companyName}),`,
    '',
    `This is a gentle reminder for EPR Bazaar professional service invoice ${invoice.invoiceNumber}:`,
    `Service: ${invoice.serviceDescription}`,
    `Invoice Total: ${formatInr(invoice.totalAmount)}`,
    `Balance Due: ${formatInr(balance)}`,
    `Due Date: ${invoice.dueDate}`,
    '',
    'Disclaimer: This invoice covers private professional compliance assistance charges by Nyanvi EcoClean Private Limited and is separate from any statutory government fees.',
  ].join('\n');

  return buildWhatsAppUrl(normalizeWhatsAppNumber(customer.mobileNumber), message);
}
