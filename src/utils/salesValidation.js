import { readStoredGstSettings } from '../data/mockGst.js'
import {
  calculateLineGstTotals,
  splitOrderTaxBreakdown,
} from './gstUtils.js'
import { roundCurrency } from './purchaseValidation.js'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
const PHONE_DIGITS_REGEX = /^\+?[0-9\s()-]{8,20}$/
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const CODE_REGEX = /^[A-Z0-9-]+$/
const PIN_REGEX = /^[A-Za-z0-9\s-]{4,10}$/

export function getSoStatusTone(status) {
  switch (status) {
    case 'Delivered':
    case 'Confirmed':
      return 'success'
    case 'Processing':
    case 'Packed':
    case 'Shipped':
      return 'brand'
    case 'Pending Confirmation':
    case 'Returned':
      return 'warning'
    case 'Cancelled':
      return 'danger'
    case 'Draft':
    default:
      return 'neutral'
  }
}

export function getInvoiceStatusTone(status) {
  switch (status) {
    case 'Paid':
      return 'success'
    case 'Issued':
      return 'brand'
    case 'Partially Paid':
      return 'warning'
    case 'Overdue':
    case 'Cancelled':
      return 'danger'
    case 'Draft':
    default:
      return 'neutral'
  }
}

export function getReturnStatusTone(status) {
  if (status === 'Completed' || status === 'Refunded') return 'success'
  if (status === 'Approved') return 'brand'
  return 'warning'
}

