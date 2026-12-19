import { listProducts } from '../services/productService.js'

export const REFERENCE_TODAY = '2026-12-11'

export const DATE_RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom' },
]

export const CATEGORY_COLOR_MAP = {
  Electronics: '#0d9488',
  'Warehouse Gear': '#4f46e5',
  Packaging: '#0284c7',
  'Safety & PPE': '#f59e0b',
  Consumables: '#8b5cf6',
}

export const STOCK_STATUS_COLOR_MAP = {
  'In Stock': '#059669',
  'Low Stock': '#d97706',
  'Out of Stock': '#e11d48',
}

export const MOCK_SUPPLIERS = [
  { id: 'SUP-01', name: 'ZebraTech India Pvt Ltd', city: 'Mumbai', rating: 4.9 },
  { id: 'SUP-02', name: 'PackWell Industrial Solutions', city: 'Pune', rating: 4.7 },
  { id: 'SUP-03', name: 'LiftMax Material Handling', city: 'Delhi NCR', rating: 4.8 },
  { id: 'SUP-04', name: 'PrintCore Systems India', city: 'Bengaluru', rating: 4.6 },
  { id: 'SUP-05', name: 'SafeGuard PPE Manufacturing', city: 'Ahmedabad', rating: 4.8 },
  { id: 'SUP-06', name: 'MetroRack Fabrication Co.', city: 'Chennai', rating: 4.5 },
  { id: 'SUP-07', name: 'Apex Thermal Consumables', city: 'Hyderabad', rating: 4.7 },
  { id: 'SUP-08', name: 'Vanguard Logistics Hardware', city: 'Mumbai', rating: 4.9 },
]

export const MOCK_CUSTOMERS = [
  { id: 'CUS-101', name: 'Reliance Retail Supply', tier: 'Enterprise' },
  { id: 'CUS-102', name: 'BlueDart Fulfillment Partners', tier: 'Enterprise' },
  { id: 'CUS-103', name: 'MetroMart Distribution', tier: 'Mid-Market' },
  { id: 'CUS-104', name: 'QuickCart Logistics Pvt Ltd', tier: 'Enterprise' },
  { id: 'CUS-105', name: 'Apex Pharma Warehousing', tier: 'Enterprise' },
  { id: 'CUS-106', name: 'Kaveri Agro Exports', tier: 'Mid-Market' },
  { id: 'CUS-107', name: 'Zenith E-Commerce Hubs', tier: 'Enterprise' },
  { id: 'CUS-108', name: 'Deccan Cold Chain Ltd', tier: 'Mid-Market' },
  { id: 'CUS-109', name: 'SwiftPack B2B Traders', tier: 'SMB' },
  { id: 'CUS-110', name: 'Horizon Industrial Depot', tier: 'Mid-Market' },
  { id: 'CUS-111', name: 'UrbanCart Micro-Fulfillment', tier: 'Enterprise' },
  { id: 'CUS-112', name: 'Narmada Manufacturing Co.', tier: 'SMB' },
]

