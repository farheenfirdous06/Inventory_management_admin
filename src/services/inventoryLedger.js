import {
  PRODUCT_EXPIRY_DATES,
  readStoredBalances,
  readStoredMovements,
  writeStoredBalances,
  writeStoredMovements,
} from '../data/mockInventory.js'
import { readStoredWarehouses } from '../data/mockWarehouses.js'
import { roundCurrency } from '../utils/purchaseValidation.js'

let ledgerCounter = 0
export function nextInventoryId(prefix) {
  ledgerCounter += 1
  return `${prefix}-${Date.now()}-${ledgerCounter}`
}

export function resolveWarehouseRecord(warehouseNameOrId) {
  const warehouses = readStoredWarehouses()
  const activeDefault = warehouses.find((w) => w.status === 'Active') || warehouses[0]
  if (!warehouseNameOrId) return activeDefault
  const query = String(warehouseNameOrId).trim().toLowerCase()
  return (
    warehouses.find(
      (w) =>
        w.id.toLowerCase() === query ||
        (w.code || '').toLowerCase() === query ||
        w.name.toLowerCase() === query,
    ) ||
    warehouses.find((w) => query.includes(w.name.toLowerCase()) || query.includes((w.code || '').toLowerCase())) ||
    activeDefault
  )
}

export function appendLedgerMovement({
  productId,
  productName,
  sku,
  warehouseId,
  warehouseName,
  movementType,
  qtyIn = 0,
  qtyOut = 0,
  previousStock = 0,
  updatedStock = 0,
  referenceNumber = '',
  relatedOrderId = '',
  relatedOrderType = '',
  performedBy = 'Operator',
  notes = '',
  timestamp = new Date().toISOString(),
}) {
  const movements = readStoredMovements()
  const txnId = nextInventoryId('MOV')
  const record = {
    id: txnId,
    transactionId: txnId,
    timestamp,
    productId,
    productName,
    sku,
    warehouseId,
    warehouseName,
    movementType,
    qtyIn: Number(qtyIn) || 0,
    qtyOut: Number(qtyOut) || 0,
    previousStock: Number(previousStock) || 0,
    updatedStock: Number(updatedStock) || 0,
    referenceNumber: referenceNumber || '',
    relatedOrderId: relatedOrderId || '',
    relatedOrderType: relatedOrderType || '',
    performedBy: performedBy || 'Operator',
    notes: notes || '',
  }
  writeStoredMovements([record, ...movements].slice(0, 500))
  return record
}

export function ensureBalanceEntry(balances, product, warehouse) {
  const idx = balances.findIndex(
    (b) => b.productId === product.id && b.warehouseId === warehouse.id,
  )
  if (idx !== -1) return { index: idx, entry: balances[idx], list: balances }

  const created = {
    id: `BAL-${product.id}-${warehouse.id}`,
    productId: product.id,
    warehouseId: warehouse.id,
    warehouseName: warehouse.name,
    sellableQty: 0,
    reservedQty: 0,
    damagedQty: 0,
    inTransitQty: 0,
    averageCost: Number(product.purchasePrice) || 0,
    expiryDate: product.expiryDate || PRODUCT_EXPIRY_DATES[product.id] || '',
    updatedAt: new Date().toISOString(),
  }
  const nextList = [...balances, created]
  return { index: nextList.length - 1, entry: created, list: nextList }
}

export function aggregateProductTotalsFromBalances(productId, balances) {
  const matching = balances.filter((b) => b.productId === productId)
  return matching.reduce(
    (acc, bal) => ({
      sellableQty: acc.sellableQty + (Number(bal.sellableQty) || 0),
      reservedQty: acc.reservedQty + (Number(bal.reservedQty) || 0),
      damagedQty: acc.damagedQty + (Number(bal.damagedQty) || 0),
      inTransitQty: acc.inTransitQty + (Number(bal.inTransitQty) || 0),
    }),
    { sellableQty: 0, reservedQty: 0, damagedQty: 0, inTransitQty: 0 },
  )
}

export function initializeProductLedgerBalance(product, actorName = 'Operator') {
  const balances = readStoredBalances()
  const alreadyHas = balances.some((b) => b.productId === product.id)
  if (alreadyHas) return

  const wh = resolveWarehouseRecord(product.warehouse)
  const qty = Math.max(0, Number(product.currentStock) || 0)
  const now = new Date().toISOString()

  const newBalance = {
    id: `BAL-${product.id}-${wh.id}`,
    productId: product.id,
    warehouseId: wh.id,
    warehouseName: wh.name,
    sellableQty: qty,
    reservedQty: 0,
    damagedQty: 0,
    inTransitQty: 0,
    averageCost: Number(product.purchasePrice) || 0,
    expiryDate: product.expiryDate || '',
    updatedAt: now,
  }
  writeStoredBalances([...balances, newBalance])

  if (qty > 0) {
    appendLedgerMovement({
      productId: product.id,
      productName: product.name,
      sku: product.sku,
      warehouseId: wh.id,
      warehouseName: wh.name,
      movementType: 'Opening Stock',
      qtyIn: qty,
      qtyOut: 0,
      previousStock: 0,
      updatedStock: qty,
      referenceNumber: product.sku,
      relatedOrderId: product.id,
      relatedOrderType: 'Product Onboarding',
      performedBy: actorName,
      notes: 'Initial opening stock recorded on product creation',
      timestamp: now,
    })
  }
}

