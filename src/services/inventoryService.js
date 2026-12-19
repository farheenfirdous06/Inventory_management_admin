import {
  DEFAULT_INVENTORY_SETTINGS,
  readInventorySettings,
  readStoredAdjustments,
  readStoredAlertStates,
  readStoredBalances,
  readStoredMovements,
  readStoredTransfers,
  writeInventorySettings,
  writeStoredAdjustments,
  writeStoredAlertStates,
  writeStoredBalances,
  writeStoredTransfers,
} from '../data/mockInventory.js'
import { readStoredPurchases } from '../data/mockPurchases.js'
import { readStoredSalesOrders } from '../data/mockSales.js'
import {
  getStockStatusLabel,
  validateStockAdjustmentForm,
  validateStockTransferForm,
  validateTransferReceipt,
} from '../utils/inventoryValidation.js'
import { roundCurrency } from '../utils/purchaseValidation.js'
import {
  appendLedgerMovement,
  ensureBalanceEntry,
  nextInventoryId,
  resolveWarehouseRecord,
} from './inventoryLedger.js'
import {
  listProducts,
  syncProductsWithInventoryBalances,
  updateProductThresholds,
} from './productService.js'
import { listWarehouses } from './warehouseService.js'

export function filterRecordsByDate(records = [], dateField = 'timestamp', { dateRange = 'all', customStart = '', customEnd = '' } = {}) {
  if (dateRange === 'all') return records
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

  return records.filter((rec) => {
    const rawDate = String(rec[dateField] || '').slice(0, 10)
    if (!rawDate) return true
    return (!start || rawDate >= start) && (!end || rawDate <= end)
  })
}

export function listInventoryBalances() {
  return readStoredBalances()
}

export function listProductStockSummaries() {
  const products = listProducts()
  const balances = readStoredBalances()
  const warehouses = listWarehouses()
  const whMap = new Map(warehouses.map((w) => [w.id, w]))

  return products.map((product) => {
    const prodBalances = balances
      .filter((b) => b.productId === product.id)
      .map((b) => {
        const wh = whMap.get(b.warehouseId)
        const sellable = Number(b.sellableQty) || 0
        const reserved = Number(b.reservedQty) || 0
        const damaged = Number(b.damagedQty) || 0
        const available = Math.max(0, sellable - reserved)
        const avgCost = Number(b.averageCost) || Number(product.purchasePrice) || 0
        return {
          ...b,
          warehouseName: wh?.name || b.warehouseName,
          warehouseStatus: wh?.status || 'Active',
          sellableQty: sellable,
          reservedQty: reserved,
          availableQty: available,
          damagedQty: damaged,
          inTransitQty: Number(b.inTransitQty) || 0,
          totalPhysicalQty: available + reserved + damaged,
          averageCost: avgCost,
          stockValue: roundCurrency(sellable * avgCost),
        }
      })

    const sellableQty = prodBalances.reduce((s, b) => s + b.sellableQty, 0)
    const reservedQty = prodBalances.reduce((s, b) => s + b.reservedQty, 0)
    const damagedQty = prodBalances.reduce((s, b) => s + b.damagedQty, 0)
    const inTransitQty = prodBalances.reduce((s, b) => s + b.inTransitQty, 0)
    const availableQty = Math.max(0, sellableQty - reservedQty)
    const totalPhysicalQty = availableQty + reservedQty + damagedQty

    const weightedValue = roundCurrency(
      prodBalances.reduce((s, b) => s + b.sellableQty * b.averageCost, 0),
    )
    const avgPurchaseCost =
      sellableQty > 0
        ? roundCurrency(weightedValue / sellableQty)
        : Number(product.purchasePrice) || 0

    const stockStatus = getStockStatusLabel(
      sellableQty,
      availableQty,
      product.minStockLevel,
      product.maxStockLevel,
    )

    const latestUpdated = prodBalances.reduce(
      (latest, b) => (b.updatedAt > latest ? b.updatedAt : latest),
      product.updatedAt || '',
    )

    return {
      ...product,
      sellableQty,
      availableQty,
      reservedQty,
      damagedQty,
      inTransitQty,
      totalPhysicalQty,
      avgPurchaseCost,
      stockValue: weightedValue,
      stockStatus,
      warehouseBalances: prodBalances,
      lastStockUpdate: latestUpdated || product.updatedAt,
    }
  })
}

export function getProductStockDetail(productId) {
  const summary = listProductStockSummaries().find((p) => p.id === productId) || null
  if (!summary) return null

  const movements = listStockMovements().filter((m) => m.productId === productId)
  const adjustments = listStockAdjustments().filter((a) => a.productId === productId)
  const purchases = readStoredPurchases()
    .filter((po) => (po.items || []).some((i) => i.productId === productId))
    .map((po) => {
      const line = po.items.find((i) => i.productId === productId)
      return {
        id: po.id,
        poNumber: po.poNumber,
        supplierName: po.supplierSnapshot?.name || 'Supplier',
        orderDate: po.orderDate,
        orderedQty: line?.orderedQty || 0,
        receivedQty: line?.receivedQty || 0,
        unitPrice: line?.purchasePrice || 0,
        status: po.status,
      }
    })

  const sales = readStoredSalesOrders()
    .filter((so) => (so.items || []).some((i) => i.productId === productId))
    .map((so) => {
      const line = so.items.find((i) => i.productId === productId)
      return {
        id: so.id,
        orderNumber: so.orderNumber,
        customerName: so.customerSnapshot?.name || 'Customer',
        orderDate: so.orderDate,
        orderedQty: line?.orderedQty || 0,
        returnedQty: line?.returnedQty || 0,
        unitPrice: line?.sellingPrice || 0,
        status: so.status,
      }
    })

  return {
    ...summary,
    movements,
    adjustments,
    purchases,
    sales,
  }
}

