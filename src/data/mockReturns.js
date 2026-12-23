export const RETURNS_STORAGE_KEY = 'stockflow_erp_returns_v1'

export const RETURN_TYPES = ['Sales Return', 'Purchase Return']

export const RETURN_STATUSES = ['Pending', 'Approved', 'Rejected', 'Completed']

export const SALES_RETURN_REASONS = [
  'Defective / Damaged Item',
  'Wrong Item Delivered',
  'Surplus / Over-ordered',
  'Quality Mismatch',
  'Near Expiry / Expired',
  'Other',
]

export const PURCHASE_RETURN_REASONS = [
  'Damaged in Transit',
  'Defective Batch',
  'Wrong Specification',
  'Excess Quantity Delivered',
  'Expired Goods',
  'Other',
]

export const RETURN_SETTLEMENT_MODES = [
  'Credit Note / Balance Adjustment',
  'Direct Refund',
  'No Payment Adjustment',
]

export const INITIAL_RETURNS = [
  {
    id: 'RET-2026-9001',
    returnType: 'Sales Return',
    originalTxnId: 'INV-2026-5001',
    originalTxnNumber: 'INV-2026-5001',
    partyId: 'CUS-101',
    partyName: 'Reliance Retail Supply',
    warehouse: 'Central Hub - Mumbai',
    returnDate: '2026-12-15',
    reason: 'Surplus / Over-ordered',
    notes: 'Sealed scanner units returned for credit note adjustment.',
    acceptIntoInventory: true,
    items: [
      {
        lineId: 'RL-9001-1',
        productId: 'PRD-101',
        productName: 'Industrial Barcode Scanner Pro',
        sku: 'SKU-EL-1042',
        unit: 'Piece',
        originalQty: 24,
        returnQty: 2,
        unitPrice: 8950,
        discountPercent: 0,
        taxPercent: 18,
        lineTotal: 21122,
      },
    ],
    totalAmount: 21122,
    status: 'Completed',
    stockUpdated: true,
    rejectionReason: '',
    paymentAdjustment: {
      mode: 'Credit Note / Balance Adjustment',
      paymentId: 'PAY-RET-9001',
      amount: 21122,
      note: 'Credited against customer ledger on completion.',
    },
    createdAt: '2026-12-15T10:00:00Z',
    updatedAt: '2026-12-15T15:30:00Z',
  },
  {
    id: 'RET-2026-9002',
    returnType: 'Purchase Return',
    originalTxnId: 'PO-2026-845',
    originalTxnNumber: 'PO-2026-845',
    partyId: 'SUP-01',
    partyName: 'ZebraTech India Pvt Ltd',
    warehouse: 'Central Hub - Mumbai',
    returnDate: '2026-12-19',
    reason: 'Defective Batch',
    notes: 'Touchscreen calibration failure on 1 handheld unit.',
    acceptIntoInventory: false,
    items: [
      {
        lineId: 'RL-9002-1',
        productId: 'PRD-102',
        productName: 'Rugged Warehouse Android Handheld',
        sku: 'SKU-EL-1152',
        unit: 'Piece',
        originalQty: 6,
        returnQty: 1,
        unitPrice: 26500,
        discountPercent: 0,
        taxPercent: 18,
        lineTotal: 31270,
      },
    ],
    totalAmount: 31270,
    status: 'Approved',
    stockUpdated: false,
    rejectionReason: '',
    paymentAdjustment: null,
    createdAt: '2026-12-19T11:20:00Z',
    updatedAt: '2026-12-19T14:00:00Z',
  },
  {
    id: 'RET-2026-9003',
    returnType: 'Sales Return',
    originalTxnId: 'INV-2026-5002',
    originalTxnNumber: 'INV-2026-5002',
    partyId: 'CUS-104',
    partyName: 'BlueDart Express Logistics',
    warehouse: 'South Fulfillment - Bengaluru',
    returnDate: '2026-12-21',
    reason: 'Wrong Item Delivered',
    notes: 'Customer requested return of 10 carton packs from Bengaluru order.',
    acceptIntoInventory: true,
    items: [
      {
        lineId: 'RL-9003-1',
        productId: 'PRD-105',
        productName: 'Heavy-Duty 5-Ply Corrugated Box (18x14x12)',
        sku: 'SKU-PK-3011',
        unit: 'Pack',
        originalQty: 120,
        returnQty: 10,
        unitPrice: 590,
        discountPercent: 0,
        taxPercent: 18,
        lineTotal: 6962,
      },
    ],
    totalAmount: 6962,
    status: 'Pending',
    stockUpdated: false,
    rejectionReason: '',
    paymentAdjustment: null,
    createdAt: '2026-12-21T09:45:00Z',
    updatedAt: '2026-12-21T09:45:00Z',
  },
]

export function readStoredReturns() {
  try {
    const raw = localStorage.getItem(RETURNS_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(RETURNS_STORAGE_KEY, JSON.stringify(INITIAL_RETURNS))
      return INITIAL_RETURNS.map((r) => ({ ...r }))
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return INITIAL_RETURNS.map((r) => ({ ...r }))
    }
    return parsed
  } catch {
    return INITIAL_RETURNS.map((r) => ({ ...r }))
  }
}

export function writeStoredReturns(returns) {
  try {
    localStorage.setItem(RETURNS_STORAGE_KEY, JSON.stringify(returns))
  } catch {
    // ignore storage quota errors
  }
  return returns
}