export function isValidPhone(value) {
  if (!value || !PHONE_DIGITS_REGEX.test(value.trim())) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

export function validateCustomerForm(formData, existingCustomers = [], editingId = null) {
  const errors = {}

  if (!formData.name || formData.name.trim().length < 2) {
    errors.name = 'Customer name must be at least 2 characters.'
  }

  const normalizedCode = (formData.code || '').trim().toUpperCase()
  if (!normalizedCode) {
    errors.code = 'Customer code is required.'
  } else if (!CODE_REGEX.test(normalizedCode)) {
    errors.code = 'Customer code may contain only letters, numbers, and hyphens.'
  } else if (
    existingCustomers.some(
      (c) => c.id !== editingId && c.code.toUpperCase() === normalizedCode,
    )
  ) {
    errors.code = `Customer code "${normalizedCode}" is already in use.`
  }

  if (!formData.email || !EMAIL_REGEX.test(formData.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!isValidPhone(formData.phone)) {
    errors.phone = 'Enter a valid 10–15 digit phone number.'
  }

  if (formData.altPhone && formData.altPhone.trim() && !isValidPhone(formData.altPhone)) {
    errors.altPhone = 'Alternative phone must be a valid 10–15 digit number.'
  }

  const gstin = (formData.gstin || '').trim().toUpperCase()
  if (gstin && !GSTIN_REGEX.test(gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN (e.g. 27AAACR5055K1Z1).'
  }

  if (!formData.city || !formData.city.trim()) {
    errors.city = 'City is required.'
  }

  if (formData.pinCode && formData.pinCode.trim() && !PIN_REGEX.test(formData.pinCode.trim())) {
    errors.pinCode = 'PIN / postal code must be 4–10 characters.'
  }

  return errors
}

export function calculateSalesLineTotals(item, gstSettings = null) {
  const settings = gstSettings || readStoredGstSettings()
  return calculateLineGstTotals({
    qty: item.orderedQty,
    unitPrice: item.sellingPrice,
    discountPercent: item.discountPercent,
    taxPercent: item.taxPercent,
    calculationMethod: settings.calculationMethod,
    registrationType: settings.registrationType,
  })
}

export function calculateSalesOrderPricing({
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
    ...calculateSalesLineTotals(item, settings),
  }))

  const subtotal = roundCurrency(
    computedLines.reduce((sum, l) => sum + l.lineSubtotal, 0),
  )
  const itemDiscountTotal = roundCurrency(
    computedLines.reduce((sum, l) => sum + l.lineDiscount, 0),
  )
  const netBeforeOverall = roundCurrency(Math.max(0, subtotal - itemDiscountTotal))
  const clampedOverall = roundCurrency(
    Math.min(netBeforeOverall, Math.max(0, Number(overallDiscount) || 0)),
  )
  const netAfterOverall = roundCurrency(Math.max(0, netBeforeOverall - clampedOverall))
  const ratio = netBeforeOverall > 0 ? netAfterOverall / netBeforeOverall : 1

  const lineTaxableTotal = roundCurrency(
    computedLines.reduce((sum, l) => sum + l.lineTaxable, 0),
  )
  const taxableAmount =
    settings.calculationMethod === 'Inclusive'
      ? roundCurrency(lineTaxableTotal * ratio)
      : netAfterOverall

  const rawTax = computedLines.reduce((sum, l) => sum + l.lineTax, 0)
  const taxTotal = roundCurrency(rawTax * ratio)
  const { cgstAmount, sgstAmount, igstAmount } = splitOrderTaxBreakdown(taxTotal, gstMode)

  const shipping = roundCurrency(Math.max(0, Number(shippingCharges) || 0))
  const additional = roundCurrency(Math.max(0, Number(additionalCharges) || 0))
  const grandTotal = roundCurrency(taxableAmount + taxTotal + shipping + additional)

  return {
    items: computedLines,
    pricing: {
      subtotal,
      itemDiscountTotal,
      overallDiscount: clampedOverall,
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

export function validateSalesOrderForm(
  formData,
  existingOrders = [],
  editingId = null,
  customers = [],
  products = [],
) {
  const errors = {}

  const customer = customers.find((c) => c.id === formData.customerId)
  if (!formData.customerId || !customer) {
    errors.customerId = 'Please select a valid customer.'
  } else if (!editingId && customer.status !== 'Active') {
    errors.customerId = 'Inactive customers cannot be selected for new sales orders.'
  }

  const normalizedNumber = (formData.orderNumber || '').trim().toUpperCase()
  if (!normalizedNumber) {
    errors.orderNumber = 'Sales order number is required.'
  } else if (!CODE_REGEX.test(normalizedNumber)) {
    errors.orderNumber = 'Order number may contain only letters, numbers, and hyphens.'
  } else if (
    existingOrders.some(
      (o) => o.id !== editingId && o.orderNumber.toUpperCase() === normalizedNumber,
    )
  ) {
    errors.orderNumber = `Sales order number "${normalizedNumber}" already exists.`
  }

  if (!formData.orderDate) errors.orderDate = 'Order date is required.'
  if (!formData.expectedDeliveryDate) {
    errors.expectedDeliveryDate = 'Expected delivery date is required.'
  } else if (formData.orderDate && formData.expectedDeliveryDate < formData.orderDate) {
    errors.expectedDeliveryDate = 'Delivery date cannot be earlier than order date.'
  }
  if (!formData.warehouse) errors.warehouse = 'Select a dispatch warehouse.'

  const existingOrder = editingId ? existingOrders.find((o) => o.id === editingId) : null
  const productsMap = new Map(products.map((p) => [p.id, p]))
  const items = Array.isArray(formData.items) ? formData.items : []

  if (items.length === 0) {
    errors.items = 'Add at least one product to the Sales Order.'
  } else {
    const lineErrors = {}
    items.forEach((item, idx) => {
      const lErr = {}
      const qty = Number(item.orderedQty)
      const price = Number(item.sellingPrice)
      const disc = Number(item.discountPercent || 0)
      const tax = Number(item.taxPercent || 0)

      const product = productsMap.get(item.productId)
      const ownReserved =
        existingOrder?.stockState === 'reserved'
          ? Number(
              existingOrder.items.find((i) => i.productId === item.productId)?.orderedQty || 0,
            )
          : 0
      const sellable = product
        ? Math.max(0, (Number(product.currentStock) || 0) - (Number(product.reservedStock) || 0) + ownReserved)
        : 0

      if (!item.productId || !product) {
        lErr.productId = 'Select a valid product.'
      } else if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
        lErr.orderedQty = 'Quantity must be a whole number > 0.'
      } else if (qty > sellable) {
        lErr.orderedQty = `Exceeds available stock (${sellable} ${product.unit || 'available'}).`
      }

      if (!Number.isFinite(price) || price < 0) {
        lErr.sellingPrice = 'Selling price must be 0 or greater.'
      }
      if (!Number.isFinite(disc) || disc < 0 || disc > 100) {
        lErr.discountPercent = 'Discount must be 0–100%.'
      }
      if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
        lErr.taxPercent = 'GST % must be 0–100%.'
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
  if (!Number.isFinite(shipping) || shipping < 0) errors.shippingCharges = 'Invalid shipping charge.'
  if (!Number.isFinite(additional) || additional < 0) errors.additionalCharges = 'Invalid additional charge.'
  if (!Number.isFinite(overallDisc) || overallDisc < 0) errors.overallDiscount = 'Invalid overall discount.'

  const { pricing } = calculateSalesOrderPricing({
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
    errors.advancePayment = 'Advance payment cannot exceed Grand Total.'
  }

  return errors
}

export function validateSalesPaymentEntry(order, paymentForm) {
  const errors = {}
  if (!order) {
    errors.form = 'Sales order not found.'
    return errors
  }
  if (order.status === 'Cancelled') {
    errors.form = 'Cannot record payment for a Cancelled order.'
    return errors
  }

  const amount = roundCurrency(Number(paymentForm.amount))
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Enter a payment amount greater than ₹0.'
  } else if (amount > roundCurrency(order.remainingBalance)) {
    errors.amount = `Payment cannot exceed remaining balance of ₹${order.remainingBalance}.`
  }

  if (!paymentForm.date) errors.date = 'Payment date is required.'
  if (!paymentForm.method) errors.method = 'Select a payment method.'

  return errors
}

export function validateSalesReturnForm(order, returnLines = [], returnForm = {}) {
  const errors = {}
  if (!order) {
    errors.form = 'Sales order not found.'
    return errors
  }
  if (!['Delivered', 'Returned'].includes(order.status)) {
    errors.form = 'Sales returns can only be processed for Delivered orders.'
    return errors
  }
  if (!returnForm.returnDate) errors.returnDate = 'Return date is required.'
  if (!returnForm.reason || returnForm.reason.trim().length < 3) {
    errors.reason = 'Please enter a return reason.'
  }

  let totalReturnedNow = 0
  const lineErrors = {}
  returnLines.forEach((line) => {
    const soItem = order.items.find((i) => i.lineId === line.lineId)
    if (!soItem) return
    const returnable = Math.max(0, (soItem.orderedQty || 0) - (soItem.returnedQty || 0))
    const qty = Number(line.returnQty || 0)
    if (!Number.isFinite(qty) || qty < 0 || !Number.isInteger(qty)) {
      lineErrors[line.lineId] = 'Return quantity must be a whole number >= 0.'
    } else if (qty > returnable) {
      lineErrors[line.lineId] = `Cannot return ${qty}; only ${returnable} eligible.`
    }
    totalReturnedNow += qty
  })

  if (Object.keys(lineErrors).length > 0) errors.lineErrors = lineErrors
  if (totalReturnedNow <= 0 && !errors.form) {
    errors.form = 'Enter at least 1 unit to return.'
  }

  return errors
}