export function getInventoryDashboardStats({ dateRange = 'all', customStart = '', customEnd = '' } = {}) {
  const stockSummaries = listProductStockSummaries()
  const warehouses = listWarehouses()
  const movements = filterRecordsByDate(listStockMovements(), 'timestamp', {
    dateRange,
    customStart,
    customEnd,
  })

  const totalProducts = stockSummaries.length
  const totalStockQuantity = stockSummaries.reduce((s, p) => s + p.totalPhysicalQty, 0)
  const availableStock = stockSummaries.reduce((s, p) => s + p.availableQty, 0)
  const reservedStock = stockSummaries.reduce((s, p) => s + p.reservedQty, 0)
  const damagedStock = stockSummaries.reduce((s, p) => s + p.damagedQty, 0)
  const totalInventoryValue = roundCurrency(
    stockSummaries.reduce((s, p) => s + p.stockValue, 0),
  )

  const lowStockProducts = stockSummaries.filter((p) => p.stockStatus === 'Low Stock')
  const outOfStockProducts = stockSummaries.filter((p) => p.stockStatus === 'Out of Stock')
  const overstockedProducts = stockSummaries.filter((p) => p.stockStatus === 'Overstocked')
  const inStockProducts = stockSummaries.filter((p) => p.stockStatus === 'In Stock')

  const stockOverviewChart = [
    { name: 'In Stock', count: inStockProducts.length, color: '#059669' },
    { name: 'Low Stock', count: lowStockProducts.length, color: '#d97706' },
    { name: 'Out of Stock', count: outOfStockProducts.length, color: '#e11d48' },
    { name: 'Overstocked', count: overstockedProducts.length, color: '#0284c7' },
  ].filter((x) => x.count > 0)

  // Category-wise value chart
  const catMap = new Map()
  stockSummaries.forEach((p) => {
    const key = p.category || 'Uncategorized'
    const cur = catMap.get(key) || { name: key, value: 0, units: 0 }
    cur.value = roundCurrency(cur.value + p.stockValue)
    cur.units += p.sellableQty
    catMap.set(key, cur)
  })
  const inventoryValueChart = Array.from(catMap.values()).sort((a, b) => b.value - a.value)

  // Monthly Stock In vs Stock Out chart
  const monthMap = new Map()
  movements.forEach((m) => {
    const key = String(m.timestamp || '').slice(0, 7) || '2026-12'
    const cur = monthMap.get(key) || { monthKey: key, stockIn: 0, stockOut: 0 }
    cur.stockIn += Number(m.qtyIn) || 0
    cur.stockOut += Number(m.qtyOut) || 0
    monthMap.set(key, cur)
  })
  const monthlyMovements = Array.from(monthMap.values())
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

  const totalStockIn = movements.reduce((s, m) => s + (Number(m.qtyIn) || 0), 0)
  const totalStockOut = movements.reduce((s, m) => s + (Number(m.qtyOut) || 0), 0)

  const topStockedProducts = [...stockSummaries]
    .sort((a, b) => b.stockValue - a.stockValue)
    .slice(0, 5)

  return {
    kpis: {
      totalProducts,
      totalStockQuantity,
      availableStock,
      reservedStock,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      damagedStock,
      totalInventoryValue,
      totalWarehouses: warehouses.length,
      totalStockIn,
      totalStockOut,
    },
    stockOverviewChart,
    inventoryValueChart,
    monthlyMovements,
    lowStockProducts: [...outOfStockProducts, ...lowStockProducts].slice(0, 6),
    topStockedProducts,
    recentActivities: movements.slice(0, 8),
    warehouseSummary: warehouses,
  }
}

export function listStockAdjustments() {
  return readStoredAdjustments().sort(
    (a, b) => (b.adjustmentDate || '').localeCompare(a.adjustmentDate || '') || b.id.localeCompare(a.id),
  )
}

export function generateNextAdjustmentNumber() {
  const existing = readStoredAdjustments()
  const maxNum = existing.reduce((max, a) => {
    const match = /(\d+)$/.exec(a.adjustmentNumber || a.id)
    return Math.max(max, match ? Number(match[1]) : 200)
  }, 201)
  return `ADJ-2026-${maxNum + 1}`
}

