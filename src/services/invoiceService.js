import {
  readStoredPurchaseInvoices,
  writeStoredPurchaseInvoices,
} from '../data/mockInvoices.js'
import {
  readStoredInvoices,
  writeStoredInvoices,
} from '../data/mockSales.js'
import { resolveGstSupplyType, roundGstCurrency } from '../utils/gstUtils.js'
import {
  calculatePurchaseInvoicePricing,
  calculateSalesInvoicePricing,
  validatePurchaseInvoiceForm,
  validateSalesInvoiceForm,
} from '../utils/invoiceValidation.js'
import { listCustomers } from './customerService.js'
import { getGstSettings } from './gstService.js'
import { listProducts } from './productService.js'
import { listSuppliers } from './supplierService.js'

let invoiceCounter = 0
function nextLineId(prefix) {
  invoiceCounter += 1
  return `${prefix}-${Date.now()}-${invoiceCounter}`
}

function extractFirstValidationMessage(errors) {
  if (errors.lineErrors) {
    const firstRow = Object.values(errors.lineErrors)[0]
    if (firstRow && typeof firstRow === 'object') {
      const msg = Object.values(firstRow)[0]
      if (msg) return msg
    }
  }
  const firstVal = Object.values(errors).find((v) => typeof v === 'string' && v)
  return firstVal || 'Invalid invoice details.'
}

function resolveSeparatePaymentStatus(rawInv) {
  if (
    rawInv.paymentStatus &&
    ['Unpaid', 'Partially Paid', 'Paid'].includes(rawInv.paymentStatus)
  ) {
    return rawInv.paymentStatus
  }
  const total = roundGstCurrency(rawInv.pricing?.grandTotal ?? 0)
  const paid = roundGstCurrency(rawInv.amountPaid ?? 0)
  if (rawInv.status === 'Paid' || (total > 0 && paid >= total)) return 'Paid'
  if (rawInv.status === 'Partially Paid' || paid > 0) return 'Partially Paid'
  return 'Unpaid'
}

function resolveSeparateInvoiceStatus(rawInv) {
  if (
    rawInv.invoiceStatus &&
    ['Draft', 'Finalized', 'Cancelled'].includes(rawInv.invoiceStatus)
  ) {
    return rawInv.invoiceStatus
  }
  if (rawInv.status === 'Draft') return 'Draft'
  if (rawInv.status === 'Cancelled') return 'Cancelled'
  return 'Finalized'
}

function normalizeInvoiceRecord(raw, invoiceType) {
  const isPurchase = invoiceType === 'purchase'
  const partySnapshot = isPurchase ? raw.supplierSnapshot || {} : raw.customerSnapshot || {}
  const pricing = raw.pricing || {}
  const subtotal = roundGstCurrency(pricing.subtotal ?? 0)
  const totalDiscount = roundGstCurrency(
    pricing.totalDiscount ??
      (pricing.itemDiscountTotal || 0) + (pricing.overallDiscount || 0),
  )
  const gstAmount = roundGstCurrency(pricing.taxTotal ?? 0)
  const grandTotal = roundGstCurrency(pricing.grandTotal ?? 0)
  const taxableAmount = roundGstCurrency(
    pricing.taxableAmount ?? Math.max(0, subtotal - totalDiscount),
  )

  const items = (raw.items || []).map((item, idx) => {
    const quantity = Number(item.quantity ?? item.orderedQty) || 0
    const unitPrice = Number(
      isPurchase
        ? item.purchasePrice ?? item.unitPrice
        : item.unitPrice ?? item.sellingPrice,
    ) || 0
    const lineTaxable = roundGstCurrency(
      item.taxableAmount ??
        item.lineTaxable ??
        Math.max(0, (item.lineSubtotal ?? quantity * unitPrice) - (item.lineDiscount ?? 0)),
    )
    const lineGst = roundGstCurrency(item.gstAmount ?? item.lineTax ?? 0)
    const lineTotal = roundGstCurrency(item.totalAmount ?? item.lineTotal ?? lineTaxable + lineGst)

    return {
      ...item,
      lineId: item.lineId || `IL-${idx + 1}`,
      quantity,
      unitPrice,
      purchasePrice: unitPrice,
      taxPercent: Number(item.taxPercent) || 0,
      discountPercent: Number(item.discountPercent) || 0,
      taxableAmount: lineTaxable,
      gstAmount: lineGst,
      totalAmount: lineTotal,
    }
  })

  const invoiceStatus = resolveSeparateInvoiceStatus(raw)
  const paymentStatus = resolveSeparatePaymentStatus(raw)
  const amountPaid = roundGstCurrency(raw.amountPaid ?? 0)
  const outstandingAmount = roundGstCurrency(
    raw.outstandingAmount ?? Math.max(0, grandTotal - amountPaid),
  )

  return {
    ...raw,
    invoiceType,
    partyName: partySnapshot.name || (isPurchase ? 'Unknown Supplier' : 'Unknown Customer'),
    partyCode: partySnapshot.code || '',
    partyGstin: partySnapshot.gstin || '',
    partySnapshot,
    items,
    pricing: {
      ...pricing,
      subtotal,
      totalDiscount,
      taxableAmount,
      taxTotal: gstAmount,
      cgstAmount: roundGstCurrency(pricing.cgstAmount ?? 0),
      sgstAmount: roundGstCurrency(pricing.sgstAmount ?? 0),
      igstAmount: roundGstCurrency(pricing.igstAmount ?? 0),
      grandTotal,
    },
    subtotal,
    gstAmount,
    grandTotal,
    invoiceStatus,
    paymentStatus,
    amountPaid,
    outstandingAmount,
  }
}

