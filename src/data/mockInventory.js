import { INITIAL_PRODUCTS } from './mockProducts.js'
import { INITIAL_WAREHOUSES } from './mockWarehouses.js'

export const INVENTORY_BALANCES_KEY = 'stockflow_inventory_balances_v1'
export const STOCK_MOVEMENTS_KEY = 'stockflow_stock_movements_v1'
export const STOCK_ADJUSTMENTS_KEY = 'stockflow_stock_adjustments_v1'
export const STOCK_TRANSFERS_KEY = 'stockflow_stock_transfers_v1'
export const STOCK_ALERTS_KEY = 'stockflow_stock_alerts_v1'
export const INVENTORY_SETTINGS_KEY = 'stockflow_inventory_settings_v1'

export const ADJUSTMENT_TYPES = [
  'Increase Stock',
  'Decrease Stock',
  'Damaged Stock',
  'Lost Stock',
  'Expired Stock',
  'Opening Stock',
  'Correction',
]

export const TRANSFER_STATUSES = [
  'Draft',
  'Pending Approval',
  'Approved',
  'In Transit',
  'Partially Received',
  'Completed',
  'Rejected',
  'Cancelled',
]

export const MOVEMENT_TYPES = [
  'Purchase Received',
  'Sales Dispatched',
  'Sales Return',
  'Stock Adjustment',
  'Warehouse Transfer In',
  'Warehouse Transfer Out',
  'Damaged Stock',
  'Lost Stock',
  'Expired Stock',
  'Opening Stock',
]

export const ALERT_TYPES = [
  'Low Stock',
  'Out of Stock',
  'Overstock',
  'Expired Products',
  'Near Expiry',
  'Damaged Stock',
]

export const DEFAULT_INVENTORY_SETTINGS = {
  defaultWarehouseId: 'WH-MUM',
  valuationMethod: 'Weighted Average Cost',
  allowNegativeStock: false,
  lowStockAlertsEnabled: true,
  nearExpiryDays: 30,
  defaultAdjustmentReason: 'Physical cycle count variance',
  requireTransferApproval: true,
  trackAllMovements: true,
  inAppAlerts: true,
  emailAlerts: false,
}

export const PRODUCT_EXPIRY_DATES = {
  'PRD-114': '2026-12-30', // Near expiry thermal label adhesive rolls
  'PRD-112': '2026-12-10', // Expired protective coating batch example
}

function buildInitialBalances() {
  const warehouseByName = new Map(INITIAL_WAREHOUSES.map((w) => [w.name, w]))
  const balances = []

  INITIAL_PRODUCTS.forEach((product) => {
    const wh = warehouseByName.get(product.warehouse) || INITIAL_WAREHOUSES[0]
    const total = Number(product.currentStock) || 0
    const reserved = Number(product.reservedStock) || 0
    // Keep exact product.currentStock sum across warehouses
    const secondaryWh = INITIAL_WAREHOUSES.find((w) => w.id !== wh.id && w.status === 'Active')
    const splitSecondary = total >= 40 && secondaryWh ? Math.floor(total * 0.25) : 0
    const primarySellable = total - splitSecondary

    balances.push({
      id: `BAL-${product.id}-${wh.id}`,
      productId: product.id,
      warehouseId: wh.id,
      warehouseName: wh.name,
      sellableQty: primarySellable,
      reservedQty: reserved,
      damagedQty: product.id === 'PRD-107' ? 4 : 0,
      inTransitQty: product.id === 'PRD-101' ? 8 : 0,
      averageCost: Number(product.purchasePrice) || 0,
      expiryDate: PRODUCT_EXPIRY_DATES[product.id] || '',
      updatedAt: product.updatedAt || '2026-12-12T10:00:00Z',
    })

    if (splitSecondary > 0 && secondaryWh) {
      balances.push({
        id: `BAL-${product.id}-${secondaryWh.id}`,
        productId: product.id,
        warehouseId: secondaryWh.id,
        warehouseName: secondaryWh.name,
        sellableQty: splitSecondary,
        reservedQty: 0,
        damagedQty: 0,
        inTransitQty: 0,
        averageCost: Number(product.purchasePrice) || 0,
        expiryDate: PRODUCT_EXPIRY_DATES[product.id] || '',
        updatedAt: product.updatedAt || '2026-12-12T10:00:00Z',
      })
    }
  })

  return balances
}

