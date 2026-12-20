import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  Clock,
  Download,
  IndianRupee,
  Package,
  Plus,
  RotateCcw,
  Search,
  ShoppingBag,
  TrendingUp,
  Truck,
  Users,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  SalesPaymentOverviewCard,
  SalesRevenueTrendCard,
} from '@/components/sales/SalesCharts'
import { RecordSalesPaymentModal } from '@/components/sales/SalesModals'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
import { SalesTable } from '@/components/sales/SalesTable'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { SO_PAYMENT_STATUSES, SO_STATUSES } from '@/data/mockSales'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import { listCustomers } from '@/services/customerService'
import {
  exportSalesOrdersToCsv,
  filterSalesByDateBounds,
  generateInvoiceForOrder,
  getSalesDashboardStats,
  listSalesOrders,
  recordSalesPayment,
  transitionSalesOrderStatus,
} from '@/services/salesService'
import { getSoStatusTone } from '@/utils/salesValidation'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
]

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Order Date: Newest First' },
  { value: 'date-asc', label: 'Order Date: Oldest First' },
  { value: 'amount-desc', label: 'Grand Total: High → Low' },
  { value: 'amount-asc', label: 'Grand Total: Low → High' },
  { value: 'so-asc', label: 'Order #: A → Z' },
]

