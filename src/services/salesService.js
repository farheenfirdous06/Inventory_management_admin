import {
  COMPANY_SELLER_INFO,
  readStoredInvoices,
  readStoredSalesMovements,
  readStoredSalesOrders,
  readStoredSalesReturns,
  writeStoredInvoices,
  writeStoredSalesMovements,
  writeStoredSalesOrders,
  writeStoredSalesReturns,
} from '../data/mockSales.js'
import { resolveGstSupplyType } from '../utils/gstUtils.js'
import { roundCurrency } from '../utils/purchaseValidation.js'
import {
  calculateSalesOrderPricing,
  validateSalesOrderForm,
  validateSalesPaymentEntry,
  validateSalesReturnForm,
} from '../utils/salesValidation.js'
import { listCategories } from './categoryService.js'
import { listCustomers } from './customerService.js'
import { getGstSettings } from './gstService.js'
import {
  dispatchStockForSalesOrder,
  listProducts,
  releaseReservedStockForSalesOrder,
  reserveStockForSalesOrder,
  restockReturnedSalesItems,
} from './productService.js'

let soCounter = 0
function nextSoId(prefix) {
  soCounter += 1
  return `${prefix}-${Date.now()}-${soCounter}`
}

function createSoActivity(action, detail, fromStatus, toStatus, actor = 'Rohan Verma') {
  return {
    id: nextSoId('SOA'),
    action,
    detail,
    fromStatus,
    toStatus,
    actor,
    timestamp: new Date().toISOString(),
  }
}

function appendSalesMovements(entries = []) {
  if (!entries.length) return
  const existing = readStoredSalesMovements()
  writeStoredSalesMovements([...entries, ...existing].slice(0, 100))
}

export function resolveSalesPaymentStatus(amountPaid, grandTotal) {
  const paid = roundCurrency(amountPaid)
  const total = roundCurrency(grandTotal)
  if (paid <= 0) return 'Unpaid'
  if (paid >= total) return 'Paid'
  return 'Partially Paid'
}

export function resolveDefaultSalesGstMode(customer) {
  const settings = getGstSettings()
  return resolveGstSupplyType(settings.state, customer?.state)
}

function resolveCustomerSnapshot(customer, overrides = {}) {
  if (!customer) return null
  const billingAddress =
    (overrides.billingAddress || '').trim() || customer.billingAddress || customer.locationLabel || ''
  const shippingAddress =
    (overrides.shippingAddress || '').trim() || customer.shippingAddress || billingAddress

  return {
    id: customer.id,
    name: customer.name,
    code: customer.code,
    customerType: customer.customerType || 'Business',
    email: customer.email,
    phone: customer.phone,
    gstin: customer.gstin || '',
    state: customer.state || '',
    billingAddress,
    shippingAddress,
  }
}

function enrichSalesOrder(order, customersMap, invoicesMap) {
  const customer = customersMap.get(order.customerId)
  const invoice = order.invoiceId ? invoicesMap.get(order.invoiceId) : null
  const totalItems = (order.items || []).length
  const totalQuantity = (order.items || []).reduce((s, i) => s + (Number(i.orderedQty) || 0), 0)
  const returnedQuantity = (order.items || []).reduce((s, i) => s + (Number(i.returnedQty) || 0), 0)

  return {
    ...order,
    customerName: order.customerSnapshot?.name || customer?.name || 'Unknown Customer',
    customerCode: order.customerSnapshot?.code || customer?.code || '—',
    invoiceNumber: invoice?.invoiceNumber || null,
    totalItems,
    totalQuantity,
    returnedQuantity,
    subtotal: order.pricing?.subtotal ?? 0,
    discountTotal: roundCurrency(
      (order.pricing?.itemDiscountTotal || 0) + (order.pricing?.overallDiscount || 0),
    ),
    taxTotal: order.pricing?.taxTotal ?? 0,
    grandTotal: order.pricing?.grandTotal ?? 0,
  }
}

export function listSalesOrders() {
  const raw = readStoredSalesOrders()
  const customers = listCustomers()
  const invoices = readStoredInvoices()
  const customersMap = new Map(customers.map((c) => [c.id, c]))
  const invoicesMap = new Map(invoices.map((inv) => [inv.id, inv]))

  return raw
    .map((o) => enrichSalesOrder(o, customersMap, invoicesMap))
    .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || '') || b.id.localeCompare(a.id))
}

export function getSalesOrderById(orderId) {
  return listSalesOrders().find((o) => o.id === orderId) || null
}

export function generateNextSoNumber() {
  const existing = readStoredSalesOrders()
  const maxNum = existing.reduce((max, o) => {
    const match = /(\d+)$/.exec(o.orderNumber || o.id)
    const num = match ? Number(match[1]) : 9920
    return Math.max(max, num)
  }, 9924)
  return `SO-2026-${maxNum + 1}`
}

export function generateNextInvoiceNumber() {
  const existing = readStoredInvoices()
  const maxNum = existing.reduce((max, inv) => {
    const match = /(\d+)$/.exec(inv.invoiceNumber || inv.id)
    const num = match ? Number(match[1]) : 5000
    return Math.max(max, num)
  }, 5007)
  return `INV-2026-${maxNum + 1}`
}

