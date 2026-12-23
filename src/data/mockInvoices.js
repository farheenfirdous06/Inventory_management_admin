export const PURCHASE_INVOICES_STORAGE_KEY = 'stockflow_purchase_invoices_v1'

export const INVOICE_CATEGORIES = [
  { id: 'sales', label: 'Sales Invoices' },
  { id: 'purchase', label: 'Purchase Invoices' },
]

export const INVOICE_STATUSES = ['Draft', 'Finalized', 'Cancelled']

export const INVOICE_PAYMENT_STATUSES = ['Unpaid', 'Partially Paid', 'Paid']

export const INITIAL_PURCHASE_INVOICES = [
  {
    id: 'PINV-2026-6001',
    invoiceNumber: 'PINV-2026-6001',
    invoiceType: 'purchase',
    purchaseOrderId: 'PO-2026-845',
    poNumber: 'PO-2026-845',
    supplierInvoiceNumber: 'ZBT-INV-2026-8841',
    supplierId: 'SUP-01',
    supplierSnapshot: {
      id: 'SUP-01',
      name: 'ZebraTech India Pvt Ltd',
      code: 'SUP-ZBT-001',
      primaryContactName: 'Siddharth Kulkarni',
      email: 'siddharth.k@zebratech.example.in',
      phone: '+91 98204 51230',
      gstin: '27AAACZ1209F1Z8',
      state: 'Maharashtra',
      billingAddress: 'Plot 14, MIDC Marol Industrial Area, Andheri East, Mumbai, Maharashtra - 400093, India',
    },
    invoiceDate: '2026-12-10',
    dueDate: '2027-01-09',
    gstMode: 'CGST_SGST',
    calculationMethod: 'Exclusive',
    registrationType: 'Regular',
    items: [
      {
        lineId: 'PIL-6001-1',
        productId: 'PRD-102',
        productName: 'Rugged Warehouse Android Handheld',
        sku: 'SKU-EL-1152',
        unit: 'Piece',
        quantity: 6,
        purchasePrice: 26500,
        discountPercent: 0,
        taxPercent: 18,
        taxableAmount: 159000,
        gstAmount: 28620,
        totalAmount: 187620,
      },
    ],
    pricing: {
      subtotal: 159000,
      totalDiscount: 0,
      taxableAmount: 159000,
      taxTotal: 28620,
      cgstAmount: 14310,
      sgstAmount: 14310,
      igstAmount: 0,
      grandTotal: 187620,
    },
    invoiceStatus: 'Finalized',
    paymentStatus: 'Partially Paid',
    amountPaid: 80000,
    outstandingAmount: 107620,
    cancellationReason: '',
    createdAt: '2026-12-10T11:00:00Z',
    updatedAt: '2026-12-12T10:30:00Z',
  },
  {
    id: 'PINV-2026-6002',
    invoiceNumber: 'PINV-2026-6002',
    invoiceType: 'purchase',
    purchaseOrderId: 'PO-2026-843',
    poNumber: 'PO-2026-843',
    supplierInvoiceNumber: 'PRC-BLR-9902',
    supplierId: 'SUP-04',
    supplierSnapshot: {
      id: 'SUP-04',
      name: 'PrintCore Systems India',
      code: 'SUP-PRC-004',
      primaryContactName: 'Ananya Rao',
      email: 'ananya.rao@printcore.example.in',
      phone: '+91 98450 81234',
      gstin: '29AABCP7719M1Z1',
      state: 'Karnataka',
      billingAddress: 'No. 18, Peenya Industrial Estate, Stage II, Bengaluru, Karnataka - 560058, India',
    },
    invoiceDate: '2026-12-08',
    dueDate: '2026-12-23',
    gstMode: 'IGST',
    calculationMethod: 'Exclusive',
    registrationType: 'Regular',
    items: [
      {
        lineId: 'PIL-6002-1',
        productId: 'PRD-105',
        productName: 'Heavy-Duty 5-Ply Corrugated Box (18x14x12)',
        sku: 'SKU-PK-3011',
        unit: 'Pack',
        quantity: 80,
        purchasePrice: 410,
        discountPercent: 0,
        taxPercent: 18,
        taxableAmount: 32800,
        gstAmount: 5904,
        totalAmount: 38704,
      },
      {
        lineId: 'PIL-6002-2',
        productId: 'PRD-106',
        productName: 'Industrial Stretch Film Roll 500mm',
        sku: 'SKU-PK-3089',
        unit: 'Roll',
        quantity: 50,
        purchasePrice: 380,
        discountPercent: 0,
        taxPercent: 18,
        taxableAmount: 19000,
        gstAmount: 3420,
        totalAmount: 22420,
      },
    ],
    pricing: {
      subtotal: 51800,
      totalDiscount: 0,
      taxableAmount: 51800,
      taxTotal: 9324,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 9324,
      grandTotal: 61124,
    },
    invoiceStatus: 'Finalized',
    paymentStatus: 'Paid',
    amountPaid: 61124,
    outstandingAmount: 0,
    cancellationReason: '',
    createdAt: '2026-12-08T14:20:00Z',
    updatedAt: '2026-12-11T16:00:00Z',
  },
  {
    id: 'PINV-2026-6003',
    invoiceNumber: 'PINV-2026-6003',
    invoiceType: 'purchase',
    purchaseOrderId: null,
    poNumber: null,
    supplierInvoiceNumber: 'SG-GJ-2204',
    supplierId: 'SUP-05',
    supplierSnapshot: {
      id: 'SUP-05',
      name: 'SafeGuard PPE & Industrial Gear',
      code: 'SUP-SGP-005',
      primaryContactName: 'Rajeshwari Patel',
      email: 'r.patel@safeguardppe.example.in',
      phone: '+91 98251 77420',
      gstin: '24AADCS7120G1Z9',
      state: 'Gujarat',
      billingAddress: 'Plot 88, GIDC Vatva, Ahmedabad, Gujarat - 382445, India',
    },
    invoiceDate: '2026-12-14',
    dueDate: '2026-12-29',
    gstMode: 'IGST',
    calculationMethod: 'Exclusive',
    registrationType: 'Regular',
    items: [
      {
        lineId: 'PIL-6003-1',
        productId: 'PRD-110',
        productName: 'Anti-Slip Steel Toe Safety Boots',
        sku: 'SKU-SF-4055',
        unit: 'Pair',
        quantity: 25,
        purchasePrice: 1650,
        discountPercent: 0,
        taxPercent: 12,
        taxableAmount: 41250,
        gstAmount: 4950,
        totalAmount: 46200,
      },
    ],
    pricing: {
      subtotal: 41250,
      totalDiscount: 0,
      taxableAmount: 41250,
      taxTotal: 4950,
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: 4950,
      grandTotal: 46200,
    },
    invoiceStatus: 'Draft',
    paymentStatus: 'Unpaid',
    amountPaid: 0,
    outstandingAmount: 46200,
    cancellationReason: '',
    createdAt: '2026-12-14T09:15:00Z',
    updatedAt: '2026-12-14T09:15:00Z',
  },
]

export function readStoredPurchaseInvoices() {
  try {
    const raw = localStorage.getItem(PURCHASE_INVOICES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(
        PURCHASE_INVOICES_STORAGE_KEY,
        JSON.stringify(INITIAL_PURCHASE_INVOICES),
      )
      return INITIAL_PURCHASE_INVOICES.map((inv) => ({ ...inv }))
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return INITIAL_PURCHASE_INVOICES.map((inv) => ({ ...inv }))
    }
    return parsed
  } catch {
    return INITIAL_PURCHASE_INVOICES.map((inv) => ({ ...inv }))
  }
}

export function writeStoredPurchaseInvoices(invoices) {
  try {
    localStorage.setItem(PURCHASE_INVOICES_STORAGE_KEY, JSON.stringify(invoices))
  } catch {
    // ignore storage quota errors
  }
  return invoices
}
