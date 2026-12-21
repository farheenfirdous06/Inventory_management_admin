import { useId } from 'react'
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Boxes,
  ClipboardList,
  IndianRupee,
  Package,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react'
import { Skeleton } from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useCountUp } from '@/hooks/useCountUp'

const ACCENT_STYLES = {
  indigo: {
    card: 'bg-gradient-to-br from-indigo-50/65 via-white to-white border-indigo-200/70 hover:border-indigo-300',
    icon: 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25',
    stroke: '#4f46e5',
    bar: 'from-indigo-600 to-violet-500',
  },
  teal: {
    card: 'bg-gradient-to-br from-teal-50/70 via-white to-white border-teal-200/70 hover:border-teal-300',
    icon: 'bg-teal-600 text-white shadow-sm shadow-teal-600/25',
    stroke: '#0d9488',
    bar: 'from-teal-600 to-emerald-500',
  },
  emerald: {
    card: 'bg-gradient-to-br from-emerald-50/75 via-white to-white border-emerald-200/70 hover:border-emerald-300',
    icon: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25',
    stroke: '#059669',
    bar: 'from-emerald-600 to-teal-500',
  },
  sky: {
    card: 'bg-gradient-to-br from-sky-50/75 via-white to-white border-sky-200/70 hover:border-sky-300',
    icon: 'bg-sky-600 text-white shadow-sm shadow-sky-600/25',
    stroke: '#0284c7',
    bar: 'from-sky-600 to-blue-500',
  },
  violet: {
    card: 'bg-gradient-to-br from-violet-50/70 via-white to-white border-violet-200/70 hover:border-violet-300',
    icon: 'bg-violet-600 text-white shadow-sm shadow-violet-600/25',
    stroke: '#7c3aed',
    bar: 'from-violet-600 to-purple-500',
  },
  amber: {
    card: 'bg-gradient-to-br from-amber-50/80 via-white to-white border-amber-200/80 hover:border-amber-300',
    icon: 'bg-amber-500 text-white shadow-sm shadow-amber-500/25',
    stroke: '#d97706',
    bar: 'from-amber-500 to-orange-500',
  },
  rose: {
    card: 'bg-gradient-to-br from-rose-50/80 via-white to-white border-rose-200/80 hover:border-rose-300',
    icon: 'bg-rose-600 text-white shadow-sm shadow-rose-600/25',
    stroke: '#e11d48',
    bar: 'from-rose-600 to-pink-500',
  },
}

function MiniSparkline({ points = [], color = '#0d9488' }) {
  const gradId = useId()
  if (!points.length) return null
  const width = 72
  const height = 24
  const min = Math.min(...points)
  const max = Math.max(...points)
  const range = max - min || 1

  const coords = points.map((val, idx) => {
    const x = (idx / (points.length - 1)) * width
    const y = height - ((val - min) / range) * (height - 8) - 4
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })

  const pathD = `M ${coords.join(' L ')}`
  const areaD = `${pathD} L ${width},${height} L 0,${height} Z`
  const lastCoord = coords[coords.length - 1].split(',')

  return (
    <svg
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible shrink-0 transition-transform duration-200 group-hover:scale-105"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradId})`} />
      <path
        d={pathD}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={lastCoord[0]}
        cy={lastCoord[1]}
        r="3"
        fill="#ffffff"
        stroke={color}
        strokeWidth="1.8"
      />
    </svg>
  )
}

function KpiCardItem({
  index,
  label,
  rawValue,
  isCurrency = false,
  change,
  positive = true,
  comparison,
  icon: Icon,
  accent = 'teal',
  sparkline = [],
  onClick,
  loading = false,
}) {
  const animatedNumber = useCountUp(rawValue, 600)
  const theme = ACCENT_STYLES[accent] || ACCENT_STYLES.teal

  if (loading) {
    return (
      <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-3.5 w-24" />
          <Skeleton className="h-9 w-9 rounded-[10px]" />
        </div>
        <Skeleton className="h-7 w-28" />
        <Skeleton className="h-4 w-32" />
      </div>
    )
  }

  const formattedValue = isCurrency
    ? formatCurrencyINR(animatedNumber)
    : animatedNumber.toLocaleString('en-IN')

  return (
    <button
      type="button"
      onClick={onClick}
      style={{ animationDelay: `${index * 55}ms` }}
      className={`animate-sf-card group relative w-full overflow-hidden rounded-xl border p-3.5 text-left shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-900/8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer ${theme.card}`}
    >
      {/* Colored top accent strip */}
      <div
        className={`absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r opacity-85 transition-opacity duration-200 group-hover:opacity-100 ${theme.bar}`}
      />

      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-600 truncate">{label}</p>
          <p className="mt-1 text-[clamp(1.1rem,1.25vw,1.35rem)] font-semibold tabular-nums tracking-[-0.025em] text-slate-950">
            {formattedValue}
          </p>
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-transform duration-200 group-hover:scale-105 ${theme.icon}`}
        >
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-2 flex items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-semibold shrink-0 ${
            positive
              ? 'bg-emerald-100/80 text-emerald-800'
              : 'bg-rose-100/80 text-rose-800'
          }`}
        >
          {positive ? (
            <ArrowUpRight className="h-3 w-3" />
          ) : (
            <ArrowDownRight className="h-3 w-3" />
          )}
          {change}
        </span>

        <MiniSparkline points={sparkline} color={theme.stroke} />
      </div>

      <div className="mt-2 flex items-center justify-between border-t border-slate-200/60 pt-1.5 text-[11px]">
        <span className="truncate text-slate-500">{comparison}</span>
        <span className="font-semibold text-slate-800 opacity-0 transition-all duration-150 group-hover:opacity-100 group-hover:translate-x-0.5">
          Inspect →
        </span>
      </div>
    </button>
  )
}