export const MOCK_PRODUCTS = [
  {
    id: 'PRD-101',
    sku: 'SKU-EL-1042',
    name: 'Industrial Barcode Scanner Pro',
    category: 'Electronics',
    warehouse: 'Central Hub - Mumbai',
    stockQty: 142,
    reorderPoint: 60,
    unitCost: 6800,
    sellingPrice: 8950,
    supplierId: 'SUP-01',
  },
  {
    id: 'PRD-102',
    sku: 'SKU-EL-1152',
    name: 'Rugged Warehouse Android Handheld',
    category: 'Electronics',
    warehouse: 'South Fulfillment - Bengaluru',
    stockQty: 54,
    reorderPoint: 20,
    unitCost: 26500,
    sellingPrice: 32900,
    supplierId: 'SUP-01',
  },
  {
    id: 'PRD-103',
    sku: 'SKU-EL-1108',
    name: 'Thermal Shipping Label Printer',
    category: 'Electronics',
    warehouse: 'South Fulfillment - Bengaluru',
    stockQty: 0,
    reorderPoint: 25,
    unitCost: 10200,
    sellingPrice: 13400,
    supplierId: 'SUP-04',
  },
  {
    id: 'PRD-104',
    sku: 'SKU-HW-3019',
    name: 'Hydraulic Pallet Jack 2.5T',
    category: 'Warehouse Gear',
    warehouse: 'North Depot - Delhi',
    stockQty: 9,
    reorderPoint: 12,
    unitCost: 21400,
    sellingPrice: 26800,
    supplierId: 'SUP-03',
  },
  {
    id: 'PRD-105',
    sku: 'SKU-HW-3088',
    name: 'Adjustable 5-Tier Steel Shelving Bay',
    category: 'Warehouse Gear',
    warehouse: 'South Fulfillment - Bengaluru',
    stockQty: 68,
    reorderPoint: 20,
    unitCost: 8200,
    sellingPrice: 10900,
    supplierId: 'SUP-06',
  },
  {
    id: 'PRD-106',
    sku: 'SKU-HW-3120',
    name: 'Heavy Duty Plastic Euro Crate 60L',
    category: 'Warehouse Gear',
    warehouse: 'West Coast Hub - Pune',
    stockQty: 420,
    reorderPoint: 120,
    unitCost: 740,
    sellingPrice: 990,
    supplierId: 'SUP-06',
  },
  {
    id: 'PRD-107',
    sku: 'SKU-PK-2081',
    name: 'Heavy-Duty Corrugated Box (24x18x12)',
    category: 'Packaging',
    warehouse: 'Central Hub - Mumbai',
    stockQty: 38,
    reorderPoint: 150,
    unitCost: 115,
    sellingPrice: 165,
    supplierId: 'SUP-02',
  },
  {
    id: 'PRD-108',
    sku: 'SKU-PK-2114',
    name: 'Stretch Wrap Film Roll (500mm)',
    category: 'Packaging',
    warehouse: 'North Depot - Delhi',
    stockQty: 44,
    reorderPoint: 80,
    unitCost: 540,
    sellingPrice: 740,
    supplierId: 'SUP-02',
  },
  {
    id: 'PRD-109',
    sku: 'SKU-PK-2190',
    name: 'Tamper-Evident Courier Polybags (500pc)',
    category: 'Packaging',
    warehouse: 'Central Hub - Mumbai',
    stockQty: 260,
    reorderPoint: 70,
    unitCost: 920,
    sellingPrice: 1280,
    supplierId: 'SUP-02',
  },
  {
    id: 'PRD-110',
    sku: 'SKU-SF-4055',
    name: 'Anti-Slip Steel Toe Safety Boots',
    category: 'Safety & PPE',
    warehouse: 'West Coast Hub - Pune',
    stockQty: 215,
    reorderPoint: 50,
    unitCost: 1750,
    sellingPrice: 2350,
    supplierId: 'SUP-05',
  },
  {
    id: 'PRD-111',
    sku: 'SKU-SF-4090',
    name: 'High-Visibility Reflective Safety Vest',
    category: 'Safety & PPE',
    warehouse: 'North Depot - Delhi',
    stockQty: 185,
    reorderPoint: 60,
    unitCost: 340,
    sellingPrice: 490,
    supplierId: 'SUP-05',
  },
  {
    id: 'PRD-112',
    sku: 'SKU-SF-4122',
    name: 'Cut-Resistant Warehouse Gloves (Pair)',
    category: 'Safety & PPE',
    warehouse: 'Central Hub - Mumbai',
    stockQty: 0,
    reorderPoint: 100,
    unitCost: 260,
    sellingPrice: 390,
    supplierId: 'SUP-05',
  },
  {
    id: 'PRD-113',
    sku: 'SKU-CM-5021',
    name: 'RFID Inventory Smart Tags (Pack of 100)',
    category: 'Consumables',
    warehouse: 'Central Hub - Mumbai',
    stockQty: 310,
    reorderPoint: 100,
    unitCost: 2900,
    sellingPrice: 3850,
    supplierId: 'SUP-01',
  },
  {
    id: 'PRD-114',
    sku: 'SKU-CM-5074',
    name: 'Thermal Direct Labels 4x6 (Roll of 1000)',
    category: 'Consumables',
    warehouse: 'West Coast Hub - Pune',
    stockQty: 18,
    reorderPoint: 75,
    unitCost: 440,
    sellingPrice: 620,
    supplierId: 'SUP-07',
  },
]