export const INITIAL_STOCK_MOVEMENTS = [
  {
    id: 'MOV-2026-1001',
    transactionId: 'MOV-2026-1001',
    timestamp: '2026-12-08T11:45:00Z',
    productId: 'PRD-110',
    productName: 'Anti-Slip Steel Toe Safety Boots',
    sku: 'SKU-SF-4055',
    warehouseId: 'WH-PUN',
    warehouseName: 'West Coast Hub - Pune',
    movementType: 'Purchase Received',
    qtyIn: 80,
    qtyOut: 0,
    previousStock: 135,
    updatedStock: 215,
    referenceNumber: 'GRN-2026-098',
    relatedOrderId: 'PO-2026-841',
    relatedOrderType: 'Purchase Order',
    performedBy: 'Karan Kulkarni',
    notes: 'Full receipt from SafeGuard PPE Manufacturing',
  },
  {
    id: 'MOV-2026-1002',
    transactionId: 'MOV-2026-1002',
    timestamp: '2026-12-11T09:15:00Z',
    productId: 'PRD-107',
    productName: 'Heavy-Duty Corrugated Box (24x18x12)',
    sku: 'SKU-PK-2081',
    warehouseId: 'WH-MUM',
    warehouseName: 'Central Hub - Mumbai',
    movementType: 'Damaged Stock',
    qtyIn: 0,
    qtyOut: 4,
    previousStock: 42,
    updatedStock: 38,
    referenceNumber: 'ADJ-2026-201',
    relatedOrderId: '',
    relatedOrderType: 'Stock Adjustment',
    performedBy: 'Priya Nair',
    notes: 'Moisture damage during monsoon dock inspection',
  },
  {
    id: 'MOV-2026-1003',
    transactionId: 'MOV-2026-1003',
    timestamp: '2026-12-12T11:30:00Z',
    productId: 'PRD-104',
    productName: 'Hydraulic Pallet Jack 2.5T',
    sku: 'SKU-HW-3019',
    warehouseId: 'WH-DEL',
    warehouseName: 'North Depot - Delhi',
    movementType: 'Purchase Received',
    qtyIn: 6,
    qtyOut: 0,
    previousStock: 3,
    updatedStock: 9,
    referenceNumber: 'GRN-2026-101',
    relatedOrderId: 'PO-2026-842',
    relatedOrderType: 'Purchase Order',
    performedBy: 'Karan Kulkarni',
    notes: 'Partial shipment batch 1 received',
  },
  {
    id: 'MOV-2026-1004',
    transactionId: 'MOV-2026-1004',
    timestamp: '2026-12-13T15:00:00Z',
    productId: 'PRD-101',
    productName: 'Industrial Barcode Scanner Pro',
    sku: 'SKU-EL-1042',
    warehouseId: 'WH-MUM',
    warehouseName: 'Central Hub - Mumbai',
    movementType: 'Sales Dispatched',
    qtyIn: 0,
    qtyOut: 24,
    previousStock: 164,
    updatedStock: 140,
    referenceNumber: 'SO-2026-9921',
    relatedOrderId: 'SO-2026-9921',
    relatedOrderType: 'Sales Order',
    performedBy: 'Karan Kulkarni',
    notes: 'Dispatched to Reliance Retail Supply',
  },
  {
    id: 'MOV-2026-1005',
    transactionId: 'MOV-2026-1005',
    timestamp: '2026-12-14T16:10:00Z',
    productId: 'PRD-101',
    productName: 'Industrial Barcode Scanner Pro',
    sku: 'SKU-EL-1042',
    warehouseId: 'WH-MUM',
    warehouseName: 'Central Hub - Mumbai',
    movementType: 'Sales Return',
    qtyIn: 2,
    qtyOut: 0,
    previousStock: 140,
    updatedStock: 142,
    referenceNumber: 'RET-2026-301',
    relatedOrderId: 'SO-2026-9921',
    relatedOrderType: 'Sales Return',
    performedBy: 'Rohan Verma',
    notes: 'Returned in Good condition; restocked',
  },
]

export const INITIAL_STOCK_ADJUSTMENTS = [
  {
    id: 'ADJ-2026-201',
    adjustmentNumber: 'ADJ-2026-201',
    adjustmentDate: '2026-12-11',
    productId: 'PRD-107',
    productName: 'Heavy-Duty Corrugated Box (24x18x12)',
    sku: 'SKU-PK-2081',
    warehouseId: 'WH-MUM',
    warehouseName: 'Central Hub - Mumbai',
    previousQty: 42,
    adjustmentType: 'Damaged Stock',
    adjustmentQty: 4,
    newQty: 38,
    reason: 'Water seepage near loading gate',
    referenceNumber: 'CC-MUM-112',
    documents: [],
    notes: 'Moved 4 cartons to damaged quarantine bay.',
    performedBy: 'Priya Nair',
    createdAt: '2026-12-11T09:15:00Z',
  },
]