export function filterSalesByDateBounds(orders, { dateRange = 'all', customStart = '', customEnd = '' } = {}) {
  if (dateRange === 'all') return orders
  const refToday = new Date().toISOString().slice(0, 10)
  const shift = (days) => {
    const d = new Date(`${refToday}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + days)
    return d.toISOString().slice(0, 10)
  }

  let start = ''
  let end = refToday
  if (dateRange === 'today') start = refToday
  else if (dateRange === '7d') start = shift(-6)
  else if (dateRange === '30d') start = shift(-29)
  else if (dateRange === 'month') start = refToday.slice(0, 7) + '-01'
  else if (dateRange === 'custom') {
    start = customStart || '2026-01-01'
    end = customEnd || refToday
    if (start > end) [start, end] = [end, start]
  }

  return orders.filter((o) => (!start || o.orderDate >= start) && (!end || o.orderDate <= end))
}

export function getSalesDashboardStats({ dateRange = 'all', customStart = '', customEnd = '' } = {}) {
  const allOrders = listSalesOrders()
  const orders = filterSalesByDateBounds(allOrders, { dateRange, customStart, customEnd })
  const customers = listCustomers()
  const returns = readStoredSalesReturns()

  const todayIso = new Date().toISOString().slice(0, 10)
  const currentMonthKey = todayIso.slice(0, 7)

  const nonCancelled = orders.filter((o) => o.status !== 'Cancelled')
  const totalSalesRevenue = roundCurrency(
    nonCancelled.reduce((s, o) => s + (o.grandTotal || 0), 0),
  )
  const todaysSales = roundCurrency(
    allOrders
      .filter((o) => o.status !== 'Cancelled' && o.orderDate === todayIso)
      .reduce((s, o) => s + (o.grandTotal || 0), 0),
  )
  const monthlySales = roundCurrency(
    allOrders
      .filter((o) => o.status !== 'Cancelled' && (o.orderDate || '').startsWith(currentMonthKey))
      .reduce((s, o) => s + (o.grandTotal || 0), 0),
  )
  const outstandingPayments = roundCurrency(
    nonCancelled.reduce((s, o) => s + (o.remainingBalance || 0), 0),
  )

  const pendingOrders = orders.filter((o) =>
    ['Draft', 'Pending Confirmation', 'Confirmed'].includes(o.status),
  ).length
  const processingOrders = orders.filter((o) =>
    ['Processing', 'Packed', 'Shipped'].includes(o.status),
  ).length
  const completedOrders = orders.filter((o) => o.status === 'Delivered').length
  const cancelledOrders = orders.filter((o) => o.status === 'Cancelled').length
  const returnedOrders = orders.filter(
    (o) => o.status === 'Returned' || (o.returnedQuantity || 0) > 0,
  ).length

  // Monthly trends
  const monthlyMap = new Map()
  nonCancelled.forEach((o) => {
    const key = (o.orderDate || '').slice(0, 7) || currentMonthKey
    const entry = monthlyMap.get(key) || { monthKey: key, revenue: 0, count: 0 }
    entry.revenue = roundCurrency(entry.revenue + (o.grandTotal || 0))
    entry.count += 1
    monthlyMap.set(key, entry)
  })
  const monthlyTrend = Array.from(monthlyMap.values())
    .sort((a, b) => a.monthKey.localeCompare(b.monthKey))
    .map((m) => {
      const [y, mo] = m.monthKey.split('-')
      return {
        ...m,
        label: new Date(Number(y), Number(mo) - 1, 1).toLocaleDateString('en-IN', {
          month: 'short',
          year: '2-digit',
        }),
      }
    })

  // Payment status breakdown
  const paymentOverview = [
    { name: 'Paid', count: nonCancelled.filter((o) => o.paymentStatus === 'Paid').length, color: '#059669' },
    { name: 'Partially Paid', count: nonCancelled.filter((o) => o.paymentStatus === 'Partially Paid').length, color: '#d97706' },
    { name: 'Unpaid', count: nonCancelled.filter((o) => o.paymentStatus === 'Unpaid').length, color: '#e11d48' },
  ].filter((x) => x.count > 0)

  // Top selling products
  const prodMap = new Map()
  nonCancelled.forEach((o) => {
    (o.items || []).forEach((item) => {
      const cur = prodMap.get(item.productId) || {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        unitsSold: 0,
        revenue: 0,
      }
      cur.unitsSold += Number(item.orderedQty) || 0
      cur.revenue = roundCurrency(cur.revenue + (Number(item.lineTotal) || 0))
      prodMap.set(item.productId, cur)
    })
  })
  const topSellingProducts = Array.from(prodMap.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  return {
    totalOrders: orders.length,
    totalSalesRevenue,
    todaysSales,
    monthlySales,
    pendingOrders,
    processingOrders,
    completedOrders,
    cancelledOrders,
    totalCustomers: customers.length,
    outstandingPayments,
    returnedOrders: Math.max(returnedOrders, returns.length > 0 ? returnedOrders : 0),
    monthlyTrend,
    paymentOverview,
    topSellingProducts,
    recentSales: orders.slice(0, 6),
  }
}

export function createSalesOrder(payload, { asDraft = false, actorName = 'Rohan Verma' } = {}) {
  const existing = readStoredSalesOrders()
  const customers = listCustomers()
  const products = listProducts()
  const categoriesMap = new Map(listCategories().map((c) => [c.id, c]))
  const productsMap = new Map(products.map((p) => [p.id, p]))

  const errors = validateSalesOrderForm(payload, existing, null, customers, products)
  if (Object.keys(errors).length > 0) {
    const first =
      errors.customerId ||
      errors.orderNumber ||
      errors.expectedDeliveryDate ||
      errors.items ||
      (errors.lineErrors && Object.values(Object.values(errors.lineErrors)[0])[0]) ||
      errors.advancePayment ||
      'Please fix the highlighted validation errors.'
    throw new Error(first)
  }

  const customer = customers.find((c) => c.id === payload.customerId)
  const normalizedNumber = payload.orderNumber.trim().toUpperCase()
  const normalizedItems = payload.items.map((item) => {
    const prod = productsMap.get(item.productId)
    const catName = prod
      ? categoriesMap.get(prod.categoryId)?.name || prod.category || 'Uncategorized'
      : item.categoryName || 'Uncategorized'
    return {
      lineId: item.lineId || nextSoId('SOL'),
      productId: item.productId,
      productName: prod?.name || item.productName,
      sku: prod?.sku || item.sku,
      categoryName: catName,
      unit: prod?.unit || item.unit || 'Piece',
      sellingPrice: Number(item.sellingPrice) || 0,
      orderedQty: Number(item.orderedQty) || 0,
      returnedQty: 0,
      discountPercent: Number(item.discountPercent) || 0,
      taxPercent: Number(item.taxPercent) || 0,
    }
  })

  const gstMode = payload.gstMode || resolveDefaultSalesGstMode(customer)
  const { items: pricedItems, pricing } = calculateSalesOrderPricing({
    items: normalizedItems,
    overallDiscount: payload.overallDiscount,
    shippingCharges: payload.shippingCharges,
    additionalCharges: payload.additionalCharges,
    gstMode,
  })

  const advance = roundCurrency(Number(payload.advancePayment || 0))
  const remainingBalance = roundCurrency(Math.max(0, pricing.grandTotal - advance))
  const paymentStatus = resolveSalesPaymentStatus(advance, pricing.grandTotal)
  const now = new Date().toISOString()

  const payments =
    advance > 0
      ? [
          {
            id: nextSoId('SPAY'),
            date: payload.orderDate,
            method: payload.paymentMethod || 'UPI',
            referenceNumber: payload.paymentReference || `ADV-${normalizedNumber}`,
            amount: advance,
            type: advance >= pricing.grandTotal ? 'Full Payment' : 'Advance',
            notes: 'Recorded at sales order creation',
            recordedBy: actorName,
            timestamp: now,
          },
        ]
      : []

  const initialStatus = asDraft ? 'Draft' : 'Pending Confirmation'
  const newOrder = {
    id: normalizedNumber,
    orderNumber: normalizedNumber,
    referenceNumber: (payload.referenceNumber || '').trim(),
    customerId: customer.id,
    customerSnapshot: resolveCustomerSnapshot(customer, {
      billingAddress: payload.billingAddress,
      shippingAddress: payload.shippingAddress,
    }),
    orderDate: payload.orderDate,
    expectedDeliveryDate: payload.expectedDeliveryDate,
    salesChannel: payload.salesChannel || 'Direct',
    warehouse: payload.warehouse,
    salesperson: (payload.salesperson || actorName || 'Rohan Verma').trim(),
    internalNotes: (payload.internalNotes || '').trim(),
    salesNotes: (payload.salesNotes || '').trim(),
    termsAndConditions: (payload.termsAndConditions || '').trim(),
    deliveryInstructions: (payload.deliveryInstructions || '').trim(),
    documents: Array.isArray(payload.documents) ? payload.documents : [],
    gstMode,
    items: pricedItems,
    pricing,
    paymentTerms: payload.paymentTerms || 'Net 30',
    paymentMethod: payload.paymentMethod || 'UPI',
    amountPaid: advance,
    remainingBalance,
    refundedAmount: 0,
    paymentStatus,
    payments,
    invoiceId: null,
    status: initialStatus,
    stockState: 'none',
    appliedReturnIds: [],
    cancellationReason: '',
    createdAt: now,
    updatedAt: now,
    activities: [
      createSoActivity(
        asDraft ? 'Draft Saved' : 'Sales Order Created',
        asDraft
          ? `Saved draft ${normalizedNumber} for ${customer.name}.`
          : `Created ${normalizedNumber} (${initialStatus}) for ${customer.name}.`,
        null,
        initialStatus,
        actorName,
      ),
    ],
  }

  writeStoredSalesOrders([newOrder, ...existing])
  return getSalesOrderById(newOrder.id)
}

export function updateSalesOrder(
  orderId,
  payload,
  { submitForConfirmation = false, actorName = 'Rohan Verma' } = {},
) {
  const existing = readStoredSalesOrders()
  const index = existing.findIndex((o) => o.id === orderId)
  if (index === -1) throw new Error('Sales order not found.')

  const target = existing[index]
  if (!['Draft', 'Pending Confirmation'].includes(target.status)) {
    throw new Error(`Sales order in "${target.status}" status cannot be edited.`)
  }

  const customers = listCustomers()
  const products = listProducts()
  const categoriesMap = new Map(listCategories().map((c) => [c.id, c]))
  const productsMap = new Map(products.map((p) => [p.id, p]))

  const errors = validateSalesOrderForm(payload, existing, orderId, customers, products)
  if (Object.keys(errors).length > 0) {
    const first =
      errors.customerId ||
      errors.orderNumber ||
      errors.expectedDeliveryDate ||
      errors.items ||
      (errors.lineErrors && Object.values(Object.values(errors.lineErrors)[0])[0]) ||
      errors.advancePayment ||
      'Please fix the highlighted validation errors.'
    throw new Error(first)
  }

  const customer = customers.find((c) => c.id === payload.customerId)
  const normalizedItems = payload.items.map((item) => {
    const prod = productsMap.get(item.productId)
    const catName = prod
      ? categoriesMap.get(prod.categoryId)?.name || prod.category || 'Uncategorized'
      : item.categoryName || 'Uncategorized'
    return {
      lineId: item.lineId || nextSoId('SOL'),
      productId: item.productId,
      productName: prod?.name || item.productName,
      sku: prod?.sku || item.sku,
      categoryName: catName,
      unit: prod?.unit || item.unit || 'Piece',
      sellingPrice: Number(item.sellingPrice) || 0,
      orderedQty: Number(item.orderedQty) || 0,
      returnedQty: 0,
      discountPercent: Number(item.discountPercent) || 0,
      taxPercent: Number(item.taxPercent) || 0,
    }
  })

  const gstMode = payload.gstMode || resolveDefaultSalesGstMode(customer)
  const { items: pricedItems, pricing } = calculateSalesOrderPricing({
    items: normalizedItems,
    overallDiscount: payload.overallDiscount,
    shippingCharges: payload.shippingCharges,
    additionalCharges: payload.additionalCharges,
    gstMode,
  })

  const amountPaid = roundCurrency(target.amountPaid || 0)
  const remainingBalance = roundCurrency(Math.max(0, pricing.grandTotal - amountPaid))
  const paymentStatus = resolveSalesPaymentStatus(amountPaid, pricing.grandTotal)
  const nextStatus =
    submitForConfirmation && target.status === 'Draft'
      ? 'Pending Confirmation'
      : target.status
  const now = new Date().toISOString()

  const updated = {
    ...target,
    referenceNumber: (payload.referenceNumber || '').trim(),
    customerId: customer.id,
    customerSnapshot: resolveCustomerSnapshot(customer, {
      billingAddress: payload.billingAddress,
      shippingAddress: payload.shippingAddress,
    }),
    orderDate: payload.orderDate,
    expectedDeliveryDate: payload.expectedDeliveryDate,
    salesChannel: payload.salesChannel || target.salesChannel,
    warehouse: payload.warehouse,
    salesperson: (payload.salesperson || target.salesperson).trim(),
    internalNotes: (payload.internalNotes || '').trim(),
    salesNotes: (payload.salesNotes || '').trim(),
    termsAndConditions: (payload.termsAndConditions || '').trim(),
    deliveryInstructions: (payload.deliveryInstructions || '').trim(),
    documents: Array.isArray(payload.documents) ? payload.documents : target.documents || [],
    gstMode,
    items: pricedItems,
    pricing,
    paymentTerms: payload.paymentTerms || target.paymentTerms,
    paymentMethod: payload.paymentMethod || target.paymentMethod,
    remainingBalance,
    paymentStatus,
    status: nextStatus,
    updatedAt: now,
    activities: [
      createSoActivity(
        submitForConfirmation && target.status === 'Draft'
          ? 'Submitted for Confirmation'
          : 'Sales Order Updated',
        `Updated ${target.orderNumber} items and pricing.`,
        target.status,
        nextStatus,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredSalesOrders(next)
  return getSalesOrderById(orderId)
}

export function transitionSalesOrderStatus(
  orderId,
  targetStatus,
  { reason = '', actorName = 'Rohan Verma' } = {},
) {
  const existing = readStoredSalesOrders()
  const index = existing.findIndex((o) => o.id === orderId)
  if (index === -1) throw new Error('Sales order not found.')

  const target = existing[index]
  const current = target.status
  const now = new Date().toISOString()

  const allowedTransitions = {
    Draft: ['Pending Confirmation', 'Cancelled'],
    'Pending Confirmation': ['Confirmed', 'Cancelled'],
    Confirmed: ['Processing', 'Cancelled'],
    Processing: ['Packed', 'Cancelled'],
    Packed: ['Shipped', 'Cancelled'],
    Shipped: ['Delivered'],
    Delivered: [],
    Cancelled: [],
    Returned: [],
  }

  if (!(allowedTransitions[current] || []).includes(targetStatus)) {
    throw new Error(`Invalid transition from "${current}" to "${targetStatus}".`)
  }

  let nextStockState = target.stockState || 'none'

  // Reserve stock upon Confirmation
  if (targetStatus === 'Confirmed' && nextStockState === 'none') {
    reserveStockForSalesOrder(target.items, target.orderNumber, actorName, target.warehouse)
    nextStockState = 'reserved'
    appendSalesMovements(
      target.items.map((item) => ({
        id: nextSoId('SMV'),
        orderId: target.id,
        orderNumber: target.orderNumber,
        productId: item.productId,
        sku: item.sku,
        type: 'Stock Reserved',
        qtyDelta: -(Number(item.orderedQty) || 0),
        warehouse: target.warehouse,
        actor: actorName,
        timestamp: now,
      })),
    )
  }

  // Deduct sellable stock upon Shipping
  if (targetStatus === 'Shipped' && nextStockState !== 'dispatched') {
    const wasReserved = nextStockState === 'reserved'
    dispatchStockForSalesOrder(
      target.items,
      target.orderNumber,
      wasReserved,
      actorName,
      target.warehouse,
    )
    nextStockState = 'dispatched'
    appendSalesMovements(
      target.items.map((item) => ({
        id: nextSoId('SMV'),
        orderId: target.id,
        orderNumber: target.orderNumber,
        productId: item.productId,
        sku: item.sku,
        type: 'Sales Dispatch',
        qtyDelta: -(Number(item.orderedQty) || 0),
        warehouse: target.warehouse,
        actor: actorName,
        timestamp: now,
      })),
    )
  }

  // Release reserved stock upon Cancellation
  if (targetStatus === 'Cancelled') {
    if (!reason || reason.trim().length < 3) {
      throw new Error('Please provide a cancellation reason.')
    }
    if (nextStockState === 'reserved') {
      releaseReservedStockForSalesOrder(
        target.items,
        target.orderNumber,
        actorName,
        target.warehouse,
      )
      nextStockState = 'released'
      appendSalesMovements(
        target.items.map((item) => ({
          id: nextSoId('SMV'),
          orderId: target.id,
          orderNumber: target.orderNumber,
          productId: item.productId,
          sku: item.sku,
          type: 'Reservation Released',
          qtyDelta: Number(item.orderedQty) || 0,
          warehouse: target.warehouse,
          actor: actorName,
          timestamp: now,
        })),
      )
    }

    if (target.invoiceId) {
      const invoices = readStoredInvoices()
      writeStoredInvoices(
        invoices.map((inv) =>
          inv.id === target.invoiceId
            ? { ...inv, status: 'Cancelled', updatedAt: now }
            : inv,
        ),
      )
    }
  }

  const actionLabels = {
    'Pending Confirmation': 'Submitted for Confirmation',
    Confirmed: 'Order Confirmed & Stock Reserved',
    Processing: 'Processing Started',
    Packed: 'Order Packed',
    Shipped: 'Order Shipped & Stock Deducted',
    Delivered: 'Order Delivered',
    Cancelled: 'Order Cancelled',
  }

  const updated = {
    ...target,
    status: targetStatus,
    stockState: nextStockState,
    cancellationReason: targetStatus === 'Cancelled' ? reason.trim() : target.cancellationReason,
    updatedAt: now,
    activities: [
      createSoActivity(
        actionLabels[targetStatus] || `Status → ${targetStatus}`,
        targetStatus === 'Cancelled'
          ? `Cancelled: ${reason.trim()}`
          : `Moved ${target.orderNumber} from ${current} to ${targetStatus}.`,
        current,
        targetStatus,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredSalesOrders(next)
  return getSalesOrderById(orderId)
}

export function listInvoices() {
  const raw = readStoredInvoices()
  const today = new Date().toISOString().slice(0, 10)
  return raw
    .map((inv) => {
      let effectiveStatus = inv.status
      if (
        !['Paid', 'Cancelled', 'Draft'].includes(inv.status) &&
        inv.outstandingAmount > 0 &&
        inv.dueDate &&
        inv.dueDate < today
      ) {
        effectiveStatus = 'Overdue'
      }
      return {
        ...inv,
        status: effectiveStatus,
        customerName: inv.customerSnapshot?.name || 'Unknown Customer',
        customerGstin: inv.customerSnapshot?.gstin || '',
        grandTotal: inv.pricing?.grandTotal ?? 0,
      }
    })
    .sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || '') || b.id.localeCompare(a.id))
}

export function getInvoiceById(invoiceId) {
  return listInvoices().find((inv) => inv.id === invoiceId) || null
}

export function generateInvoiceForOrder(orderId, actorName = 'Rohan Verma') {
  const orders = readStoredSalesOrders()
  const index = orders.findIndex((o) => o.id === orderId)
  if (index === -1) throw new Error('Sales order not found.')
  const order = orders[index]

  if (order.status === 'Cancelled') {
    throw new Error('Cannot generate an invoice for a Cancelled sales order.')
  }

  const invoices = readStoredInvoices()
  if (order.invoiceId) {
    const existingInv = invoices.find((inv) => inv.id === order.invoiceId)
    if (existingInv) return getInvoiceById(existingInv.id)
  }

  const invoiceNumber = generateNextInvoiceNumber()
  const now = new Date().toISOString()
  const invoiceDate = order.orderDate || now.slice(0, 10)
  const dueObj = new Date(`${invoiceDate}T00:00:00Z`)
  dueObj.setUTCDate(dueObj.getUTCDate() + 30)
  const dueDate = dueObj.toISOString().slice(0, 10)

  const outstanding = roundCurrency(order.remainingBalance ?? order.pricing?.grandTotal ?? 0)
  const paid = roundCurrency(order.amountPaid ?? 0)
  const invStatus =
    outstanding <= 0
      ? 'Paid'
      : paid > 0
        ? 'Partially Paid'
        : order.status === 'Draft'
          ? 'Draft'
          : 'Issued'

  const newInvoice = {
    id: invoiceNumber,
    invoiceNumber,
    salesOrderId: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerSnapshot: order.customerSnapshot,
    invoiceDate,
    dueDate,
    gstMode: order.gstMode,
    items: order.items,
    pricing: order.pricing,
    amountPaid: paid,
    outstandingAmount: outstanding,
    status: invStatus,
    createdAt: now,
    updatedAt: now,
  }

  writeStoredInvoices([newInvoice, ...invoices])

  const nextOrders = [...orders]
  nextOrders[index] = {
    ...order,
    invoiceId: newInvoice.id,
    updatedAt: now,
    activities: [
      createSoActivity(
        'Invoice Generated',
        `Generated GST Invoice ${invoiceNumber} for ${order.orderNumber}.`,
        order.status,
        order.status,
        actorName,
      ),
      ...(order.activities || []),
    ].slice(0, 30),
  }
  writeStoredSalesOrders(nextOrders)

  return getInvoiceById(newInvoice.id)
}

export function recordSalesPayment(orderId, paymentPayload, actorName = 'Rohan Verma') {
  const existing = readStoredSalesOrders()
  const index = existing.findIndex((o) => o.id === orderId)
  if (index === -1) throw new Error('Sales order not found.')
  const target = existing[index]

  const errors = validateSalesPaymentEntry(target, paymentPayload)
  if (Object.keys(errors).length > 0) {
    throw new Error(errors.form || errors.amount || errors.date || errors.method)
  }

  const amount = roundCurrency(Number(paymentPayload.amount))
  const nextPaid = roundCurrency((target.amountPaid || 0) + amount)
  const grandTotal = roundCurrency(target.pricing?.grandTotal || 0)
  const nextBalance = roundCurrency(Math.max(0, grandTotal - nextPaid))
  const nextPaymentStatus = resolveSalesPaymentStatus(nextPaid, grandTotal)
  const now = new Date().toISOString()

  const payType =
    nextBalance === 0
      ? 'Full Payment'
      : paymentPayload.type || ((target.amountPaid || 0) === 0 ? 'Advance' : 'Partial Payment')

  const paymentRecord = {
    id: nextSoId('SPAY'),
    date: paymentPayload.date,
    method: paymentPayload.method,
    referenceNumber: (paymentPayload.referenceNumber || '').trim() || `TXN-${Date.now().toString().slice(-6)}`,
    amount,
    type: payType,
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
      createSoActivity(
        'Payment Recorded',
        `Collected ${payType} of ₹${amount.toLocaleString('en-IN')} via ${paymentRecord.method} (${nextPaymentStatus}).`,
        target.status,
        target.status,
        actorName,
      ),
      ...(target.activities || []),
    ].slice(0, 30),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredSalesOrders(next)

  // Sync linked invoice if present
  if (target.invoiceId) {
    const invoices = readStoredInvoices()
    writeStoredInvoices(
      invoices.map((inv) => {
        if (inv.id !== target.invoiceId) return inv
        const invStatus = nextBalance === 0 ? 'Paid' : nextPaid > 0 ? 'Partially Paid' : 'Issued'
        return {
          ...inv,
          amountPaid: nextPaid,
          outstandingAmount: nextBalance,
          status: invStatus,
          updatedAt: now,
        }
      }),
    )
  }

  return getSalesOrderById(orderId)
}

export function listSalesReturns() {
  return readStoredSalesReturns().sort(
    (a, b) => (b.returnDate || '').localeCompare(a.returnDate || '') || b.id.localeCompare(a.id),
  )
}

export function processSalesReturn(orderId, returnPayload, actorName = 'Rohan Verma') {
  const orders = readStoredSalesOrders()
  const index = orders.findIndex((o) => o.id === orderId)
  if (index === -1) throw new Error('Sales order not found.')
  const order = orders[index]

  const returnId = returnPayload.returnId || nextSoId('RET')
  if ((order.appliedReturnIds || []).includes(returnId)) {
    throw new Error('Duplicate sales return detected; stock already adjusted.')
  }

  const errors = validateSalesReturnForm(order, returnPayload.lines || [], returnPayload)
  if (Object.keys(errors).length > 0) {
    throw new Error(
      errors.form ||
        errors.returnDate ||
        errors.reason ||
        (errors.lineErrors && Object.values(errors.lineErrors)[0]) ||
        'Invalid sales return request.',
    )
  }

  const lineMap = new Map((returnPayload.lines || []).map((l) => [l.lineId, l]))
  const returnItems = []
  let computedRefund = 0

  const updatedItems = order.items.map((item) => {
    const req = lineMap.get(item.lineId)
    const qty = Number(req?.returnQty) || 0
    if (qty <= 0) return item

    const condition = req?.condition || returnPayload.condition || 'Good'
    const unitNet = roundCurrency(
      (Number(item.sellingPrice) || 0) *
        (1 - (Number(item.discountPercent) || 0) / 100) *
        (1 + (Number(item.taxPercent) || 0) / 100),
    )
    const refundLineTotal = roundCurrency(unitNet * qty)
    computedRefund = roundCurrency(computedRefund + refundLineTotal)

    returnItems.push({
      lineId: item.lineId,
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      returnQty: qty,
      unitPrice: item.sellingPrice,
      taxPercent: item.taxPercent,
      refundLineTotal,
      condition,
    })

    return {
      ...item,
      returnedQty: (item.returnedQty || 0) + qty,
    }
  })

  const refundAmount =
    returnPayload.refundAmount !== undefined && returnPayload.refundAmount !== ''
      ? roundCurrency(Math.min(computedRefund, Math.max(0, Number(returnPayload.refundAmount) || 0)))
      : computedRefund

  const goodRestockItems = returnItems.filter((i) => i.condition === 'Good')
  if (returnItems.length > 0) {
    restockReturnedSalesItems(
      returnItems,
      returnId,
      actorName,
      order.warehouse,
      order.orderNumber,
    )
  }

  const now = new Date().toISOString()
  appendSalesMovements(
    returnItems.map((item) => ({
      id: nextSoId('SMV'),
      orderId: order.id,
      orderNumber: order.orderNumber,
      productId: item.productId,
      sku: item.sku,
      type: item.condition === 'Good' ? 'Sales Return Restock' : `Sales Return (${item.condition})`,
      qtyDelta: item.condition === 'Good' ? item.returnQty : 0,
      warehouse: order.warehouse,
      actor: actorName,
      timestamp: now,
    })),
  )

  const returnRecord = {
    id: returnId,
    returnNumber: returnId,
    salesOrderId: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerName: order.customerSnapshot?.name || 'Customer',
    returnDate: returnPayload.returnDate,
    reason: returnPayload.reason.trim(),
    condition: returnPayload.condition || returnItems[0]?.condition || 'Good',
    refundMethod: returnPayload.refundMethod || 'Bank Transfer',
    refundAmount,
    status: refundAmount > 0 ? 'Completed' : 'Approved',
    notes: (returnPayload.notes || '').trim(),
    stockRestocked: goodRestockItems.length > 0,
    items: returnItems,
    processedBy: actorName,
    createdAt: now,
  }

  const existingReturns = readStoredSalesReturns()
  writeStoredSalesReturns([returnRecord, ...existingReturns])

  const nextRefunded = roundCurrency((order.refundedAmount || 0) + refundAmount)
  const netPayable = roundCurrency(Math.max(0, (order.pricing?.grandTotal || 0) - nextRefunded))
  const nextBalance = roundCurrency(Math.max(0, netPayable - (order.amountPaid || 0)))
  const nextPayStatus = resolveSalesPaymentStatus(order.amountPaid || 0, netPayable)

  const updatedOrder = {
    ...order,
    items: updatedItems,
    status: 'Returned',
    refundedAmount: nextRefunded,
    remainingBalance: nextBalance,
    paymentStatus: nextPayStatus,
    appliedReturnIds: [...(order.appliedReturnIds || []), returnId],
    updatedAt: now,
    activities: [
      createSoActivity(
        'Sales Return & Refund Processed',
        `${returnId}: Returned ${returnItems.reduce((s, i) => s + i.returnQty, 0)} unit(s) (Refund ₹${refundAmount.toLocaleString('en-IN')}).`,
        order.status,
        'Returned',
        actorName,
      ),
      ...(order.activities || []),
    ].slice(0, 30),
  }

  const nextOrders = [...orders]
  nextOrders[index] = updatedOrder
  writeStoredSalesOrders(nextOrders)

  if (order.invoiceId) {
    const invoices = readStoredInvoices()
    writeStoredInvoices(
      invoices.map((inv) =>
        inv.id === order.invoiceId
          ? {
              ...inv,
              outstandingAmount: nextBalance,
              status: nextBalance === 0 ? 'Paid' : inv.status,
              updatedAt: now,
            }
          : inv,
      ),
    )
  }

  return returnRecord
}

export function getSalesReports({ dateRange = 'all', customStart = '', customEnd = '', customerId = 'All' } = {}) {
  const allOrders = listSalesOrders()
  const scopedDate = filterSalesByDateBounds(allOrders, { dateRange, customStart, customEnd })
  const orders = customerId === 'All' ? scopedDate : scopedDate.filter((o) => o.customerId === customerId)
  const activeOrders = orders.filter((o) => o.status !== 'Cancelled')
  const returns = listSalesReturns().filter((r) =>
    customerId === 'All' ? true : r.customerId === customerId,
  )

  const summary = {
    totalOrders: orders.length,
    activeOrders: activeOrders.length,
    grossRevenue: roundCurrency(activeOrders.reduce((s, o) => s + (o.grandTotal || 0), 0)),
    collectedAmount: roundCurrency(activeOrders.reduce((s, o) => s + (o.amountPaid || 0), 0)),
    outstandingAmount: roundCurrency(activeOrders.reduce((s, o) => s + (o.remainingBalance || 0), 0)),
    refundTotal: roundCurrency(returns.reduce((s, r) => s + (r.refundAmount || 0), 0)),
  }

  const dailyMap = new Map()
  const weeklyMap = new Map()
  const monthlyMap = new Map()
  const customerMap = new Map()
  const productMap = new Map()
  const categoryMap = new Map()
  const salespersonMap = new Map()

  activeOrders.forEach((o) => {
    const dayKey = o.orderDate || '2026-12-18'
    const dObj = new Date(`${dayKey}T00:00:00Z`)
    const weekStartObj = new Date(dObj)
    weekStartObj.setUTCDate(dObj.getUTCDate() - dObj.getUTCDay())
    const weekKey = weekStartObj.toISOString().slice(0, 10)
    const monthKey = dayKey.slice(0, 7)

    const addBucket = (map, key, label) => {
      const cur = map.get(key) || { key, label, orders: 0, units: 0, revenue: 0, collected: 0 }
      cur.orders += 1
      cur.units += o.totalQuantity
      cur.revenue = roundCurrency(cur.revenue + (o.grandTotal || 0))
      cur.collected = roundCurrency(cur.collected + (o.amountPaid || 0))
      map.set(key, cur)
    }

    addBucket(dailyMap, dayKey, dayKey)
    addBucket(weeklyMap, weekKey, `Week of ${weekKey}`)
    addBucket(monthlyMap, monthKey, monthKey)

    const cust = customerMap.get(o.customerId) || {
      customerId: o.customerId,
      customerName: o.customerName,
      customerCode: o.customerCode,
      orders: 0,
      units: 0,
      revenue: 0,
      paid: 0,
      outstanding: 0,
    }
    cust.orders += 1
    cust.units += o.totalQuantity
    cust.revenue = roundCurrency(cust.revenue + (o.grandTotal || 0))
    cust.paid = roundCurrency(cust.paid + (o.amountPaid || 0))
    cust.outstanding = roundCurrency(cust.outstanding + (o.remainingBalance || 0))
    customerMap.set(o.customerId, cust)

    const spName = o.salesperson || 'Unassigned'
    const sp = salespersonMap.get(spName) || {
      salesperson: spName,
      orders: 0,
      units: 0,
      revenue: 0,
      collected: 0,
    }
    sp.orders += 1
    sp.units += o.totalQuantity
    sp.revenue = roundCurrency(sp.revenue + (o.grandTotal || 0))
    sp.collected = roundCurrency(sp.collected + (o.amountPaid || 0))
    salespersonMap.set(spName, sp)

    ;(o.items || []).forEach((item) => {
      const pr = productMap.get(item.productId) || {
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        categoryName: item.categoryName,
        unitsSold: 0,
        returnedQty: 0,
        revenue: 0,
      }
      pr.unitsSold += Number(item.orderedQty) || 0
      pr.returnedQty += Number(item.returnedQty) || 0
      pr.revenue = roundCurrency(pr.revenue + (Number(item.lineTotal) || 0))
      productMap.set(item.productId, pr)

      const catKey = item.categoryName || 'Uncategorized'
      const cat = categoryMap.get(catKey) || { categoryName: catKey, unitsSold: 0, revenue: 0 }
      cat.unitsSold += Number(item.orderedQty) || 0
      cat.revenue = roundCurrency(cat.revenue + (Number(item.lineTotal) || 0))
      categoryMap.set(catKey, cat)
    })
  })

  const paymentCollections = activeOrders.flatMap((o) =>
    (o.payments || []).map((p) => ({
      ...p,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
    })),
  )

  return {
    summary,
    dailyReport: Array.from(dailyMap.values()).sort((a, b) => b.key.localeCompare(a.key)),
    weeklyReport: Array.from(weeklyMap.values()).sort((a, b) => b.key.localeCompare(a.key)),
    monthlyReport: Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key)),
    customerWise: Array.from(customerMap.values()).sort((a, b) => b.revenue - a.revenue),
    productWise: Array.from(productMap.values()).sort((a, b) => b.revenue - a.revenue),
    categoryWise: Array.from(categoryMap.values()).sort((a, b) => b.revenue - a.revenue),
    salespersonWise: Array.from(salespersonMap.values()).sort((a, b) => b.revenue - a.revenue),
    paymentCollections: paymentCollections.sort((a, b) => (b.date || '').localeCompare(a.date || '')),
    outstandingOrders: activeOrders.filter((o) => (o.remainingBalance || 0) > 0),
    returnsReport: returns,
  }
}

export function exportSalesOrdersToCsv(orders = []) {
  const headers = [
    'Order Number',
    'Customer',
    'Order Date',
    'Items',
    'Quantity',
    'Subtotal (INR)',
    'Discount (INR)',
    'Tax (INR)',
    'Grand Total (INR)',
    'Paid (INR)',
    'Balance (INR)',
    'Payment Status',
    'Order Status',
  ]
  const esc = (v) => {
    const s = String(v ?? '')
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  const rows = orders.map((o) =>
    [
      o.orderNumber,
      o.customerName,
      o.orderDate,
      o.totalItems,
      o.totalQuantity,
      o.subtotal,
      o.discountTotal,
      o.taxTotal,
      o.grandTotal,
      o.amountPaid,
      o.remainingBalance,
      o.paymentStatus,
      o.status,
    ]
      .map(esc)
      .join(','),
  )
  const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
    type: 'text/csv;charset=utf-8;',
  })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stockflow-sales-orders-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export function downloadInvoiceDocument(invoice) {
  if (!invoice) return
  const gstSettings = getGstSettings()
  const seller = {
    ...COMPANY_SELLER_INFO,
    gstin: gstSettings.companyGstin || COMPANY_SELLER_INFO.gstin,
    state: gstSettings.state || COMPANY_SELLER_INFO.state,
    registrationType: gstSettings.registrationType || 'Regular',
  }
  const cust = invoice.customerSnapshot || {}
  const gstRows =
    invoice.gstMode === 'CGST_SGST'
      ? `<tr><td>CGST</td><td style="text-align:right">₹${(invoice.pricing?.cgstAmount || 0).toLocaleString('en-IN')}</td></tr>
         <tr><td>SGST</td><td style="text-align:right">₹${(invoice.pricing?.sgstAmount || 0).toLocaleString('en-IN')}</td></tr>`
      : `<tr><td>IGST</td><td style="text-align:right">₹${(invoice.pricing?.igstAmount || 0).toLocaleString('en-IN')}</td></tr>`

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>Tax Invoice ${invoice.invoiceNumber}</title>
<style>
  body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; max-width: 820px; margin: auto; }
  .head { display: flex; justify-content: space-between; border-bottom: 2px solid #0f172a; padding-bottom: 16px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 13px; }
  th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
  th { background: #f1f5f9; }
  .summary { width: 320px; margin-left: auto; margin-top: 16px; }
</style>
</head>
<body>
  <div class="head">
    <div>
      <h2 style="margin:0">${seller.legalName}</h2>
      <p style="margin:4px 0;font-size:12px;">GSTIN: <strong>${seller.gstin || 'Unregistered'}</strong> (${seller.registrationType} GST)</p>
      <p style="margin:0;font-size:12px;">${seller.address}</p>
    </div>
    <div style="text-align:right">
      <h1 style="margin:0;font-size:20px;">TAX INVOICE</h1>
      <p style="margin:4px 0;font-size:13px;"><strong>${invoice.invoiceNumber}</strong></p>
      <p style="margin:0;font-size:12px;">Order: ${invoice.orderNumber} | Date: ${invoice.invoiceDate}</p>
      <p style="margin:0;font-size:12px;">Due Date: ${invoice.dueDate} | Status: ${invoice.status}</p>
    </div>
  </div>
  <div style="margin-top:16px;font-size:13px;">
    <strong>Bill To:</strong> ${cust.name || ''}<br/>
    ${cust.gstin ? `GSTIN: ${cust.gstin}<br/>` : ''}
    ${cust.billingAddress || ''}<br/>
    ${cust.email || ''} | ${cust.phone || ''}
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Product</th><th>SKU</th><th style="text-align:right">Qty</th><th style="text-align:right">Rate</th><th style="text-align:right">Disc%</th><th style="text-align:right">GST%</th><th style="text-align:right">Total</th></tr>
    </thead>
    <tbody>
      ${(invoice.items || [])
        .map(
          (i, idx) =>
            `<tr><td>${idx + 1}</td><td>${i.productName}</td><td>${i.sku}</td><td style="text-align:right">${i.orderedQty} ${i.unit}</td><td style="text-align:right">₹${Number(i.sellingPrice).toLocaleString('en-IN')}</td><td style="text-align:right">${i.discountPercent || 0}%</td><td style="text-align:right">${i.taxPercent || 0}%</td><td style="text-align:right">₹${Number(i.lineTotal).toLocaleString('en-IN')}</td></tr>`,
        )
        .join('')}
    </tbody>
  </table>
  <table class="summary">
    <tr><td>Subtotal</td><td style="text-align:right">₹${(invoice.pricing?.subtotal || 0).toLocaleString('en-IN')}</td></tr>
    <tr><td>Discounts</td><td style="text-align:right">-₹${((invoice.pricing?.itemDiscountTotal || 0) + (invoice.pricing?.overallDiscount || 0)).toLocaleString('en-IN')}</td></tr>
    ${gstRows}
    <tr><td>Shipping & Addl.</td><td style="text-align:right">₹${((invoice.pricing?.shippingCharges || 0) + (invoice.pricing?.additionalCharges || 0)).toLocaleString('en-IN')}</td></tr>
    <tr><th>Grand Total</th><th style="text-align:right">₹${(invoice.pricing?.grandTotal || 0).toLocaleString('en-IN')}</th></tr>
    <tr><td>Amount Paid</td><td style="text-align:right">₹${(invoice.amountPaid || 0).toLocaleString('en-IN')}</td></tr>
    <tr><th>Outstanding</th><th style="text-align:right">₹${(invoice.outstandingAmount || 0).toLocaleString('en-IN')}</th></tr>
  </table>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${invoice.invoiceNumber}.html`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
