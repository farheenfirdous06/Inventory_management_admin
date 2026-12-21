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
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'

function formatAxisINR(val) {
  if (val >= 100000) return `₹${(val / 100000).toFixed(1)}L`
  if (val >= 1000) return `₹${Math.round(val / 1000)}k`
  return `₹${val}`
}

function TrendTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 shadow-xl text-xs">
      <p className="font-semibold text-slate-950">{label}</p>
      <p className="mt-1 text-slate-600 tabular-nums">
        Spend: <strong className="text-slate-950">{formatCurrencyINR(row.amount)}</strong>
      </p>
      <p className="text-slate-500 tabular-nums">{row.count ?? row.orderCount} purchase order(s)</p>
    </div>
  )
}

function StatusTooltip({ active, payload }) {
  if (!active || !payload?.length) return null
  const item = payload[0].payload
  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3 py-2 shadow-xl text-xs">
      <p className="font-semibold text-slate-950">{item.name}</p>
      <p className="mt-0.5 text-slate-600 tabular-nums">{item.count} PO(s)</p>
    </div>
  )
}

export function PurchaseTrendChartCard({
  data = [],
  totalAmount = 0,
  title = 'Purchase Spend Trend',
  description = 'Monthly procurement commitment across active POs',
}) {
  return (
    <Card className="animate-sf-card relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-teal-500 via-emerald-500 to-teal-400" />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div>
          <CardTitle className="text-base">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </div>
        <Badge tone="brand">{formatCurrencyINR(totalAmount)}</Badge>
      </CardHeader>
      <CardContent className="pt-2">
        {data.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-xs text-slate-400">
            No purchase transactions in the selected date range.
          </div>
        ) : (
          <div className="h-52 sm:h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="sfPurchaseGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0d9488" stopOpacity={0.32} />
                    <stop offset="95%" stopColor="#0d9488" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatAxisINR} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip content={<TrendTooltip />} />
                <Area
                  type="monotone"
                  dataKey="amount"
                  stroke="#0d9488"
                  strokeWidth={2.5}
                  fill="url(#sfPurchaseGrad)"
                  dot={{ r: 3.5, fill: '#0d9488', strokeWidth: 2, stroke: '#fff' }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function PurchaseStatusChartCard({ data = [], totalOrders = 0 }) {
  return (
    <Card className="animate-sf-card relative overflow-hidden">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-indigo-500 via-sky-500 to-teal-500" />
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2">
        <div>
          <CardTitle className="text-base">PO Status Breakdown</CardTitle>
          <CardDescription>Lifecycle distribution across orders</CardDescription>
        </div>
        <Badge tone="info">{totalOrders} Orders</Badge>
      </CardHeader>
      <CardContent className="pt-2">
        {data.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-xs text-slate-400">
            No orders available for this period.
          </div>
        ) : (
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="h-44 sm:h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {data.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<StatusTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2">
              {data.map((item) => (
                <div key={item.name} className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-mono font-semibold text-slate-900">{item.count}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

export function SupplierSpendChartCard({ data = [] }) {
  const chartData = data.slice(0, 6).map((item) => ({
    name: item.supplierName.split(' ').slice(0, 2).join(' '),
    spend: item.totalSpend ?? item.totalAmount ?? 0,
    paid: item.paidAmount ?? 0,
  }))

  return (
    <Card className="animate-sf-card">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Top Supplier Spend</CardTitle>
        <CardDescription>Total procurement vs paid settlement by vendor</CardDescription>
      </CardHeader>
      <CardContent className="pt-2">
        {chartData.length === 0 ? (
          <div className="flex h-60 items-center justify-center text-xs text-slate-400">
            No supplier spend recorded in this range.
          </div>
        ) : (
          <div className="h-52 sm:h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={formatAxisINR} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => formatCurrencyINR(value)}
                  contentStyle={{
                    borderRadius: '12px',
                    borderColor: '#e2e8f0',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="spend" name="Total Spend" fill="#0f172a" radius={[6, 6, 0, 0]} />
                <Bar dataKey="paid" name="Paid" fill="#0d9488" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
