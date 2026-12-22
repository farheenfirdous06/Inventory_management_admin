import {
  getRootCategory,
  readStoredCategories,
} from '../data/mockCategories.js'
import { readStoredGstSettings } from '../data/mockGst.js'
import {
  INITIAL_PRODUCTS,
  MOCK_BRANDS,
  getCategoryName,
} from '../data/mockProducts.js'
import { calculateGstBreakdown } from '../utils/gstUtils.js'
import {
  aggregateProductTotalsFromBalances,
  applyPurchaseReceiptToBalances,
  applySalesReservationToBalances,
  applySalesReturnToBalances,
  dispatchSalesStockFromBalances,
  initializeProductLedgerBalance,
  releaseSalesReservationFromBalances,
} from './inventoryLedger.js'

const PRODUCTS_STORAGE_KEY = 'stockflow_products_v1'

function hasLocalStorage() {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

function hydrateProduct(product, categoriesCache = null) {
  const categories = categoriesCache || readStoredCategories()
  const mainCat = categories.find((c) => c.id === product.categoryId)
  const subCat = product.subcategoryId
    ? categories.find((c) => c.id === product.subcategoryId)
    : categories.find(
        (c) =>
          c.parentId === product.categoryId &&
          product.subcategory &&
          c.name.toLowerCase() === product.subcategory.toLowerCase(),
      )

  const category = mainCat?.name || getCategoryName(product.categoryId)
  const subcategory = subCat?.name || (product.subcategoryId ? '' : product.subcategory || '')
  const brand =
    product.brand ||
    MOCK_BRANDS.find((b) => b.id === product.brandId)?.name ||
    'Generic'

  return {
    ...product,
    reservedStock: Number(product.reservedStock) || 0,
    availableStock: Math.max(
      0,
      (Number(product.currentStock) || 0) - (Number(product.reservedStock) || 0),
    ),
    category,
    subcategory,
    subcategoryId: subCat?.id || product.subcategoryId || null,
    brand,
  }
}

export function listProducts() {
  const categories = readStoredCategories()
  if (!hasLocalStorage()) {
    return INITIAL_PRODUCTS.map((item) => hydrateProduct(item, categories))
  }
  try {
    const raw = window.localStorage.getItem(PRODUCTS_STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(INITIAL_PRODUCTS))
      return INITIAL_PRODUCTS.map((item) => hydrateProduct(item, categories))
    }
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      return parsed.map((item) => hydrateProduct(item, categories))
    }
    return INITIAL_PRODUCTS.map((item) => hydrateProduct(item, categories))
  } catch {
    return INITIAL_PRODUCTS.map((item) => hydrateProduct(item, categories))
  }
}

function saveProducts(products) {
  const categories = readStoredCategories()
  if (hasLocalStorage()) {
    window.localStorage.setItem(PRODUCTS_STORAGE_KEY, JSON.stringify(products))
  }
  return products.map((item) => hydrateProduct(item, categories))
}

export function getProductById(productId) {
  return listProducts().find((item) => item.id === productId) || null
}

export function calculatePricingMetrics({
  purchasePrice = 0,
  sellingPrice = 0,
  discountPercent = 0,
  taxPercent = 0,
}) {
  const cost = Math.max(0, Number(purchasePrice) || 0)
  const listPrice = Math.max(0, Number(sellingPrice) || 0)
  const discount = Math.min(100, Math.max(0, Number(discountPercent) || 0))
  const tax = Math.max(0, Number(taxPercent) || 0)
  const settings = readStoredGstSettings()

  const discountedPrice = listPrice * (1 - discount / 100)
  const breakdown = calculateGstBreakdown({
    amount: discountedPrice,
    gstRate: tax,
    calculationMethod: settings.calculationMethod,
    registrationType: settings.registrationType,
  })

  const netSellingPrice = breakdown.taxableAmount
  const priceWithTax = breakdown.totalAmount
  const profitPerUnit = netSellingPrice - cost
  const marginPercent =
    netSellingPrice > 0 ? (profitPerUnit / netSellingPrice) * 100 : 0

  return {
    netSellingPrice: Math.round(netSellingPrice * 100) / 100,
    priceWithTax: Math.round(priceWithTax * 100) / 100,
    profitPerUnit: Math.round(profitPerUnit * 100) / 100,
    marginPercent: Math.round(marginPercent * 10) / 10,
  }
}