export const MOCK_PURCHASES = [
  {
    id: 'PO-2026-845',
    supplier: 'ZebraTech India Pvt Ltd',
    date: '2026-12-11',
    timeSlot: '10:30',
    amount: 342000,
    items: 45,
    status: 'Pending',
  },
  {
    id: 'PO-2026-844',
    supplier: 'PrintCore Systems India',
    date: '2026-12-11',
    timeSlot: '09:15',
    amount: 255000,
    items: 25,
    status: 'Pending',
  },
  {
    id: 'PO-2026-843',
    supplier: 'PackWell Industrial Solutions',
    date: '2026-12-10',
    timeSlot: '16:20',
    amount: 148500,
    items: 420,
    status: 'In Transit',
  },
  {
    id: 'PO-2026-842',
    supplier: 'LiftMax Material Handling',
    date: '2026-12-09',
    timeSlot: '14:00',
    amount: 256800,
    items: 12,
    status: 'Pending',
  },
  {
    id: 'PO-2026-841',
    supplier: 'SafeGuard PPE Manufacturing',
    date: '2026-12-08',
    timeSlot: '11:45',
    amount: 184000,
    items: 210,
    status: 'Received',
  },
  {
    id: 'PO-2026-840',
    supplier: 'MetroRack Fabrication Co.',
    date: '2026-12-06',
    timeSlot: '15:10',
    amount: 312000,
    items: 180,
    status: 'Received',
  },
  {
    id: 'PO-2026-839',
    supplier: 'Apex Thermal Consumables',
    date: '2026-12-05',
    timeSlot: '10:00',
    amount: 96800,
    items: 220,
    status: 'Received',
  },
  {
    id: 'PO-2026-838',
    supplier: 'Vanguard Logistics Hardware',
    date: '2026-12-02',
    timeSlot: '13:30',
    amount: 418000,
    items: 64,
    status: 'Received',
  },
  {
    id: 'PO-2026-837',
    supplier: 'ZebraTech India Pvt Ltd',
    date: '2026-11-26',
    timeSlot: '12:00',
    amount: 512000,
    items: 85,
    status: 'Received',
  },
  {
    id: 'PO-2026-836',
    supplier: 'PackWell Industrial Solutions',
    date: '2026-11-19',
    timeSlot: '11:15',
    amount: 224000,
    items: 650,
    status: 'Received',
  },
  {
    id: 'PO-2026-835',
    supplier: 'MetroRack Fabrication Co.',
    date: '2026-11-14',
    timeSlot: '14:40',
    amount: 365000,
    items: 110,
    status: 'Received',
  },
]

export const MOCK_SALES = [
  {
    id: 'SO-2026-9921',
    customer: 'Reliance Retail Supply',
    date: '2026-12-11',
    timeSlot: '11:20',
    sku: 'SKU-EL-1042',
    units: 24,
    amount: 214800,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9920',
    customer: 'QuickCart Logistics Pvt Ltd',
    date: '2026-12-11',
    timeSlot: '09:40',
    sku: 'SKU-EL-1152',
    units: 10,
    amount: 329000,
    status: 'Processing',
  },
  {
    id: 'SO-2026-9919',
    customer: 'BlueDart Fulfillment Partners',
    date: '2026-12-10',
    timeSlot: '17:05',
    sku: 'SKU-CM-5021',
    units: 65,
    amount: 250250,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9918',
    customer: 'MetroMart Distribution',
    date: '2026-12-09',
    timeSlot: '15:30',
    sku: 'SKU-HW-3088',
    units: 22,
    amount: 239800,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9917',
    customer: 'Zenith E-Commerce Hubs',
    date: '2026-12-08',
    timeSlot: '14:10',
    sku: 'SKU-PK-2190',
    units: 140,
    amount: 179200,
    status: 'Dispatched',
  },
  {
    id: 'SO-2026-9916',
    customer: 'Apex Pharma Warehousing',
    date: '2026-12-07',
    timeSlot: '12:50',
    sku: 'SKU-SF-4055',
    units: 75,
    amount: 176250,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9915',
    customer: 'UrbanCart Micro-Fulfillment',
    date: '2026-12-06',
    timeSlot: '16:00',
    sku: 'SKU-HW-3120',
    units: 160,
    amount: 158400,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9914',
    customer: 'Horizon Industrial Depot',
    date: '2026-12-05',
    timeSlot: '11:30',
    sku: 'SKU-HW-3019',
    units: 8,
    amount: 214400,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9913',
    customer: 'Deccan Cold Chain Ltd',
    date: '2026-12-03',
    timeSlot: '10:20',
    sku: 'SKU-EL-1042',
    units: 32,
    amount: 286400,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9912',
    customer: 'Kaveri Agro Exports',
    date: '2026-11-28',
    timeSlot: '15:45',
    sku: 'SKU-CM-5021',
    units: 90,
    amount: 346500,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9911',
    customer: 'SwiftPack B2B Traders',
    date: '2026-11-21',
    timeSlot: '13:15',
    sku: 'SKU-HW-3088',
    units: 28,
    amount: 305200,
    status: 'Completed',
  },
  {
    id: 'SO-2026-9910',
    customer: 'Narmada Manufacturing Co.',
    date: '2026-11-15',
    timeSlot: '11:00',
    sku: 'SKU-EL-1152',
    units: 12,
    amount: 394800,
    status: 'Completed',
  },
]

