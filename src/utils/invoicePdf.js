import { COMPANY_SELLER_INFO } from '../data/mockSales.js'
import { getGstSettings } from '../services/gstService.js'

function escapePdfText(value) {
  return String(value ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function formatInrPlain(amount) {
  const num = Math.round((Number(amount) || 0) * 100) / 100
  return `INR ${num.toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`
}

function buildPdfBytes(lines) {
  const commands = ['BT', '/F1 11 Tf']
  lines.forEach((entry) => {
    const size = entry.size || 10
    const x = entry.x ?? 42
    const y = entry.y
    const font = entry.bold ? '/F2' : '/F1'
    commands.push(`${font} ${size} Tf`)
    commands.push(`1 0 0 1 ${x} ${y} Tm`)
    commands.push(`(${escapePdfText(entry.text)}) Tj`)
  })
  commands.push('ET')
  const stream = commands.join('\n')

  const objects = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >> endobj',
    `4 0 obj << /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    '6 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >> endobj',
  ]

  let pdf = '%PDF-1.4\n'
  const offsets = [0]
  objects.forEach((obj) => {
    offsets.push(pdf.length)
    pdf += `${obj}\n`
  })
  const xrefPos = pdf.length
  pdf += `xref\n0 ${objects.length + 1}\n`
  pdf += '0000000000 65535 f \n'
  offsets.slice(1).forEach((offset) => {
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`
  })
  pdf += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`

  const encoder = new TextEncoder()
  return encoder.encode(pdf)
}

export function generateInvoicePdfBytes(invoice) {
  if (!invoice) return new Uint8Array()
  const gstSettings = getGstSettings()
  const sellerGstin = gstSettings.companyGstin || COMPANY_SELLER_INFO.gstin
  const sellerState = gstSettings.state || COMPANY_SELLER_INFO.state
  const party = invoice.partySnapshot || {}
  const pricing = invoice.pricing || {}
  const isPurchase = invoice.invoiceType === 'purchase'

  const lines = []
  let y = 795

  lines.push({
    x: 42,
    y,
    size: 16,
    bold: true,
    text: isPurchase ? 'PURCHASE TAX INVOICE' : 'SALES TAX INVOICE (GST)',
  })
  lines.push({
    x: 390,
    y,
    size: 13,
    bold: true,
    text: invoice.invoiceNumber,
  })
  y -= 20

  lines.push({ x: 42, y, size: 10, bold: true, text: COMPANY_SELLER_INFO.legalName })
  lines.push({ x: 390, y, size: 9, text: `Invoice Date: ${invoice.invoiceDate}` })
  y -= 14
  lines.push({
    x: 42,
    y,
    size: 9,
    text: `Company GSTIN: ${sellerGstin || 'Unregistered'} | State: ${sellerState}`,
  })
  lines.push({ x: 390, y, size: 9, text: `Due Date: ${invoice.dueDate}` })
  y -= 14
  lines.push({
    x: 390,
    y,
    size: 9,
    text: `Status: ${invoice.invoiceStatus} | Payment: ${invoice.paymentStatus}`,
  })
  y -= 24

  lines.push({
    x: 42,
    y,
    size: 10,
    bold: true,
    text: `${isPurchase ? 'Supplier' : 'Billed To'}: ${party.name || '-'}`,
  })
  y -= 14
  lines.push({
    x: 42,
    y,
    size: 9,
    text: `GSTIN: ${party.gstin || 'Unregistered'} | State: ${party.state || '-'} | Supply: ${
      invoice.gstMode === 'CGST_SGST' ? 'Intra-State (CGST + SGST)' : 'Inter-State (IGST)'
    }`,
  })
  if (isPurchase && invoice.supplierInvoiceNumber) {
    y -= 14
    lines.push({
      x: 42,
      y,
      size: 9,
      text: `Supplier Invoice #: ${invoice.supplierInvoiceNumber}`,
    })
  }
  y -= 22

  lines.push({
    x: 42,
    y,
    size: 9,
    bold: true,
    text: '------------------------------------------------------------------------------------------------',
  })
  y -= 14
  lines.push({ x: 42, y, size: 9, bold: true, text: 'Product / SKU' })
  lines.push({ x: 265, y, size: 9, bold: true, text: 'Qty' })
  lines.push({ x: 315, y, size: 9, bold: true, text: 'Rate' })
  lines.push({ x: 390, y, size: 9, bold: true, text: 'GST%' })
  lines.push({ x: 435, y, size: 9, bold: true, text: 'Taxable' })
  lines.push({ x: 510, y, size: 9, bold: true, text: 'Total' })
  y -= 10
  lines.push({
    x: 42,
    y,
    size: 9,
    text: '------------------------------------------------------------------------------------------------',
  })
  y -= 16

  ;(invoice.items || []).slice(0, 18).forEach((item) => {
    const qty = item.quantity ?? item.orderedQty ?? 0
    const rate = item.unitPrice ?? item.sellingPrice ?? item.purchasePrice ?? 0
    const taxable = item.taxableAmount ?? item.lineTaxable ?? 0
    const total = item.totalAmount ?? item.lineTotal ?? 0
    lines.push({
      x: 42,
      y,
      size: 9,
      text: `${String(item.productName || '').slice(0, 32)} (${item.sku || ''})`,
    })
    lines.push({ x: 265, y, size: 9, text: `${qty}` })
    lines.push({ x: 315, y, size: 9, text: `${Number(rate).toLocaleString('en-IN')}` })
    lines.push({ x: 390, y, size: 9, text: `${item.taxPercent || 0}%` })
    lines.push({ x: 435, y, size: 9, text: `${Number(taxable).toLocaleString('en-IN')}` })
    lines.push({ x: 510, y, size: 9, text: `${Number(total).toLocaleString('en-IN')}` })
    y -= 16
  })

  y -= 12
  lines.push({
    x: 340,
    y,
    size: 10,
    text: `Subtotal: ${formatInrPlain(pricing.subtotal)}`,
  })
  y -= 15
  if ((pricing.totalDiscount || 0) > 0) {
    lines.push({
      x: 340,
      y,
      size: 10,
      text: `Discount: -${formatInrPlain(pricing.totalDiscount)}`,
    })
    y -= 15
  }
  lines.push({
    x: 340,
    y,
    size: 10,
    text: `Taxable Amount: ${formatInrPlain(pricing.taxableAmount ?? pricing.subtotal)}`,
  })
  y -= 15
  if (invoice.gstMode === 'CGST_SGST') {
    lines.push({ x: 340, y, size: 10, text: `CGST: ${formatInrPlain(pricing.cgstAmount)}` })
    y -= 15
    lines.push({ x: 340, y, size: 10, text: `SGST: ${formatInrPlain(pricing.sgstAmount)}` })
    y -= 15
  } else {
    lines.push({ x: 340, y, size: 10, text: `IGST: ${formatInrPlain(pricing.igstAmount)}` })
    y -= 15
  }
  lines.push({
    x: 340,
    y,
    size: 12,
    bold: true,
    text: `Grand Total: ${formatInrPlain(invoice.grandTotal)}`,
  })

  return buildPdfBytes(lines)
}

export function downloadInvoiceAsPdf(invoice) {
  if (!invoice) return
  const bytes = generateInvoicePdfBytes(invoice)
  const blob = new Blob([bytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${invoice.invoiceNumber}.pdf`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
