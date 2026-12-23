export const PAYMENTS_STORAGE_KEY = 'stockflow_payments_v1'

export const PAYMENT_TYPES = ['Customer Payment', 'Supplier Payment']

export const PAYMENT_METHODS = ['Cash', 'Bank Transfer', 'UPI', 'Card', 'Cheque']

export const INITIAL_PAYMENTS = [
  {
    id: 'PAY-2026-7001',
    paymentDate: '2026-12-12',
    paymentType: 'Customer Payment',
    invoiceId: 'INV-2026-5001',
    invoiceNumber: 'INV-2026-5001',
    invoiceType: 'sales',
    partyId: 'CUS-101',
    partyName: 'Reliance Retail Supply',
    amount: 254964,
    paymentMethod: 'Bank Transfer',
    referenceNumber: 'NEFT-REL-882410',
    notes: 'Full invoice settlement against Reliance Retail order.',
    isReconciled: true,
    createdAt: '2026-12-12T14:00:00Z',
    updatedAt: '2026-12-12T14:00:00Z',
  },
  {
    id: 'PAY-2026-7002',
    paymentDate: '2026-12-11',
    paymentType: 'Customer Payment',
    invoiceId: 'INV-2026-5002',
    invoiceNumber: 'INV-2026-5002',
    invoiceType: 'sales',
    partyId: 'CUS-104',
    partyName: 'BlueDart Express Logistics',
    amount: 150000,
    paymentMethod: 'UPI',
    referenceNumber: 'UPI-BDL-441092',
    notes: 'Partial advance received prior to Bengaluru dispatch.',
    isReconciled: false,
    createdAt: '2026-12-11T10:30:00Z',
    updatedAt: '2026-12-11T10:30:00Z',
  },
  {
    id: 'PAY-2026-7003',
    paymentDate: '2026-12-12',
    paymentType: 'Customer Payment',
    invoiceId: 'INV-2026-5003',
    invoiceNumber: 'INV-2026-5003',
    invoiceType: 'sales',
    partyId: 'CUS-102',
    partyName: 'Flipkart Wholesale Hub',
    amount: 295295,
    paymentMethod: 'Bank Transfer',
    referenceNumber: 'RTGS-FKW-331904',
    notes: 'Full payment received via RTGS.',
    isReconciled: true,
    createdAt: '2026-12-12T16:00:00Z',
    updatedAt: '2026-12-12T16:00:00Z',
  },
  {
    id: 'PAY-2026-7004',
    paymentDate: '2026-12-12',
    paymentType: 'Supplier Payment',
    invoiceId: 'PINV-2026-6001',
    invoiceNumber: 'PINV-2026-6001',
    invoiceType: 'purchase',
    partyId: 'SUP-01',
    partyName: 'ZebraTech India Pvt Ltd',
    amount: 80000,
    paymentMethod: 'Bank Transfer',
    referenceNumber: 'NEFT-ZBT-904122',
    notes: 'First installment paid against ZBT-INV-2026-8841.',
    isReconciled: false,
    createdAt: '2026-12-12T10:30:00Z',
    updatedAt: '2026-12-12T10:30:00Z',
  },
  {
    id: 'PAY-2026-7005',
    paymentDate: '2026-12-11',
    paymentType: 'Supplier Payment',
    invoiceId: 'PINV-2026-6002',
    invoiceNumber: 'PINV-2026-6002',
    invoiceType: 'purchase',
    partyId: 'SUP-04',
    partyName: 'PrintCore Systems India',
    amount: 61124,
    paymentMethod: 'Cheque',
    referenceNumber: 'CHQ-009412',
    notes: 'Final supplier settlement cleared.',
    isReconciled: true,
    createdAt: '2026-12-11T16:00:00Z',
    updatedAt: '2026-12-11T16:00:00Z',
  },
]

export function readStoredPayments() {
  try {
    const raw = localStorage.getItem(PAYMENTS_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify(INITIAL_PAYMENTS))
      return INITIAL_PAYMENTS.map((p) => ({ ...p }))
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return INITIAL_PAYMENTS.map((p) => ({ ...p }))
    }
    return parsed
  } catch {
    return INITIAL_PAYMENTS.map((p) => ({ ...p }))
  }
}

export function writeStoredPayments(payments) {
  try {
    localStorage.setItem(PAYMENTS_STORAGE_KEY, JSON.stringify(payments))
  } catch {
    // ignore storage quota errors
  }
  return payments
}
