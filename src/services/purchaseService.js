import {
  readStoredPurchases,
  writeStoredPurchases,
} from '../data/mockPurchases.js'
import { resolveGstSupplyType } from '../utils/gstUtils.js'
import {
  calculatePurchaseOrderPricing,
  roundCurrency,
  validateGoodsReceipt,
  validatePaymentEntry,
  validatePurchaseOrderForm,
} from '../utils/purchaseValidation.js'
import { listCategories } from './categoryService.js'
import { getGstSettings } from './gstService.js'
import { listProducts, receiveStockFromPurchase } from './productService.js'
import { listSuppliers } from './supplierService.js'

let poCounter = 0
function nextPoEntityId(prefix) {
  poCounter += 1
  return `${prefix}-${Date.now()}-${poCounter}`
}

function createPoActivity(action, detail, fromStatus, toStatus, actor = 'Admin User') {
  return {
    id: nextPoEntityId('POA'),
    action,
    detail,
    fromStatus,
    toStatus,
    actor,
    timestamp: new Date().toISOString(),
  }
}

function computeTotalsSummary(items = []) {
  const totalItems = items.length
  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.orderedQty) || 0), 0)
  const receivedQuantity = items.reduce((sum, item) => sum + (Number(item.receivedQty) || 0), 0)
  const pendingQuantity = Math.max(0, totalQuantity - receivedQuantity)
  return { totalItems, totalQuantity, receivedQuantity, pendingQuantity }
}

function enrichPurchaseOrder(po, suppliersMap) {
  const liveSupplier = suppliersMap.get(po.supplierId)
  const supplierName = po.supplierSnapshot?.name || liveSupplier?.name || 'Unknown Supplier'
  const supplierCode = po.supplierSnapshot?.code || liveSupplier?.code || '—'
  const supplierStatus = liveSupplier?.status || po.supplierSnapshot?.status || 'Inactive'
  const summary = computeTotalsSummary(po.items)

  return {
    ...po,
    supplierName,
    supplierCode,
    supplierStatus,
    ...summary,
    grandTotal: po.pricing?.grandTotal ?? 0,
  }
}

export function listPurchaseOrders() {
  const raw = readStoredPurchases()
  const suppliers = listSuppliers()
  const suppliersMap = new Map(suppliers.map((s) => [s.id, s]))
  return raw
    .map((po) => enrichPurchaseOrder(po, suppliersMap))
    .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || '') || b.id.localeCompare(a.id))
}

export function getPurchaseOrderById(poId) {
  return listPurchaseOrders().find((po) => po.id === poId) || null
}

export function generateNextPoNumber() {
  const existing = readStoredPurchases()
  const maxNum = existing.reduce((max, po) => {
    const match = /(\d+)$/.exec(po.poNumber || po.id)
    const num = match ? Number(match[1]) : 840
    return Math.max(max, num)
  }, 847)
  return `PO-2026-${maxNum + 1}`
}

export function resolveSupplierSnapshot(supplier) {
  if (!supplier) return null
  return {
    id: supplier.id,
    name: supplier.name,
    code: supplier.code,
    primaryContactName: supplier.primaryContactName,
    email: supplier.email,
    phone: supplier.phone,
    gstin: supplier.gstin || '',
    state: supplier.state || '',
    paymentTerms: supplier.paymentTerms || 'Net 30',
    billingAddress: supplier.billingAddress || supplier.locationLabel || '',
    shippingAddress: supplier.shippingAddress || supplier.billingAddress || supplier.locationLabel || '',
    status: supplier.status,
  }
}

export function resolveDefaultGstMode(supplier) {
  const settings = getGstSettings()
  return resolveGstSupplyType(settings.state, supplier?.state)
}

export function resolvePaymentStatus(amountPaid, grandTotal) {
  const paid = roundCurrency(amountPaid)
  const total = roundCurrency(grandTotal)
  if (paid <= 0) return 'Unpaid'
  if (paid >= total) return 'Paid'
  return 'Partially Paid'
}

