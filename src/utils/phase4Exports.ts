import { jsPDF } from 'jspdf';
import {
  AnnualReturnRecord,
  DocumentReviewRecord,
  ServiceFeeSettingRecord,
} from '../types/phase4';
import {
  CPCB_FEE_CALCULATOR_DISCLAIMER,
  SwmFeeCalculationResult,
} from './swmFeeCalculator';
import { SITE_CONFIG } from '../config/siteConfig';

function formatRs(val: number): string {
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: Number.isInteger(val) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(val || 0);
  return `INR ${formatted}`;
}

export function exportFeeEstimatePdf(params: {
  result: SwmFeeCalculationResult;
  eprServiceSetting?: ServiceFeeSettingRecord | null;
  applicantName?: string;
}) {
  const { result, eprServiceSetting, applicantName } = params;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const usableWidth = pageWidth - margin * 2;

  // Header
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 82, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('SWM EPR BAZAAR — Nyanvi EcoClean Private Limited', margin, 32);
  doc.setFontSize(11);
  doc.setTextColor(167, 243, 208);
  doc.text('SWM Registration & Annual Processing Fee Estimate (Indicative)', margin, 52);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Generated: ${new Date().toLocaleString('en-IN')}  |  Source: ${result.guidelineSource}`,
    margin,
    68
  );

  let y = 104;

  if (applicantName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(11, 31, 58);
    doc.text(`Prepared For: ${applicantName}`, margin, y);
    y += 20;
  }

  // Section 1: CPCB Government Portal Fees
  doc.setFillColor(240, 253, 244);
  doc.rect(margin, y, usableWidth, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(6, 95, 70);
  doc.text('1. Estimated CPCB Centralized Online Portal Fees (Payable Directly to CPCB)', margin + 8, y + 16);
  y += 34;

  const rows: Array<[string, string]> = [
    ['Selected Entity Category', result.entityCategoryLabel],
    ['Entered Capacity / Waste Generation', `${result.inputValue} ${result.inputUnit}`],
    ['Applicable CPCB Slab', result.slabLabel],
    [
      'CPCB Portal Registration Fee',
      result.manualVerificationRequired
        ? 'Manual verification required'
        : formatRs(result.registrationFeeInr),
    ],
    [
      'Annual Processing Fee (25% of Registration Fee)',
      result.manualVerificationRequired
        ? 'Manual verification required'
        : formatRs(result.annualProcessingFeeInr),
    ],
    [
      'Estimated Portal Total (Registration + Annual Processing)',
      result.manualVerificationRequired
        ? 'Manual verification required'
        : formatRs(result.totalPortalFeeInr),
    ],
    [
      'Amendment Fee (CPCB Guidelines)',
      `${formatRs(result.amendmentFeePerTypeInr)} per amendment type`,
    ],
    ['Guideline Source & Date', result.guidelineSource],
    ['Official CPCB Registration Portal', SITE_CONFIG.officialRegistrationUrl],
  ];

  doc.setFontSize(9.5);
  rows.forEach(([label, val], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 12, usableWidth, 22, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(51, 65, 85);
    doc.text(label, margin + 8, y + 3);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(11, 31, 58);
    const wrapped = doc.splitTextToSize(val, usableWidth * 0.48);
    doc.text(wrapped[0] || val, margin + usableWidth * 0.5, y + 3);
    y += 22;
  });

  y += 14;

  // Section 2: Separate EPR Bazaar Professional Service Charges
  doc.setFillColor(239, 246, 255);
  doc.rect(margin, y, usableWidth, 24, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(11, 31, 58);
  doc.text(
    '2. EPR Bazaar Professional Assistance Charges (Separate Private Service Fee)',
    margin + 8,
    y + 16
  );
  y += 34;

  const hasConfiguredPrice =
    eprServiceSetting &&
    eprServiceSetting.active &&
    !eprServiceSetting.customQuotationRequired &&
    typeof eprServiceSetting.fixedServiceChargeInr === 'number' &&
    eprServiceSetting.fixedServiceChargeInr > 0;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(`Service Category: ${result.mappedServiceType}`, margin + 8, y);
  y += 18;

  if (hasConfiguredPrice && eprServiceSetting) {
    const base = eprServiceSetting.fixedServiceChargeInr || 0;
    const gstPct = eprServiceSetting.gstPercent || 0;
    const gstAmt = Math.round(base * (gstPct / 100) * 100) / 100;
    doc.text(`EPR Bazaar Professional Service Charge: ${formatRs(base)}`, margin + 8, y);
    y += 16;
    if (gstPct > 0) {
      doc.text(`Applicable GST (${gstPct}%): ${formatRs(gstAmt)}`, margin + 8, y);
      y += 16;
      doc.setFont('helvetica', 'bold');
      doc.text(`Total EPR Bazaar Service Fee (Separate from CPCB Fee): ${formatRs(base + gstAmt)}`, margin + 8, y);
      doc.setFont('helvetica', 'normal');
      y += 18;
    }
    if (eprServiceSetting.serviceDescription) {
      const descLines = doc.splitTextToSize(
        `Scope: ${eprServiceSetting.serviceDescription}`,
        usableWidth - 16
      );
      doc.text(descLines, margin + 8, y);
      y += descLines.length * 13 + 8;
    }
  } else {
    doc.setFont('helvetica', 'bold');
    doc.text('EPR Bazaar Professional Service Fee: Contact for quotation', margin + 8, y);
    doc.setFont('helvetica', 'normal');
    y += 16;
    doc.text(
      'Private professional assistance charges are quoted separately by Nyanvi EcoClean Private Limited and are never merged with CPCB government portal fees.',
      margin + 8,
      y,
      { maxWidth: usableWidth - 16 }
    );
    y += 32;
  }

  // Section 3: Mandatory Disclaimer Box
  y += 10;
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(245, 158, 11);
  const disclaimerLines = doc.splitTextToSize(CPCB_FEE_CALCULATOR_DISCLAIMER, usableWidth - 20);
  const boxHeight = disclaimerLines.length * 13 + 30;
  doc.rect(margin, y, usableWidth, boxHeight, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(146, 64, 14);
  doc.text('Mandatory Independent Platform & Government Fee Disclaimer', margin + 10, y + 16);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 53, 15);
  doc.text(disclaimerLines, margin + 10, y + 30);

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `SWM.EPRBAZAAR.COM  |  ${SITE_CONFIG.companyName}  |  WhatsApp Assistance: ${SITE_CONFIG.contact.phoneDisplay}`,
    margin,
    pageHeight - 24
  );

  doc.save(`swm-fee-estimate-${result.entityGroup.toLowerCase()}.pdf`);
}

export function exportAnnualReturnDraftPdf(record: AnnualReturnRecord) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const usableWidth = pageWidth - margin * 2;
  const isOfficial =
    record.status === 'Officially Submitted' &&
    Boolean(record.officialEvidenceRef?.trim()) &&
    !record.isDraft;

  // Header
  doc.setFillColor(11, 31, 58);
  doc.rect(0, 0, pageWidth, 84, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('SWM EPR BAZAAR — Nyanvi EcoClean Private Limited', margin, 30);
  doc.setFontSize(11);
  doc.setTextColor(167, 243, 208);
  doc.text(
    isOfficial
      ? `SWM Annual Return Summary (${record.financialYear}) — Official Reference Recorded`
      : `DRAFT SWM Annual Return Summary (${record.financialYear}) — For Customer Review`,
    margin,
    50
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(
    `Record ID: ${record.returnId}  |  Status: ${record.status}  |  Generated: ${new Date().toLocaleString('en-IN')}`,
    margin,
    68
  );

  let y = 104;

  // Prominent Draft vs Official Banner
  if (!isOfficial) {
    doc.setFillColor(254, 243, 199);
    doc.setDrawColor(217, 119, 6);
    doc.rect(margin, y, usableWidth, 38, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(146, 64, 14);
    doc.text('DRAFT WORKING SUMMARY — NOT AN OFFICIAL GOVERNMENT SUBMISSION', margin + 10, y + 16);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      'Prepared by Nyanvi EcoClean Private Limited for internal & customer verification prior to official portal filing.',
      margin + 10,
      y + 30
    );
    y += 52;
  } else {
    doc.setFillColor(209, 250, 229);
    doc.setDrawColor(5, 150, 105);
    doc.rect(margin, y, usableWidth, 38, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(6, 95, 70);
    doc.text(
      `OFFICIAL SUBMISSION REFERENCE LOGGED: ${record.officialEvidenceRef}`,
      margin + 10,
      y + 16
    );
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(
      `Submission Date: ${record.officialSubmissionDate || 'Recorded'}  |  Verify final receipt directly on the official CPCB portal.`,
      margin + 10,
      y + 30
    );
    y += 52;
  }

  // Entity Details
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(11, 31, 58);
  doc.text('1. Entity & Return Details', margin, y);
  y += 18;

  const entityRows: Array<[string, string]> = [
    ['Company / Entity Name', record.companyName],
    ['Customer ID', record.customerId],
    ['Linked Application ID', record.applicationId || 'Not linked'],
    ['Financial Year', record.financialYear],
    ['Entity Category', record.entityCategory],
    ['Current Workflow Status', record.status],
    ['Assigned Executive', record.assignedExecutiveName || 'Compliance Desk'],
  ];

  doc.setFontSize(9.5);
  entityRows.forEach(([k, v], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 11, usableWidth, 20, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(71, 85, 105);
    doc.text(k, margin + 8, y + 3);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(11, 31, 58);
    doc.text(String(v), margin + 210, y + 3);
    y += 20;
  });

  y += 16;

  // Waste Quantities Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(11, 31, 58);
  doc.text('2. Annual Solid Waste Quantities Summary (Metric Tonnes — MT)', margin, y);
  y += 18;

  const wasteRows: Array<[string, string]> = [
    ['Total Solid Waste Generated', `${record.wasteGeneratedMT.toLocaleString('en-IN')} MT`],
    ['Total Solid Waste Processed', `${record.wasteProcessedMT.toLocaleString('en-IN')} MT`],
    ['Total Solid Waste Recycled / Recovered', `${record.wasteRecycledMT.toLocaleString('en-IN')} MT`],
    ['Total Solid Waste Disposed (Landfill / Rejects)', `${record.wasteDisposedMT.toLocaleString('en-IN')} MT`],
  ];

  doc.setFontSize(9.5);
  wasteRows.forEach(([k, v], idx) => {
    if (idx % 2 === 0) {
      doc.setFillColor(240, 253, 244);
      doc.rect(margin, y - 11, usableWidth, 22, 'F');
    }
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(11, 31, 58);
    doc.text(k, margin + 8, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(5, 150, 105);
    doc.text(v, margin + 320, y + 4);
    y += 22;
  });

  if (record.otherWasteDetails) {
    y += 12;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(11, 31, 58);
    doc.text('Additional Waste / Stream Notes:', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(record.otherWasteDetails, usableWidth);
    doc.text(lines, margin, y);
    y += lines.length * 13 + 8;
  }

  if (record.customerReviewNotes) {
    y += 10;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(11, 31, 58);
    doc.text('Review & Correction Notes:', margin, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    const lines = doc.splitTextToSize(record.customerReviewNotes, usableWidth);
    doc.text(lines, margin, y);
  }

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Independent private compliance preparation summary by Nyanvi EcoClean Private Limited (SWM.EPRBAZAAR.COM). Not an official government certificate.',
    margin,
    pageHeight - 24
  );

  doc.save(`${record.returnId.toLowerCase()}-${record.financialYear.replace(/\s+/g, '-')}-draft.pdf`);
}

export function exportDocumentReviewPdf(review: DocumentReviewRecord) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 40;
  const usableWidth = pageWidth - margin * 2;

  const addHeader = () => {
    doc.setFillColor(11, 31, 58);
    doc.rect(0, 0, pageWidth, 76, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.text('SWM EPR BAZAAR — AI-Assisted Document Review Report', margin, 28);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(167, 243, 208);
    doc.text(`Review ID: ${review.reviewId}  |  File: ${review.fileName}`, margin, 46);
    doc.setFontSize(8.5);
    doc.setTextColor(203, 213, 225);
    doc.text(
      `Detected Type: ${review.detectedDocumentType}  |  Overall Status: ${review.overallStatus}`,
      margin,
      62
    );
  };

  addHeader();
  let y = 94;

  // Preliminary Disclaimer
  doc.setFillColor(255, 251, 235);
  doc.setDrawColor(245, 158, 11);
  doc.rect(margin, y, usableWidth, 40, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(146, 64, 14);
  doc.text('PRELIMINARY AI ASSISTANCE ONLY — MANDATORY HUMAN REVIEW REQUIRED', margin + 10, y + 15);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    'AI checking assists internal compliance staff and does not replace legal/regulatory verification or official government approval.',
    margin + 10,
    y + 29
  );
  y += 54;

  // Extracted Key Fields
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(11, 31, 58);
  doc.text(`1. Extracted Visible Fields (${review.keyFields.length})`, margin, y);
  y += 16;

  doc.setFontSize(8.5);
  if (review.keyFields.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(100, 116, 139);
    doc.text('No structured fields extracted.', margin, y);
    y += 16;
  } else {
    review.keyFields.forEach((field) => {
      if (y > pageHeight - 70) {
        doc.addPage();
        y = 44;
      }
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(11, 31, 58);
      doc.text(`${field.label} (Page ${field.pageNumber}):`, margin, y);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(51, 65, 85);
      const valLines = doc.splitTextToSize(`${field.value}  [Evidence: ${field.evidence}]`, usableWidth - 150);
      doc.text(valLines, margin + 150, y);
      y += Math.max(14, valLines.length * 11) + 4;
    });
  }

  y += 12;
  if (y > pageHeight - 90) {
    doc.addPage();
    y = 44;
  }

  // Findings & Staff Verification Decisions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(11, 31, 58);
  doc.text(`2. Compliance Findings & Human Staff Review (${review.findings.length})`, margin, y);
  y += 18;

  if (review.findings.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(100, 116, 139);
    doc.text('No preliminary discrepancies flagged. Complete manual staff check before approval.', margin, y);
  } else {
    review.findings.forEach((f, idx) => {
      const issueLines = doc.splitTextToSize(`Issue: ${f.issue}`, usableWidth - 16);
      const quoteLines = doc.splitTextToSize(`Evidence (Page ${f.pageNumber}): "${f.evidenceQuote}"`, usableWidth - 16);
      const noteLines = f.staffNote ? doc.splitTextToSize(`Staff Note: ${f.staffNote}`, usableWidth - 16) : [];
      const blockH = 26 + issueLines.length * 11 + quoteLines.length * 11 + noteLines.length * 11 + 12;

      if (y + blockH > pageHeight - 50) {
        doc.addPage();
        y = 44;
      }

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.rect(margin, y, usableWidth, blockH, 'FD');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9);
      doc.setTextColor(11, 31, 58);
      doc.text(
        `${idx + 1}. [${f.category} / ${f.severity}] ${f.field}  —  Staff Decision: ${f.staffStatus}`,
        margin + 8,
        y + 15
      );
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.setTextColor(30, 41, 59);
      let cy = y + 29;
      doc.text(issueLines, margin + 8, cy);
      cy += issueLines.length * 11 + 3;
      doc.setTextColor(71, 85, 105);
      doc.text(quoteLines, margin + 8, cy);
      cy += quoteLines.length * 11 + 3;
      if (noteLines.length > 0) {
        doc.setTextColor(5, 150, 105);
        doc.text(noteLines, margin + 8, cy);
      }

      y += blockH + 8;
    });
  }

  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Nyanvi EcoClean Private Limited (SWM.EPRBAZAAR.COM) — Preliminary Document Review Report`,
      margin,
      pageHeight - 18
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin - 48, pageHeight - 18);
  }

  doc.save(`${review.reviewId.toLowerCase()}-document-review-report.pdf`);
}
