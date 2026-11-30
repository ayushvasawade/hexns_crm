
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { Quotation, Invoice, CompanySettings, Client } from '../types/crm';
import { formatINRWithDecimals, formatDate, numberToWordsINR } from './formatters';
import { PDF_FONT, registerPdfFonts } from './pdfFonts';



/**

 * Generates a branded printable and downloadable PDF for Quotations

 */

/**
 * Draws the authentic vector letterhead header & footer on a jsPDF document
 * Modeled from Hexns Letter Head (1).pdf
 */
function drawPolygon(doc: jsPDF, points: Array<[number, number]>, offsetX: number, offsetY: number, scale: number) {
  if (points.length === 0) return;
  doc.moveTo(offsetX + points[0][0] * scale, offsetY + points[0][1] * scale);
  for (let i = 1; i < points.length; i++) {
    doc.lineTo(offsetX + points[i][0] * scale, offsetY + points[i][1] * scale);
  }
  doc.fill();
}

function drawLetterheadHeaderAndFooter(doc: jsPDF) {
  const pageHeight = doc.internal.pageSize.height;
  const pageWidth = doc.internal.pageSize.width;

  // Header: Vector Hexns Geometric Icon Mark + Wordmark (from hexns_logo.svg)
  const logoX = 14;
  const logoY = 11.5;
  const logoScale = 0.29;

  const ribbonPoints: Array<[number, number]> = [
    [10.123, 0],
    [10.123, 10.276],
    [20.364, 10.276],
    [30.633, 21.806],
    [30.633, 37.153],
    [20.51, 37.153],
    [20.62, 21.555],
    [10.924, 21.555],
    [10.923, 37.153],
    [0, 37.153],
    [0, 21.555],
    [8.534, 21.555],
    [0, 10.276],
    [0, 0],
  ];
  const nodePoints: Array<[number, number]> = [
    [31.199, 2.137],
    [24.21, 3.454],
    [21.856, 10.165],
    [26.491, 15.559],
    [33.48, 14.242],
    [35.834, 7.531],
  ];

  doc.setFillColor(28, 32, 36); // #1C2024
  drawPolygon(doc, ribbonPoints, logoX, logoY, logoScale);
  doc.setFillColor(0, 132, 255); // #0084FF
  drawPolygon(doc, nodePoints, logoX, logoY, logoScale);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16.5);
  doc.setTextColor(0, 132, 255); // #0084FF
  doc.text("HEXNS", logoX + 38.89 * logoScale, logoY + 26.8 * logoScale);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(28, 32, 36);
  doc.text("Mediaworks", logoX + 39.8 * logoScale, logoY + 37.2 * logoScale);

  // Top Divider Line
  doc.setDrawColor(28, 32, 36);
  doc.setLineWidth(0.4);
  doc.line(14, 27, pageWidth - 14, 27);

  // Footer: Bottom Divider Line
  doc.setDrawColor(28, 32, 36);
  doc.setLineWidth(0.4);
  doc.line(14, pageHeight - 32, pageWidth - 14, pageHeight - 32);

  // Company Name & LLPIN
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(28, 32, 36);
  doc.text("Hexns Mediaworks LLP | LLPIN: ACR-0880", pageWidth / 2, pageHeight - 27, { align: 'center' });

  // Registered Office
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(28, 32, 36);
  doc.text("Registered Office: Near Vasant Bahar Road, New Shahupuri, Kolhapur - 416002, Maharashtra", pageWidth / 2, pageHeight - 23, { align: 'center' });

  // Contacts
  doc.text("+91 90491 02142 | +91 98220 02142   admin@hexnsmedia.com   www.hexnsmedia.com", pageWidth / 2, pageHeight - 19, { align: 'center' });

  // Thin Sub-Divider
  doc.setDrawColor(229, 231, 235);
  doc.setLineWidth(0.2);
  doc.line(pageWidth / 2 - 40, pageHeight - 15.5, pageWidth / 2 + 40, pageHeight - 15.5);

  // Disclaimer
  doc.setFontSize(6.5);
  doc.setTextColor(107, 114, 128);
  doc.text("Disclaimer: This communication is confidential and intended only for the recipient.", pageWidth / 2, pageHeight - 12.5, { align: 'center' });
  doc.text("Unauthorized use or disclosure is strictly prohibited.", pageWidth / 2, pageHeight - 9.5, { align: 'center' });
}