export const MOCK_ACTIVITIES = [
  {
    id: 'ACT-01',
    type: 'sale',
    title: 'Sales order completed',
    detail: 'SO-2026-9921 fulfilled 24 units of SKU-EL-1042 for Reliance Retail Supply.',
    actor: 'Rohan Verma',
    time: '18 mins ago',
  },
  {
    id: 'ACT-02',
    type: 'stock',
    title: 'Stock level adjusted',
    detail: 'Cycle count reconciled -4 damaged units on SKU-PK-2081 in Mumbai Hub.',
    actor: 'Priya Nair',
    time: '45 mins ago',
  },
  {
    id: 'ACT-03',
    type: 'purchase',
    title: 'Purchase shipment received',
    detail: 'PO-2026-841 (210 safety gear units) checked into West Coast Hub - Pune.',
    actor: 'Karan Kulkarni',
    time: '2 hrs ago',
  },
  {
    id: 'ACT-04',
    type: 'product',
    title: 'Product threshold updated',
    detail: 'Minimum reorder point raised to 75 rolls for SKU-CM-5074.',
    actor: 'Aarav Mehta',
    time: '4 hrs ago',
  },
  {
    id: 'ACT-05',
    type: 'supplier',
    title: 'Supplier profile verified',
    detail: 'Vanguard Logistics Hardware SLA documentation approved for Q4.',
    actor: 'Aarav Mehta',
    time: 'Yesterday',
  },
]

export function getProductStockStatus(product) {
  if (product.stockQty <= 0) return 'Out of Stock'
  if (product.stockQty <= product.reorderPoint) return 'Low Stock'
  return 'In Stock'
}

export function formatCurrencyINR(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function addDays(isoDate, delta) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + delta)
  return date.toISOString().slice(0, 10)
}

function formatShortDate(isoDate) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    timeZone: 'UTC',
  })
}

export function resolveDateBounds(dateRange, customStart, customEnd) {
  if (dateRange === 'today') {
    return { start: REFERENCE_TODAY, end: REFERENCE_TODAY, label: 'Today (11 Dec 2026)' }
  }
  if (dateRange === '7d') {
    return {
      start: addDays(REFERENCE_TODAY, -6),
      end: REFERENCE_TODAY,
      label: 'Last 7 Days',
    }
  }
  if (dateRange === '30d') {
    return {
      start: addDays(REFERENCE_TODAY, -29),
      end: REFERENCE_TODAY,
      label: 'Last 30 Days',
    }
  }
  if (dateRange === 'month') {
    return {
      start: '2026-12-01',
      end: REFERENCE_TODAY,
      label: 'December 2026 (MTD)',
    }
  }
  const safeStart = customStart || addDays(REFERENCE_TODAY, -13)
  const safeEnd = customEnd || REFERENCE_TODAY
  const [start, end] = safeStart <= safeEnd ? [safeStart, safeEnd] : [safeEnd, safeStart]
  return {
    start,
    end,
    label: `${formatShortDate(start)} – ${formatShortDate(end)}`,
  }
}