export function createProduct(payload, actorName = 'Operator') {
  const existing = listProducts()
  const normalizedSku = payload.sku.trim().toUpperCase()
  const normalizedBarcode = payload.barcode.trim()

  if (existing.some((p) => p.sku.toUpperCase() === normalizedSku)) {
    throw new Error(`A product with SKU "${normalizedSku}" already exists.`)
  }
  if (existing.some((p) => p.barcode === normalizedBarcode)) {
    throw new Error(`A product with Barcode "${normalizedBarcode}" already exists.`)
  }

  const maxNumericId = existing.reduce((max, item) => {
    const match = /\d+$/.exec(item.id)
    const num = match ? Number(match[0]) : 100
    return Math.max(max, num)
  }, 100)

  const now = new Date().toISOString()
  const brandRecord = MOCK_BRANDS.find((b) => b.id === payload.brandId)
  const newProduct = {
    id: `PRD-${maxNumericId + 1}`,
    name: payload.name.trim(),
    sku: normalizedSku,
    barcode: normalizedBarcode,
    description: payload.description?.trim() || '',
    imageUrl: payload.imageUrl || '',
    brandId: payload.brandId,
    brand: brandRecord?.name || payload.brand || 'Generic',
    categoryId: payload.categoryId,
    subcategoryId: payload.subcategoryId || null,
    subcategory: payload.subcategory || '',
    purchasePrice: Number(payload.purchasePrice) || 0,
    sellingPrice: Number(payload.sellingPrice) || 0,
    taxPercent: Number(payload.taxPercent) || 0,
    discountPercent: Number(payload.discountPercent) || 0,
    unit: payload.unit,
    openingStock: Number(payload.openingStock) || 0,
    currentStock: Number(payload.openingStock) || 0,
    minStockLevel: Number(payload.minStockLevel) || 0,
    maxStockLevel: Number(payload.maxStockLevel) || 0,
    reorderLevel: Number(payload.reorderLevel) || 0,
    warehouse: payload.warehouse,
    status: payload.status || 'Active',
    productType: payload.productType || 'Physical Stock',
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    notes: payload.notes?.trim() || '',
    supplierId: payload.supplierId || null,
    createdAt: now,
    updatedAt: now,
    recentActivities: [
      {
        id: `PA-${Date.now()}`,
        action: 'Product Created',
        detail: `Added with opening stock of ${Number(payload.openingStock) || 0} ${payload.unit}`,
        actor: actorName,
        timestamp: now,
      },
    ],
  }

  saveProducts([newProduct, ...existing])
  initializeProductLedgerBalance(newProduct, actorName)
  return hydrateProduct(newProduct)
}