export function createStockAdjustment(payload, actorName = 'Aarav Mehta') {
  const existingAdj = readStoredAdjustments()
  const adjNumber = (payload.adjustmentNumber || generateNextAdjustmentNumber()).trim().toUpperCase()
  if (existingAdj.some((a) => a.adjustmentNumber.toUpperCase() === adjNumber)) {
    throw new Error(`Duplicate adjustment number "${adjNumber}".`)
  }

  const products = listProducts()
  const product = products.find((p) => p.id === payload.productId)
  if (!product) throw new Error('Selected product not found.')

  const wh = resolveWarehouseRecord(payload.warehouseId)
  let balances = readStoredBalances()
  const ensured = ensureBalanceEntry(balances, product, wh)
  balances = ensured.list
  const bal = ensured.entry

  const prevSellable = Number(bal.sellableQty) || 0
  const reserved = Number(bal.reservedQty) || 0
  const prevDamaged = Number(bal.damagedQty) || 0

  const errors = validateStockAdjustmentForm(payload, prevSellable, reserved)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const qty = Number(payload.adjustmentQty)
  const type = payload.adjustmentType
  let nextSellable = prevSellable
  let nextDamaged = prevDamaged
  let qtyIn = 0
  let qtyOut = 0
  let movementType = 'Stock Adjustment'

  if (type === 'Increase Stock' || type === 'Opening Stock') {
    nextSellable = prevSellable + qty
    qtyIn = qty
    movementType = type === 'Opening Stock' ? 'Opening Stock' : 'Stock Adjustment'
  } else if (type === 'Decrease Stock') {
    nextSellable = prevSellable - qty
    qtyOut = qty
    movementType = 'Stock Adjustment'
  } else if (type === 'Damaged Stock') {
    nextSellable = prevSellable - qty
    nextDamaged = prevDamaged + qty
    qtyOut = qty
    movementType = 'Damaged Stock'
  } else if (type === 'Lost Stock') {
    nextSellable = prevSellable - qty
    qtyOut = qty
    movementType = 'Lost Stock'
  } else if (type === 'Expired Stock') {
    nextSellable = prevSellable - qty
    qtyOut = qty
    movementType = 'Expired Stock'
  } else if (type === 'Correction') {
    const targetQty = payload.newStockQty !== undefined ? Number(payload.newStockQty) : prevSellable + qty
    if (targetQty >= prevSellable) {
      qtyIn = targetQty - prevSellable
    } else {
      qtyOut = prevSellable - targetQty
    }
    nextSellable = targetQty
    movementType = 'Stock Adjustment'
  }

  if (nextSellable < 0 || nextSellable < reserved) {
    throw new Error('Adjustment would create negative or sub-reserved sellable stock.')
  }

  const now = new Date().toISOString()
  balances[ensured.index] = {
    ...bal,
    sellableQty: nextSellable,
    damagedQty: nextDamaged,
    updatedAt: now,
  }
  writeStoredBalances(balances)
  syncProductsWithInventoryBalances(balances, products)

  const record = {
    id: adjNumber,
    adjustmentNumber: adjNumber,
    adjustmentDate: payload.adjustmentDate,
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    warehouseId: wh.id,
    warehouseName: wh.name,
    previousQty: prevSellable,
    adjustmentType: type,
    adjustmentQty: qty,
    newQty: nextSellable,
    reason: payload.reason.trim(),
    referenceNumber: (payload.referenceNumber || '').trim(),
    documents: Array.isArray(payload.documents) ? payload.documents : [],
    notes: (payload.notes || '').trim(),
    performedBy: actorName,
    createdAt: now,
  }

  writeStoredAdjustments([record, ...existingAdj])

  appendLedgerMovement({
    productId: product.id,
    productName: product.name,
    sku: product.sku,
    warehouseId: wh.id,
    warehouseName: wh.name,
    movementType,
    qtyIn,
    qtyOut,
    previousStock: prevSellable,
    updatedStock: nextSellable,
    referenceNumber: adjNumber,
    relatedOrderId: adjNumber,
    relatedOrderType: 'Stock Adjustment',
    performedBy: actorName,
    notes: `${type}: ${payload.reason.trim()}`,
    timestamp: now,
  })

  return record
}

export function listStockTransfers() {
  return readStoredTransfers().sort(
    (a, b) => (b.transferDate || '').localeCompare(a.transferDate || '') || b.id.localeCompare(a.id),
  )
}

export function getStockTransferById(transferId) {
  return listStockTransfers().find((t) => t.id === transferId) || null
}

export function generateNextTransferNumber() {
  const existing = readStoredTransfers()
  const maxNum = existing.reduce((max, t) => {
    const match = /(\d+)$/.exec(t.transferNumber || t.id)
    return Math.max(max, match ? Number(match[1]) : 400)
  }, 401)
  return `TRF-2026-${maxNum + 1}`
}