function buildTimeSeries(dateRange, start, end, filteredSales, filteredPurchases) {
  if (dateRange === 'today') {
    const slots = ['09:00', '10:00', '11:00', '12:00', '15:00']
    return slots.map((slot) => {
      const hourPrefix = slot.slice(0, 2)
      const sales = filteredSales
        .filter((s) => s.timeSlot.startsWith(hourPrefix))
        .reduce((sum, s) => sum + s.amount, 0)
      const purchases = filteredPurchases
        .filter((p) => p.timeSlot.startsWith(hourPrefix))
        .reduce((sum, p) => sum + p.amount, 0)
      return { label: slot, sales, purchases }
    })
  }

  if (dateRange === '30d') {
    const buckets = [
      { label: 'Nov 12–18', from: '2026-11-12', to: '2026-11-18' },
      { label: 'Nov 19–25', from: '2026-11-19', to: '2026-11-25' },
      { label: 'Nov 26–Dec 02', from: '2026-11-26', to: '2026-12-02' },
      { label: 'Dec 03–07', from: '2026-12-03', to: '2026-12-07' },
      { label: 'Dec 08–11', from: '2026-12-08', to: '2026-12-11' },
    ]
    return buckets.map((b) => ({
      label: b.label,
      sales: filteredSales
        .filter((s) => s.date >= b.from && s.date <= b.to)
        .reduce((sum, s) => sum + s.amount, 0),
      purchases: filteredPurchases
        .filter((p) => p.date >= b.from && p.date <= b.to)
        .reduce((sum, p) => sum + p.amount, 0),
    }))
  }

  // Daily buckets for 7d, month, and custom (capped cleanly to avoid cramped axes)
  const dates = []
  let cursor = start
  while (cursor <= end && dates.length < 31) {
    dates.push(cursor)
    cursor = addDays(cursor, 1)
  }

  return dates.map((d) => ({
    label: formatShortDate(d),
    sales: filteredSales
      .filter((s) => s.date === d)
      .reduce((sum, s) => sum + s.amount, 0),
    purchases: filteredPurchases
      .filter((p) => p.date === d)
      .reduce((sum, p) => sum + p.amount, 0),
  }))
}

const RANGE_TREND_META = {
  today: { salesDelta: '+6.2%', purchaseDelta: '+3.1%', comparison: 'vs. yesterday' },
  '7d': { salesDelta: '+12.4%', purchaseDelta: '+5.8%', comparison: 'vs. prior 7 days' },
  '30d': { salesDelta: '+18.7%', purchaseDelta: '+9.2%', comparison: 'vs. prior 30 days' },
  month: { salesDelta: '+14.3%', purchaseDelta: '+6.5%', comparison: 'vs. last month' },
  custom: { salesDelta: '+10.1%', purchaseDelta: '+4.4%', comparison: 'selected period' },
}