export function updateProduct(productId, payload, actorName = 'Operator') {
  const existing = listProducts()
  const target = existing.find((p) => p.id === productId)
  if (!target) {
    throw new Error('Product record could not be found.')
  }

  const normalizedSku = payload.sku.trim().toUpperCase()
  const normalizedBarcode = payload.barcode.trim()

  if (existing.some((p) => p.id !== productId && p.sku.toUpperCase() === normalizedSku)) {
    throw new Error(`Another product already uses SKU "${normalizedSku}".`)
  }
  if (existing.some((p) => p.id !== productId && p.barcode === normalizedBarcode)) {
    throw new Error(`Another product already uses Barcode "${normalizedBarcode}".`)
  }

  const now = new Date().toISOString()
  const brandRecord = MOCK_BRANDS.find((b) => b.id === payload.brandId)
  const updatedRecord = {
    ...target,
    name: payload.name.trim(),
    sku: normalizedSku,
    barcode: normalizedBarcode,
    description: payload.description?.trim() || '',
    imageUrl: payload.imageUrl ?? target.imageUrl,
    brandId: payload.brandId,
    brand: brandRecord?.name || payload.brand || target.brand,
    categoryId: payload.categoryId,
    subcategoryId: payload.subcategoryId ?? null,
    subcategory: payload.subcategory || '',
    purchasePrice: Number(payload.purchasePrice) || 0,
    sellingPrice: Number(payload.sellingPrice) || 0,
    taxPercent: Number(payload.taxPercent) || 0,
    discountPercent: Number(payload.discountPercent) || 0,
    unit: payload.unit,
    openingStock: Number(payload.openingStock) || 0,
    currentStock:
      payload.currentStock !== undefined
        ? Number(payload.currentStock) || 0
        : target.currentStock,
    minStockLevel: Number(payload.minStockLevel) || 0,
    maxStockLevel: Number(payload.maxStockLevel) || 0,
    reorderLevel: Number(payload.reorderLevel) || 0,
    warehouse: payload.warehouse,
    status: payload.status || target.status,
    productType: payload.productType || target.productType,
    tags: Array.isArray(payload.tags) ? payload.tags : target.tags,
    notes: payload.notes?.trim() || '',
    updatedAt: now,
    recentActivities: [
      {
        id: `PA-${Date.now()}`,
        action: 'Product Updated',
        detail: 'Product catalog specifications and pricing saved',
        actor: actorName,
        timestamp: now,
      },
      ...(target.recentActivities || []),
    ].slice(0, 10),
  }

  const nextList = existing.map((p) => (p.id === productId ? updatedRecord : p))
  saveProducts(nextList)
  return hydrateProduct(updatedRecord)
}

export function toggleProductStatus(productId, actorName = 'Operator') {
  const existing = listProducts()
  const target = existing.find((p) => p.id === productId)
  if (!target) {
    throw new Error('Product not found.')
  }

  const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active'
  const now = new Date().toISOString()
  const updated = {
    ...target,
    status: nextStatus,
    updatedAt: now,
    recentActivities: [
      {
        id: `PA-${Date.now()}`,
        action: nextStatus === 'Active' ? 'Product Activated' : 'Product Deactivated',
        detail: `Status changed to ${nextStatus}`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.recentActivities || []),
    ].slice(0, 10),
  }

  saveProducts(existing.map((p) => (p.id === productId ? updated : p)))
  return hydrateProduct(updated)
}

export function deleteProduct(productId) {
  const existing = listProducts()
  const next = existing.filter((p) => p.id !== productId)
  saveProducts(next)
  return next.map((item) => hydrateProduct(item))
}

