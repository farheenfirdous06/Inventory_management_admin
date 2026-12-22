import { readStoredGstSettings } from '../data/mockGst.js'
import {
  calculateLineGstTotals,
  roundGstCurrency,
  splitOrderTaxBreakdown,
} from './gstUtils.js'

export function roundCurrency(value) {
  return roundGstCurrency(value)
}

export function getPoStatusTone(status) {
  switch (status) {
    case 'Received':
    case 'Approved':
      return 'success'
    case 'Ordered':
    case 'Partially Received':
      return 'brand'
    case 'Pending Approval':
      return 'warning'
    case 'Rejected':
    case 'Cancelled':
      return 'danger'
    case 'Draft':
    default:
      return 'neutral'
  }
}

export function getPaymentStatusTone(status) {
  if (status === 'Paid') return 'success'
  if (status === 'Partially Paid') return 'warning'
  return 'neutral'
}

export function getDeliveryStatusTone(status) {
  if (status === 'Delivered') return 'success'
  if (status === 'Partially Received' || status === 'In Transit') return 'brand'
  if (status === 'Cancelled') return 'danger'
  return 'neutral'
}

export function calculateLineItemTotals(item, gstSettings = null) {
  const settings = gstSettings || readStoredGstSettings()
  return calculateLineGstTotals({
    qty: item.orderedQty,
    unitPrice: item.purchasePrice,
    discountPercent: item.discountPercent,
    taxPercent: item.taxPercent,
    calculationMethod: settings.calculationMethod,
    registrationType: settings.registrationType,
  })
}

export function calculatePurchaseOrderPricing({
  items = [],
  overallDiscount = 0,
  shippingCharges = 0,
  additionalCharges = 0,
  gstMode = 'CGST_SGST',
  gstSettings = null,
}) {
  const settings = gstSettings || readStoredGstSettings()
  const computedLines = items.map((item) => ({
    ...item,
    ...calculateLineItemTotals(item, settings),
  }))

  const subtotal = roundCurrency(
    computedLines.reduce((sum, l) => sum + l.lineSubtotal, 0),
  )
  const itemDiscountTotal = roundCurrency(
    computedLines.reduce((sum, l) => sum + l.lineDiscount, 0),
  )
  const netBeforeOverallDiscount = roundCurrency(
    Math.max(0, subtotal - itemDiscountTotal),
  )
  const clampedOverallDiscount = roundCurrency(
    Math.min(netBeforeOverallDiscount, Math.max(0, Number(overallDiscount) || 0)),
  )
  const netAfterOverallDiscount = roundCurrency(
    Math.max(0, netBeforeOverallDiscount - clampedOverallDiscount),
  )
  const overallDiscountRatio =
    netBeforeOverallDiscount > 0
      ? netAfterOverallDiscount / netBeforeOverallDiscount
      : 1

  const lineTaxableTotal = roundCurrency(
    computedLines.reduce((sum, l) => sum + l.lineTaxable, 0),
  )
  const taxableAmount =
    settings.calculationMethod === 'Inclusive'
      ? roundCurrency(lineTaxableTotal * overallDiscountRatio)
      : netAfterOverallDiscount

  const rawItemTaxTotal = computedLines.reduce((sum, l) => sum + l.lineTax, 0)
  const taxTotal = roundCurrency(rawItemTaxTotal * overallDiscountRatio)
  const { cgstAmount, sgstAmount, igstAmount } = splitOrderTaxBreakdown(taxTotal, gstMode)

  const shipping = roundCurrency(Math.max(0, Number(shippingCharges) || 0))
  const additional = roundCurrency(Math.max(0, Number(additionalCharges) || 0))
  const grandTotal = roundCurrency(taxableAmount + taxTotal + shipping + additional)

  return {
    items: computedLines,
    pricing: {
      subtotal,
      itemDiscountTotal,
      overallDiscount: clampedOverallDiscount,
      taxableAmount,
      taxTotal,
      cgstAmount,
      sgstAmount,
      igstAmount,
      shippingCharges: shipping,
      additionalCharges: additional,
      grandTotal,
    },
  }
}