export const INITIAL_STOCK_TRANSFERS = [
  {
    id: 'TRF-2026-401',
    transferNumber: 'TRF-2026-401',
    transferDate: '2026-12-17',
    sourceWarehouseId: 'WH-DEL',
    sourceWarehouseName: 'North Depot - Delhi',
    destinationWarehouseId: 'WH-MUM',
    destinationWarehouseName: 'Central Hub - Mumbai',
    reason: 'Rebalance scanner stock for West Zone orders',
    referenceNumber: 'REQ-TRF-09',
    notes: 'In transit via express road cargo.',
    status: 'In Transit',
    items: [
      {
        lineId: 'TRL-401-1',
        productId: 'PRD-101',
        productName: 'Industrial Barcode Scanner Pro',
        sku: 'SKU-EL-1042',
        unit: 'Piece',
        transferQty: 8,
        dispatchedQty: 8,
        receivedQty: 0,
        damagedQty: 0,
      },
    ],
    receipts: [],
    appliedDispatch: true,
    appliedReceiptIds: [],
    createdBy: 'Aarav Mehta',
    createdAt: '2026-12-17T10:00:00Z',
    updatedAt: '2026-12-17T14:00:00Z',
    activities: [
      {
        id: 'TA-401-2',
        action: 'Transfer Dispatched',
        detail: 'Dispatched 8 units from North Depot - Delhi (now In Transit).',
        actor: 'Karan Kulkarni',
        timestamp: '2026-12-17T14:00:00Z',
      },
      {
        id: 'TA-401-1',
        action: 'Transfer Created',
        detail: 'Created TRF-2026-401 for 8 units of SKU-EL-1042.',
        actor: 'Aarav Mehta',
        timestamp: '2026-12-17T10:00:00Z',
      },
    ],
  },
]

export function readStoredBalances() {
  try {
    const raw = localStorage.getItem(INVENTORY_BALANCES_KEY)
    if (!raw) {
      const seeded = buildInitialBalances()
      localStorage.setItem(INVENTORY_BALANCES_KEY, JSON.stringify(seeded))
      return seeded
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const seeded = buildInitialBalances()
      localStorage.setItem(INVENTORY_BALANCES_KEY, JSON.stringify(seeded))
      return seeded
    }
    return parsed
  } catch {
    return buildInitialBalances()
  }
}

export function writeStoredBalances(balances) {
  localStorage.setItem(INVENTORY_BALANCES_KEY, JSON.stringify(balances))
}

export function readStoredMovements() {
  try {
    const raw = localStorage.getItem(STOCK_MOVEMENTS_KEY)
    if (!raw) {
      localStorage.setItem(STOCK_MOVEMENTS_KEY, JSON.stringify(INITIAL_STOCK_MOVEMENTS))
      return [...INITIAL_STOCK_MOVEMENTS]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...INITIAL_STOCK_MOVEMENTS]
  } catch {
    return [...INITIAL_STOCK_MOVEMENTS]
  }
}

export function writeStoredMovements(movements) {
  localStorage.setItem(STOCK_MOVEMENTS_KEY, JSON.stringify(movements))
}

export function readStoredAdjustments() {
  try {
    const raw = localStorage.getItem(STOCK_ADJUSTMENTS_KEY)
    if (!raw) {
      localStorage.setItem(STOCK_ADJUSTMENTS_KEY, JSON.stringify(INITIAL_STOCK_ADJUSTMENTS))
      return [...INITIAL_STOCK_ADJUSTMENTS]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...INITIAL_STOCK_ADJUSTMENTS]
  } catch {
    return [...INITIAL_STOCK_ADJUSTMENTS]
  }
}

export function writeStoredAdjustments(adjustments) {
  localStorage.setItem(STOCK_ADJUSTMENTS_KEY, JSON.stringify(adjustments))
}

export function readStoredTransfers() {
  try {
    const raw = localStorage.getItem(STOCK_TRANSFERS_KEY)
    if (!raw) {
      localStorage.setItem(STOCK_TRANSFERS_KEY, JSON.stringify(INITIAL_STOCK_TRANSFERS))
      return [...INITIAL_STOCK_TRANSFERS]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...INITIAL_STOCK_TRANSFERS]
  } catch {
    return [...INITIAL_STOCK_TRANSFERS]
  }
}

export function writeStoredTransfers(transfers) {
  localStorage.setItem(STOCK_TRANSFERS_KEY, JSON.stringify(transfers))
}

export function readStoredAlertStates() {
  try {
    const raw = localStorage.getItem(STOCK_ALERTS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function writeStoredAlertStates(map) {
  localStorage.setItem(STOCK_ALERTS_KEY, JSON.stringify(map))
}

export function readInventorySettings() {
  try {
    const raw = localStorage.getItem(INVENTORY_SETTINGS_KEY)
    if (!raw) {
      localStorage.setItem(INVENTORY_SETTINGS_KEY, JSON.stringify(DEFAULT_INVENTORY_SETTINGS))
      return { ...DEFAULT_INVENTORY_SETTINGS }
    }
    return { ...DEFAULT_INVENTORY_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_INVENTORY_SETTINGS }
  }
}

export function writeInventorySettings(settings) {
  const merged = { ...DEFAULT_INVENTORY_SETTINGS, ...settings }
  localStorage.setItem(INVENTORY_SETTINGS_KEY, JSON.stringify(merged))
  return merged
}