export function reassignProductsCategory(fromCategoryId, targetCategoryId, actorName = 'Operator') {
  const categories = readStoredCategories()
  const targetCat = categories.find((c) => c.id === targetCategoryId)
  if (!targetCat) {
    throw new Error('Selected target category does not exist.')
  }
  if (targetCat.status !== 'Active') {
    throw new Error('Cannot reassign products to an inactive category.')
  }

  const rootCat = getRootCategory(targetCat.id, categories) || targetCat
  const isTargetSubcategory = Boolean(targetCat.parentId)
  const now = new Date().toISOString()

  const existing = listProducts()
  let movedCount = 0
  const updated = existing.map((product) => {
    const matchesFrom =
      product.subcategoryId === fromCategoryId || product.categoryId === fromCategoryId
    if (!matchesFrom) return product

    movedCount += 1
    return {
      ...product,
      categoryId: rootCat.id,
      subcategoryId: isTargetSubcategory ? targetCat.id : null,
      subcategory: isTargetSubcategory ? targetCat.name : '',
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${movedCount}`,
          action: 'Category Reassigned',
          detail: `Moved to ${targetCat.name} during category cleanup`,
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 10),
    }
  })

  saveProducts(updated)
  return { movedCount, products: updated }
}

export function syncProductsOnCategoryMove(movedCategoryId) {
  const categories = readStoredCategories()
  const rootCat = getRootCategory(movedCategoryId, categories)
  if (!rootCat) return
  const existing = listProducts()
  const updated = existing.map((product) => {
    if (product.subcategoryId !== movedCategoryId) return product
    return {
      ...product,
      categoryId: rootCat.id,
    }
  })
  saveProducts(updated)
}

export function reassignProductsSupplier(fromSupplierId, targetSupplierId = null, actorName = 'Operator') {
  const now = new Date().toISOString()
  const existing = listProducts()
  let movedCount = 0

  const updated = existing.map((product) => {
    if (product.supplierId !== fromSupplierId) return product
    movedCount += 1
    return {
      ...product,
      supplierId: targetSupplierId || '',
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${movedCount}`,
          action: 'Supplier Reassigned',
          detail: targetSupplierId
            ? `Reassigned supplier to ${targetSupplierId} during supplier cleanup`
            : 'Cleared supplier assignment during supplier deletion',
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 10),
    }
  })

  saveProducts(updated)
  return { movedCount }
}

export function receiveStockFromPurchase(
  increments = [],
  poNumber = '',
  receiptNumber = '',
  actorName = 'Operator',
  warehouseName = '',
) {
  const incrementMap = new Map()
  increments.forEach((entry) => {
    const qty = Number(entry?.acceptedQty) || 0
    const dmg = Number(entry?.damagedQty) || 0
    if (!entry?.productId || (qty <= 0 && dmg <= 0)) return
    const prev = incrementMap.get(entry.productId) || { acceptedQty: 0, damagedQty: 0 }
    incrementMap.set(entry.productId, {
      acceptedQty: prev.acceptedQty + qty,
      damagedQty: prev.damagedQty + dmg,
    })
  })

  if (incrementMap.size === 0) return { updatedCount: 0 }

  const now = new Date().toISOString()
  const existing = listProducts()
  const nextBalances = applyPurchaseReceiptToBalances(
    increments,
    warehouseName,
    poNumber,
    receiptNumber,
    actorName,
    existing,
  )

  let updatedCount = 0
  const updated = existing.map((product) => {
    const delta = incrementMap.get(product.id)
    if (!delta) return product

    updatedCount += 1
    const totals = aggregateProductTotalsFromBalances(product.id, nextBalances)
    return {
      ...product,
      currentStock: totals.sellableQty,
      reservedStock: totals.reservedQty,
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${updatedCount}`,
          action: 'Purchase Receipt',
          detail: `Received +${delta.acceptedQty} ${product.unit || 'unit(s)'} via ${poNumber} (${receiptNumber})`,
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 15),
    }
  })

  saveProducts(updated)
  return { updatedCount }
}

export function reserveStockForSalesOrder(
  items = [],
  orderNumber = '',
  actorName = 'Operator',
  warehouseName = '',
) {
  const reqMap = new Map()
  items.forEach((item) => {
    const qty = Number(item.orderedQty) || 0
    if (!item.productId || qty <= 0) return
    reqMap.set(item.productId, (reqMap.get(item.productId) || 0) + qty)
  })
  if (reqMap.size === 0) return { reservedCount: 0 }

  const existing = listProducts()
  reqMap.forEach((qty, productId) => {
    const prod = existing.find((p) => p.id === productId)
    if (!prod) {
      throw new Error(`Product ${productId} not found in catalog.`)
    }
    const available = Math.max(0, (Number(prod.currentStock) || 0) - (Number(prod.reservedStock) || 0))
    if (qty > available) {
      throw new Error(
        `Insufficient available stock for ${prod.name} (${prod.sku}). Requested ${qty}, available ${available}.`,
      )
    }
  })

  const nextBalances = applySalesReservationToBalances(reqMap, warehouseName, existing)
  const now = new Date().toISOString()
  let reservedCount = 0
  const updated = existing.map((product) => {
    const qty = reqMap.get(product.id)
    if (!qty) return product
    reservedCount += 1
    const totals = aggregateProductTotalsFromBalances(product.id, nextBalances)
    return {
      ...product,
      currentStock: totals.sellableQty,
      reservedStock: totals.reservedQty,
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${reservedCount}`,
          action: 'Stock Reserved',
          detail: `Reserved ${qty} ${product.unit || 'unit(s)'} for ${orderNumber}`,
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 15),
    }
  })

  saveProducts(updated)
  return { reservedCount }
}

