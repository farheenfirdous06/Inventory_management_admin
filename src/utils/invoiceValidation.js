import { readStoredGstSettings } from '../data/mockGst.js'
import {
  calculateLineGstTotals,
  roundGstCurrency,
  splitOrderTaxBreakdown,
} from './gstUtils.js'

const INVOICE_CODE_REGEX = /^[A-Z0-9-]+$/

export function getInvoiceStatusBadgeTone(status) {
  switch (status) {
    case 'Finalized':
      return 'success'
    case 'Cancelled':
      return 'danger'
    case 'Draft':
    default:
      return 'neutral'
  }
}

export function getInvoicePaymentBadgeTone(status) {
  switch (status) {
    case 'Paid':
      return 'success'
    case 'Partially Paid':
      return 'warning'
    case 'Unpaid':
    default:
      return 'neutral'
  }
}

export function calculateSalesInvoicePricing({
  items = [],
  gstMode = 'CGST_SGST',
  gstSettings = null,
}) {
  const settings = gstSettings || readStoredGstSettings()
  const computedLines = items.map((item) => {
    const qty = Math.max(0, Number(item.quantity ?? item.orderedQty) || 0)
    const unitPrice = Math.max(0, Number(item.unitPrice ?? item.sellingPrice) || 0)
    const discountPercent = Math.min(100, Math.max(0, Number(item.discountPercent) || 0))
    const taxPercent = Math.min(100, Math.max(0, Number(item.taxPercent) || 0))

    const calc = calculateLineGstTotals({
      qty,
      unitPrice,
      discountPercent,
      taxPercent,
      calculationMethod: settings.calculationMethod,
      registrationType: settings.registrationType,
    })

    return {
      ...item,
      quantity: qty,
      orderedQty: qty,
      unitPrice,
      sellingPrice: unitPrice,
      discountPercent,
      taxPercent,
      taxableAmount: calc.lineTaxable,
      gstAmount: calc.lineTax,
      totalAmount: calc.lineTotal,
      lineSubtotal: calc.lineSubtotal,
      lineDiscount: calc.lineDiscount,
      lineTaxable: calc.lineTaxable,
      lineTax: calc.lineTax,
      lineTotal: calc.lineTotal,
    }
  })

  const subtotal = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.lineSubtotal, 0),
  )
  const totalDiscount = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.lineDiscount, 0),
  )
  const taxableAmount = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.taxableAmount, 0),
  )
  const taxTotal = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.gstAmount, 0),
  )
  const { cgstAmount, sgstAmount, igstAmount } = splitOrderTaxBreakdown(taxTotal, gstMode)
  const grandTotal = roundGstCurrency(taxableAmount + taxTotal)

  return {
    items: computedLines,
    pricing: {
      subtotal,
      itemDiscountTotal: totalDiscount,
      totalDiscount,
      overallDiscount: 0,
      taxableAmount,
      taxTotal,
      cgstAmount,
      sgstAmount,
      igstAmount,
      shippingCharges: 0,
      additionalCharges: 0,
      grandTotal,
    },
  }
}

export function calculatePurchaseInvoicePricing({
  items = [],
  gstMode = 'CGST_SGST',
  gstSettings = null,
}) {
  const settings = gstSettings || readStoredGstSettings()
  const computedLines = items.map((item) => {
    const qty = Math.max(0, Number(item.quantity) || 0)
    const purchasePrice = Math.max(0, Number(item.purchasePrice) || 0)
    const taxPercent = Math.min(100, Math.max(0, Number(item.taxPercent) || 0))

    const calc = calculateLineGstTotals({
      qty,
      unitPrice: purchasePrice,
      discountPercent: 0,
      taxPercent,
      calculationMethod: settings.calculationMethod,
      registrationType: settings.registrationType,
    })

    return {
      ...item,
      quantity: qty,
      purchasePrice,
      discountPercent: 0,
      taxPercent,
      taxableAmount: calc.lineTaxable,
      gstAmount: calc.lineTax,
      totalAmount: calc.lineTotal,
      lineSubtotal: calc.lineSubtotal,
      lineDiscount: 0,
      lineTaxable: calc.lineTaxable,
      lineTax: calc.lineTax,
      lineTotal: calc.lineTotal,
    }
  })

  const subtotal = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.lineSubtotal, 0),
  )
  const taxableAmount = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.taxableAmount, 0),
  )
  const taxTotal = roundGstCurrency(
    computedLines.reduce((sum, l) => sum + l.gstAmount, 0),
  )
  const { cgstAmount, sgstAmount, igstAmount } = splitOrderTaxBreakdown(taxTotal, gstMode)
  const grandTotal = roundGstCurrency(taxableAmount + taxTotal)

  return {
    items: computedLines,
    pricing: {
      subtotal,
      totalDiscount: 0,
      taxableAmount,
      taxTotal,
      cgstAmount,
      sgstAmount,
      igstAmount,
      grandTotal,
    },
  }
}