export function applyPurchaseReceiptToBalances(
  increments = [],
  warehouseName = '',
  poNumber = '',
  receiptNumber = '',
  actorName = 'Operator',
  productsList = [],
) {
  let balances = readStoredBalances()
  const wh = resolveWarehouseRecord(warehouseName)
  const now = new Date().toISOString()
  const productsMap = new Map(productsList.map((p) => [p.id, p]))

  increments.forEach((entry) => {
    const acceptedQty = Number(entry?.acceptedQty) || 0
    const damagedQty = Number(entry?.damagedQty) || 0
    const product = productsMap.get(entry?.productId)
    if (!product || (acceptedQty <= 0 && damagedQty <= 0)) return

    const ensured = ensureBalanceEntry(balances, product, wh)
    balances = ensured.list
    const prevBal = ensured.entry

    const prevSellable = Number(prevBal.sellableQty) || 0
    const prevAvg = Number(prevBal.averageCost) || Number(product.purchasePrice) || 0
    const unitCost =
      entry.unitCost !== undefined && entry.unitCost !== null
        ? Number(entry.unitCost) || prevAvg
        : prevAvg

    const nextSellable = prevSellable + acceptedQty
    const nextAvgCost =
      nextSellable > 0 && acceptedQty > 0
        ? roundCurrency(((prevSellable * prevAvg) + (acceptedQty * unitCost)) / nextSellable)
        : prevAvg

    const nextBal = {
      ...prevBal,
      sellableQty: nextSellable,
      damagedQty: (Number(prevBal.damagedQty) || 0) + damagedQty,
      averageCost: nextAvgCost,
      updatedAt: now,
    }
    balances[ensured.index] = nextBal

    if (acceptedQty > 0) {
      appendLedgerMovement({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        warehouseId: wh.id,
        warehouseName: wh.name,
        movementType: 'Purchase Received',
        qtyIn: acceptedQty,
        qtyOut: 0,
        previousStock: prevSellable,
        updatedStock: nextSellable,
        referenceNumber: receiptNumber,
        relatedOrderId: poNumber,
        relatedOrderType: 'Purchase Order',
        performedBy: actorName,
        notes: `Goods receipt ${receiptNumber} from ${poNumber}`,
        timestamp: now,
      })
    }

    if (damagedQty > 0) {
      appendLedgerMovement({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        warehouseId: wh.id,
        warehouseName: wh.name,
        movementType: 'Damaged Stock',
        qtyIn: 0,
        qtyOut: damagedQty,
        previousStock: nextSellable,
        updatedStock: nextSellable,
        referenceNumber: receiptNumber,
        relatedOrderId: poNumber,
        relatedOrderType: 'Purchase Order',
        performedBy: actorName,
        notes: `Damaged units rejected into quarantine on ${receiptNumber}`,
        timestamp: now,
      })
    }
  })

  writeStoredBalances(balances)
  return balances
}

export function applySalesReservationToBalances(
  reqMap,
  warehouseName = '',
  productsList = [],
) {
  let balances = readStoredBalances()
  const preferredWh = resolveWarehouseRecord(warehouseName)
  const now = new Date().toISOString()
  const productsMap = new Map(productsList.map((p) => [p.id, p]))

  reqMap.forEach((qtyNeeded, productId) => {
    const product = productsMap.get(productId)
    if (!product || qtyNeeded <= 0) return

    let remainingToReserve = qtyNeeded
    // Reserve from order warehouse first, then any other warehouse holding available stock
    const candidateBalances = [
      ...balances.filter((b) => b.productId === productId && b.warehouseId === preferredWh.id),
      ...balances.filter((b) => b.productId === productId && b.warehouseId !== preferredWh.id),
    ]

    candidateBalances.forEach((bal) => {
      if (remainingToReserve <= 0) return
      const avail = Math.max(0, (Number(bal.sellableQty) || 0) - (Number(bal.reservedQty) || 0))
      if (avail <= 0) return
      const take = Math.min(avail, remainingToReserve)
      const idx = balances.findIndex((b) => b.id === bal.id)
      balances[idx] = {
        ...bal,
        reservedQty: (Number(bal.reservedQty) || 0) + take,
        updatedAt: now,
      }
      remainingToReserve -= take
    })
  })

  writeStoredBalances(balances)
  return balances
}