export function releaseReservedStockForSalesOrder(
  items = [],
  orderNumber = '',
  actorName = 'Operator',
  warehouseName = '',
) {
  const relMap = new Map()
  items.forEach((item) => {
    const qty = Number(item.orderedQty) || 0
    if (!item.productId || qty <= 0) return
    relMap.set(item.productId, (relMap.get(item.productId) || 0) + qty)
  })
  if (relMap.size === 0) return { releasedCount: 0 }

  const nextBalances = releaseSalesReservationFromBalances(relMap, warehouseName)
  const now = new Date().toISOString()
  const existing = listProducts()
  let releasedCount = 0
  const updated = existing.map((product) => {
    const qty = relMap.get(product.id)
    if (!qty) return product
    releasedCount += 1
    const totals = aggregateProductTotalsFromBalances(product.id, nextBalances)
    return {
      ...product,
      currentStock: totals.sellableQty,
      reservedStock: totals.reservedQty,
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${releasedCount}`,
          action: 'Reservation Released',
          detail: `Released ${qty} reserved ${product.unit || 'unit(s)'} from ${orderNumber}`,
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 15),
    }
  })

  saveProducts(updated)
  return { releasedCount }
}

export function dispatchStockForSalesOrder(
  items = [],
  orderNumber = '',
  wasReserved = true,
  actorName = 'Operator',
  warehouseName = '',
) {
  const dispMap = new Map()
  items.forEach((item) => {
    const qty = Number(item.orderedQty) || 0
    if (!item.productId || qty <= 0) return
    dispMap.set(item.productId, (dispMap.get(item.productId) || 0) + qty)
  })
  if (dispMap.size === 0) return { dispatchedCount: 0 }

  const existing = listProducts()
  dispMap.forEach((qty, productId) => {
    const prod = existing.find((p) => p.id === productId)
    if (!prod) throw new Error(`Product ${productId} not found.`)
    if ((Number(prod.currentStock) || 0) < qty) {
      throw new Error(
        `Insufficient physical stock to dispatch ${prod.name}. Needed ${qty}, on hand ${prod.currentStock}.`,
      )
    }
  })

  const nextBalances = dispatchSalesStockFromBalances(
    dispMap,
    warehouseName,
    orderNumber,
    wasReserved,
    actorName,
    existing,
  )

  const now = new Date().toISOString()
  let dispatchedCount = 0
  const updated = existing.map((product) => {
    const qty = dispMap.get(product.id)
    if (!qty) return product
    dispatchedCount += 1
    const totals = aggregateProductTotalsFromBalances(product.id, nextBalances)
    return {
      ...product,
      currentStock: totals.sellableQty,
      reservedStock: totals.reservedQty,
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${dispatchedCount}`,
          action: 'Sales Dispatched',
          detail: `Dispatched ${qty} ${product.unit || 'unit(s)'} for ${orderNumber}`,
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 15),
    }
  })

  saveProducts(updated)
  return { dispatchedCount }
}