function validateCommonInvoiceFields(formData, existingInvoices = [], editingId = null) {
  const errors = {}

  const normalizedNumber = (formData.invoiceNumber || '').trim().toUpperCase()
  if (!normalizedNumber) {
    errors.invoiceNumber = 'Invoice number is required.'
  } else if (!INVOICE_CODE_REGEX.test(normalizedNumber)) {
    errors.invoiceNumber = 'Invoice number may contain only letters, numbers, and hyphens.'
  } else if (
    existingInvoices.some(
      (inv) =>
        inv.id !== editingId &&
        (inv.invoiceNumber || '').toUpperCase() === normalizedNumber,
    )
  ) {
    errors.invoiceNumber = `Invoice number "${normalizedNumber}" already exists.`
  }

  if (!formData.invoiceDate) {
    errors.invoiceDate = 'Invoice date is required.'
  }
  if (!formData.dueDate) {
    errors.dueDate = 'Due date is required.'
  } else if (formData.invoiceDate && formData.dueDate < formData.invoiceDate) {
    errors.dueDate = 'Due date cannot be earlier than the invoice date.'
  }

  return errors
}

export function validateSalesInvoiceForm(
  formData,
  existingInvoices = [],
  editingId = null,
  customers = [],
  products = [],
) {
  const errors = validateCommonInvoiceFields(formData, existingInvoices, editingId)

  const customer = customers.find((c) => c.id === formData.customerId)
  if (!formData.customerId || !customer) {
    errors.customerId = 'Please select a customer.'
  } else if (!editingId && customer.status !== 'Active') {
    errors.customerId = 'Inactive customers cannot be selected for new invoices.'
  }

  const items = Array.isArray(formData.items) ? formData.items : []
  if (items.length === 0) {
    errors.items = 'Add at least one product to the invoice.'
    return errors
  }

  const productsById = new Map(products.map((p) => [p.id, p]))
  const requestedByProduct = new Map()
  const lineErrors = {}

  items.forEach((item, idx) => {
    const lErr = {}
    const qty = Number(item.quantity)
    const unitPrice = Number(item.unitPrice)
    const disc = Number(item.discountPercent || 0)
    const tax = Number(item.taxPercent ?? 0)
    const product = productsById.get(item.productId)

    if (!item.productId || !product) {
      lErr.productId = 'Select a valid product.'
    }
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      lErr.quantity = 'Quantity must be a whole number greater than 0.'
    } else if (product) {
      const prevTotal = requestedByProduct.get(product.id) || 0
      const combined = prevTotal + qty
      requestedByProduct.set(product.id, combined)
      const available = Number(product.availableStock ?? product.currentStock) || 0
      if (combined > available) {
        lErr.quantity = `Exceeds available stock (${available} available).`
      }
    }

    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      lErr.unitPrice = 'Unit price must be greater than 0.'
    }
    if (!Number.isFinite(disc) || disc < 0 || disc > 100) {
      lErr.discountPercent = 'Discount must be 0–100%.'
    }
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      lErr.taxPercent = 'GST rate must be 0–100%.'
    }

    if (Object.keys(lErr).length > 0) {
      lineErrors[item.lineId || idx] = lErr
    }
  })

  if (Object.keys(lineErrors).length > 0) {
    errors.lineErrors = lineErrors
  }

  return errors
}

export function validatePurchaseInvoiceForm(
  formData,
  existingInvoices = [],
  editingId = null,
  suppliers = [],
  products = [],
) {
  const errors = validateCommonInvoiceFields(formData, existingInvoices, editingId)

  const supplier = suppliers.find((s) => s.id === formData.supplierId)
  if (!formData.supplierId || !supplier) {
    errors.supplierId = 'Please select a supplier.'
  } else if (!editingId && supplier.status !== 'Active') {
    errors.supplierId = 'Only Active suppliers can be selected for new purchase invoices.'
  }

  if (!formData.supplierInvoiceNumber || formData.supplierInvoiceNumber.trim().length < 2) {
    errors.supplierInvoiceNumber = 'Supplier invoice number is required.'
  }

  const items = Array.isArray(formData.items) ? formData.items : []
  if (items.length === 0) {
    errors.items = 'Add at least one product to the purchase invoice.'
    return errors
  }

  const productsById = new Map(products.map((p) => [p.id, p]))
  const lineErrors = {}

  items.forEach((item, idx) => {
    const lErr = {}
    const qty = Number(item.quantity)
    const price = Number(item.purchasePrice)
    const tax = Number(item.taxPercent ?? 0)
    const product = productsById.get(item.productId)

    if (!item.productId || !product) {
      lErr.productId = 'Select a valid product.'
    }
    if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) {
      lErr.quantity = 'Quantity must be a whole number greater than 0.'
    }
    if (!Number.isFinite(price) || price <= 0) {
      lErr.purchasePrice = 'Purchase price must be greater than 0.'
    }
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      lErr.taxPercent = 'GST rate must be 0–100%.'
    }

    if (Object.keys(lErr).length > 0) {
      lineErrors[item.lineId || idx] = lErr
    }
  })

  if (Object.keys(lineErrors).length > 0) {
    errors.lineErrors = lineErrors
  }

  return errors
}