export function releaseSalesReservationFromBalances(
  relMap,
  warehouseName = '',
) {
  const balances = readStoredBalances()
  const preferredWh = resolveWarehouseRecord(warehouseName)
  const now = new Date().toISOString()

  relMap.forEach((qtyToRelease, productId) => {
    let remaining = qtyToRelease
    const candidates = [
      ...balances.filter((b) => b.productId === productId && b.warehouseId === preferredWh.id),
      ...balances.filter((b) => b.productId === productId && b.warehouseId !== preferredWh.id),
    ]
    candidates.forEach((bal) => {
      if (remaining <= 0) return
      const res = Number(bal.reservedQty) || 0
      if (res <= 0) return
      const release = Math.min(res, remaining)
      const idx = balances.findIndex((b) => b.id === bal.id)
      balances[idx] = {
        ...bal,
        reservedQty: res - release,
        updatedAt: now,
      }
      remaining -= release
    })
  })

  writeStoredBalances(balances)
  return balances
}

export function dispatchSalesStockFromBalances(
  dispMap,
  warehouseName = '',
  orderNumber = '',
  wasReserved = true,
  actorName = 'Operator',
  productsList = [],
) {
  const balances = readStoredBalances()
  const preferredWh = resolveWarehouseRecord(warehouseName)
  const now = new Date().toISOString()
  const productsMap = new Map(productsList.map((p) => [p.id, p]))

  dispMap.forEach((qtyNeeded, productId) => {
    const product = productsMap.get(productId)
    if (!product || qtyNeeded <= 0) return

    let remaining = qtyNeeded
    const candidates = [
      ...balances.filter((b) => b.productId === productId && b.warehouseId === preferredWh.id),
      ...balances.filter((b) => b.productId === productId && b.warehouseId !== preferredWh.id),
    ]

    candidates.forEach((bal) => {
      if (remaining <= 0) return
      const sellable = Number(bal.sellableQty) || 0
      if (sellable <= 0) return
      const deduct = Math.min(sellable, remaining)
      const prevStock = sellable
      const nextStock = sellable - deduct
      const idx = balances.findIndex((b) => b.id === bal.id)

      balances[idx] = {
        ...bal,
        sellableQty: nextStock,
        reservedQty: wasReserved
          ? Math.max(0, (Number(bal.reservedQty) || 0) - deduct)
          : Number(bal.reservedQty) || 0,
        updatedAt: now,
      }

      appendLedgerMovement({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        warehouseId: bal.warehouseId,
        warehouseName: bal.warehouseName,
        movementType: 'Sales Dispatched',
        qtyIn: 0,
        qtyOut: deduct,
        previousStock: prevStock,
        updatedStock: nextStock,
        referenceNumber: orderNumber,
        relatedOrderId: orderNumber,
        relatedOrderType: 'Sales Order',
        performedBy: actorName,
        notes: `Dispatched ${deduct} unit(s) for ${orderNumber}`,
        timestamp: now,
      })

      remaining -= deduct
    })
  })

  writeStoredBalances(balances)
  return balances
}

export function applySalesReturnToBalances(
  items = [],
  warehouseName = '',
  returnNumber = '',
  orderNumber = '',
  actorName = 'Operator',
  productsList = [],
) {
  let balances = readStoredBalances()
  const wh = resolveWarehouseRecord(warehouseName)
  const now = new Date().toISOString()
  const productsMap = new Map(productsList.map((p) => [p.id, p]))

  items.forEach((item) => {
    const qty = Number(item.returnQty) || 0
    const product = productsMap.get(item.productId)
    if (!product || qty <= 0) return

    const ensured = ensureBalanceEntry(balances, product, wh)
    balances = ensured.list
    const prevBal = ensured.entry
    const prevSellable = Number(prevBal.sellableQty) || 0

    if (item.condition === 'Good') {
      const nextSellable = prevSellable + qty
      balances[ensured.index] = {
        ...prevBal,
        sellableQty: nextSellable,
        updatedAt: now,
      }
      appendLedgerMovement({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        warehouseId: wh.id,
        warehouseName: wh.name,
        movementType: 'Sales Return',
        qtyIn: qty,
        qtyOut: 0,
        previousStock: prevSellable,
        updatedStock: nextSellable,
        referenceNumber: returnNumber,
        relatedOrderId: orderNumber || returnNumber,
        relatedOrderType: 'Sales Return',
        performedBy: actorName,
        notes: `Restocked Good-condition return (${returnNumber})`,
        timestamp: now,
      })
    } else {
      balances[ensured.index] = {
        ...prevBal,
        damagedQty: (Number(prevBal.damagedQty) || 0) + qty,
        updatedAt: now,
      }
      appendLedgerMovement({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        warehouseId: wh.id,
        warehouseName: wh.name,
        movementType: 'Damaged Stock',
        qtyIn: 0,
        qtyOut: 0,
        previousStock: prevSellable,
        updatedStock: prevSellable,
        referenceNumber: returnNumber,
        relatedOrderId: orderNumber || returnNumber,
        relatedOrderType: 'Sales Return',
        performedBy: actorName,
        notes: `Returned in ${item.condition} condition — added to Damaged Stock (not sellable)`,
        timestamp: now,
      })
    }
  })

  writeStoredBalances(balances)
  return balances
}