export function generateQuotationPDF(quotation: Quotation, _settings: CompanySettings, client?: Client) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Register embedded fonts supporting Unicode Rupee symbol (U+20B9)
  registerPdfFonts(doc);

  // Primary Colors
  const primaryColor = [23, 23, 23]; // #171717
  const mutedColor = [115, 115, 115]; // #737373
  const lightBg = [249, 250, 251]; // #F9FAFB
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageMargin = 14;
  const footerReserve = 36;

  // Apply Letterhead Page Artwork (Page 1)
  drawLetterheadHeaderAndFooter(doc);

  // Document Title & Reference
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("COMMERCIAL QUOTATION", 14, 36);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`Quotation #: ${quotation.quotationNumber}`, 140, 36);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${formatDate(quotation.quotationDate)}`, 140, 41);
  doc.text(`Valid Until: ${formatDate(quotation.validUntil)}`, 140, 46);

  // Client Details Box (Display GSTIN, Address, Contact if present, omit if blank)
  const rawGstin = (client?.gstin || quotation.clientGstin || '').trim();
  const clientGstin = rawGstin.toLowerCase() === 'unregistered' ? '' : rawGstin;
  const clientAddress = (quotation.clientAddress || client?.registeredAddress || '').trim();
  const clientPhone = (quotation.clientPhone || client?.mobile || client?.officialPhone || '').trim();
  const brandName = (quotation.brandName || client?.brandTradeName || '').trim();

  let boxHeight = 22;
  if (brandName && brandName.toLowerCase() !== quotation.clientName.toLowerCase()) boxHeight += 4;
  if (clientAddress) boxHeight += 5;
  if (clientPhone) boxHeight += 4;
  if (clientGstin) boxHeight += 5;

  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.roundedRect(14, 40, 110, boxHeight, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("QUOTED TO:", 18, 46);
  doc.text(quotation.clientName, 18, 51);
  let qClientY = 56;
  if (brandName && brandName.toLowerCase() !== quotation.clientName.toLowerCase()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text(`Brand: ${brandName}`, 18, qClientY);
    qClientY += 4.5;
  }
  if (clientAddress) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    const splitAddr = doc.splitTextToSize(clientAddress, 95);
    doc.text(splitAddr, 18, qClientY);
    qClientY += (splitAddr.length * 3.8);
  }
  if (clientPhone) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text(`Contact: ${clientPhone}`, 18, qClientY);
    qClientY += 4.5;
  }
  if (clientGstin) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    const gstLabel = "GSTIN: ";
    const gstLabelWidth = doc.getTextWidth(gstLabel);
    doc.text(gstLabel, 18, qClientY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text(clientGstin, 18 + gstLabelWidth, qClientY);
  }

  // Table of Items
  const tableRows = quotation.lineItems.map((it, idx) => [
    idx + 1,
    it.serviceName + (it.description ? `\n${it.description}` : ''),
    it.sacCode || '998311',
    `${it.quantity} ${it.billingUnit}`,
    formatINRWithDecimals(it.negotiatedUnitPrice),
    formatINRWithDecimals(it.taxableAmount),
    quotation.applyGst === false ? '—' : `${it.gstRate}%`,
    formatINRWithDecimals(it.lineTotal)
  ]);

  autoTable(doc, {
    startY: 70,
    head: [['#', 'Service Deliverable', 'SAC', 'Qty / Unit', 'Rate (₹)', 'Taxable (₹)', 'GST', 'Amount (₹)']],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: PDF_FONT,
      fontSize: 8,
      textColor: [23, 23, 23],
      cellPadding: 2,
      overflow: 'linebreak'
    },
    headStyles: {
      font: PDF_FONT,
      fontStyle: 'bold',
      fontSize: 8.5,
      fillColor: [23, 23, 23],
      textColor: [255, 255, 255],
      cellPadding: 2.5
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 53, halign: 'left' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 17, halign: 'center' },
      4: { cellWidth: 23, halign: 'right' },
      5: { cellWidth: 25, halign: 'right' },
      6: { cellWidth: 12, halign: 'center' },
      7: { cellWidth: 28, halign: 'right' }
    },
    margin: { left: pageMargin, right: pageMargin, top: 34, bottom: footerReserve },
    tableWidth: pageWidth - (pageMargin * 2),
    rowPageBreak: 'avoid',
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawLetterheadHeaderAndFooter(doc);
      }
    }
  });

  // Totals Section
  let finalY = (doc as any).lastAutoTable.finalY + 8;
  if (finalY > pageHeight - footerReserve - 44) {
    doc.addPage();
    drawLetterheadHeaderAndFooter(doc);
    finalY = 38;
  }

  const totalsX = 118;
  const valueX = 196;

  doc.setFontSize(8.5);
  doc.setFont(PDF_FONT, 'normal');
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);

  let currentY = finalY;
  const docDiscount = quotation.documentDiscountAmount ?? (quotation as any).discountAmount ?? 0;
  const hasDiscount = docDiscount > 0;
  const subtotalBeforeDiscount = quotation.totalLineSubtotal ?? (quotation as any).taxableSubtotal ?? ((quotation.totalTaxableAmount || 0) + docDiscount);
  const taxableSubtotal = hasDiscount ? subtotalBeforeDiscount : (quotation.totalTaxableAmount ?? (quotation as any).taxableAmount ?? (quotation.grandTotal - (quotation.cgstAmount || 0) - (quotation.sgstAmount || 0) - (quotation.igstAmount || 0)));

  doc.text("Taxable Subtotal:", totalsX, currentY);
  doc.text(formatINRWithDecimals(taxableSubtotal), valueX, currentY, { align: 'right' });

  if (hasDiscount) {
    currentY += 5;
    doc.text("Document Discount:", totalsX, currentY);
    doc.text(formatINRWithDecimals(-docDiscount), valueX, currentY, { align: 'right' });
  }

  if (quotation.applyGst !== false) {
    if (quotation.isInterState) {
      currentY += 5;
      doc.text("Integrated GST (18% IGST):", totalsX, currentY);
      doc.text(formatINRWithDecimals(quotation.igstAmount), valueX, currentY, { align: 'right' });
    } else {
      currentY += 5;
      doc.text("Central GST (9% CGST):", totalsX, currentY);
      doc.text(formatINRWithDecimals(quotation.cgstAmount), valueX, currentY, { align: 'right' });
      currentY += 5;
      doc.text("State GST (9% SGST):", totalsX, currentY);
      doc.text(formatINRWithDecimals(quotation.sgstAmount), valueX, currentY, { align: 'right' });
    }
  }

  const grandTotalY = currentY + 7;
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(totalsX - 2, grandTotalY - 4, 80, 10, 'F');
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("Grand Total (INR):", totalsX, grandTotalY + 3);
  doc.text(formatINRWithDecimals(quotation.grandTotal), valueX, grandTotalY + 3, { align: 'right' });

  // Amount in words
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
  doc.text(`Amount in Words: ${numberToWordsINR(quotation.grandTotal)}`, 14, grandTotalY + 14);

  // Terms & Delivery
  doc.setFontSize(7.5);
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
  doc.text(`Terms: ${quotation.paymentTerms || 'Standard Payment Terms Apply'} | Timeline: ${quotation.deliveryTimeline || 'As per project scope'}`, 14, grandTotalY + 20);
  doc.text(`Valid for ${quotation.validityDays} days from issue date. Subject to standard HEXNS contract terms.`, 14, grandTotalY + 25);

  doc.save(`${quotation.quotationNumber.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`);
}

export function generateInvoicePDF(invoice: Invoice, settings: CompanySettings, client?: Client) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  // Register embedded fonts supporting Unicode Rupee symbol (U+20B9)
  registerPdfFonts(doc);

  // Primary Colors (Exact Match to Quotation Letterhead)
  const primaryColor = [23, 23, 23]; // #171717
  const mutedColor = [115, 115, 115]; // #737373
  const lightBg = [249, 250, 251]; // #F9FAFB
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const pageMargin = 14;
  const footerReserve = 36;

  // Apply Letterhead Page Artwork (Page 1)
  drawLetterheadHeaderAndFooter(doc);

  // Document Title & Reference
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text(invoice.applyGst === false ? "COMMERCIAL INVOICE" : "TAX INVOICE", 14, 36);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'bold');
  doc.text(`Invoice #: ${invoice.invoiceNumber}`, 140, 36);
  doc.setFont('helvetica', 'normal');
  doc.text(`Date: ${formatDate(invoice.invoiceDate)}`, 140, 41);
  doc.text(`Due Date: ${formatDate(invoice.dueDate)}`, 140, 46);

  // Client Details Box (Display Name/Brand, Address, GSTIN only)
  const clientDisplayName = (invoice.clientName || client?.brandTradeName || '').trim();
  const rawGstin = (invoice.clientGstin || client?.gstin || '').trim();
  const clientGstin = rawGstin.toLowerCase() === 'unregistered' ? '' : rawGstin;
  const clientAddress = (invoice.clientAddress || client?.registeredAddress || '').trim();

  const splitAddr = clientAddress ? doc.splitTextToSize(clientAddress, 95) : [];
  let boxHeight = 18;
  if (splitAddr.length > 0) boxHeight += splitAddr.length * 3.8 + 1;
  if (clientGstin) boxHeight += 5;
  boxHeight += 4.5;

  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.roundedRect(14, 40, 110, boxHeight, 2, 2, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("BILLED TO:", 18, 46);
  doc.text(clientDisplayName, 18, 51);
  let iClientY = 56;
  if (splitAddr.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text(splitAddr, 18, iClientY);
    iClientY += splitAddr.length * 3.8;
  }
  if (clientGstin) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
    const gstLabel = "GSTIN: ";
    const gstLabelWidth = doc.getTextWidth(gstLabel);
    doc.text(gstLabel, 18, iClientY);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
    doc.text(clientGstin, 18 + gstLabelWidth, iClientY);
    iClientY += 4.5;
  }
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
  doc.text(`Place of Supply: ${invoice.placeOfSupply || 'Maharashtra (27)'}`, 18, iClientY);

  // Table of Items (Exact Match to Quotation Table)
  const isGstEnabled = invoice.applyGst !== false;
  const tableRows = invoice.lineItems.map((it, idx) => [
    idx + 1,
    it.serviceName + (it.description ? `\n${it.description}` : ''),
    it.sacCode || '998311',
    `${it.quantity} ${it.billingUnit}`,
    formatINRWithDecimals(it.negotiatedUnitPrice),
    formatINRWithDecimals(it.taxableAmount || (it.quantity * it.negotiatedUnitPrice)),
    !isGstEnabled ? '—' : `${it.gstRate ?? 18}%`,
    formatINRWithDecimals(it.lineTotal)
  ]);

  autoTable(doc, {
    startY: Math.max(70, 40 + boxHeight + 6),
    head: [['#', 'Service Deliverable', 'SAC', 'Qty / Unit', 'Rate (₹)', 'Taxable (₹)', 'GST', 'Amount (₹)']],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: PDF_FONT,
      fontSize: 8,
      textColor: [23, 23, 23],
      cellPadding: 2,
      overflow: 'linebreak'
    },
    headStyles: {
      font: PDF_FONT,
      fontStyle: 'bold',
      fontSize: 8.5,
      fillColor: [23, 23, 23],
      textColor: [255, 255, 255],
      cellPadding: 2.5
    },
    columnStyles: {
      0: { cellWidth: 8, halign: 'center' },
      1: { cellWidth: 53, halign: 'left' },
      2: { cellWidth: 16, halign: 'center' },
      3: { cellWidth: 17, halign: 'center' },
      4: { cellWidth: 23, halign: 'right' },
      5: { cellWidth: 25, halign: 'right' },
      6: { cellWidth: 12, halign: 'center' },
      7: { cellWidth: 28, halign: 'right' }
    },
    margin: { left: pageMargin, right: pageMargin, top: 34, bottom: footerReserve },
    tableWidth: pageWidth - (pageMargin * 2),
    rowPageBreak: 'avoid',
    didDrawPage: (data) => {
      if (data.pageNumber > 1) {
        drawLetterheadHeaderAndFooter(doc);
      }
    }
  });

  // Totals Section (Exact Match to Quotation Totals)
  let finalY = (doc as any).lastAutoTable.finalY + 8;
  if (finalY > pageHeight - footerReserve - 54) {
    doc.addPage();
    drawLetterheadHeaderAndFooter(doc);
    finalY = 38;
  }

  const totalsX = 118;
  const valueX = 196;

  doc.setFontSize(8.5);
  doc.setFont(PDF_FONT, 'normal');
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);

  let currentY = finalY;
  const docDiscount = invoice.documentDiscountAmount ?? (invoice as any).discountAmount ?? 0;
  const hasDiscount = docDiscount > 0;
  const subtotalBeforeDiscount = invoice.totalLineSubtotal ?? (invoice as any).taxableSubtotal ?? ((invoice.totalTaxableAmount || 0) + docDiscount);
  const taxableSubtotal = hasDiscount ? subtotalBeforeDiscount : (invoice.totalTaxableAmount ?? (invoice as any).taxableAmount ?? (invoice.grandTotal - (invoice.cgstAmount || 0) - (invoice.sgstAmount || 0) - (invoice.igstAmount || 0)));
  const amountPaid = invoice.amountPaid ?? (invoice as any).amountReceived ?? 0;
  const balanceDue = invoice.balanceDue ?? (invoice as any).balanceOutstanding ?? (invoice.grandTotal - amountPaid);

  doc.text("Taxable Subtotal:", totalsX, currentY);
  doc.text(formatINRWithDecimals(taxableSubtotal), valueX, currentY, { align: 'right' });

  if (hasDiscount) {
    currentY += 5;
    doc.text("Document Discount:", totalsX, currentY);
    doc.text(formatINRWithDecimals(-docDiscount), valueX, currentY, { align: 'right' });
  }

  if (isGstEnabled) {
    if (invoice.isInterState) {
      currentY += 5;
      doc.text("Integrated GST (18% IGST):", totalsX, currentY);
      doc.text(formatINRWithDecimals(invoice.igstAmount), valueX, currentY, { align: 'right' });
    } else {
      currentY += 5;
      doc.text("Central GST (9% CGST):", totalsX, currentY);
      doc.text(formatINRWithDecimals(invoice.cgstAmount), valueX, currentY, { align: 'right' });
      currentY += 5;
      doc.text("State GST (9% SGST):", totalsX, currentY);
      doc.text(formatINRWithDecimals(invoice.sgstAmount), valueX, currentY, { align: 'right' });
    }
  }

  const grandTotalY = currentY + 7;
  doc.setFillColor(lightBg[0], lightBg[1], lightBg[2]);
  doc.rect(totalsX - 2, grandTotalY - 4, 80, 10, 'F');
  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
  doc.text("Grand Total (INR):", totalsX, grandTotalY + 3);
  doc.text(formatINRWithDecimals(invoice.grandTotal), valueX, grandTotalY + 3, { align: 'right' });

  let postTotalY = grandTotalY + 11;
  if (amountPaid > 0) {
    doc.setFont(PDF_FONT, 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(21, 128, 61);
    doc.text("Amount Paid:", totalsX, postTotalY);
    doc.text(`- ${formatINRWithDecimals(amountPaid)}`, valueX, postTotalY, { align: 'right' });
    postTotalY += 5;
  }

  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(balanceDue > 0 ? 185 : 21, balanceDue > 0 ? 28 : 128, balanceDue > 0 ? 28 : 61);
  doc.text("Balance Due (INR):", totalsX, postTotalY);
  doc.text(formatINRWithDecimals(balanceDue), valueX, postTotalY, { align: 'right' });

  // Amount in words
  const notesStartY = postTotalY + 9;
  doc.setFont(PDF_FONT, 'normal');
  doc.setFontSize(8);
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
  doc.text(`Amount in Words: ${numberToWordsINR(invoice.grandTotal)}`, 14, notesStartY);

  // Optional Notes & Bank Settlement
  let extraY = notesStartY + 6;
  doc.setFontSize(7.5);
  doc.setTextColor(mutedColor[0], mutedColor[1], mutedColor[2]);
  if (invoice.notes?.trim()) {
    doc.text(invoice.notes.trim(), 14, extraY);
    extraY += 5;
  }

  const bank = invoice.bankDetails || {};
  const bankItems: string[] = [];
  if (bank.bankName?.trim()) bankItems.push(`Bank: ${bank.bankName.trim()}`);
  if (bank.accountHolder?.trim()) bankItems.push(`A/C Holder: ${bank.accountHolder.trim()}`);
  if (bank.accountNumber?.trim()) bankItems.push(`A/C: ${bank.accountNumber.trim()}`);
  if (bank.ifsc?.trim()) bankItems.push(`IFSC: ${bank.ifsc.trim()}`);
  const upi = (bank.upiVpa || (bank as any).upiId)?.trim();
  if (upi) bankItems.push(`UPI: ${upi}`);

  if (bankItems.length > 0) {
    doc.text(`Bank Settlement: ${bankItems.join(' | ')}`, 14, extraY);
  }

  doc.save(`${invoice.invoiceNumber.replace(/[^a-zA-Z0-9-]/g, '_')}.pdf`);
}