export function listSalesInvoices() {
  return readStoredInvoices()
    .map((inv) => normalizeInvoiceRecord(inv, 'sales'))
    .sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || '') || b.id.localeCompare(a.id))
}

export function listPurchaseInvoices() {
  return readStoredPurchaseInvoices()
    .map((inv) => normalizeInvoiceRecord(inv, 'purchase'))
    .sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || '') || b.id.localeCompare(a.id))
}

export function listAllInvoices() {
  return [...listSalesInvoices(), ...listPurchaseInvoices()]
}

export function listInvoicesByCategory(
  category = 'sales',
  { search = '', invoiceStatus = 'All', paymentStatus = 'All', dateFrom = '', dateTo = '' } = {},
) {
  const source = category === 'purchase' ? listPurchaseInvoices() : listSalesInvoices()
  const q = search.trim().toLowerCase()

  return source.filter((inv) => {
    if (invoiceStatus !== 'All' && inv.invoiceStatus !== invoiceStatus) return false
    if (paymentStatus !== 'All' && inv.paymentStatus !== paymentStatus) return false
    if (dateFrom && (inv.invoiceDate || '') < dateFrom) return false
    if (dateTo && (inv.invoiceDate || '') > dateTo) return false
    if (q) {
      const hay = [
        inv.invoiceNumber,
        inv.partyName,
        inv.partyGstin,
        inv.orderNumber,
        inv.poNumber,
        inv.supplierInvoiceNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function getInvoiceRecordById(invoiceId) {
  const salesMatch = listSalesInvoices().find((inv) => inv.id === invoiceId)
  if (salesMatch) return salesMatch
  const purchaseMatch = listPurchaseInvoices().find((inv) => inv.id === invoiceId)
  return purchaseMatch || null
}

export function generateNextInvoiceCode(type = 'sales') {
  if (type === 'purchase') {
    const existing = readStoredPurchaseInvoices()
    const maxNum = existing.reduce((max, inv) => {
      const match = /(\d+)$/.exec(inv.invoiceNumber || inv.id)
      const num = match ? Number(match[1]) : 6000
      return Math.max(max, num)
    }, 6003)
    return `PINV-2026-${maxNum + 1}`
  }

  const existing = readStoredInvoices()
  const maxNum = existing.reduce((max, inv) => {
    const match = /(\d+)$/.exec(inv.invoiceNumber || inv.id)
    const num = match ? Number(match[1]) : 5000
    return Math.max(max, num)
  }, 5007)
  return `INV-2026-${maxNum + 1}`
}

export function resolvePartyGstMode(party) {
  const settings = getGstSettings()
  return resolveGstSupplyType(settings.state, party?.state)
}

function buildCustomerSnapshot(customer) {
  return {
    id: customer.id,
    name: customer.name,
    code: customer.code,
    customerType: customer.customerType || 'Business',
    email: customer.email || '',
    phone: customer.phone || '',
    gstin: customer.gstin || '',
    state: customer.state || '',
    billingAddress: customer.billingAddress || customer.locationLabel || '',
    shippingAddress: customer.shippingAddress || customer.billingAddress || '',
  }
}

function buildSupplierSnapshot(supplier) {
  return {
    id: supplier.id,
    name: supplier.name,
    code: supplier.code,
    primaryContactName: supplier.primaryContactName || '',
    email: supplier.email || '',
    phone: supplier.phone || '',
    gstin: supplier.gstin || '',
    state: supplier.state || '',
    billingAddress: supplier.billingAddress || supplier.locationLabel || '',
  }
}

function enrichLineProductMetadata(items, products, isPurchase) {
  const productsById = new Map(products.map((p) => [p.id, p]))
  return items.map((item) => {
    const prod = productsById.get(item.productId)
    return {
      ...item,
      lineId: item.lineId || nextLineId(isPurchase ? 'PIL' : 'SIL'),
      productName: prod?.name || item.productName || '',
      sku: prod?.sku || item.sku || '',
      unit: prod?.unit || item.unit || 'Piece',
    }
  })
}

export function createSalesInvoice(payload, { finalize = false } = {}) {
  const existingSales = readStoredInvoices()
  const allExisting = listAllInvoices()
  const customers = listCustomers()
  const products = listProducts()

  const errors = validateSalesInvoiceForm(payload, allExisting, null, customers, products)
  if (Object.keys(errors).length > 0) {
    const err = new Error(extractFirstValidationMessage(errors))
    err.validationErrors = errors
    throw err
  }

  const customer = customers.find((c) => c.id === payload.customerId)
  const gstSettings = getGstSettings()
  const gstMode = resolvePartyGstMode(customer)
  const enrichedItems = enrichLineProductMetadata(payload.items, products, false)
  const calculated = calculateSalesInvoicePricing({
    items: enrichedItems,
    gstMode,
    gstSettings,
  })

  const invoiceNumber = payload.invoiceNumber.trim().toUpperCase()
  const invoiceStatus = finalize ? 'Finalized' : 'Draft'
  const now = new Date().toISOString()

  const newInvoice = {
    id: invoiceNumber,
    invoiceNumber,
    invoiceType: 'sales',
    salesOrderId: null,
    orderNumber: null,
    customerId: customer.id,
    customerSnapshot: buildCustomerSnapshot(customer),
    invoiceDate: payload.invoiceDate,
    dueDate: payload.dueDate,
    gstMode,
    calculationMethod: gstSettings.calculationMethod,
    registrationType: gstSettings.registrationType,
    items: calculated.items,
    pricing: calculated.pricing,
    amountPaid: 0,
    outstandingAmount: calculated.pricing.grandTotal,
    invoiceStatus,
    paymentStatus: 'Unpaid',
    status: invoiceStatus === 'Draft' ? 'Draft' : 'Issued',
    cancellationReason: '',
    createdAt: now,
    updatedAt: now,
  }

  writeStoredInvoices([newInvoice, ...existingSales])
  return getInvoiceRecordById(newInvoice.id)
}

export function updateSalesInvoice(invoiceId, payload, { finalize = false } = {}) {
  const existingSales = readStoredInvoices()
  const idx = existingSales.findIndex((inv) => inv.id === invoiceId)
  if (idx === -1) throw new Error('Sales invoice not found.')

  const current = normalizeInvoiceRecord(existingSales[idx], 'sales')
  if (current.invoiceStatus !== 'Draft') {
    throw new Error('Finalized or cancelled invoices cannot be edited.')
  }

  const allExisting = listAllInvoices()
  const customers = listCustomers()
  const products = listProducts()

  const errors = validateSalesInvoiceForm(payload, allExisting, invoiceId, customers, products)
  if (Object.keys(errors).length > 0) {
    const err = new Error(extractFirstValidationMessage(errors))
    err.validationErrors = errors
    throw err
  }

  const customer = customers.find((c) => c.id === payload.customerId)
  const gstSettings = getGstSettings()
  const gstMode = resolvePartyGstMode(customer)
  const enrichedItems = enrichLineProductMetadata(payload.items, products, false)
  const calculated = calculateSalesInvoicePricing({
    items: enrichedItems,
    gstMode,
    gstSettings,
  })

  const invoiceNumber = payload.invoiceNumber.trim().toUpperCase()
  const nextInvoiceStatus = finalize ? 'Finalized' : 'Draft'
  const grandTotal = calculated.pricing.grandTotal
  const amountPaid = current.amountPaid || 0
  const outstandingAmount = roundGstCurrency(Math.max(0, grandTotal - amountPaid))

  const updated = {
    ...existingSales[idx],
    invoiceNumber,
    customerId: customer.id,
    customerSnapshot: buildCustomerSnapshot(customer),
    invoiceDate: payload.invoiceDate,
    dueDate: payload.dueDate,
    gstMode,
    calculationMethod: gstSettings.calculationMethod,
    registrationType: gstSettings.registrationType,
    items: calculated.items,
    pricing: calculated.pricing,
    outstandingAmount,
    invoiceStatus: nextInvoiceStatus,
    status: nextInvoiceStatus === 'Draft' ? 'Draft' : 'Issued',
    updatedAt: new Date().toISOString(),
  }

  const next = [...existingSales]
  next[idx] = updated
  writeStoredInvoices(next)
  return getInvoiceRecordById(invoiceId)
}

export function createPurchaseInvoice(payload, { finalize = false } = {}) {
  const existingPurchase = readStoredPurchaseInvoices()
  const allExisting = listAllInvoices()
  const suppliers = listSuppliers()
  const products = listProducts()

  const errors = validatePurchaseInvoiceForm(payload, allExisting, null, suppliers, products)
  if (Object.keys(errors).length > 0) {
    const err = new Error(extractFirstValidationMessage(errors))
    err.validationErrors = errors
    throw err
  }

  const supplier = suppliers.find((s) => s.id === payload.supplierId)
  const gstSettings = getGstSettings()
  const gstMode = resolvePartyGstMode(supplier)
  const enrichedItems = enrichLineProductMetadata(payload.items, products, true)
  const calculated = calculatePurchaseInvoicePricing({
    items: enrichedItems,
    gstMode,
    gstSettings,
  })

  const invoiceNumber = payload.invoiceNumber.trim().toUpperCase()
  const invoiceStatus = finalize ? 'Finalized' : 'Draft'
  const now = new Date().toISOString()

  const newInvoice = {
    id: invoiceNumber,
    invoiceNumber,
    invoiceType: 'purchase',
    purchaseOrderId: null,
    poNumber: null,
    supplierInvoiceNumber: payload.supplierInvoiceNumber.trim(),
    supplierId: supplier.id,
    supplierSnapshot: buildSupplierSnapshot(supplier),
    invoiceDate: payload.invoiceDate,
    dueDate: payload.dueDate,
    gstMode,
    calculationMethod: gstSettings.calculationMethod,
    registrationType: gstSettings.registrationType,
    items: calculated.items,
    pricing: calculated.pricing,
    invoiceStatus,
    paymentStatus: 'Unpaid',
    amountPaid: 0,
    outstandingAmount: calculated.pricing.grandTotal,
    cancellationReason: '',
    createdAt: now,
    updatedAt: now,
  }

  writeStoredPurchaseInvoices([newInvoice, ...existingPurchase])
  return getInvoiceRecordById(newInvoice.id)
}

export function updatePurchaseInvoice(invoiceId, payload, { finalize = false } = {}) {
  const existingPurchase = readStoredPurchaseInvoices()
  const idx = existingPurchase.findIndex((inv) => inv.id === invoiceId)
  if (idx === -1) throw new Error('Purchase invoice not found.')

  const current = normalizeInvoiceRecord(existingPurchase[idx], 'purchase')
  if (current.invoiceStatus !== 'Draft') {
    throw new Error('Finalized or cancelled invoices cannot be edited.')
  }

  const allExisting = listAllInvoices()
  const suppliers = listSuppliers()
  const products = listProducts()

  const errors = validatePurchaseInvoiceForm(payload, allExisting, invoiceId, suppliers, products)
  if (Object.keys(errors).length > 0) {
    const err = new Error(extractFirstValidationMessage(errors))
    err.validationErrors = errors
    throw err
  }

  const supplier = suppliers.find((s) => s.id === payload.supplierId)
  const gstSettings = getGstSettings()
  const gstMode = resolvePartyGstMode(supplier)
  const enrichedItems = enrichLineProductMetadata(payload.items, products, true)
  const calculated = calculatePurchaseInvoicePricing({
    items: enrichedItems,
    gstMode,
    gstSettings,
  })

  const invoiceNumber = payload.invoiceNumber.trim().toUpperCase()
  const nextInvoiceStatus = finalize ? 'Finalized' : 'Draft'

  const updated = {
    ...existingPurchase[idx],
    invoiceNumber,
    supplierInvoiceNumber: payload.supplierInvoiceNumber.trim(),
    supplierId: supplier.id,
    supplierSnapshot: buildSupplierSnapshot(supplier),
    invoiceDate: payload.invoiceDate,
    dueDate: payload.dueDate,
    gstMode,
    calculationMethod: gstSettings.calculationMethod,
    registrationType: gstSettings.registrationType,
    items: calculated.items,
    pricing: calculated.pricing,
    outstandingAmount: calculated.pricing.grandTotal,
    invoiceStatus: nextInvoiceStatus,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existingPurchase]
  next[idx] = updated
  writeStoredPurchaseInvoices(next)
  return getInvoiceRecordById(invoiceId)
}

export function finalizeInvoice(invoiceId) {
  const existing = getInvoiceRecordById(invoiceId)
  if (!existing) throw new Error('Invoice not found.')
  if (existing.invoiceStatus !== 'Draft') {
    throw new Error('Only Draft invoices can be finalized.')
  }

  if (existing.invoiceType === 'sales') {
    const customers = listCustomers()
    const products = listProducts()
    const errors = validateSalesInvoiceForm(
      existing,
      listAllInvoices(),
      invoiceId,
      customers,
      products,
    )
    if (Object.keys(errors).length > 0) {
      throw new Error(
        errors.lineErrors
          ? Object.values(Object.values(errors.lineErrors)[0])[0]
          : Object.values(errors)[0],
      )
    }

    const salesList = readStoredInvoices()
    const idx = salesList.findIndex((i) => i.id === invoiceId)
    const next = [...salesList]
    const payStatus = resolveSeparatePaymentStatus(salesList[idx])
    next[idx] = {
      ...salesList[idx],
      invoiceStatus: 'Finalized',
      paymentStatus: payStatus,
      status:
        payStatus === 'Paid'
          ? 'Paid'
          : payStatus === 'Partially Paid'
            ? 'Partially Paid'
            : 'Issued',
      updatedAt: new Date().toISOString(),
    }
    writeStoredInvoices(next)
    return getInvoiceRecordById(invoiceId)
  }

  const purchaseList = readStoredPurchaseInvoices()
  const idx = purchaseList.findIndex((i) => i.id === invoiceId)
  const next = [...purchaseList]
  next[idx] = {
    ...purchaseList[idx],
    invoiceStatus: 'Finalized',
    updatedAt: new Date().toISOString(),
  }
  writeStoredPurchaseInvoices(next)
  return getInvoiceRecordById(invoiceId)
}

export function cancelInvoice(invoiceId, reason = '') {
  const existing = getInvoiceRecordById(invoiceId)
  if (!existing) throw new Error('Invoice not found.')
  if (existing.invoiceStatus === 'Cancelled') {
    throw new Error('Invoice is already cancelled.')
  }

  const now = new Date().toISOString()
  if (existing.invoiceType === 'sales') {
    const salesList = readStoredInvoices()
    const idx = salesList.findIndex((i) => i.id === invoiceId)
    const next = [...salesList]
    next[idx] = {
      ...salesList[idx],
      invoiceStatus: 'Cancelled',
      status: 'Cancelled',
      cancellationReason: reason.trim(),
      updatedAt: now,
    }
    writeStoredInvoices(next)
    return getInvoiceRecordById(invoiceId)
  }

  const purchaseList = readStoredPurchaseInvoices()
  const idx = purchaseList.findIndex((i) => i.id === invoiceId)
  const next = [...purchaseList]
  next[idx] = {
    ...purchaseList[idx],
    invoiceStatus: 'Cancelled',
    cancellationReason: reason.trim(),
    updatedAt: now,
  }
  writeStoredPurchaseInvoices(next)
  return getInvoiceRecordById(invoiceId)
}
