import { readStoredBalances, writeStoredBalances } from '../data/mockInventory.js'
import {
  readStoredPurchaseInvoices,
  writeStoredPurchaseInvoices,
} from '../data/mockInvoices.js'
import { readStoredPayments, writeStoredPayments } from '../data/mockPayments.js'
import { readStoredReturns, writeStoredReturns } from '../data/mockReturns.js'
import { readStoredInvoices, writeStoredInvoices } from '../data/mockSales.js'
import { roundGstCurrency } from '../utils/gstUtils.js'
import { resolveInvoicePaymentStatus } from '../utils/paymentValidation.js'
import {
  calculateReturnLineAmount,
  validateReturnForm,
} from '../utils/returnValidation.js'
import {
  appendLedgerMovement,
  resolveWarehouseRecord,
} from './inventoryLedger.js'
import { listSalesInvoices } from './invoiceService.js'
import { generateNextPaymentId } from './paymentService.js'
import {
  listProducts,
  restockReturnedSalesItems,
  syncProductsWithInventoryBalances,
} from './productService.js'
import { listPurchaseOrders } from './purchaseService.js'

export function generateNextReturnId() {
  const existing = readStoredReturns()
  const maxNum = existing.reduce((max, r) => {
    const match = /(\d+)$/.exec(r.id)
    const num = match ? Number(match[1]) : 9000
    return Math.max(max, num)
  }, 9003)
  return `RET-2026-${maxNum + 1}`
}