export function validatePurchaseOrderForm(
  formData,
  existingPOs = [],
  editingId = null,
  suppliers = [],
) {
  const errors = {}

  const supplier = suppliers.find((s) => s.id === formData.supplierId)
  if (!formData.supplierId || !supplier) {
    errors.supplierId = 'Please select a valid supplier.'
  } else if (!editingId && supplier.status !== 'Active') {
    errors.supplierId = 'Only Active suppliers can be selected for new Purchase Orders.'
  }

  const normalizedPoNumber = (formData.poNumber || '').trim().toUpperCase()
  if (!normalizedPoNumber) {
    errors.poNumber = 'Purchase Order number is required.'
  } else if (!/^[A-Z0-9-]+$/.test(normalizedPoNumber)) {
    errors.poNumber = 'PO number may contain only letters, numbers, and hyphens.'
  } else if (
    existingPOs.some(
      (po) => po.id !== editingId && po.poNumber.toUpperCase() === normalizedPoNumber,
    )
  ) {
    errors.poNumber = `PO number "${normalizedPoNumber}" already exists.`
  }

  if (!formData.orderDate) {
    errors.orderDate = 'Order date is required.'
  }
  if (!formData.expectedDeliveryDate) {
    errors.expectedDeliveryDate = 'Expected delivery date is required.'
  } else if (
    formData.orderDate &&
    formData.expectedDeliveryDate < formData.orderDate
  ) {
    errors.expectedDeliveryDate =
      'Expected delivery date cannot be earlier than the order date.'
  }

  if (!formData.warehouse) {
    errors.warehouse = 'Select a receiving warehouse.'
  }

  const items = Array.isArray(formData.items) ? formData.items : []
  if (items.length === 0) {
    errors.items = 'Add at least one product to the Purchase Order.'
  } else {
    const lineErrors = {}
    items.forEach((item, idx) => {
      const lErr = {}
      const qty = Number(item.orderedQty)
      const price = Number(item.purchasePrice)
      const disc = Number(item.discountPercent || 0)
      const tax = Number(item.taxPercent || 0)

      if (!item.productId) lErr.productId = 'Select a product.'
      if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
        lErr.orderedQty = 'Enter a whole quantity greater than 0.'
      }
      if (!Number.isFinite(price) || price < 0) {
        lErr.purchasePrice = 'Purchase price must be 0 or greater.'
      }
      if (!Number.isFinite(disc) || disc < 0 || disc > 100) {
        lErr.discountPercent = 'Discount must be 0–100%.'
      }
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        lErr.taxPercent = 'Tax must be 0–100%.'
      }

      if (Object.keys(lErr).length > 0) {
        lineErrors[item.lineId || idx] = lErr
      }
    })
    if (Object.keys(lineErrors).length > 0) {
      errors.lineErrors = lineErrors
    }
  }

  const shipping = Number(formData.shippingCharges || 0)
  const additional = Number(formData.additionalCharges || 0)
  const overallDisc = Number(formData.overallDiscount || 0)
  if (!Number.isFinite(shipping) || shipping < 0) {
    errors.shippingCharges = 'Shipping charges must be 0 or greater.'
  }
  if (!Number.isFinite(additional) || additional < 0) {
    errors.additionalCharges = 'Additional charges must be 0 or greater.'
  }
  if (!Number.isFinite(overallDisc) || overallDisc < 0) {
    errors.overallDiscount = 'Overall discount must be 0 or greater.'
  }

  const { pricing } = calculatePurchaseOrderPricing({
    items,
    overallDiscount: formData.overallDiscount,
    shippingCharges: formData.shippingCharges,
    additionalCharges: formData.additionalCharges,
    gstMode: formData.gstMode,
  })

  const advance = Number(formData.advancePayment || 0)
  if (!Number.isFinite(advance) || advance < 0) {
    errors.advancePayment = 'Advance payment must be 0 or greater.'
  } else if (advance > pricing.grandTotal) {
    errors.advancePayment = 'Advance payment cannot exceed the Grand Total.'
  }

  return errors
}

export function validateGoodsReceipt(po, receiptLines = [], receivingDate = '') {
  const errors = {}
  if (!po) {
    errors.form = 'Purchase order not found.'
    return errors
  }

  if (['Cancelled', 'Rejected'].includes(po.status)) {
    errors.form = `Cannot receive goods for a ${po.status} purchase order.`
    return errors
  }

  if (['Draft', 'Pending Approval'].includes(po.status)) {
    errors.form = 'Purchase order must be Approved or Ordered before receiving goods.'
    return errors
  }

  if (po.status === 'Received') {
    errors.form = 'All items on this purchase order have already been received.'
    return errors
  }

  if (!receivingDate) {
    errors.receivingDate = 'Receiving date is required.'
  }

  let totalProcessed = 0
  const lineErrors = {}
  receiptLines.forEach((line) => {
    const poItem = po.items.find((i) => i.lineId === line.lineId)
    if (!poItem) return
    const remaining = Math.max(0, poItem.orderedQty - (poItem.receivedQty || 0))
    const accepted = Number(line.acceptedQty || 0)
    const damaged = Number(line.damagedQty || 0)

    if (!Number.isFinite(accepted) || accepted < 0 || !Number.isInteger(accepted)) {
      lineErrors[line.lineId] = 'Accepted quantity must be a whole number >= 0.'
    } else if (accepted > remaining) {
      lineErrors[line.lineId] = `Cannot receive ${accepted}; only ${remaining} remaining.`
    } else if (!Number.isFinite(damaged) || damaged < 0 || !Number.isInteger(damaged)) {
      lineErrors[line.lineId] = 'Damaged quantity must be a whole number >= 0.'
    } else if (accepted + damaged > remaining && remaining > 0) {
      // Allow noting damaged units up to remaining if rejected on dock, or require accepted <= remaining
      lineErrors[line.lineId] = `Accepted + damaged (${accepted + damaged}) exceeds remaining (${remaining}).`
    }

    totalProcessed += accepted + damaged
  })

  if (Object.keys(lineErrors).length > 0) {
    errors.lineErrors = lineErrors
  }

  if (totalProcessed <= 0 && !errors.form) {
    errors.form = 'Enter at least 1 received or inspected unit across the items.'
  }

  return errors
}

export function validatePaymentEntry(po, paymentForm) {
  const errors = {}
  if (!po) {
    errors.form = 'Purchase order not found.'
    return errors
  }
  if (['Cancelled', 'Rejected'].includes(po.status)) {
    errors.form = `Cannot record payment on a ${po.status} purchase order.`
    return errors
  }

  const amount = roundCurrency(Number(paymentForm.amount))
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Enter a payment amount greater than ₹0.'
  } else if (amount > roundCurrency(po.remainingBalance)) {
    errors.amount = `Payment cannot exceed remaining balance of ₹${po.remainingBalance}.`
  }

  if (!paymentForm.date) {
    errors.date = 'Payment date is required.'
  }
  if (!paymentForm.method) {
    errors.method = 'Select a payment method.'
  }

  return errors
}
