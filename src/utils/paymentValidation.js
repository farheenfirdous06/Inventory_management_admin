import { PAYMENT_METHODS, PAYMENT_TYPES } from '../data/mockPayments.js'
import { roundGstCurrency } from './gstUtils.js'

export function getPaymentTypeTone(paymentType) {
  return paymentType === 'Customer Payment' ? 'success' : 'brand'
}

export function resolveInvoicePaymentStatus(amountPaid, grandTotal) {
  const paid = roundGstCurrency(amountPaid)
  const total = roundGstCurrency(grandTotal)
  if (paid <= 0) return 'Unpaid'
  if (paid >= total) return 'Paid'
  return 'Partially Paid'
}

export function validatePaymentForm(
  formData,
  invoice,
  existingPayments = [],
  editingPayment = null,
) {
  const errors = {}

  if (!formData.paymentType || !PAYMENT_TYPES.includes(formData.paymentType)) {
    errors.paymentType = 'Select a valid payment type.'
  }

  if (!formData.invoiceId || !invoice) {
    errors.invoiceId = 'Please select an existing invoice.'
  } else {
    if (invoice.invoiceStatus === 'Cancelled') {
      errors.invoiceId = 'Payments cannot be recorded against a cancelled invoice.'
    } else if (
      (formData.paymentType === 'Customer Payment' && invoice.invoiceType !== 'sales') ||
      (formData.paymentType === 'Supplier Payment' && invoice.invoiceType !== 'purchase')
    ) {
      errors.invoiceId = 'Selected invoice does not match the payment type.'
    }
  }

  if (!formData.paymentDate) {
    errors.paymentDate = 'Payment date is required.'
  }

  if (!formData.paymentMethod || !PAYMENT_METHODS.includes(formData.paymentMethod)) {
    errors.paymentMethod = 'Select a valid payment method.'
  }

  const amount = roundGstCurrency(formData.amount)
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Payment amount must be greater than zero.'
  } else if (invoice) {
    const editableCredit = editingPayment && editingPayment.invoiceId === invoice.id
      ? roundGstCurrency(editingPayment.amount)
      : 0
    const maxAllowed = roundGstCurrency(
      Math.max(0, (Number(invoice.outstandingAmount) || 0) + editableCredit),
    )
    if (amount > maxAllowed) {
      errors.amount = `Amount cannot exceed invoice remaining balance (₹${maxAllowed.toLocaleString('en-IN')}).`
    }
  }

  const ref = (formData.referenceNumber || '').trim()
  if (ref) {
    const duplicate = existingPayments.some(
      (p) =>
        p.id !== editingPayment?.id &&
        p.referenceNumber &&
        p.referenceNumber.trim().toUpperCase() === ref.toUpperCase(),
    )
    if (duplicate) {
      errors.referenceNumber = `Reference number "${ref}" is already recorded.`
    }
  }

  return errors
}