export function restockReturnedSalesItems(
  items = [],
  returnNumber = '',
  actorName = 'Operator',
  warehouseName = '',
  orderNumber = '',
) {
  const activeItems = items.filter((i) => i?.productId && (Number(i.returnQty) || 0) > 0)
  if (activeItems.length === 0) return { restockedCount: 0 }

  const existing = listProducts()
  const nextBalances = applySalesReturnToBalances(
    activeItems,
    warehouseName,
    returnNumber,
    orderNumber,
    actorName,
    existing,
  )

  const goodMap = new Map()
  activeItems.forEach((item) => {
    const qty = Number(item.returnQty) || 0
    if (item.condition === 'Good') {
      goodMap.set(item.productId, (goodMap.get(item.productId) || 0) + qty)
    }
  })

  const now = new Date().toISOString()
  let restockedCount = 0
  const updated = existing.map((product) => {
    const qty = goodMap.get(product.id)
    if (!qty) return product
    restockedCount += 1
    const totals = aggregateProductTotalsFromBalances(product.id, nextBalances)
    return {
      ...product,
      currentStock: totals.sellableQty,
      reservedStock: totals.reservedQty,
      updatedAt: now,
      recentActivities: [
        {
          id: `PA-${Date.now()}-${restockedCount}`,
          action: 'Sales Return Restocked',
          detail: `Added +${qty} ${product.unit || 'unit(s)'} back to sellable stock (${returnNumber})`,
          actor: actorName,
          timestamp: now,
        },
        ...(product.recentActivities || []),
      ].slice(0, 15),
    }
  })

  saveProducts(updated)
  return { restockedCount }
}

export function syncProductsWithInventoryBalances(balances, existingProducts = null) {
  const products = existingProducts || listProducts()
  const updated = products.map((product) => {
    const totals = aggregateProductTotalsFromBalances(product.id, balances)
    return {
      ...product,
      currentStock: totals.sellableQty,
      reservedStock: totals.reservedQty,
    }
  })
  saveProducts(updated)
  return updated
}

export function updateProductThresholds(
  productId,
  { minStockLevel, maxStockLevel, reorderLevel },
  actorName = 'Operator',
) {
  const existing = listProducts()
  const idx = existing.findIndex((p) => p.id === productId)
  if (idx === -1) throw new Error('Product not found.')

  const minVal = Math.max(0, Number(minStockLevel) || 0)
  const maxVal = Math.max(minVal, Number(maxStockLevel) || 0)
  const reorderVal = Math.max(0, Number(reorderLevel) || minVal)
  const now = new Date().toISOString()

  const updated = existing.map((product, i) =>
    i !== idx
      ? product
      : {
          ...product,
          minStockLevel: minVal,
          maxStockLevel: maxVal,
          reorderLevel: reorderVal,
          updatedAt: now,
          recentActivities: [
            {
              id: `PA-${Date.now()}`,
              action: 'Thresholds Updated',
              detail: `Set min ${minVal}, reorder ${reorderVal}, max ${maxVal}`,
              actor: actorName,
              timestamp: now,
            },
            ...(product.recentActivities || []),
          ].slice(0, 15),
        },
  )

  saveProducts(updated)
  return hydrateProduct(updated[idx])
}

export function exportProductsToCsv(products) {
  const headers = [
    'ID',
    'Name',
    'SKU',
    'Barcode',
    'Category',
    'Subcategory',
    'Brand',
    'Purchase Price (INR)',
    'Selling Price (INR)',
    'Tax (%)',
    'Discount (%)',
    'Current Stock',
    'Unit',
    'Reorder Level',
    'Warehouse',
    'Status',
  ]
  const rows = products.map((p) => [
    p.id,
    `"${p.name.replace(/"/g, '""')}"`,
    p.sku,
    p.barcode,
    `"${p.category}"`,
    `"${p.subcategory || ''}"`,
    `"${p.brand}"`,
    p.purchasePrice,
    p.sellingPrice,
    p.taxPercent,
    p.discountPercent,
    p.currentStock,
    p.unit,
    p.reorderLevel,
    `"${p.warehouse}"`,
    p.status,
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stockflow-products-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