export function filterOrdersByDateBounds(orders, { dateRange = 'all', customStart = '', customEnd = '' } = {}) {
  if (dateRange === 'all') return orders
  const refToday = '2026-12-18'
  const shiftDate = (days) => {
    const d = new Date(`${refToday}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
  }

  let start = ''
  let end = refToday
  if (dateRange === '7d') start = shiftDate(-6)
  else if (dateRange === '30d') start = shiftDate(-29)
  else if (dateRange === 'month') start = '2026-12-01'
  else if (dateRange === 'custom') {
    start = customStart || '2026-01-01'
    end = customEnd || refToday
    if (start > end) [start, end] = [end, start]
  }

  return orders.filter((po) => (!start || po.orderDate >= start) && (!end || po.orderDate <= end))
}

export function getPurchaseDashboardStats({ dateRange = 'all', customStart = '', customEnd = '' } = {}) {
  const allOrders = listPurchaseOrders()
  const orders = filterOrdersByDateBounds(allOrders, { dateRange, customStart, customEnd })

  const nonCancelled = orders.filter((po) => !['Cancelled', 'Rejected'].includes(po.status))
  const totalPurchaseAmount = roundCurrency(
    nonCancelled.reduce((sum, po) => sum + (po.grandTotal || 0), 0),
  )
  const outstandingPayables = roundCurrency(
    nonCancelled.reduce((sum, po) => sum + (po.remainingBalance || 0), 0),
  )

  const statusCounts = {
    totalOrders: orders.length,
    totalPurchaseAmount,
    outstandingPayables,
    draftOrders: orders.filter((po) => po.status === 'Draft').length,
    pendingApproval: orders.filter((po) => po.status === 'Pending Approval').length,
    approvedOrders: orders.filter((po) => po.status === 'Approved').length,
    orderedOrders: orders.filter((po) => po.status === 'Ordered').length,
    partiallyReceived: orders.filter((po) => po.status === 'Partially Received').length,
    completedPurchases: orders.filter((po) => po.status === 'Received').length,
    cancelledOrders: orders.filter((po) => po.status === 'Cancelled').length,
    rejectedOrders: orders.filter((po) => po.status === 'Rejected').length,
  }

  // Monthly trend aggregation
  const monthlyMap = new Map()
  nonCancelled.forEach((po) => {
    const monthKey = (po.orderDate || '').slice(0, 7) || '2026-12'
    const entry = monthlyMap.get(monthKey) || { monthKey, amount: 0, count: 0 }
    entry.amount = roundCurrency(entry.amount + (po.grandTotal || 0))
    entry.count += 1
    monthlyMap.set(monthKey, entry)
  })
  const monthlyTrend = Array.from(monthlyMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => {
      const [y, mo] = m.monthKey.split('-')
      const label = new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('en-IN', {
        month: 'short',
        year: '2-digit',
      })
      return { ...m, label }
    })

  // Status breakdown for chart
  const statusChart = [
    { name: 'Received', count: statusCounts.completedPurchases, color: '#059669' },
    { name: 'Ordered / Approved', count: statusCounts.approvedOrders + statusCounts.orderedOrders, color: '#0d9488' },
    { name: 'Partially Received', count: statusCounts.partiallyReceived, color: '#0284c7' },
    { name: 'Pending Approval', count: statusCounts.pendingApproval, color: '#d97706' },
    { name: 'Draft', count: statusCounts.draftOrders, color: '#64748b' },
    { name: 'Cancelled / Rejected', count: statusCounts.cancelledOrders + statusCounts.rejectedOrders, color: '#e11d48' },
  ].filter((s) => s.count > 0)

  // Supplier spend breakdown
  const supplierMap = new Map()
  nonCancelled.forEach((po) => {
    const current = supplierMap.get(po.supplierId) || {
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      supplierCode: po.supplierCode,
      orderCount: 0,
      totalSpend: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    }
    current.orderCount += 1
    current.totalSpend = roundCurrency(current.totalSpend + (po.grandTotal || 0))
    current.paidAmount = roundCurrency(current.paidAmount + (po.amountPaid || 0))
    current.outstandingAmount = roundCurrency(current.outstandingAmount + (po.remainingBalance || 0))
    supplierMap.set(po.supplierId, current)
  })
  const supplierSummary = Array.from(supplierMap.values()).sort(
    (a, b) => b.totalSpend - a.totalSpend,
  )

  return {
    ...statusCounts,
    monthlyTrend,
    statusChart,
    supplierSummary,
    recentPurchases: orders.slice(0, 6),
  }
}

export function getPurchaseReports({ dateRange = 'all', customStart = '', customEnd = '', supplierId = 'All' } = {}) {
  const allOrders = listPurchaseOrders()
  const dateScoped = filterOrdersByDateBounds(allOrders, { dateRange, customStart, customEnd })
  const orders = supplierId === 'All'
    ? dateScoped
    : dateScoped.filter((po) => po.supplierId === supplierId)

  const activeOrders = orders.filter((po) => !['Cancelled', 'Rejected'].includes(po.status))
  const summary = {
    totalOrders: orders.length,
    activeOrders: activeOrders.length,
    totalSpend: roundCurrency(activeOrders.reduce((s, p) => s + (p.grandTotal || 0), 0)),
    totalPaid: roundCurrency(activeOrders.reduce((s, p) => s + (p.amountPaid || 0), 0)),
    totalOutstanding: roundCurrency(activeOrders.reduce((s, p) => s + (p.remainingBalance || 0), 0)),
    totalOrderedUnits: activeOrders.reduce((s, p) => s + p.totalQuantity, 0),
    totalReceivedUnits: activeOrders.reduce((s, p) => s + p.receivedQuantity, 0),
    totalPendingUnits: activeOrders.reduce((s, p) => s + p.pendingQuantity, 0),
  }

  const supplierWiseMap = new Map()
  const productWiseMap = new Map()
  const monthlyMap = new Map()

  activeOrders.forEach((po) => {
    // Supplier-wise
    const sup = supplierWiseMap.get(po.supplierId) || {
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      supplierCode: po.supplierCode,
      orderCount: 0,
      totalQty: 0,
      receivedQty: 0,
      totalAmount: 0,
      paidAmount: 0,
      outstandingAmount: 0,
    }
    sup.orderCount += 1
    sup.totalQty += po.totalQuantity
    sup.receivedQty += po.receivedQuantity
    sup.totalAmount = roundCurrency(sup.totalAmount + po.grandTotal)
    sup.paidAmount = roundCurrency(sup.paidAmount + po.amountPaid)
    sup.outstandingAmount = roundCurrency(sup.outstandingAmount + po.remainingBalance)
    supplierWiseMap.set(po.supplierId, sup)

    // Monthly
    const monthKey = (po.orderDate || '').slice(0, 7) || '2026-12'
    const mo = monthlyMap.get(monthKey) || { monthKey, orderCount: 0, amount: 0, paid: 0 }
    mo.orderCount += 1
    mo.amount = roundCurrency(mo.amount + po.grandTotal)
    mo.paid = roundCurrency(mo.paid + po.amountPaid)
    monthlyMap.set(monthKey, mo)

    // Product-wise
    po.items.forEach((item) => {
      const prod = productWiseMap.get(item.productId) || {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        categoryName: item.categoryName,
        unit: item.unit,
        orderCount: 0,
        orderedQty: 0,
        receivedQty: 0,
        pendingQty: 0,
        totalSpend: 0,
      }
      prod.orderCount += 1
      prod.orderedQty += Number(item.orderedQty) || 0
      prod.receivedQty += Number(item.receivedQty) || 0
      prod.pendingQty += Math.max(0, (Number(item.orderedQty) || 0) - (Number(item.receivedQty) || 0))
      prod.totalSpend = roundCurrency(prod.totalSpend + (Number(item.lineTotal) || 0))
      productWiseMap.set(item.productId, prod)
    })
  })

  const supplierWise = Array.from(supplierWiseMap.values()).sort((a, b) => b.totalAmount - a.totalAmount)
  const productWise = Array.from(productWiseMap.values()).sort((a, b) => b.totalSpend - a.totalSpend)
  const monthlyTrends = Array.from(monthlyMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => {
      const [y, mo] = m.monthKey.split('-')
      return {
        ...m,
        label: new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: 'numeric',
        }),
      }
    })

  const pendingOrders = activeOrders.filter((po) =>
    ['Draft', 'Pending Approval', 'Approved', 'Ordered', 'Partially Received'].includes(po.status),
  )

  const outstandingOrders = activeOrders.filter((po) => (po.remainingBalance || 0) > 0)

  return {
    summary,
    supplierWise,
    productWise,
    monthlyTrends,
    pendingOrders,
    outstandingOrders,
  }
}

export function createPurchaseOrder(payload, { asDraft = false, actorName = 'Aarav Mehta' } = {}) {
  const existing = readStoredPurchases()
  const suppliers = listSuppliers()
  const products = listProducts()
  const categories = listCategories()
  const categoriesMap = new Map(categories.map((c) => [c.id, c]))
  const productsMap = new Map(products.map((p) => [p.id, p]))

  const errors = validatePurchaseOrderForm(payload, existing, null, suppliers)
  if (Object.keys(errors).length > 0) {
    const firstMsg =
      errors.supplierId ||
      errors.poNumber ||
      errors.expectedDeliveryDate ||
      errors.items ||
      errors.advancePayment ||
      'Please fix the highlighted validation errors.'
    throw new Error(firstMsg)
  }

  const supplier = suppliers.find((s) => s.id === payload.supplierId)
  const normalizedPoNumber = payload.poNumber.trim().toUpperCase()
  const normalizedItems = payload.items.map((item) => {
    const prod = productsMap.get(item.productId)
    const catName = prod
      ? categoriesMap.get(prod.categoryId)?.name || prod.category || 'Uncategorized'
      : item.categoryName || 'Uncategorized'
    return {
      lineId: item.lineId || nextPoEntityId('LIN'),
      productId: item.productId,
      productName: prod?.name || item.productName,
      sku: prod?.sku || item.sku,
      categoryName: catName,
      unit: prod?.unit || item.unit || 'Piece',
      purchasePrice: Number(item.purchasePrice) || 0,
      orderedQty: Number(item.orderedQty) || 0,
      receivedQty: 0,
      damagedQty: 0,
      taxPercent: Number(item.taxPercent) || 0,
      discountPercent: Number(item.discountPercent) || 0,
    }
  })

  const { items: pricedItems, pricing } = calculatePurchaseOrderPricing({
    items: normalizedItems,
    overallDiscount: payload.overallDiscount,
    shippingCharges: payload.shippingCharges,
    additionalCharges: payload.additionalCharges,
    gstMode: payload.gstMode || resolveDefaultGstMode(supplier),
  })

  const advanceAmount = roundCurrency(Number(payload.advancePayment || 0))
  const remainingBalance = roundCurrency(Math.max(0, pricing.grandTotal - advanceAmount))
  const paymentStatus = resolvePaymentStatus(advanceAmount, pricing.grandTotal)
  const now = new Date().toISOString()

  const payments =
    advanceAmount > 0
      ? [
          {
            id: nextPoEntityId('PAY'),
            date: payload.orderDate,
            method: payload.paymentMethod || supplier.preferredPaymentMethod || 'Bank Transfer (NEFT/RTGS)',
            referenceNumber: payload.paymentReference || `ADV-${normalizedPoNumber}`,
            amount: advanceAmount,
            type: advanceAmount >= pricing.grandTotal ? 'Final Payment' : 'Advance',
            notes: 'Recorded at PO creation',
            recordedBy: actorName,
            timestamp: now,
          },
        ]
      : []

  const initialStatus = asDraft ? 'Draft' : 'Pending Approval'
  const newOrder = {
    id: normalizedPoNumber,
    poNumber: normalizedPoNumber,
    referenceNumber: (payload.referenceNumber || '').trim(),
    supplierId: supplier.id,
    supplierSnapshot: resolveSupplierSnapshot(supplier),
    orderDate: payload.orderDate,
    expectedDeliveryDate: payload.expectedDeliveryDate,
    warehouse: payload.warehouse,
    description: (payload.description || '').trim(),
    internalNotes: (payload.internalNotes || '').trim(),
    termsAndConditions: (payload.termsAndConditions || '').trim(),
    purchaseNotes: (payload.purchaseNotes || '').trim(),
    documents: Array.isArray(payload.documents) ? payload.documents : [],
    gstMode: payload.gstMode || resolveDefaultGstMode(supplier),
    items: pricedItems,
    pricing,
    paymentTerms: payload.paymentTerms || supplier.paymentTerms || 'Net 30',
    paymentMethod: payload.paymentMethod || supplier.preferredPaymentMethod || 'Bank Transfer (NEFT/RTGS)',
    amountPaid: advanceAmount,
    remainingBalance,
    paymentStatus,
    payments,
    status: initialStatus,
    deliveryStatus: 'Pending',
    receipts: [],
    appliedReceiptIds: [],
    rejectionReason: '',
    cancellationReason: '',
    createdAt: now,
    updatedAt: now,
    activities: [
      createPoActivity(
        asDraft ? 'Draft Saved' : 'Purchase Order Created',
        asDraft
          ? `Saved draft ${normalizedPoNumber} for ${supplier.name}.`
          : `Created ${normalizedPoNumber} for ${supplier.name} and submitted for approval.`,
        null,
        initialStatus,
        actorName,
      ),
    ],
  }

  writeStoredPurchases([newOrder, ...existing])
  return getPurchaseOrderById(newOrder.id)
}

export function updatePurchaseOrder(
  poId,
  payload,
  { submitForApproval = false, actorName = 'Aarav Mehta' } = {},
) {
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')

  const target = existing[index]
  if (!['Draft', 'Pending Approval', 'Approved'].includes(target.status)) {
    throw new Error(`Purchase order in "${target.status}" status cannot be edited.`)
  }

  const suppliers = listSuppliers()
  const products = listProducts()
  const categoriesMap = new Map(listCategories().map((c) => [c.id, c]))
  const productsMap = new Map(products.map((p) => [p.id, p]))

  const errors = validatePurchaseOrderForm(payload, existing, poId, suppliers)
  if (Object.keys(errors).length > 0) {
    const firstMsg =
      errors.supplierId ||
      errors.poNumber ||
      errors.expectedDeliveryDate ||
      errors.items ||
      errors.advancePayment ||
      'Please fix the highlighted validation errors.'
    throw new Error(firstMsg)
  }

  const supplier = suppliers.find((s) => s.id === payload.supplierId)
  const normalizedItems = payload.items.map((item) => {
    const prod = productsMap.get(item.productId)
    const catName = prod
      ? categoriesMap.get(prod.categoryId)?.name || prod.category || 'Uncategorized'
      : item.categoryName || 'Uncategorized'
    return {
      lineId: item.lineId || nextPoEntityId('LIN'),
      productId: item.productId,
      productName: prod?.name || item.productName,
      sku: prod?.sku || item.sku,
      categoryName: catName,
      unit: prod?.unit || item.unit || 'Piece',
      purchasePrice: Number(item.purchasePrice) || 0,
      orderedQty: Number(item.orderedQty) || 0,
      receivedQty: 0,
      damagedQty: 0,
      taxPercent: Number(item.taxPercent) || 0,
      discountPercent: Number(item.discountPercent) || 0,
    }
  })

  const { items: pricedItems, pricing } = calculatePurchaseOrderPricing({
    items: normalizedItems,
    overallDiscount: payload.overallDiscount,
    shippingCharges: payload.shippingCharges,
    additionalCharges: payload.additionalCharges,
    gstMode: payload.gstMode || resolveDefaultGstMode(supplier),
  })

  const amountPaid = roundCurrency(target.amountPaid || 0)
  const remainingBalance = roundCurrency(Math.max(0, pricing.grandTotal - amountPaid))
  const paymentStatus = resolvePaymentStatus(amountPaid, pricing.grandTotal)
  const nextStatus =
    submitForApproval && target.status === 'Draft' ? 'Pending Approval' : target.status
  const now = new Date().toISOString()

  const updated = {
    ...target,
    referenceNumber: (payload.referenceNumber || '').trim(),
    supplierId: supplier.id,
    supplierSnapshot: resolveSupplierSnapshot(supplier),
    orderDate: payload.orderDate,
    expectedDeliveryDate: payload.expectedDeliveryDate,
    warehouse: payload.warehouse,
    description: (payload.description || '').trim(),
    internalNotes: (payload.internalNotes || '').trim(),
    termsAndConditions: (payload.termsAndConditions || '').trim(),
    purchaseNotes: (payload.purchaseNotes || '').trim(),
    documents: Array.isArray(payload.documents) ? payload.documents : target.documents || [],
    gstMode: payload.gstMode || resolveDefaultGstMode(supplier),
    items: pricedItems,
    pricing,
    paymentTerms: payload.paymentTerms || supplier.paymentTerms || 'Net 30',
    paymentMethod: payload.paymentMethod || target.paymentMethod,
    remainingBalance,
    paymentStatus,
    status: nextStatus,
    updatedAt: now,
    activities: [
      createPoActivity(
        submitForApproval && target.status === 'Draft'
          ? 'Submitted for Approval'
          : 'Purchase Order Updated',
        `Updated items and pricing for ${target.poNumber}.`,
        target.status,
        nextStatus,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function submitDraftForApproval(poId, actorName = 'Aarav Mehta') {
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]
  if (target.status !== 'Draft') {
    throw new Error('Only Draft purchase orders can be submitted for approval.')
  }

  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Pending Approval',
    updatedAt: now,
    activities: [
      createPoActivity(
        'Submitted for Approval',
        `Moved ${target.poNumber} from Draft to Pending Approval.`,
        'Draft',
        'Pending Approval',
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function approvePurchaseOrder(
  poId,
  { markAsOrdered = false, note = '', actorName = 'Aarav Mehta' } = {},
) {
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]
  if (target.status !== 'Pending Approval') {
    throw new Error(`Cannot approve a purchase order in "${target.status}" status.`)
  }

  const nextStatus = markAsOrdered ? 'Ordered' : 'Approved'
  const nextDeliveryStatus = markAsOrdered ? 'In Transit' : target.deliveryStatus
  const now = new Date().toISOString()

  const updated = {
    ...target,
    status: nextStatus,
    deliveryStatus: nextDeliveryStatus,
    updatedAt: now,
    activities: [
      createPoActivity(
        markAsOrdered ? 'Approved & Ordered' : 'Purchase Order Approved',
        note
          ? `${note}`
          : markAsOrdered
            ? `Approved ${target.poNumber} and dispatched order to ${target.supplierSnapshot?.name}.`
            : `Approved ${target.poNumber} for procurement.`,
        target.status,
        nextStatus,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function markPurchaseOrderOrdered(poId, { note = '', actorName = 'Aarav Mehta' } = {}) {
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]
  if (target.status !== 'Approved') {
    throw new Error('Only Approved purchase orders can be marked as Ordered.')
  }

  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Ordered',
    deliveryStatus: 'In Transit',
    updatedAt: now,
    activities: [
      createPoActivity(
        'Order Issued to Supplier',
        note || `Issued ${target.poNumber} to ${target.supplierSnapshot?.name}.`,
        'Approved',
        'Ordered',
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function rejectPurchaseOrder(poId, { reason = '', actorName = 'Aarav Mehta' } = {}) {
  if (!reason || reason.trim().length < 3) {
    throw new Error('Please provide a clear rejection reason.')
  }
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]
  if (target.status !== 'Pending Approval') {
    throw new Error('Only Pending Approval purchase orders can be rejected.')
  }

  const cleanReason = reason.trim()
  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Rejected',
    deliveryStatus: 'Cancelled',
    rejectionReason: cleanReason,
    updatedAt: now,
    activities: [
      createPoActivity(
        'Purchase Order Rejected',
        `Rejected: ${cleanReason}`,
        target.status,
        'Rejected',
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function cancelPurchaseOrder(poId, { reason = '', actorName = 'Aarav Mehta' } = {}) {
  if (!reason || reason.trim().length < 3) {
    throw new Error('Please enter a cancellation reason.')
  }
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]

  if (['Received', 'Partially Received'].includes(target.status)) {
    throw new Error('Cannot cancel a purchase order that already has received shipments.')
  }
  if (['Cancelled', 'Rejected'].includes(target.status)) {
    throw new Error(`Purchase order is already ${target.status}.`)
  }

  const cleanReason = reason.trim()
  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Cancelled',
    deliveryStatus: 'Cancelled',
    cancellationReason: cleanReason,
    updatedAt: now,
    activities: [
      createPoActivity(
        'Purchase Order Cancelled',
        `Cancelled: ${cleanReason}`,
        target.status,
        'Cancelled',
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function recordPurchasePayment(poId, paymentPayload, actorName = 'Aarav Mehta') {
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]

  const errors = validatePaymentEntry(target, paymentPayload)
  if (Object.keys(errors).length > 0) {
    throw new Error(errors.form || errors.amount || errors.date || errors.method)
  }

  const amount = roundCurrency(Number(paymentPayload.amount))
  const nextPaid = roundCurrency((target.amountPaid || 0) + amount)
  const grandTotal = roundCurrency(target.pricing?.grandTotal || 0)
  const nextBalance = roundCurrency(Math.max(0, grandTotal - nextPaid))
  const nextPaymentStatus = resolvePaymentStatus(nextPaid, grandTotal)
  const now = new Date().toISOString()

  const paymentType =
    nextBalance === 0
      ? 'Final Payment'
      : paymentPayload.type || ((target.amountPaid || 0) === 0 ? 'Advance' : 'Partial Payment')

  const paymentRecord = {
    id: nextPoEntityId('PAY'),
    date: paymentPayload.date,
    method: paymentPayload.method,
    referenceNumber: (paymentPayload.referenceNumber || '').trim() || `REF-${Date.now().toString().slice(-6)}`,
    amount,
    type: paymentType,
    notes: (paymentPayload.notes || '').trim(),
    recordedBy: actorName,
    timestamp: now,
  }

  const updated = {
    ...target,
    amountPaid: nextPaid,
    remainingBalance: nextBalance,
    paymentStatus: nextPaymentStatus,
    payments: [paymentRecord, ...(target.payments || [])],
    updatedAt: now,
    activities: [
      createPoActivity(
        'Payment Recorded',
        `Recorded ${paymentType} of ₹${amount.toLocaleString('en-IN')} via ${paymentRecord.method} (Status: ${nextPaymentStatus}).`,
        target.status,
        target.status,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function receivePurchaseGoods(poId, receiptPayload, actorName = 'Karan Kulkarni') {
  const existing = readStoredPurchases()
  const index = existing.findIndex((p) => p.id === poId)
  if (index === -1) throw new Error('Purchase order not found.')
  const target = existing[index]

  const receiptId = receiptPayload.receiptId || nextPoEntityId('GRN')
  if ((target.appliedReceiptIds || []).includes(receiptId)) {
    throw new Error('Duplicate goods receipt detected; stock has already been updated for this receipt.')
  }

  const errors = validateGoodsReceipt(
    target,
    receiptPayload.lines || [],
    receiptPayload.receivingDate,
  )
  if (Object.keys(errors).length > 0) {
    const firstErr =
      errors.form ||
      errors.receivingDate ||
      (errors.lineErrors && Object.values(errors.lineErrors)[0]) ||
      'Invalid goods receipt values.'
    throw new Error(firstErr)
  }

  const lineMap = new Map((receiptPayload.lines || []).map((l) => [l.lineId, l]))
  const stockIncrements = []
  const receiptLines = []

  const updatedItems = target.items.map((item) => {
    const entry = lineMap.get(item.lineId)
    if (!entry) return item
    const acceptedQty = Number(entry.acceptedQty) || 0
    const damagedQty = Number(entry.damagedQty) || 0
    if (acceptedQty === 0 && damagedQty === 0) return item

    receiptLines.push({
      lineId: item.lineId,
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      previouslyReceived: item.receivedQty || 0,
      acceptedQty,
      damagedQty,
    })

    if (acceptedQty > 0 || damagedQty > 0) {
      stockIncrements.push({
        productId: item.productId,
        acceptedQty,
        damagedQty,
        unitCost: item.purchasePrice,
      })
    }

    return {
      ...item,
      receivedQty: (item.receivedQty || 0) + acceptedQty,
      damagedQty: (item.damagedQty || 0) + damagedQty,
    }
  })

  const allFullyReceived = updatedItems.every(
    (item) => (item.receivedQty || 0) >= (item.orderedQty || 0),
  )
  const anyReceived = updatedItems.some((item) => (item.receivedQty || 0) > 0)

  const nextStatus = allFullyReceived
    ? 'Received'
    : anyReceived
      ? 'Partially Received'
      : target.status
  const nextDeliveryStatus = allFullyReceived
    ? 'Delivered'
    : anyReceived
      ? 'Partially Received'
      : target.deliveryStatus

  const receiptNumber =
    receiptPayload.receiptNumber ||
    `GRN-2026-${String((target.receipts?.length || 0) + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`
  const now = new Date().toISOString()

  // Atomically update shared centralized stock & weighted avg cost in Inventory Ledger
  if (stockIncrements.length > 0) {
    receiveStockFromPurchase(
      stockIncrements,
      target.poNumber,
      receiptNumber,
      actorName,
      target.warehouse,
    )
  }

  const totalAccepted = stockIncrements.reduce((s, x) => s + x.acceptedQty, 0)
  const receiptRecord = {
    id: receiptId,
    receiptNumber,
    receivingDate: receiptPayload.receivingDate,
    deliveryReference: (receiptPayload.deliveryReference || '').trim(),
    notes: (receiptPayload.notes || '').trim(),
    receivedBy: actorName,
    timestamp: now,
    stockApplied: true,
    lines: receiptLines,
  }

  const updated = {
    ...target,
    items: updatedItems,
    status: nextStatus,
    deliveryStatus: nextDeliveryStatus,
    receipts: [receiptRecord, ...(target.receipts || [])],
    appliedReceiptIds: [...(target.appliedReceiptIds || []), receiptId],
    updatedAt: now,
    activities: [
      createPoActivity(
        allFullyReceived ? 'Goods Received in Full' : 'Goods Partially Received',
        `${receiptNumber}: Received ${totalAccepted} unit(s) into ${target.warehouse}. Stock updated.`,
        target.status,
        nextStatus,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredPurchases(next)
  return getPurchaseOrderById(poId)
}

export function exportPurchaseOrdersToCsv(orders = []) {
  const headers = [
    'PO Number',
    'Supplier',
    'Order Date',
    'Expected Delivery',
    'Warehouse',
    'Items',
    'Total Qty',
    'Received Qty',
    'Grand Total (INR)',
    'Amount Paid (INR)',
    'Remaining Balance (INR)',
    'Payment Status',
    'Delivery Status',
    'PO Status',
  ]

  const escapeCsv = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const rows = orders.map((po) =>
    [
      po.poNumber,
      po.supplierName,
      po.orderDate,
      po.expectedDeliveryDate,
      po.warehouse,
      po.totalItems,
      po.totalQuantity,
      po.receivedQuantity,
      po.grandTotal,
      po.amountPaid,
      po.remainingBalance,
      po.paymentStatus,
      po.deliveryStatus,
      po.status,
    ]
      .map(escapeCsv)
      .join(','),
  )

  const csvContent = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stockflow-purchase-orders-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function exportReportRowsToCsv(headers = [], rows = [], filename = 'purchase-report.csv') {
  const escapeCsv = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const csvContent = [
    headers.map(escapeCsv).join(','),
    ...rows.map((r) => r.map(escapeCsv).join(',')),
  ].join('\n')

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