export function createStockTransfer(payload, { asDraft = false, actorName = 'Aarav Mehta' } = {}) {
  const existing = readStoredTransfers()
  const warehouses = listWarehouses()
  const balances = readStoredBalances()
  const balanceMap = new Map(balances.map((b) => [`${b.productId}__${b.warehouseId}`, b]))
  const productsMap = new Map(listProducts().map((p) => [p.id, p]))

  const errors = validateStockTransferForm(payload, warehouses, balanceMap)
  if (Object.keys(errors).length > 0) {
    const first =
      errors.sourceWarehouseId ||
      errors.destinationWarehouseId ||
      errors.reason ||
      errors.items ||
      (errors.lineErrors && Object.values(errors.lineErrors)[0]) ||
      'Please fix transfer validation errors.'
    throw new Error(first)
  }

  const src = warehouses.find((w) => w.id === payload.sourceWarehouseId)
  const dst = warehouses.find((w) => w.id === payload.destinationWarehouseId)
  const transferNumber = (payload.transferNumber || generateNextTransferNumber()).trim().toUpperCase()
  const settings = readInventorySettings()
  const initialStatus = asDraft
    ? 'Draft'
    : settings.requireTransferApproval
      ? 'Pending Approval'
      : 'Approved'
  const now = new Date().toISOString()

  const newTransfer = {
    id: transferNumber,
    transferNumber,
    transferDate: payload.transferDate,
    sourceWarehouseId: src.id,
    sourceWarehouseName: src.name,
    destinationWarehouseId: dst.id,
    destinationWarehouseName: dst.name,
    reason: payload.reason.trim(),
    referenceNumber: (payload.referenceNumber || '').trim(),
    notes: (payload.notes || '').trim(),
    status: initialStatus,
    items: payload.items.map((item, idx) => {
      const p = productsMap.get(item.productId)
      return {
        lineId: item.lineId || `TRL-${Date.now()}-${idx + 1}`,
        productId: item.productId,
        productName: p?.name || item.productName,
        sku: p?.sku || item.sku,
        unit: p?.unit || item.unit || 'Piece',
        transferQty: Number(item.transferQty) || 0,
        dispatchedQty: 0,
        receivedQty: 0,
        damagedQty: 0,
      }
    }),
    receipts: [],
    appliedDispatch: false,
    appliedReceiptIds: [],
    createdBy: actorName,
    createdAt: now,
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: asDraft ? 'Draft Transfer Saved' : 'Transfer Created',
        detail: `${transferNumber}: ${src.name} → ${dst.name} (${initialStatus}).`,
        actor: actorName,
        timestamp: now,
      },
    ],
  }

  writeStoredTransfers([newTransfer, ...existing])
  return getStockTransferById(newTransfer.id)
}