export function getDashboardSnapshot({ dateRange = '7d', customStart, customEnd } = {}) {
  const bounds = resolveDateBounds(dateRange, customStart, customEnd)
  const trendMeta = RANGE_TREND_META[dateRange] || RANGE_TREND_META['7d']

  const liveProducts = listProducts().map((p) => ({
    ...p,
    stockQty: p.currentStock ?? p.stockQty ?? 0,
    reorderPoint: p.reorderLevel ?? p.reorderPoint ?? 0,
    unitCost: p.purchasePrice ?? p.unitCost ?? 0,
  }))

  const filteredSales = MOCK_SALES.filter(
    (s) => s.date >= bounds.start && s.date <= bounds.end,
  )
  const filteredPurchases = MOCK_PURCHASES.filter(
    (p) => p.date >= bounds.start && p.date <= bounds.end,
  )

  const totalProducts = liveProducts.length
  const totalStockQty = liveProducts.reduce((sum, p) => sum + p.stockQty, 0)
  const totalInventoryValue = liveProducts.reduce(
    (sum, p) => sum + p.stockQty * p.unitCost,
    0,
  )
  const totalSuppliers = MOCK_SUPPLIERS.length
  const totalCustomers = MOCK_CUSTOMERS.length

  const outOfStockProducts = liveProducts.filter((p) => p.stockQty <= 0)
  const lowStockProducts = liveProducts.filter(
    (p) => p.stockQty > 0 && p.stockQty <= p.reorderPoint,
  )
  const alertProducts = [...outOfStockProducts, ...lowStockProducts].map((p) => ({
    ...p,
    status: getProductStockStatus(p),
    severity: p.stockQty <= 0 ? 'Critical' : p.stockQty <= p.reorderPoint * 0.4 ? 'High' : 'Warning',
  }))

  const pendingPurchaseOrders = MOCK_PURCHASES.filter((po) => po.status === 'Pending')
  const totalSalesRevenue = filteredSales.reduce((sum, s) => sum + s.amount, 0)
  const totalPurchaseAmount = filteredPurchases.reduce((sum, p) => sum + p.amount, 0)

  // Inventory by Category
  const categoryTotals = new Map()
  liveProducts.forEach((p) => {
    const existing = categoryTotals.get(p.category) || {
      name: p.category,
      value: 0,
      units: 0,
      skus: 0,
    }
    existing.value += p.stockQty * p.unitCost
    existing.units += p.stockQty
    existing.skus += 1
    categoryTotals.set(p.category, existing)
  })
  const inventoryByCategory = Array.from(categoryTotals.values())
    .map((cat) => ({
      ...cat,
      share: totalInventoryValue > 0 ? Math.round((cat.value / totalInventoryValue) * 100) : 0,
      color: CATEGORY_COLOR_MAP[cat.name] || '#475569',
    }))
    .sort((a, b) => b.value - a.value)

  // Stock Status breakdown
  const inStockCount = liveProducts.filter((p) => getProductStockStatus(p) === 'In Stock').length
  const safeDenominator = Math.max(1, totalProducts)
  const stockStatus = [
    {
      name: 'In Stock',
      count: inStockCount,
      percentage: Math.round((inStockCount / safeDenominator) * 100),
      color: STOCK_STATUS_COLOR_MAP['In Stock'],
    },
    {
      name: 'Low Stock',
      count: lowStockProducts.length,
      percentage: Math.round((lowStockProducts.length / safeDenominator) * 100),
      color: STOCK_STATUS_COLOR_MAP['Low Stock'],
    },
    {
      name: 'Out of Stock',
      count: outOfStockProducts.length,
      percentage: Math.round((outOfStockProducts.length / safeDenominator) * 100),
      color: STOCK_STATUS_COLOR_MAP['Out of Stock'],
    },
  ]

  // Top Selling Products derived from filteredSales
  const productMap = new Map(liveProducts.map((p) => [p.sku, p]))
  const salesBySku = new Map()
  filteredSales.forEach((sale) => {
    const product = productMap.get(sale.sku)
    if (!product) return
    const current = salesBySku.get(sale.sku) || {
      sku: product.sku,
      name: product.name,
      category: product.category,
      unitsSold: 0,
      revenue: 0,
    }
    current.unitsSold += sale.units
    current.revenue += sale.amount
    salesBySku.set(sale.sku, current)
  })
  const topSellingProducts = Array.from(salesBySku.values())
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 5)

  const timeSeries = buildTimeSeries(
    dateRange,
    bounds.start,
    bounds.end,
    filteredSales,
    filteredPurchases,
  )

  return {
    bounds,
    trendMeta,
    kpis: {
      totalProducts,
      totalStockQty,
      totalInventoryValue,
      totalSuppliers,
      totalCustomers,
      lowStockCount: lowStockProducts.length,
      outOfStockCount: outOfStockProducts.length,
      pendingPurchaseOrders: pendingPurchaseOrders.length,
      pendingPurchaseValue: pendingPurchaseOrders.reduce((sum, p) => sum + p.amount, 0),
      totalSalesRevenue,
      totalPurchaseAmount,
      salesCount: filteredSales.length,
    },
    timeSeries,
    inventoryByCategory,
    stockStatus,
    alertProducts,
    recentPurchases: filteredPurchases.slice(0, 5),
    recentSales: filteredSales.slice(0, 5),
    topSellingProducts,
    recentActivities: MOCK_ACTIVITIES,
  }
}