export function DashboardKpiGrid({ kpis, trendMeta, loading, onSelectKpi }) {
  const cards = [
    {
      id: 'products',
      label: 'Total Products',
      rawValue: kpis.totalProducts,
      change: '+2 SKUs',
      positive: true,
      comparison: 'Active catalog items',
      icon: Package,
      accent: 'indigo',
      sparkline: [10, 11, 11, 12, 13, kpis.totalProducts],
    },
    {
      id: 'stock-qty',
      label: 'Total Stock Quantity',
      rawValue: kpis.totalStockQty,
      change: '+4.6%',
      positive: true,
      comparison: 'Total units on hand',
      icon: Boxes,
      accent: 'teal',
      sparkline: [1480, 1540, 1610, 1590, 1695, kpis.totalStockQty],
    },
    {
      id: 'inventory-value',
      label: 'Total Inventory Value',
      rawValue: kpis.totalInventoryValue,
      isCurrency: true,
      change: '+7.8%',
      positive: true,
      comparison: 'Valued at unit cost',
      icon: IndianRupee,
      accent: 'emerald',
      sparkline: [410, 425, 438, 449, 462, 480],
    },
    {
      id: 'suppliers',
      label: 'Total Suppliers',
      rawValue: kpis.totalSuppliers,
      change: '+1 verified',
      positive: true,
      comparison: 'Approved vendor partners',
      icon: Truck,
      accent: 'sky',
      sparkline: [5, 6, 6, 7, 7, kpis.totalSuppliers],
    },
    {
      id: 'customers',
      label: 'Total Customers',
      rawValue: kpis.totalCustomers,
      change: '+9.1%',
      positive: true,
      comparison: 'Active B2B buyers',
      icon: Users,
      accent: 'violet',
      sparkline: [8, 9, 9, 10, 11, kpis.totalCustomers],
    },
    {
      id: 'low-stock',
      label: 'Low Stock Products',
      rawValue: kpis.lowStockCount,
      change: `${kpis.outOfStockCount} out of stock`,
      positive: kpis.lowStockCount === 0 && kpis.outOfStockCount === 0,
      comparison: 'Below reorder threshold',
      icon: AlertTriangle,
      accent: 'rose',
      sparkline: [2, 3, 2, 4, 3, kpis.lowStockCount],
    },
    {
      id: 'pending-po',
      label: 'Pending Purchase Orders',
      rawValue: kpis.pendingPurchaseOrders,
      change: formatCurrencyINR(kpis.pendingPurchaseValue),
      positive: true,
      comparison: 'Awaiting fulfillment',
      icon: ClipboardList,
      accent: 'amber',
      sparkline: [5, 4, 4, 3, 4, kpis.pendingPurchaseOrders],
    },
    {
      id: 'sales-revenue',
      label: 'Total Sales Revenue',
      rawValue: kpis.totalSalesRevenue,
      isCurrency: true,
      change: trendMeta.salesDelta,
      positive: true,
      comparison: trendMeta.comparison,
      icon: TrendingUp,
      accent: 'emerald',
      sparkline: [120, 145, 138, 172, 196, Math.max(100, Math.round(kpis.totalSalesRevenue / 10000))],
    },
  ]

  return (
    <section
      aria-label="Key inventory KPIs"
      className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((card, index) => (
        <KpiCardItem
          key={card.id}
          index={index}
          {...card}
          loading={loading}
          onClick={() => onSelectKpi?.(card.id)}
        />
      ))}
    </section>
  )
}
