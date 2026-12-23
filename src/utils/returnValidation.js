import { RETURN_TYPES } from '../data/mockReturns.js'
import { roundGstCurrency } from './gstUtils.js'

export function getErpReturnStatusTone(status) {
  switch (status) {
    case 'Completed':
      return 'success'
    case 'Approved':
      return 'brand'
    case 'Rejected':
      return 'danger'
    case 'Pending':
    default:
      return 'warning'
  }
}

export function getReturnTypeBadgeTone(returnType) {
  return returnType === 'Sales Return' ? 'info' : 'neutral'
}

export function calculateReturnLineAmount({
  returnQty = 0,
  unitPrice = 0,
  discountPercent = 0,
  taxPercent = 0,
}) {
  const qty = Math.max(0, Number(returnQty) || 0)
  const price = Math.max(0, Number(unitPrice) || 0)
  const disc = Math.min(100, Math.max(0, Number(discountPercent) || 0))
  const tax = Math.min(100, Math.max(0, Number(taxPercent) || 0))

  const base = roundGstCurrency(qty * price * (1 - disc / 100))
  const gst = roundGstCurrency(base * (tax / 100))
  return roundGstCurrency(base + gst)
}

export function validateReturnForm(formData, originalTxn, maxReturnableByProduct = {}) {
  const errors = {}

  if (!formData.returnType || !RETURN_TYPES.includes(formData.returnType)) {
    errors.returnType = 'Select a valid return type.'
  }

  if (!formData.originalTxnId || !originalTxn) {
    errors.originalTxnId =
      formData.returnType === 'Purchase Return'
        ? 'Select an existing Purchase Order.'
        : 'Select an existing Sales Invoice.'
  }

  if (!formData.returnDate) {
    errors.returnDate = 'Return date is required.'
  }

  if (!formData.reason || !formData.reason.trim()) {
    errors.reason = 'Please select a return reason.'
  }

  const items = Array.isArray(formData.items)
    ? formData.items.filter((i) => Number(i.returnQty) > 0)
    : []

  if (items.length === 0) {
    errors.items = 'Enter a return quantity greater than zero for at least one product.'
    return errors
  }

  const lineErrors = {}
  const requestedByProduct = new Map()

  items.forEach((item, idx) => {
    const qty = Number(item.returnQty)
    const key = item.productId
    const prevSum = requestedByProduct.get(key) || 0
    const nextSum = prevSum + (Number.isFinite(qty) ? qty : 0)
    requestedByProduct.set(key, nextSum)

    if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      lineErrors[item.lineId || idx] = 'Return quantity must be a whole number greater than 0.'
    } else {
      const maxAllowed = Number(maxReturnableByProduct[key] ?? item.maxReturnableQty ?? 0)
      if (nextSum > maxAllowed) {
        lineErrors[item.lineId || idx] = `Exceeds returnable quantity (${maxAllowed} max).`
      }
    }
  })

  if (Object.keys(lineErrors).length > 0) {
    errors.lineErrors = lineErrors
  }

  return errors
}
