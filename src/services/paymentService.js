import {
  readStoredPurchaseInvoices,
  writeStoredPurchaseInvoices,
} from '../data/mockInvoices.js'
import {
  readStoredPayments,
  writeStoredPayments,
} from '../data/mockPayments.js'
import {
  readStoredInvoices,
  readStoredSalesOrders,
  writeStoredInvoices,
  writeStoredSalesOrders,
} from '../data/mockSales.js'
import { roundGstCurrency } from '../utils/gstUtils.js'
import {
  resolveInvoicePaymentStatus,
  validatePaymentForm,
} from '../utils/paymentValidation.js'
import {
  getInvoiceRecordById,
  listPurchaseInvoices,
  listSalesInvoices,
} from './invoiceService.js'

export function generateNextPaymentId() {
  const existing = readStoredPayments()
  const maxNum = existing.reduce((max, p) => {
    const match = /(\d+)$/.exec(p.id)
    const num = match ? Number(match[1]) : 7000
    return Math.max(max, num)
  }, 7005)
  return `PAY-2026-${maxNum + 1}`
}

export function listPayments({
  search = '',
  paymentType = 'All',
  dateFrom = '',
  dateTo = '',
} = {}) {
  const raw = readStoredPayments()
  const salesMap = new Map(listSalesInvoices().map((i) => [i.id, i]))
  const purchaseMap = new Map(listPurchaseInvoices().map((i) => [i.id, i]))

  const q = search.trim().toLowerCase()
  return raw
    .map((p) => {
      const linkedInvoice =
        p.invoiceType === 'purchase'
          ? purchaseMap.get(p.invoiceId)
          : salesMap.get(p.invoiceId)
      return {
        ...p,
        invoiceNumber: linkedInvoice?.invoiceNumber || p.invoiceNumber,
        partyName: linkedInvoice?.partyName || p.partyName,
        invoiceGrandTotal: linkedInvoice?.grandTotal ?? p.amount,
        invoiceRemainingBalance: linkedInvoice?.outstandingAmount ?? 0,
        invoicePaymentStatus: linkedInvoice?.paymentStatus || 'Paid',
        invoiceStatus: linkedInvoice?.invoiceStatus || 'Finalized',
      }
    })
    .filter((p) => {
      if (paymentType !== 'All' && p.paymentType !== paymentType) return false
      if (dateFrom && (p.paymentDate || '') < dateFrom) return false
      if (dateTo && (p.paymentDate || '') > dateTo) return false
      if (q) {
        const hay = [
          p.id,
          p.partyName,
          p.invoiceNumber,
          p.paymentMethod,
          p.referenceNumber,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    .sort(
      (a, b) =>
        (b.paymentDate || '').localeCompare(a.paymentDate || '') ||
        b.id.localeCompare(a.id),
    )
}

export function getPaymentById(paymentId) {
  return listPayments().find((p) => p.id === paymentId) || null
}

export function listPayableInvoices(paymentType, includeInvoiceId = null) {
  const source =
    paymentType === 'Supplier Payment' ? listPurchaseInvoices() : listSalesInvoices()
  return source.filter((inv) => {
    if (inv.id === includeInvoiceId) return true
    if (inv.invoiceStatus === 'Cancelled') return false
    return (Number(inv.outstandingAmount) || 0) > 0
  })
}

function applyInvoiceAmountDelta(invoice, amountDelta) {
  const now = new Date().toISOString()
  const grandTotal = roundGstCurrency(invoice.grandTotal ?? invoice.pricing?.grandTotal ?? 0)
  const currentPaid = roundGstCurrency(invoice.amountPaid ?? 0)
  const nextPaid = roundGstCurrency(Math.min(grandTotal, Math.max(0, currentPaid + amountDelta)))
  const nextOutstanding = roundGstCurrency(Math.max(0, grandTotal - nextPaid))
  const nextPaymentStatus = resolveInvoicePaymentStatus(nextPaid, grandTotal)

  if (invoice.invoiceType === 'purchase') {
    const purchaseInvoices = readStoredPurchaseInvoices()
    writeStoredPurchaseInvoices(
      purchaseInvoices.map((inv) =>
        inv.id === invoice.id
          ? {
              ...inv,
              amountPaid: nextPaid,
              outstandingAmount: nextOutstanding,
              paymentStatus: nextPaymentStatus,
              updatedAt: now,
            }
          : inv,
      ),
    )
    return
  }

  const salesInvoices = readStoredInvoices()
  let linkedOrderId = null
  writeStoredInvoices(
    salesInvoices.map((inv) => {
      if (inv.id !== invoice.id) return inv
      linkedOrderId = inv.salesOrderId || null
      const syncedStatus =
        inv.invoiceStatus === 'Cancelled' || inv.status === 'Cancelled'
          ? 'Cancelled'
          : inv.invoiceStatus === 'Draft' || inv.status === 'Draft'
            ? 'Draft'
            : nextPaymentStatus === 'Paid'
              ? 'Paid'
              : nextPaymentStatus === 'Partially Paid'
                ? 'Partially Paid'
                : 'Issued'

      return {
        ...inv,
        amountPaid: nextPaid,
        outstandingAmount: nextOutstanding,
        paymentStatus: nextPaymentStatus,
        status: syncedStatus,
        updatedAt: now,
      }
    }),
  )

  if (linkedOrderId) {
    const salesOrders = readStoredSalesOrders()
    writeStoredSalesOrders(
      salesOrders.map((order) => {
        if (order.id !== linkedOrderId) return order
        return {
          ...order,
          amountPaid: nextPaid,
          remainingBalance: nextOutstanding,
          paymentStatus: nextPaymentStatus,
          updatedAt: now,
        }
      }),
    )
  }
}

export function createPayment(payload) {
  const existingPayments = readStoredPayments()
  const invoice = getInvoiceRecordById(payload.invoiceId)

  const errors = validatePaymentForm(payload, invoice, existingPayments, null)
  if (Object.keys(errors).length > 0) {
    const msg = Object.values(errors).find((v) => typeof v === 'string' && v) || 'Invalid payment details.'
    const err = new Error(msg)
    err.validationErrors = errors
    throw err
  }

  const amount = roundGstCurrency(payload.amount)
  const now = new Date().toISOString()
  const newPayment = {
    id: generateNextPaymentId(),
    paymentDate: payload.paymentDate,
    paymentType: payload.paymentType,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    invoiceType: invoice.invoiceType,
    partyId: invoice.partySnapshot?.id || invoice.customerId || invoice.supplierId || '',
    partyName: invoice.partyName,
    amount,
    paymentMethod: payload.paymentMethod,
    referenceNumber: (payload.referenceNumber || '').trim(),
    notes: (payload.notes || '').trim(),
    isReconciled: false,
    createdAt: now,
    updatedAt: now,
  }

  applyInvoiceAmountDelta(invoice, amount)
  writeStoredPayments([newPayment, ...existingPayments])
  return getPaymentById(newPayment.id)
}

export function updatePayment(paymentId, payload) {
  const existingPayments = readStoredPayments()
  const idx = existingPayments.findIndex((p) => p.id === paymentId)
  if (idx === -1) throw new Error('Payment record not found.')

  const current = existingPayments[idx]
  if (current.isReconciled) {
    throw new Error('Finalized or reconciled payments cannot be edited.')
  }

  const invoice = getInvoiceRecordById(current.invoiceId)
  if (!invoice) throw new Error('Linked invoice not found.')

  const normalizedPayload = {
    ...payload,
    paymentType: current.paymentType,
    invoiceId: current.invoiceId,
  }

  const errors = validatePaymentForm(normalizedPayload, invoice, existingPayments, current)
  if (Object.keys(errors).length > 0) {
    const msg = Object.values(errors).find((v) => typeof v === 'string' && v) || 'Invalid payment details.'
    const err = new Error(msg)
    err.validationErrors = errors
    throw err
  }

  const nextAmount = roundGstCurrency(normalizedPayload.amount)
  const delta = roundGstCurrency(nextAmount - (Number(current.amount) || 0))
  const now = new Date().toISOString()

  if (delta !== 0) {
    applyInvoiceAmountDelta(invoice, delta)
  }

  const updated = {
    ...current,
    paymentDate: normalizedPayload.paymentDate,
    amount: nextAmount,
    paymentMethod: normalizedPayload.paymentMethod,
    referenceNumber: (normalizedPayload.referenceNumber || '').trim(),
    notes: (normalizedPayload.notes || '').trim(),
    updatedAt: now,
  }

  const next = [...existingPayments]
  next[idx] = updated
  writeStoredPayments(next)
  return getPaymentById(paymentId)
}

export function deletePayment(paymentId) {
  const existingPayments = readStoredPayments()
  const target = existingPayments.find((p) => p.id === paymentId)
  if (!target) throw new Error('Payment record not found.')

  if (target.isReconciled) {
    throw new Error('Finalized or reconciled payments cannot be deleted.')
  }

  const invoice = getInvoiceRecordById(target.invoiceId)
  if (invoice) {
    applyInvoiceAmountDelta(invoice, -roundGstCurrency(target.amount))
  }

  writeStoredPayments(existingPayments.filter((p) => p.id !== paymentId))
  return { deletedId: paymentId, invoiceId: target.invoiceId }
}
