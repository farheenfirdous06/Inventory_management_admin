export const EXPENSES_STORAGE_KEY = 'stockflow_expenses_v1'
export const EXPENSE_CATEGORIES_STORAGE_KEY = 'stockflow_expense_categories_v1'

export const INITIAL_EXPENSE_CATEGORIES = [
  'Rent',
  'Electricity',
  'Salary',
  'Transportation',
  'Maintenance',
  'Office Supplies',
  'Other',
]

export const EXPENSE_PAYMENT_STATUSES = ['Paid', 'Pending']

export const INITIAL_EXPENSES = [
  {
    id: 'EXP-2026-8001',
    title: 'Central Hub Mumbai Warehouse Monthly Rent',
    category: 'Rent',
    amount: 145000,
    expenseDate: '2026-12-01',
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Paid',
    description: 'December facility lease for Andheri East logistics warehouse bays 1 to 6.',
    receipt: {
      name: 'Mumbai_Hub_Rent_Dec2026.pdf',
      sizeLabel: '248 KB',
      mimeType: 'application/pdf',
      previewUrl: '',
    },
    createdAt: '2026-12-01T10:00:00Z',
    updatedAt: '2026-12-02T11:30:00Z',
  },
  {
    id: 'EXP-2026-8002',
    title: 'Cold Storage & Warehouse Electricity Bill',
    category: 'Electricity',
    amount: 34200,
    expenseDate: '2026-12-06',
    paymentMethod: 'UPI',
    paymentStatus: 'Paid',
    description: 'Three-phase industrial power billing for refrigeration units and dock lighting.',
    receipt: {
      name: 'MSEDCL_Power_Bill_Dec.pdf',
      sizeLabel: '185 KB',
      mimeType: 'application/pdf',
      previewUrl: '',
    },
    createdAt: '2026-12-06T09:15:00Z',
    updatedAt: '2026-12-06T09:20:00Z',
  },
  {
    id: 'EXP-2026-8003',
    title: 'Warehouse Picking & Dispatch Staff Payroll',
    category: 'Salary',
    amount: 215000,
    expenseDate: '2026-12-05',
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Paid',
    description: 'Monthly wages for 14 floor operators, forklift drivers, and shift supervisors.',
    receipt: null,
    createdAt: '2026-12-05T14:00:00Z',
    updatedAt: '2026-12-05T14:00:00Z',
  },
  {
    id: 'EXP-2026-8004',
    title: 'Intra-City Fleet Fuel & Local Freight',
    category: 'Transportation',
    amount: 28600,
    expenseDate: '2026-12-14',
    paymentMethod: 'Card',
    paymentStatus: 'Pending',
    description: 'Diesel refills and toll charges for Mumbai–Pune express delivery vans.',
    receipt: {
      name: 'Fleet_Fuel_Slips_W2.jpg',
      sizeLabel: '312 KB',
      mimeType: 'image/jpeg',
      previewUrl: '',
    },
    createdAt: '2026-12-14T16:40:00Z',
    updatedAt: '2026-12-14T16:40:00Z',
  },
  {
    id: 'EXP-2026-8005',
    title: 'Forklift Hydraulic & Pallet Jack Servicing',
    category: 'Maintenance',
    amount: 16400,
    expenseDate: '2026-12-16',
    paymentMethod: 'Cheque',
    paymentStatus: 'Pending',
    description: 'Quarterly preventive maintenance for 2 electric reach trucks and 4 pallet jacks.',
    receipt: null,
    createdAt: '2026-12-16T12:10:00Z',
    updatedAt: '2026-12-16T12:10:00Z',
  },
  {
    id: 'EXP-2026-8006',
    title: 'Dispatch Desk Stationery & Thermal Paper Rolls',
    category: 'Office Supplies',
    amount: 6850,
    expenseDate: '2026-12-18',
    paymentMethod: 'Cash',
    paymentStatus: 'Paid',
    description: 'A4 invoice reams, printer toner cartridges, and packing slip pouches.',
    receipt: null,
    createdAt: '2026-12-18T11:05:00Z',
    updatedAt: '2026-12-18T11:05:00Z',
  },
  {
    id: 'EXP-2026-8007',
    title: 'Dock Security Camera & Fire Extinguisher Inspection',
    category: 'Other',
    amount: 9500,
    expenseDate: '2026-12-20',
    paymentMethod: 'UPI',
    paymentStatus: 'Pending',
    description: 'Annual safety audit and fire cylinder refilling across loading bays.',
    receipt: null,
    createdAt: '2026-12-20T15:25:00Z',
    updatedAt: '2026-12-20T15:25:00Z',
  },
  {
    id: 'EXP-2026-8008',
    title: 'North Depot Delhi Warehouse Rent (Nov)',
    category: 'Rent',
    amount: 92000,
    expenseDate: '2026-11-28',
    paymentMethod: 'Bank Transfer',
    paymentStatus: 'Paid',
    description: 'November warehouse space rental for Okhla Industrial Area depot.',
    receipt: null,
    createdAt: '2026-11-28T10:00:00Z',
    updatedAt: '2026-11-29T09:00:00Z',
  },
]

export function readStoredExpenseCategories() {
  try {
    const raw = localStorage.getItem(EXPENSE_CATEGORIES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(
        EXPENSE_CATEGORIES_STORAGE_KEY,
        JSON.stringify(INITIAL_EXPENSE_CATEGORIES),
      )
      return [...INITIAL_EXPENSE_CATEGORIES]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...INITIAL_EXPENSE_CATEGORIES]
    }
    return parsed
  } catch {
    return [...INITIAL_EXPENSE_CATEGORIES]
  }
}

export function writeStoredExpenseCategories(categories) {
  try {
    localStorage.setItem(EXPENSE_CATEGORIES_STORAGE_KEY, JSON.stringify(categories))
  } catch {
    // ignore storage quota errors
  }
  return categories
}

export function readStoredExpenses() {
  try {
    const raw = localStorage.getItem(EXPENSES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(INITIAL_EXPENSES))
      return INITIAL_EXPENSES.map((e) => ({ ...e }))
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return INITIAL_EXPENSES.map((e) => ({ ...e }))
    }
    return parsed
  } catch {
    return INITIAL_EXPENSES.map((e) => ({ ...e }))
  }
}

export function writeStoredExpenses(expenses) {
  try {
    localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(expenses))
  } catch {
    // ignore storage quota errors
  }
  return expenses
}