export function updateStockTransfer(transferId, payload, { submit = false, actorName = 'Aarav Mehta' } = {}) {
  const existing = readStoredTransfers()
  const idx = existing.findIndex((t) => t.id === transferId)
  if (idx === -1) throw new Error('Transfer not found.')
  const target = existing[idx]
  if (target.status !== 'Draft') {
    throw new Error('Only Draft transfers can be edited.')
  }

  const warehouses = listWarehouses()
  const balances = readStoredBalances()
  const balanceMap = new Map(balances.map((b) => [`${b.productId}__${b.warehouseId}`, b]))
  const productsMap = new Map(listProducts().map((p) => [p.id, p]))

  const errors = validateStockTransferForm(payload, warehouses, balanceMap)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const src = warehouses.find((w) => w.id === payload.sourceWarehouseId)
  const dst = warehouses.find((w) => w.id === payload.destinationWarehouseId)
  const settings = readInventorySettings()
  const nextStatus = submit
    ? settings.requireTransferApproval
      ? 'Pending Approval'
      : 'Approved'
    : 'Draft'
  const now = new Date().toISOString()

  const updated = {
    ...target,
    transferDate: payload.transferDate,
    sourceWarehouseId: src.id,
    sourceWarehouseName: src.name,
    destinationWarehouseId: dst.id,
    destinationWarehouseName: dst.name,
    reason: payload.reason.trim(),
    referenceNumber: (payload.referenceNumber || '').trim(),
    notes: (payload.notes || '').trim(),
    status: nextStatus,
    items: payload.items.map((item, i) => {
      const p = productsMap.get(item.productId)
      return {
        lineId: item.lineId || `TRL-${Date.now()}-${i + 1}`,
        productId: item.productId,
        productName: p?.name || item.productName,
        sku: p?.sku || item.sku,
        unit: p?.unit || item.unit || 'Piece',
        transferQty: Number(item.transferQty) || 0,
        dispatchedQty: 0,
        receivedQty: 0,
        damagedQty: 0,
      }
    }),
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: submit ? 'Transfer Submitted' : 'Draft Updated',
        detail: `Updated ${target.transferNumber} (${nextStatus}).`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredTransfers(next)
  return getStockTransferById(transferId)
}

export function approveStockTransfer(transferId, actorName = 'Aarav Mehta') {
  const existing = readStoredTransfers()
  const idx = existing.findIndex((t) => t.id === transferId)
  if (idx === -1) throw new Error('Transfer not found.')
  const target = existing[idx]
  if (!['Draft', 'Pending Approval'].includes(target.status)) {
    throw new Error(`Cannot approve transfer in "${target.status}" status.`)
  }

  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Approved',
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: 'Transfer Approved',
        detail: `Approved ${target.transferNumber} for dispatch.`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredTransfers(next)
  return getStockTransferById(transferId)
}

export function rejectStockTransfer(transferId, reason = '', actorName = 'Aarav Mehta') {
  if (!reason || reason.trim().length < 3) {
    throw new Error('Provide a rejection reason.')
  }
  const existing = readStoredTransfers()
  const idx = existing.findIndex((t) => t.id === transferId)
  if (idx === -1) throw new Error('Transfer not found.')
  const target = existing[idx]
  if (target.status !== 'Pending Approval') {
    throw new Error('Only Pending Approval transfers can be rejected.')
  }

  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Rejected',
    notes: `${target.notes ? target.notes + ' | ' : ''}Rejected: ${reason.trim()}`,
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: 'Transfer Rejected',
        detail: `Rejected: ${reason.trim()}`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredTransfers(next)
  return getStockTransferById(transferId)
}

export function cancelStockTransfer(transferId, reason = '', actorName = 'Aarav Mehta') {
  const existing = readStoredTransfers()
  const idx = existing.findIndex((t) => t.id === transferId)
  if (idx === -1) throw new Error('Transfer not found.')
  const target = existing[idx]
  if (['In Transit', 'Partially Received', 'Completed', 'Cancelled'].includes(target.status)) {
    throw new Error(`Transfer in "${target.status}" status cannot be cancelled.`)
  }

  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: 'Cancelled',
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: 'Transfer Cancelled',
        detail: reason ? `Cancelled: ${reason}` : 'Cancelled before dispatch.',
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredTransfers(next)
  return getStockTransferById(transferId)
}

export function dispatchStockTransfer(transferId, actorName = 'Karan Kulkarni') {
  const existing = readStoredTransfers()
  const idx = existing.findIndex((t) => t.id === transferId)
  if (idx === -1) throw new Error('Transfer not found.')
  const target = existing[idx]
  if (target.appliedDispatch) {
    throw new Error('Transfer has already been dispatched.')
  }
  if (target.status !== 'Approved') {
    throw new Error('Transfer must be Approved before dispatch.')
  }

  const warehouses = listWarehouses()
  const srcWh = warehouses.find((w) => w.id === target.sourceWarehouseId)
  const dstWh = warehouses.find((w) => w.id === target.destinationWarehouseId)
  if (!dstWh || dstWh.status !== 'Active') {
    throw new Error('Destination warehouse is inactive and cannot receive stock transfers.')
  }

  const products = listProducts()
  const productsMap = new Map(products.map((p) => [p.id, p]))
  let balances = readStoredBalances()

  // Validate source availability for all lines before mutating
  target.items.forEach((item) => {
    const bal = balances.find(
      (b) => b.productId === item.productId && b.warehouseId === srcWh.id,
    )
    const avail = bal ? Math.max(0, (bal.sellableQty || 0) - (bal.reservedQty || 0)) : 0
    if (item.transferQty > avail) {
      throw new Error(
        `Insufficient available stock in ${srcWh.name} for ${item.productName}. Needed ${item.transferQty}, available ${avail}.`,
      )
    }
  })

  const now = new Date().toISOString()
  const updatedItems = target.items.map((item) => {
    const product = productsMap.get(item.productId)
    const srcIdx = balances.findIndex(
      (b) => b.productId === item.productId && b.warehouseId === srcWh.id,
    )
    const srcBal = balances[srcIdx]
    const prevSrc = Number(srcBal.sellableQty) || 0
    const nextSrc = prevSrc - item.transferQty
    balances[srcIdx] = {
      ...srcBal,
      sellableQty: nextSrc,
      updatedAt: now,
    }

    const dstEnsured = ensureBalanceEntry(balances, product, dstWh)
    balances = dstEnsured.list
    const dstBal = dstEnsured.entry
    balances[dstEnsured.index] = {
      ...dstBal,
      inTransitQty: (Number(dstBal.inTransitQty) || 0) + item.transferQty,
      averageCost: dstBal.averageCost || srcBal.averageCost || product.purchasePrice || 0,
      updatedAt: now,
    }

    appendLedgerMovement({
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      warehouseId: srcWh.id,
      warehouseName: srcWh.name,
      movementType: 'Warehouse Transfer Out',
      qtyIn: 0,
      qtyOut: item.transferQty,
      previousStock: prevSrc,
      updatedStock: nextSrc,
      referenceNumber: target.transferNumber,
      relatedOrderId: target.id,
      relatedOrderType: 'Stock Transfer',
      performedBy: actorName,
      notes: `Dispatched to ${dstWh.name} (In Transit)`,
      timestamp: now,
    })

    return {
      ...item,
      dispatchedQty: item.transferQty,
    }
  })

  writeStoredBalances(balances)
  syncProductsWithInventoryBalances(balances, products)

  const updated = {
    ...target,
    status: 'In Transit',
    items: updatedItems,
    appliedDispatch: true,
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: 'Transfer Dispatched',
        detail: `Dispatched from ${srcWh.name} to ${dstWh.name} (In Transit).`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredTransfers(next)
  return getStockTransferById(transferId)
}

export function receiveStockTransfer(transferId, receiptPayload, actorName = 'Karan Kulkarni') {
  const existing = readStoredTransfers()
  const idx = existing.findIndex((t) => t.id === transferId)
  if (idx === -1) throw new Error('Transfer not found.')
  const target = existing[idx]

  const receiptId = receiptPayload.receiptId || nextInventoryId('TRCV')
  if ((target.appliedReceiptIds || []).includes(receiptId)) {
    throw new Error('Duplicate transfer receipt prevented.')
  }

  const errors = validateTransferReceipt(
    target,
    receiptPayload.lines || [],
    receiptPayload.receivingDate,
  )
  if (Object.keys(errors).length > 0) {
    throw new Error(
      errors.form ||
        errors.receivingDate ||
        (errors.lineErrors && Object.values(errors.lineErrors)[0]) ||
        'Invalid transfer receipt.',
    )
  }

  const warehouses = listWarehouses()
  const dstWh = warehouses.find((w) => w.id === target.destinationWarehouseId)
  const products = listProducts()
  const productsMap = new Map(products.map((p) => [p.id, p]))
  let balances = readStoredBalances()
  const now = new Date().toISOString()
  const lineMap = new Map((receiptPayload.lines || []).map((l) => [l.lineId, l]))
  const receiptLines = []

  const updatedItems = target.items.map((item) => {
    const req = lineMap.get(item.lineId)
    if (!req) return item
    const accepted = Number(req.acceptedQty) || 0
    const damaged = Number(req.damagedQty) || 0
    if (accepted === 0 && damaged === 0) return item

    const product = productsMap.get(item.productId)
    const ensured = ensureBalanceEntry(balances, product, dstWh)
    balances = ensured.list
    const dstBal = ensured.entry

    const prevSellable = Number(dstBal.sellableQty) || 0
    const nextSellable = prevSellable + accepted
    const nextDamaged = (Number(dstBal.damagedQty) || 0) + damaged
    const nextInTransit = Math.max(0, (Number(dstBal.inTransitQty) || 0) - (accepted + damaged))

    balances[ensured.index] = {
      ...dstBal,
      sellableQty: nextSellable,
      damagedQty: nextDamaged,
      inTransitQty: nextInTransit,
      updatedAt: now,
    }

    if (accepted > 0) {
      appendLedgerMovement({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        warehouseId: dstWh.id,
        warehouseName: dstWh.name,
        movementType: 'Warehouse Transfer In',
        qtyIn: accepted,
        qtyOut: 0,
        previousStock: prevSellable,
        updatedStock: nextSellable,
        referenceNumber: receiptId,
        relatedOrderId: target.id,
        relatedOrderType: 'Stock Transfer',
        performedBy: actorName,
        notes: `Received transfer from ${target.sourceWarehouseName}`,
        timestamp: now,
      })
    }

    if (damaged > 0) {
      appendLedgerMovement({
        productId: item.productId,
        productName: item.productName,
        sku: item.sku,
        warehouseId: dstWh.id,
        warehouseName: dstWh.name,
        movementType: 'Damaged Stock',
        qtyIn: 0,
        qtyOut: 0,
        previousStock: nextSellable,
        updatedStock: nextSellable,
        referenceNumber: receiptId,
        relatedOrderId: target.id,
        relatedOrderType: 'Stock Transfer',
        performedBy: actorName,
        notes: `Transit damage recorded at ${dstWh.name} (${damaged} unit(s))`,
        timestamp: now,
      })
    }

    receiptLines.push({
      lineId: item.lineId,
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      acceptedQty: accepted,
      damagedQty: damaged,
    })

    return {
      ...item,
      receivedQty: (item.receivedQty || 0) + accepted,
      damagedQty: (item.damagedQty || 0) + damaged,
    }
  })

  writeStoredBalances(balances)
  syncProductsWithInventoryBalances(balances, products)

  const allAccounted = updatedItems.every(
    (item) => (item.receivedQty || 0) + (item.damagedQty || 0) >= (item.dispatchedQty || item.transferQty),
  )
  const nextStatus = allAccounted ? 'Completed' : 'Partially Received'

  const updated = {
    ...target,
    status: nextStatus,
    items: updatedItems,
    receipts: [
      {
        id: receiptId,
        receivingDate: receiptPayload.receivingDate,
        notes: (receiptPayload.notes || '').trim(),
        receivedBy: actorName,
        timestamp: now,
        lines: receiptLines,
      },
      ...(target.receipts || []),
    ],
    appliedReceiptIds: [...(target.appliedReceiptIds || []), receiptId],
    updatedAt: now,
    activities: [
      {
        id: nextInventoryId('TA'),
        action: allAccounted ? 'Transfer Completed' : 'Transfer Partially Received',
        detail: `Received transfer items at ${dstWh.name} (${nextStatus}).`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredTransfers(next)
  return getStockTransferById(transferId)
}

export function listStockMovements() {
  return readStoredMovements().sort(
    (a, b) => (b.timestamp || '').localeCompare(a.timestamp || '') || b.id.localeCompare(a.id),
  )
}

export function listStockAlerts() {
  const settings = readInventorySettings()
  const alertStates = readStoredAlertStates()
  const stockSummaries = listProductStockSummaries()
  const todayStr = new Date().toISOString().slice(0, 10)
  const nearExpiryLimit = new Date(`${todayStr}T00:00:00Z`)
  nearExpiryLimit.setUTCDate(nearExpiryLimit.getUTCDate() + (Number(settings.nearExpiryDays) || 30))
  const nearExpiryStr = nearExpiryLimit.toISOString().slice(0, 10)

  const alerts = []
  const seenKeys = new Set()

  const pushAlert = (alert) => {
    if (seenKeys.has(alert.key)) return
    seenKeys.add(alert.key)
    const state = alertStates[alert.key] || {}
    if (state.dismissed) return
    alerts.push({
      ...alert,
      reviewed: Boolean(state.reviewed),
      reviewedAt: state.reviewedAt || null,
    })
  }

  stockSummaries.forEach((product) => {
    ;(product.warehouseBalances || []).forEach((bal) => {
      const whKey = `${product.id}__${bal.warehouseId}`
      if (bal.availableQty <= 0) {
        pushAlert({
          key: `${whKey}__Out of Stock`,
          alertType: 'Out of Stock',
          severity: 'Critical',
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          warehouseId: bal.warehouseId,
          warehouseName: bal.warehouseName,
          currentQty: bal.availableQty,
          minLevel: product.minStockLevel || 0,
          recommendedReorder: Math.max(10, (product.maxStockLevel || 50) - bal.sellableQty),
          alertDate: (bal.updatedAt || todayStr).slice(0, 10),
        })
      } else if (settings.lowStockAlertsEnabled && bal.sellableQty <= (product.minStockLevel || 0)) {
        pushAlert({
          key: `${whKey}__Low Stock`,
          alertType: 'Low Stock',
          severity: 'High',
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          warehouseId: bal.warehouseId,
          warehouseName: bal.warehouseName,
          currentQty: bal.sellableQty,
          minLevel: product.minStockLevel || 0,
          recommendedReorder: Math.max(5, (product.reorderLevel || product.minStockLevel || 20) - bal.sellableQty),
          alertDate: (bal.updatedAt || todayStr).slice(0, 10),
        })
      }

      if ((product.maxStockLevel || 0) > 0 && bal.sellableQty > product.maxStockLevel) {
        pushAlert({
          key: `${whKey}__Overstock`,
          alertType: 'Overstock',
          severity: 'Info',
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          warehouseId: bal.warehouseId,
          warehouseName: bal.warehouseName,
          currentQty: bal.sellableQty,
          minLevel: product.maxStockLevel,
          recommendedReorder: 0,
          alertDate: (bal.updatedAt || todayStr).slice(0, 10),
        })
      }

      if ((bal.damagedQty || 0) > 0) {
        pushAlert({
          key: `${whKey}__Damaged Stock`,
          alertType: 'Damaged Stock',
          severity: 'Warning',
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          warehouseId: bal.warehouseId,
          warehouseName: bal.warehouseName,
          currentQty: bal.damagedQty,
          minLevel: 0,
          recommendedReorder: 0,
          alertDate: (bal.updatedAt || todayStr).slice(0, 10),
        })
      }

      if (bal.expiryDate) {
        if (bal.expiryDate < todayStr) {
          pushAlert({
            key: `${whKey}__Expired Products`,
            alertType: 'Expired Products',
            severity: 'Critical',
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            warehouseId: bal.warehouseId,
            warehouseName: bal.warehouseName,
            currentQty: bal.sellableQty,
            minLevel: 0,
            recommendedReorder: 0,
            alertDate: bal.expiryDate,
          })
        } else if (bal.expiryDate <= nearExpiryStr) {
          pushAlert({
            key: `${whKey}__Near Expiry`,
            alertType: 'Near Expiry',
            severity: 'Warning',
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            warehouseId: bal.warehouseId,
            warehouseName: bal.warehouseName,
            currentQty: bal.sellableQty,
            minLevel: 0,
            recommendedReorder: 0,
            alertDate: bal.expiryDate,
          })
        }
      }
    })
  })

  return alerts
}

export function markAlertReviewed(alertKey) {
  const map = readStoredAlertStates()
  map[alertKey] = {
    ...(map[alertKey] || {}),
    reviewed: true,
    reviewedAt: new Date().toISOString(),
  }
  writeStoredAlertStates(map)
  return listStockAlerts()
}

export function dismissAlert(alertKey) {
  const map = readStoredAlertStates()
  map[alertKey] = {
    ...(map[alertKey] || {}),
    dismissed: true,
  }
  writeStoredAlertStates(map)
  return listStockAlerts()
}

export function updateProductStockThresholds(productId, thresholds, actorName = 'Aarav Mehta') {
  return updateProductThresholds(productId, thresholds, actorName)
}

export function getInventoryValuation({ warehouseId = 'All' } = {}) {
  const stockSummaries = listProductStockSummaries()
  const warehouses = listWarehouses()

  const productRows = []
  const warehouseTotals = new Map()
  const categoryTotals = new Map()

  stockSummaries.forEach((p) => {
    const scopedBalances =
      warehouseId === 'All'
        ? p.warehouseBalances
        : p.warehouseBalances.filter((b) => b.warehouseId === warehouseId)

    const sellableQty = scopedBalances.reduce((s, b) => s + b.sellableQty, 0)
    const damagedQty = scopedBalances.reduce((s, b) => s + b.damagedQty, 0)
    const stockValue = roundCurrency(
      scopedBalances.reduce((s, b) => s + b.sellableQty * b.averageCost, 0),
    )
    const avgCost = sellableQty > 0 ? roundCurrency(stockValue / sellableQty) : p.avgPurchaseCost

    if (warehouseId === 'All' || scopedBalances.length > 0) {
      productRows.push({
        productId: p.id,
        productName: p.name,
        sku: p.sku,
        category: p.category,
        unit: p.unit,
        sellableQty,
        damagedQty,
        averageCost: avgCost,
        stockValue,
      })

      const catCur = categoryTotals.get(p.category) || {
        category: p.category,
        units: 0,
        stockValue: 0,
      }
      catCur.units += sellableQty
      catCur.stockValue = roundCurrency(catCur.stockValue + stockValue)
      categoryTotals.set(p.category, catCur)
    }

    scopedBalances.forEach((b) => {
      const whCur = warehouseTotals.get(b.warehouseId) || {
        warehouseId: b.warehouseId,
        warehouseName: b.warehouseName,
        units: 0,
        damagedUnits: 0,
        stockValue: 0,
      }
      whCur.units += b.sellableQty
      whCur.damagedUnits += b.damagedQty
      whCur.stockValue = roundCurrency(whCur.stockValue + b.sellableQty * b.averageCost)
      warehouseTotals.set(b.warehouseId, whCur)
    })
  })

  const totalUnits = productRows.reduce((s, r) => s + r.sellableQty, 0)
  const totalValue = roundCurrency(productRows.reduce((s, r) => s + r.stockValue, 0))

  return {
    valuationMethod: readInventorySettings().valuationMethod || DEFAULT_INVENTORY_SETTINGS.valuationMethod,
    totalUnits,
    totalValue,
    warehouses,
    productWise: productRows.sort((a, b) => b.stockValue - a.stockValue),
    warehouseWise: Array.from(warehouseTotals.values()).sort((a, b) => b.stockValue - a.stockValue),
    categoryWise: Array.from(categoryTotals.values()).sort((a, b) => b.stockValue - a.stockValue),
  }
}

export function getInventoryReports({
  dateRange = 'all',
  customStart = '',
  customEnd = '',
  warehouseId = 'All',
  categoryId = 'All',
  productId = 'All',
} = {}) {
  const summaries = listProductStockSummaries().filter((p) => {
    const catMatch = categoryId === 'All' || p.categoryId === categoryId
    const prodMatch = productId === 'All' || p.id === productId
    return catMatch && prodMatch
  })

  const currentStock = summaries.map((p) => {
    const whBal =
      warehouseId === 'All'
        ? p.warehouseBalances
        : p.warehouseBalances.filter((b) => b.warehouseId === warehouseId)
    const sellable = whBal.reduce((s, b) => s + b.sellableQty, 0)
    const reserved = whBal.reduce((s, b) => s + b.reservedQty, 0)
    const damaged = whBal.reduce((s, b) => s + b.damagedQty, 0)
    const available = Math.max(0, sellable - reserved)
    const value = roundCurrency(whBal.reduce((s, b) => s + b.sellableQty * b.averageCost, 0))
    return {
      ...p,
      scopedSellable: sellable,
      scopedAvailable: available,
      scopedReserved: reserved,
      scopedDamaged: damaged,
      scopedValue: value,
      scopedStatus: getStockStatusLabel(sellable, available, p.minStockLevel, p.maxStockLevel),
    }
  })

  const warehouseWise = listWarehouses().filter(
    (w) => warehouseId === 'All' || w.id === warehouseId,
  )

  const movements = filterRecordsByDate(listStockMovements(), 'timestamp', {
    dateRange,
    customStart,
    customEnd,
  }).filter(
    (m) =>
      (warehouseId === 'All' || m.warehouseId === warehouseId) &&
      (productId === 'All' || m.productId === productId),
  )

  const adjustments = filterRecordsByDate(listStockAdjustments(), 'adjustmentDate', {
    dateRange,
    customStart,
    customEnd,
  }).filter(
    (a) =>
      (warehouseId === 'All' || a.warehouseId === warehouseId) &&
      (productId === 'All' || a.productId === productId),
  )

  const transfers = filterRecordsByDate(listStockTransfers(), 'transferDate', {
    dateRange,
    customStart,
    customEnd,
  }).filter(
    (t) =>
      warehouseId === 'All' ||
      t.sourceWarehouseId === warehouseId ||
      t.destinationWarehouseId === warehouseId,
  )

  const lowStockReport = currentStock.filter((p) => p.scopedStatus === 'Low Stock')
  const outOfStockReport = currentStock.filter((p) => p.scopedStatus === 'Out of Stock')
  const damagedStockReport = currentStock.filter((p) => p.scopedDamaged > 0)
  const valuation = getInventoryValuation({ warehouseId })

  // Purchase vs Sales Stock Report
  const purchaseVsSales = currentStock.map((p) => {
    const prodMovs = movements.filter((m) => m.productId === p.id)
    const purchasedUnits = prodMovs
      .filter((m) => m.movementType === 'Purchase Received')
      .reduce((s, m) => s + m.qtyIn, 0)
    const soldUnits = prodMovs
      .filter((m) => m.movementType === 'Sales Dispatched')
      .reduce((s, m) => s + m.qtyOut, 0)
    const returnedUnits = prodMovs
      .filter((m) => m.movementType === 'Sales Return')
      .reduce((s, m) => s + m.qtyIn, 0)
    return {
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      purchasedUnits,
      soldUnits,
      returnedUnits,
      netFlow: purchasedUnits + returnedUnits - soldUnits,
      currentAvailable: p.scopedAvailable,
    }
  })

  // Stock Aging Report (days since last stock update)
  const nowMs = Date.now()
  const agingReport = currentStock.map((p) => {
    const lastMs = p.lastStockUpdate ? new Date(p.lastStockUpdate).getTime() : nowMs
    const days = Math.max(0, Math.floor((nowMs - lastMs) / 86400000))
    const bucket = days <= 15 ? '0–15 Days' : days <= 30 ? '16–30 Days' : days <= 60 ? '31–60 Days' : '60+ Days'
    return {
      productId: p.id,
      productName: p.name,
      sku: p.sku,
      availableQty: p.scopedAvailable,
      stockValue: p.scopedValue,
      daysSinceActivity: days,
      agingBucket: bucket,
    }
  })

  return {
    currentStock,
    warehouseWise,
    productWise: currentStock,
    lowStockReport,
    outOfStockReport,
    adjustments,
    transfers,
    movements,
    damagedStockReport,
    valuation,
    purchaseVsSales,
    agingReport,
  }
}

export function getInventorySettings() {
  return readInventorySettings()
}

export function saveInventorySettings(nextSettings) {
  return writeInventorySettings({
    ...nextSettings,
    allowNegativeStock: Boolean(nextSettings.allowNegativeStock),
  })
}

export function exportInventoryCsv(headers = [], rows = [], filename = 'inventory-export.csv') {
  const esc = (v) => {
    const s = String(v ?? '')
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