export function SalesListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const canManage = usePermission(
    [PERMISSIONS.ORDERS_CREATE, PERMISSIONS.MOVEMENTS_DISPATCH],
    'any',
  )

  const [orders, setOrders] = useState(() => listSalesOrders())
  const customers = useMemo(() => listCustomers(), [])

  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('2026-11-01')
  const [customEnd, setCustomEnd] = useState('2026-12-31')

  const [searchQuery, setSearchQuery] = useState('')
  const [customerFilter, setCustomerFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [isLoading] = useState(false)

  const [paymentTarget, setPaymentTarget] = useState(null)
  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorBanner, setErrorBanner] = useState('')

  const stats = useMemo(
    () => getSalesDashboardStats({ dateRange, customStart, customEnd }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orders, dateRange, customStart, customEnd],
  )

  const reload = () => setOrders(listSalesOrders())

  const filteredOrders = useMemo(() => {
    const dateScoped = filterSalesByDateBounds(orders, {
      dateRange,
      customStart,
      customEnd,
    })
    const q = searchQuery.trim().toLowerCase()
    const filtered = dateScoped.filter((o) => {
      const matchesSearch =
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (o.referenceNumber || '').toLowerCase().includes(q)
      const matchesCustomer =
        customerFilter === 'All' || o.customerId === customerFilter
      const matchesStatus = statusFilter === 'All' || o.status === statusFilter
      const matchesPayment =
        paymentStatusFilter === 'All' || o.paymentStatus === paymentStatusFilter
      return matchesSearch && matchesCustomer && matchesStatus && matchesPayment
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return (a.orderDate || '').localeCompare(b.orderDate || '')
        case 'amount-desc':
          return (b.grandTotal || 0) - (a.grandTotal || 0)
        case 'amount-asc':
          return (a.grandTotal || 0) - (b.grandTotal || 0)
        case 'so-asc':
          return a.orderNumber.localeCompare(b.orderNumber)
        case 'date-desc':
        default:
          return (b.orderDate || '').localeCompare(a.orderDate || '') || b.id.localeCompare(a.id)
      }
    })
  }, [
    orders,
    dateRange,
    customStart,
    customEnd,
    searchQuery,
    customerFilter,
    statusFilter,
    paymentStatusFilter,
    sortBy,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedOrders = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredOrders.slice(start, start + pageSize)
  }, [filteredOrders, safePage, pageSize])

  const hasActiveFilters =
    Boolean(searchQuery) ||
    customerFilter !== 'All' ||
    statusFilter !== 'All' ||
    paymentStatusFilter !== 'All' ||
    dateRange !== 'all'

  const resetFilters = () => {
    setSearchQuery('')
    setCustomerFilter('All')
    setStatusFilter('All')
    setPaymentStatusFilter('All')
    setDateRange('all')
    setCurrentPage(1)
  }

  const handleQuickConfirm = (order) => {
    try {
      const updated = transitionSalesOrderStatus(order.id, 'Confirmed', {
        actorName: user?.fullName,
      })
      reload()
      setNotice(`Confirmed ${updated.orderNumber} and reserved stock.`)
    } catch (err) {
      setErrorBanner(err.message)
    }
  }

  const handleQuickInvoice = (order) => {
    try {
      const inv = generateInvoiceForOrder(order.id, user?.fullName)
      reload()
      setNotice(`Generated GST Invoice ${inv.invoiceNumber} for ${order.orderNumber}.`)
    } catch (err) {
      setErrorBanner(err.message)
    }
  }

  const kpiCards = [
    { label: 'Total Sales Orders', value: stats.totalOrders, icon: ShoppingBag, onClick: resetFilters, style: 'from-indigo-50/70 via-white to-white border-indigo-200/70', iconStyle: 'bg-indigo-600 text-white' },
    { label: 'Total Sales Revenue', value: formatCurrencyINR(stats.totalSalesRevenue), icon: IndianRupee, onClick: resetFilters, style: 'from-teal-50/70 via-white to-white border-teal-200/70', iconStyle: 'bg-teal-600 text-white' },
    { label: "Today's Sales", value: formatCurrencyINR(stats.todaysSales), icon: TrendingUp, onClick: () => setDateRange('today'), style: 'from-emerald-50/70 via-white to-white border-emerald-200/70', iconStyle: 'bg-emerald-600 text-white' },
    { label: 'Monthly Sales', value: formatCurrencyINR(stats.monthlySales), icon: TrendingUp, onClick: () => setDateRange('month'), style: 'from-sky-50/70 via-white to-white border-sky-200/70', iconStyle: 'bg-sky-600 text-white' },
    { label: 'Pending Orders', value: stats.pendingOrders, icon: Clock, onClick: () => setStatusFilter('Pending Confirmation'), style: 'from-amber-50/80 via-white to-white border-amber-200/80', iconStyle: 'bg-amber-500 text-white' },
    { label: 'Processing / Shipped', value: stats.processingOrders, icon: Truck, onClick: () => setStatusFilter('Processing'), style: 'from-indigo-50/60 via-white to-white border-indigo-200/70', iconStyle: 'bg-indigo-500 text-white' },
    { label: 'Completed Orders', value: stats.completedOrders, icon: CheckCircle2, onClick: () => setStatusFilter('Delivered'), style: 'from-emerald-50/70 via-white to-white border-emerald-200/70', iconStyle: 'bg-emerald-700 text-white' },
    { label: 'Cancelled Orders', value: stats.cancelledOrders, icon: Ban, onClick: () => setStatusFilter('Cancelled'), style: 'from-rose-50/70 via-white to-white border-rose-200/70', iconStyle: 'bg-rose-600 text-white' },
    { label: 'Total Customers', value: stats.totalCustomers, icon: Users, onClick: () => navigate(`${basePath}/sales/customers`), style: 'from-slate-100/80 via-white to-white border-slate-200', iconStyle: 'bg-slate-800 text-white' },
    { label: 'Outstanding Payments', value: formatCurrencyINR(stats.outstandingPayments), icon: AlertCircle, onClick: () => setPaymentStatusFilter('Unpaid'), style: 'from-amber-50/80 via-white to-white border-amber-200/80', iconStyle: 'bg-amber-600 text-white' },
    { label: 'Returned Orders', value: stats.returnedOrders, icon: RotateCcw, onClick: () => navigate(`${basePath}/sales/returns`), style: 'from-rose-50/70 via-white to-white border-rose-200/70', iconStyle: 'bg-rose-500 text-white' },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Orders"
        description="Manage orders, customers, invoices, and returns."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                exportSalesOrdersToCsv(filteredOrders)
                setNotice(`Exported ${filteredOrders.length} sales order(s) to CSV.`)
              }}
            >
              <Download className="h-3.5 w-3.5" />
              Export Sales Orders
            </Button>

            <PermissionGate
              requires={[PERMISSIONS.ORDERS_CREATE, PERMISSIONS.MOVEMENTS_DISPATCH]}
              mode="any"
            >
              <Button size="sm" onClick={() => navigate(`${basePath}/sales/new`)}>
                <Plus className="h-3.5 w-3.5" />
                Create Sales Order
              </Button>
            </PermissionGate>
          </>
        }
      />

      <SalesSubNav basePath={basePath} />

      {notice && (
        <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />
      )}
      {errorBanner && (
        <AlertBanner tone="error" message={errorBanner} onDismiss={() => setErrorBanner('')} />
      )}

      {/* Date Range Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_PRESETS.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => {
                setDateRange(preset.value)
                setCurrentPage(1)
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                dateRange === preset.value
                  ? 'bg-slate-950 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {dateRange === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs"
            />
          </div>
        )}
      </div>

      {/* 11 Sales Dashboard KPIs */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        {kpiCards.map((card, index) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              style={{ animationDelay: `${index * 30}ms` }}
              className={`animate-sf-card rounded-2xl border bg-gradient-to-br p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${card.style}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-600 leading-tight">
                  {card.label}
                </span>
                <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${card.iconStyle}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-1.5 font-mono text-lg font-bold tracking-tight tabular-nums text-slate-950 truncate">
                {card.value}
              </p>
            </button>
          )
        })}
      </div>

      {/* Charts + Top Selling Products + Recent Sales */}
      <div className="grid gap-5 xl:grid-cols-2">
        <SalesRevenueTrendCard
          data={stats.monthlyTrend}
          totalRevenue={stats.totalSalesRevenue}
        />
        <SalesPaymentOverviewCard data={stats.paymentOverview} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Selling Products</CardTitle>
            <CardDescription>Ranked by revenue across active sales orders</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stats.topSellingProducts.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-400">No sales data in range.</p>
            ) : (
              stats.topSellingProducts.map((prod) => (
                <Link
                  key={prod.productId}
                  to={`${basePath}/inventory/${prod.productId}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition-colors hover:border-slate-200 hover:bg-white"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                      <Package className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">
                        {prod.productName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {prod.sku} • {prod.unitsSold} units sold
                      </p>
                    </div>
                  </div>
                  <span className="font-mono text-xs font-bold text-slate-950 shrink-0">
                    {formatCurrencyINR(prod.revenue)}
                  </span>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recent Sales Orders</CardTitle>
            <CardDescription>Latest customer orders across sales channels</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {stats.recentSales.map((order) => (
              <Link
                key={order.id}
                to={`${basePath}/sales/${order.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 transition-colors hover:border-slate-200 hover:bg-white"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-teal-700">
                      {order.orderNumber}
                    </span>
                    <Badge tone={getSoStatusTone(order.status)} className="px-1.5 py-0 text-[10px]">
                      {order.status}
                    </Badge>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-600">{order.customerName}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-mono text-xs font-semibold text-slate-950">
                    {formatCurrencyINR(order.grandTotal)}
                  </p>
                  <p className="text-[10px] text-slate-400">{order.orderDate}</p>
                </div>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Filters & Search */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 min-w-[230px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by order number, customer name, or reference..."
                className="h-10 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by customer"
                value={customerFilter}
                onChange={(e) => {
                  setCustomerFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-10 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Customers</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by order status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-10 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Order Statuses</option>
                {SO_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by payment status"
                value={paymentStatusFilter}
                onChange={(e) => {
                  setPaymentStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-10 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Payment Statuses</option>
                {SO_PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort sales orders"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-10 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
            <span>
              Showing <strong className="text-slate-800">{filteredOrders.length}</strong> of{' '}
              {orders.length} sales orders
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-teal-700 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Clear all filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Sales Table */}
      {isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-3">
            <ShoppingBag className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="text-base font-semibold text-slate-900">
              No sales orders match your criteria
            </h3>
            <div className="flex justify-center gap-2 pt-2">
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              )}
              {canManage && (
                <Button size="sm" onClick={() => navigate(`${basePath}/sales/new`)}>
                  <Plus className="h-3.5 w-3.5" />
                  Create Sales Order
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <SalesTable
            orders={paginatedOrders}
            basePath={basePath}
            canManage={canManage}
            onQuickConfirm={handleQuickConfirm}
            onQuickPayment={setPaymentTarget}
            onQuickGenerateInvoice={handleQuickInvoice}
          />
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredOrders.length}
            pageSize={pageSize}
            pageSizeOptions={[6, 12, 24]}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
          />
        </>
      )}

      <RecordSalesPaymentModal
        key={`so-pay-${paymentTarget?.id || 'none'}`}
        order={paymentTarget}
        onClose={() => setPaymentTarget(null)}
        onConfirmPayment={(id, payload) => {
          const updated = recordSalesPayment(id, payload, user?.fullName)
          reload()
          setPaymentTarget(null)
          setNotice(
            `Payment collected for ${updated.orderNumber}. Status: ${updated.paymentStatus}.`,
          )
        }}
      />
    </div>
  )
}