export function listReturns({
  search = '',
  returnType = 'All',
  status = 'All',
  dateFrom = '',
  dateTo = '',
} = {}) {
  const all = readStoredReturns()
  const q = search.trim().toLowerCase()

  return all
    .filter((ret) => {
      if (returnType !== 'All' && ret.returnType !== returnType) return false
      if (status !== 'All' && ret.status !== status) return false
      if (dateFrom && (ret.returnDate || '') < dateFrom) return false
      if (dateTo && (ret.returnDate || '') > dateTo) return false
      if (q) {
        const hay = `${ret.id} ${ret.originalTxnNumber} ${ret.partyName} ${ret.reason || ''}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    .sort(
      (a, b) =>
        (b.returnDate || '').localeCompare(a.returnDate || '') ||
        b.id.localeCompare(a.id),
    )
}

export function getReturnById(returnId) {
  return readStoredReturns().find((r) => r.id === returnId) || null
}

function getAlreadyReturnedQtyMap(originalTxnId, excludeReturnId = null) {
  const returnedMap = {}
  readStoredReturns().forEach((ret) => {
    if (ret.id === excludeReturnId) return
    if (ret.status === 'Rejected') return
    if (ret.originalTxnId !== originalTxnId) return
    ;(ret.items || []).forEach((item) => {
      returnedMap[item.productId] =
        (returnedMap[item.productId] || 0) + (Number(item.returnQty) || 0)
    })
  })
  return returnedMap
}

export function listReturnableSourceTransactions(returnType, includeReturnId = null) {
  if (returnType === 'Purchase Return') {
    return listPurchaseOrders()
      .filter((po) => !['Draft', 'Cancelled', 'Rejected'].includes(po.status))
      .map((po) => {
        const returnedMap = getAlreadyReturnedQtyMap(po.id, includeReturnId)
        const items = (po.items || []).map((item) => {
          const origQty = Number(item.orderedQty) || 0
          const alreadyReturned = returnedMap[item.productId] || 0
          return {
            productId: item.productId,
            productName: item.productName,
            sku: item.sku,
            unit: item.unit || 'Piece',
            originalQty: origQty,
            alreadyReturnedQty: alreadyReturned,
            maxReturnableQty: Math.max(0, origQty - alreadyReturned),
            unitPrice: Number(item.purchasePrice) || 0,
            discountPercent: Number(item.discountPercent) || 0,
            taxPercent: Number(item.taxPercent) || 0,
          }
        })
        return {
          id: po.id,
          txnNumber: po.poNumber,
          partyId: po.supplierId,
          partyName: po.supplierName,
          warehouse: po.warehouse || 'Central Hub - Mumbai',
          date: po.orderDate,
          items,
          totalReturnableQty: items.reduce((s, i) => s + i.maxReturnableQty, 0),
        }
      })
      .filter((txn) => txn.totalReturnableQty > 0 || includeReturnId)
  }

  return listSalesInvoices()
    .filter((inv) => inv.invoiceStatus !== 'Cancelled' && (inv.items || []).length > 0)
    .map((inv) => {
      const returnedMap = getAlreadyReturnedQtyMap(inv.id, includeReturnId)
      const items = (inv.items || []).map((item) => {
        const origQty = Number(item.quantity ?? item.orderedQty) || 0
        const alreadyReturned = returnedMap[item.productId] || 0
        return {
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          unit: item.unit || 'Piece',
          originalQty: origQty,
          alreadyReturnedQty: alreadyReturned,
          maxReturnableQty: Math.max(0, origQty - alreadyReturned),
          unitPrice: Number(item.unitPrice ?? item.sellingPrice) || 0,
          discountPercent: Number(item.discountPercent) || 0,
          taxPercent: Number(item.taxPercent) || 0,
        }
      })
      return {
        id: inv.id,
        txnNumber: inv.invoiceNumber,
        partyId: inv.customerId,
        partyName: inv.partyName,
        warehouse: inv.warehouse || 'Central Hub - Mumbai',
        date: inv.invoiceDate,
        items,
        totalReturnableQty: items.reduce((s, i) => s + i.maxReturnableQty, 0),
      }
    })
    .filter((txn) => txn.totalReturnableQty > 0 || includeReturnId)
}

function buildMaxReturnableLookup(sourceTxn) {
  const map = {}
  ;(sourceTxn?.items || []).forEach((item) => {
    map[item.productId] = item.maxReturnableQty
  })
  return map
}

function normalizeReturnLines(submittedItems, sourceTxn) {
  const srcByProduct = new Map((sourceTxn?.items || []).map((i) => [i.productId, i]))
  return submittedItems
    .filter((item) => Number(item.returnQty) > 0)
    .map((item, idx) => {
      const src = srcByProduct.get(item.productId) || item
      const qty = Number(item.returnQty)
      const unitPrice = Number(src.unitPrice ?? item.unitPrice) || 0
      const discountPercent = Number(src.discountPercent ?? item.discountPercent) || 0
      const taxPercent = Number(src.taxPercent ?? item.taxPercent) || 0
      return {
        lineId: item.lineId || `RL-${Date.now()}-${idx + 1}`,
        productId: item.productId,
        productName: src.productName || item.productName,
        sku: src.sku || item.sku,
        unit: src.unit || item.unit || 'Piece',
        originalQty: Number(src.originalQty ?? item.originalQty) || 0,
        returnQty: qty,
        unitPrice,
        discountPercent,
        taxPercent,
        lineTotal: calculateReturnLineAmount({
          returnQty: qty,
          unitPrice,
          discountPercent,
          taxPercent,
        }),
      }
    })
}

export function createReturn(payload) {
  const sources = listReturnableSourceTransactions(payload.returnType)
  const sourceTxn = sources.find((t) => t.id === payload.originalTxnId) || null
  const maxMap = buildMaxReturnableLookup(sourceTxn)

  const errors = validateReturnForm(payload, sourceTxn, maxMap)
  if (Object.keys(errors).length > 0) {
    const firstMsg = errors.lineErrors
      ? Object.values(errors.lineErrors)[0]
      : Object.values(errors)[0]
    const err = new Error(firstMsg)
    err.validationErrors = errors
    throw err
  }

  const lines = normalizeReturnLines(payload.items, sourceTxn)
  const totalAmount = roundGstCurrency(lines.reduce((sum, l) => sum + l.lineTotal, 0))
  const now = new Date().toISOString()

  const newReturn = {
    id: generateNextReturnId(),
    returnType: payload.returnType,
    originalTxnId: sourceTxn.id,
    originalTxnNumber: sourceTxn.txnNumber,
    partyId: sourceTxn.partyId,
    partyName: sourceTxn.partyName,
    warehouse: sourceTxn.warehouse,
    returnDate: payload.returnDate,
    reason: payload.reason.trim(),
    notes: (payload.notes || '').trim(),
    acceptIntoInventory:
      payload.returnType === 'Sales Return' ? Boolean(payload.acceptIntoInventory) : false,
    items: lines,
    totalAmount,
    status: 'Pending',
    stockUpdated: false,
    rejectionReason: '',
    paymentAdjustment: null,
    createdAt: now,
    updatedAt: now,
  }

  const existing = readStoredReturns()
  writeStoredReturns([newReturn, ...existing])
  return newReturn
}

export function updatePendingReturn(returnId, payload) {
  const existing = readStoredReturns()
  const idx = existing.findIndex((r) => r.id === returnId)
  if (idx === -1) throw new Error('Return record not found.')

  const current = existing[idx]
  if (current.status !== 'Pending') {
    throw new Error('Only Pending returns can be edited.')
  }

  const sources = listReturnableSourceTransactions(payload.returnType, returnId)
  const sourceTxn = sources.find((t) => t.id === payload.originalTxnId) || null
  const maxMap = buildMaxReturnableLookup(sourceTxn)

  const errors = validateReturnForm(payload, sourceTxn, maxMap)
  if (Object.keys(errors).length > 0) {
    const firstMsg = errors.lineErrors
      ? Object.values(errors.lineErrors)[0]
      : Object.values(errors)[0]
    const err = new Error(firstMsg)
    err.validationErrors = errors
    throw err
  }

  const lines = normalizeReturnLines(payload.items, sourceTxn)
  const totalAmount = roundGstCurrency(lines.reduce((sum, l) => sum + l.lineTotal, 0))

  const updated = {
    ...current,
    returnType: payload.returnType,
    originalTxnId: sourceTxn.id,
    originalTxnNumber: sourceTxn.txnNumber,
    partyId: sourceTxn.partyId,
    partyName: sourceTxn.partyName,
    warehouse: sourceTxn.warehouse,
    returnDate: payload.returnDate,
    reason: payload.reason.trim(),
    notes: (payload.notes || '').trim(),
    acceptIntoInventory:
      payload.returnType === 'Sales Return' ? Boolean(payload.acceptIntoInventory) : false,
    items: lines,
    totalAmount,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredReturns(next)
  return updated
}

export function approveReturn(returnId) {
  const existing = readStoredReturns()
  const idx = existing.findIndex((r) => r.id === returnId)
  if (idx === -1) throw new Error('Return record not found.')
  if (existing[idx].status !== 'Pending') {
    throw new Error('Only Pending returns can be approved.')
  }

  const updated = {
    ...existing[idx],
    status: 'Approved',
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  writeStoredReturns(next)
  return updated
}

export function rejectReturn(returnId, rejectionReason = '') {
  const existing = readStoredReturns()
  const idx = existing.findIndex((r) => r.id === returnId)
  if (idx === -1) throw new Error('Return record not found.')
  if (existing[idx].status !== 'Pending') {
    throw new Error('Only Pending returns can be rejected.')
  }

  const updated = {
    ...existing[idx],
    status: 'Rejected',
    rejectionReason: rejectionReason.trim() || 'Return request declined.',
    updatedAt: new Date().toISOString(),
  }
  const next = [...existing]
  next[idx] = updated
  writeStoredReturns(next)
  return updated
}

function deductStockForPurchaseReturn(ret, actorName) {
  const products = listProducts()
  const productsMap = new Map(products.map((p) => [p.id, p]))
  const balances = readStoredBalances()
  const preferredWh = resolveWarehouseRecord(ret.warehouse)
  const now = new Date().toISOString()

  // Validate available stock before making any deduction
  ret.items.forEach((item) => {
    const prod = productsMap.get(item.productId)
    if (!prod) throw new Error(`Product ${item.productId} not found.`)
    if ((Number(prod.availableStock) || 0) < item.returnQty) {
      throw new Error(
        `Insufficient available stock to return ${prod.name} to supplier. Needed ${item.returnQty}, available ${prod.availableStock}.`,
      )
    }
  })

  ret.items.forEach((item) => {
    const prod = productsMap.get(item.productId)
    let remaining = Number(item.returnQty) || 0
    const candidates = [
      ...balances.filter((b) => b.productId === item.productId && b.warehouseId === preferredWh.id),
      ...balances.filter((b) => b.productId === item.productId && b.warehouseId !== preferredWh.id),
    ]

    candidates.forEach((bal) => {
      if (remaining <= 0) return
      const avail = Math.max(0, (Number(bal.sellableQty) || 0) - (Number(bal.reservedQty) || 0))
      if (avail <= 0) return
      const deduct = Math.min(avail, remaining)
      const prevStock = Number(bal.sellableQty) || 0
      const nextStock = prevStock - deduct
      const bIdx = balances.findIndex((b) => b.id === bal.id)
      balances[bIdx] = {
        ...bal,
        sellableQty: nextStock,
        updatedAt: now,
      }

      appendLedgerMovement({
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        warehouseId: bal.warehouseId,
        warehouseName: bal.warehouseName,
        movementType: 'Purchase Return',
        qtyIn: 0,
        qtyOut: deduct,
        previousStock: prevStock,
        updatedStock: nextStock,
        referenceNumber: ret.id,
        relatedOrderId: ret.originalTxnNumber,
        relatedOrderType: 'Purchase Return',
        performedBy: actorName,
        notes: `Returned ${deduct} unit(s) to ${ret.partyName} (${ret.id})`,
        timestamp: now,
      })
      remaining -= deduct
    })
  })

  writeStoredBalances(balances)
  syncProductsWithInventoryBalances(balances)
}

function recordReturnPaymentAdjustment(ret, settlementMode) {
  if (!settlementMode || settlementMode === 'No Payment Adjustment' || ret.totalAmount <= 0) {
    return null
  }

  const now = new Date().toISOString()
  const payments = readStoredPayments()
  const paymentId = generateNextPaymentId()
  const returnAmt = roundGstCurrency(ret.totalAmount)

  if (ret.returnType === 'Sales Return') {
    const salesInvoices = readStoredInvoices()
    const invIdx = salesInvoices.findIndex((inv) => inv.id === ret.originalTxnId)
    let invoiceNumber = ret.originalTxnNumber
    if (invIdx !== -1) {
      const inv = salesInvoices[invIdx]
      invoiceNumber = inv.invoiceNumber
      const grandTotal = roundGstCurrency(inv.pricing?.grandTotal ?? 0)
      const prevPaid = roundGstCurrency(inv.amountPaid ?? 0)
      const prevOutstanding = roundGstCurrency(
        inv.outstandingAmount ?? Math.max(0, grandTotal - prevPaid),
      )

      const creditApplied = Math.min(prevOutstanding, returnAmt)
      const nextOutstanding = roundGstCurrency(Math.max(0, prevOutstanding - creditApplied))
      const nextPaymentStatus = resolveInvoicePaymentStatus(
        grandTotal - nextOutstanding,
        grandTotal,
      )

      const nextList = [...salesInvoices]
      nextList[invIdx] = {
        ...inv,
        outstandingAmount: nextOutstanding,
        paymentStatus: nextPaymentStatus,
        status:
          inv.status === 'Cancelled' || inv.status === 'Draft'
            ? inv.status
            : nextOutstanding === 0
              ? 'Paid'
              : nextPaymentStatus === 'Partially Paid'
                ? 'Partially Paid'
                : 'Issued',
        updatedAt: now,
      }
      writeStoredInvoices(nextList)
    }

    const adjRecord = {
      id: paymentId,
      paymentDate: ret.returnDate,
      paymentType: 'Customer Payment',
      invoiceId: ret.originalTxnId,
      invoiceNumber,
      invoiceType: 'sales',
      partyId: ret.partyId,
      partyName: ret.partyName,
      amount: returnAmt,
      paymentMethod: settlementMode === 'Direct Refund' ? 'Bank Transfer' : 'Cash',
      referenceNumber: ret.id,
      notes: `${settlementMode} for Sales Return ${ret.id} (${ret.reason}).`,
      isReconciled: true,
      createdAt: now,
      updatedAt: now,
    }
    writeStoredPayments([adjRecord, ...payments])
    return { mode: settlementMode, paymentId, amount: returnAmt }
  }

  // Purchase Return: look up linked Purchase Invoice by PO ID if present
  const purchaseInvoices = readStoredPurchaseInvoices()
  const pIdx = purchaseInvoices.findIndex(
    (inv) => inv.purchaseOrderId === ret.originalTxnId || inv.id === ret.originalTxnId,
  )
  let linkedInvoiceId = ret.originalTxnId
  let linkedInvoiceNumber = ret.originalTxnNumber

  if (pIdx !== -1) {
    const pInv = purchaseInvoices[pIdx]
    linkedInvoiceId = pInv.id
    linkedInvoiceNumber = pInv.invoiceNumber
    const grandTotal = roundGstCurrency(pInv.pricing?.grandTotal ?? 0)
    const prevOutstanding = roundGstCurrency(pInv.outstandingAmount ?? grandTotal)
    const creditApplied = Math.min(prevOutstanding, returnAmt)
    const nextOutstanding = roundGstCurrency(Math.max(0, prevOutstanding - creditApplied))
    const nextPayStatus = resolveInvoicePaymentStatus(
      grandTotal - nextOutstanding,
      grandTotal,
    )

    const nextList = [...purchaseInvoices]
    nextList[pIdx] = {
      ...pInv,
      outstandingAmount: nextOutstanding,
      paymentStatus: nextPayStatus,
      updatedAt: now,
    }
    writeStoredPurchaseInvoices(nextList)
  }

  const supAdjRecord = {
    id: paymentId,
    paymentDate: ret.returnDate,
    paymentType: 'Supplier Payment',
    invoiceId: linkedInvoiceId,
    invoiceNumber: linkedInvoiceNumber,
    invoiceType: 'purchase',
    partyId: ret.partyId,
    partyName: ret.partyName,
    amount: returnAmt,
    paymentMethod: 'Bank Transfer',
    referenceNumber: ret.id,
    notes: `${settlementMode} for Purchase Return ${ret.id} (${ret.reason}).`,
    isReconciled: true,
    createdAt: now,
    updatedAt: now,
  }
  writeStoredPayments([supAdjRecord, ...payments])
  return { mode: settlementMode, paymentId, amount: returnAmt }
}

export function completeReturn(
  returnId,
  {
    acceptIntoInventory,
    settlementMode = 'Credit Note / Balance Adjustment',
    performedBy = 'Admin User',
  } = {},
) {
  const existing = readStoredReturns()
  const idx = existing.findIndex((r) => r.id === returnId)
  if (idx === -1) throw new Error('Return record not found.')

  const current = existing[idx]
  if (current.status !== 'Approved') {
    throw new Error('Return must be Approved before it can be Completed.')
  }
  if (current.stockUpdated) {
    throw new Error('Inventory stock has already been updated for this return.')
  }

  const shouldAccept =
    current.returnType === 'Sales Return'
      ? acceptIntoInventory !== undefined
        ? Boolean(acceptIntoInventory)
        : Boolean(current.acceptIntoInventory)
      : false

  if (current.returnType === 'Sales Return') {
    restockReturnedSalesItems(
      current.items.map((item) => ({
        productId: item.productId,
        returnQty: item.returnQty,
        condition: shouldAccept ? 'Good' : 'Damaged',
      })),
      current.id,
      performedBy,
      current.warehouse,
      current.originalTxnNumber,
    )
  } else {
    deductStockForPurchaseReturn(current, performedBy)
  }

  const paymentAdjustment = recordReturnPaymentAdjustment(current, settlementMode)

  const updated = {
    ...current,
    acceptIntoInventory: shouldAccept,
    status: 'Completed',
    stockUpdated: true,
    paymentAdjustment,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredReturns(next)
  return updated
}

export function deletePendingReturn(returnId) {
  const existing = readStoredReturns()
  const target = existing.find((r) => r.id === returnId)
  if (!target) throw new Error('Return record not found.')
  if (target.status !== 'Pending') {
    throw new Error('Only Pending returns can be deleted.')
  }

  writeStoredReturns(existing.filter((r) => r.id !== returnId))
  return { deletedId: target.id }
}