export function generateReportPDF(
  reportTitle: string,
  dateRange: string,
  summaryData: Record<string, number | string>,
  tableHeaders: string[],
  tableRows: (string | number)[][],
  _settings: CompanySettings
) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4'
  });

  registerPdfFonts(doc);

  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(15);
  doc.text("HEXNS MEDIAWORKS LLP", 14, 18);
  doc.setFontSize(9);
  doc.setFont(PDF_FONT, 'normal');
  doc.setTextColor(115, 115, 115);
  doc.text(`Financial Intelligence & Audit Report • Period: ${dateRange}`, 14, 24);

  doc.setDrawColor(229, 231, 235);
  doc.line(14, 28, 196, 28);

  doc.setFont(PDF_FONT, 'bold');
  doc.setFontSize(13);
  doc.setTextColor(23, 23, 23);
  doc.text(reportTitle.toUpperCase(), 14, 37);

  // Summary Grid
  const summaryEntries = Object.entries(summaryData);
  let summaryY = 44;
  if (summaryEntries.length > 0) {
    doc.setFillColor(249, 250, 251);
    doc.roundedRect(14, 40, 182, 18, 2, 2, 'F');
    const colWidth = 182 / Math.min(4, summaryEntries.length);
    summaryEntries.slice(0, 4).forEach(([k, v], idx) => {
      doc.setFont(PDF_FONT, 'normal');
      doc.setFontSize(8);
      doc.setTextColor(115, 115, 115);
      doc.text(k, 18 + (idx * colWidth), 46);
      doc.setFont(PDF_FONT, 'bold');
      doc.setFontSize(10);
      doc.setTextColor(23, 23, 23);
      doc.text(String(v), 18 + (idx * colWidth), 53);
    });
    summaryY = 64;
  }

  // AutoTable
  autoTable(doc, {
    startY: summaryY,
    head: [tableHeaders],
    body: tableRows,
    theme: 'grid',
    styles: {
      font: PDF_FONT,
      fontSize: 8,
      textColor: [23, 23, 23]
    },
    headStyles: {
      font: PDF_FONT,
      fontStyle: 'bold',
      fontSize: 8.5,
      fillColor: [23, 23, 23],
      textColor: [255, 255, 255]
    }
  });

  const pageHeight = doc.internal.pageSize.height;
  doc.setFontSize(7.5);
  doc.setTextColor(115, 115, 115);
  doc.text(`Generated on ${new Date().toLocaleString('en-IN')} by HEXNS Financial Core. Confidential.`, 14, pageHeight - 10);

  doc.save(`HEXNS_${reportTitle.replace(/[^a-zA-Z0-9-]/g, '_')}_Report.pdf`);
}

/**
 * Generates a real multi-worksheet Excel (.xlsx) workbook file download
 */
export function generateExcelWorkbook(
  reportName: string,
  sheets: {
    sheetName: string;
    headers: string[];
    rows: (string | number)[][];
  }[]
) {
  const wb = XLSX.utils.book_new();

  sheets.forEach(({ sheetName, headers, rows }) => {
    const wsData = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Auto-fit column widths
    const colWidths = headers.map((h, i) => {
      const maxColLen = Math.max(
        h.length,
        ...rows.map(r => (r[i] !== undefined && r[i] !== null ? String(r[i]).length : 0))
      );
      return { wch: Math.min(45, maxColLen + 4) };
    });
    ws['!cols'] = colWidths;

    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  });

  const dateStr = new Date().toISOString().split('T')[0];
  XLSX.writeFile(wb, `HEXNS_${reportName.replace(/[^a-zA-Z0-9-]/g, '_')}_${dateStr}.xlsx`);
}



