import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'

function CurrencyTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-xl shadow-slate-900/10 backdrop-blur-xs text-xs">
      <p className="font-semibold text-slate-950 mb-1.5">{label}</p>
      <div className="space-y-1">
        {payload.map((entry) => (
          <div key={entry.dataKey} className="flex items-center justify-between gap-4">
            <span className="flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color }}
              />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-slate-950">
              {formatCurrencyINR(entry.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

function DonutTooltip({ active, payload, unitLabel }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-xl backdrop-blur-xs text-xs">
      <p className="font-semibold text-slate-950">{item.name}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">
        {unitLabel === 'currency'
          ? `${formatCurrencyINR(item.value)} (${item.share}%)`
          : `${item.count} SKUs (${item.percentage}%)`}
      </p>
    </div>
  )
}

function ChartSkeleton() {
  return (
    <div className="h-64 w-full flex flex-col justify-end gap-3 pt-4">
      <div className="flex items-end gap-2 h-44">
        <Skeleton className="flex-1 h-24" />
        <Skeleton className="flex-1 h-36" />
        <Skeleton className="flex-1 h-28" />
        <Skeleton className="flex-1 h-40" />
        <Skeleton className="flex-1 h-32" />
      </div>
      <Skeleton className="h-3 w-full" />
    </div>
  )
}

function formatAxisINR(val) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`
  return `₹${val}`
}

const CHART_CARD_CLASS =
  'animate-sf-card relative overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-lg hover:shadow-slate-900/6'

export function SalesOverviewCard({ data, totalRevenue, rangeLabel, loading }) {
  return (
    <Card className={CHART_CARD_CLASS}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-400" />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base">Sales Overview</CardTitle>
          <CardDescription>Sales revenue • {rangeLabel}</CardDescription>
        </div>
        <Badge tone="brand">{formatCurrencyINR(totalRevenue)}</Badge>
      </CardHeader>
      <CardContent className="pt-2">
        {loading ? (
          <ChartSkeleton />
        ) : (
          <div className="h-52 sm:h-56 xl:h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                key={`sales-${rangeLabel}`}
                data={data}
                margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="sfSalesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.34} />
                    <stop offset="65%" stopColor="#10b981" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="sfSalesStroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#0d9488" />
                    <stop offset="100%" stopColor="#10b981" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisINR}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CurrencyTooltip />} />
                <Area
                  type="monotone"
                  dataKey="sales"
                  name="Sales Revenue"
                  stroke="url(#sfSalesStroke)"
                  strokeWidth={2.6}
                  fill="url(#sfSalesGrad)"
                  activeDot={{
                    r: 5,
                    fill: '#0d9488',
                    stroke: '#ffffff',
                    strokeWidth: 2,
                  }}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function PurchaseOverviewCard({ data, totalPurchases, rangeLabel, loading }) {
  return (
    <Card className={CHART_CARD_CLASS}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-indigo-600 via-violet-500 to-indigo-400" />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base">Purchase Overview</CardTitle>
          <CardDescription>Procurement spend • {rangeLabel}</CardDescription>
        </div>
        <span className="inline-flex items-center rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold tabular-nums text-indigo-700">
          {formatCurrencyINR(totalPurchases)}
        </span>
      </CardHeader>
      <CardContent className="pt-2">
        {loading ? (
          <ChartSkeleton />
        ) : (
          <div className="h-52 sm:h-56 xl:h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                key={`purchase-${rangeLabel}`}
                data={data}
                margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="sfPurchaseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="100%" stopColor="#818cf8" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisINR}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(79, 70, 229, 0.06)' }}
                  content={<CurrencyTooltip />}
                />
                <Bar
                  dataKey="purchases"
                  name="Purchase Spend"
                  fill="url(#sfPurchaseGrad)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={32}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function SalesVsPurchasesCard({ data, rangeLabel, loading }) {
  const totalSales = data.reduce((sum, point) => sum + point.sales, 0)
  const totalPurchases = data.reduce((sum, point) => sum + point.purchases, 0)
  const netSpread = totalSales - totalPurchases

  return (
    <Card className={CHART_CARD_CLASS}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-teal-500 via-sky-500 to-indigo-600" />
      <CardHeader className="flex flex-wrap items-center justify-between gap-3 pb-3">
        <div>
          <CardTitle className="text-base">Sales vs Purchases</CardTitle>
          <CardDescription>
            Comparative revenue &amp; procurement flow ({rangeLabel})
          </CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={netSpread >= 0 ? 'success' : 'warning'} dot>
            Net Spread: {netSpread >= 0 ? '+' : ''}
            {formatCurrencyINR(netSpread)}
          </Badge>
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-teal-600" />
              Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" />
              Purchases
            </span>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        {loading ? (
          <ChartSkeleton />
        ) : (
          <div className="h-56 sm:h-60 xl:h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                key={`compare-${rangeLabel}`}
                data={data}
                margin={{ top: 10, right: 10, left: -12, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="sfCompSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0d9488" />
                    <stop offset="100%" stopColor="#2dd4bf" />
                  </linearGradient>
                  <linearGradient id="sfCompPurchase" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4f46e5" />
                    <stop offset="100%" stopColor="#818cf8" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={formatAxisINR}
                  tick={{ fill: '#64748b', fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(15, 23, 42, 0.04)' }}
                  content={<CurrencyTooltip />}
                />
                <Bar
                  dataKey="sales"
                  name="Sales Revenue"
                  fill="url(#sfCompSales)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={22}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
                <Bar
                  dataKey="purchases"
                  name="Purchase Spend"
                  fill="url(#sfCompPurchase)"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={22}
                  animationDuration={800}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function InventoryCategoryCard({ categories, totalValue, loading }) {
  return (
    <Card className={`flex flex-col ${CHART_CARD_CLASS}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-sky-500 via-indigo-500 to-violet-500" />
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Inventory by Category</CardTitle>
        <CardDescription>Stock valuation across product lines</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between pt-2">
        {loading ? (
          <ChartSkeleton />
        ) : (
          <>
            <div className="relative h-44 sm:h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categories}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={4}
                    strokeWidth={0}
                    animationBegin={80}
                    animationDuration={850}
                    animationEasing="ease-out"
                  >
                    {categories.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip unitLabel="currency" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium text-slate-400">Valuation</span>
                <span className="text-sm font-semibold tabular-nums text-slate-950">
                  {formatCurrencyINR(totalValue)}
                </span>
              </div>
            </div>

            <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3">
              {categories.map((cat) => (
                <li
                  key={cat.name}
                  className="flex items-center justify-between rounded-lg px-2 py-1 text-xs transition-colors hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: cat.color }}
                    />
                    {cat.name}
                  </span>
                  <span className="font-medium tabular-nums text-slate-900">
                    {cat.share}%{' '}
                    <span className="text-slate-400 font-normal">
                      ({formatCurrencyINR(cat.value)})
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  )
}

export function StockStatusCard({ stockStatus, totalProducts, loading }) {
  return (
    <Card className={`flex flex-col ${CHART_CARD_CLASS}`}>
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-500" />
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Stock Status</CardTitle>
        <CardDescription>Health breakdown across {totalProducts} SKUs</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col justify-between pt-2">
        {loading ? (
          <ChartSkeleton />
        ) : (
          <>
            <div className="relative h-44 sm:h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockStatus}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={82}
                    paddingAngle={4}
                    strokeWidth={0}
                    animationBegin={120}
                    animationDuration={850}
                    animationEasing="ease-out"
                  >
                    {stockStatus.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<DonutTooltip unitLabel="count" />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-medium text-slate-400">Total SKUs</span>
                <span className="text-lg font-semibold tabular-nums text-slate-950">
                  {totalProducts}
                </span>
              </div>
            </div>

            <div className="mt-3 space-y-3 border-t border-slate-100 pt-3">
              {stockStatus.map((item) => (
                <div key={item.name} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      {item.name}
                    </span>
                    <span className="tabular-nums font-semibold text-slate-900">
                      {item.count} SKUs ({item.percentage}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-out"
                      style={{
                        width: `${item.percentage}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )
}
