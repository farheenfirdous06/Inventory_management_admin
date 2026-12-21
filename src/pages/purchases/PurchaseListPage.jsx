import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Ban,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  IndianRupee,
  PackageCheck,
  Plus,
  Search,
  Truck,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  ApprovePoModal,
  RejectPoModal,
} from '@/components/purchases/PoActionModals'
import {
  PurchaseStatusChartCard,
  PurchaseTrendChartCard,
} from '@/components/purchases/PurchaseCharts'
import { PurchaseTable } from '@/components/purchases/PurchaseTable'
import { ReceiveGoodsModal } from '@/components/purchases/ReceiveGoodsModal'
import { RecordPaymentModal } from '@/components/purchases/RecordPaymentModal'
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
import { PAYMENT_STATUSES, PO_STATUSES } from '@/data/mockPurchases'
import { useAuth } from '@/hooks/useAuth'
import {
  approvePurchaseOrder,
  exportPurchaseOrdersToCsv,
  filterOrdersByDateBounds,
  getPurchaseDashboardStats,
  listPurchaseOrders,
  receivePurchaseGoods,
  recordPurchasePayment,
  rejectPurchaseOrder,
} from '@/services/purchaseService'
import { listSuppliers } from '@/services/supplierService'
import { getPoStatusTone } from '@/utils/purchaseValidation'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
]

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Order Date: Newest First' },
  { value: 'date-asc', label: 'Order Date: Oldest First' },
  { value: 'amount-desc', label: 'Amount: High → Low' },
  { value: 'amount-asc', label: 'Amount: Low → High' },
  { value: 'po-asc', label: 'PO Number: A → Z' },
]

export function PurchaseListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [orders, setOrders] = useState(() => listPurchaseOrders())
  const suppliers = useMemo(() => listSuppliers(), [])

  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('2026-11-01')
  const [customEnd, setCustomEnd] = useState('2026-12-18')

  const [searchQuery, setSearchQuery] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [isLoading] = useState(false)

  const [approveTarget, setApproveTarget] = useState(null)
  const [rejectTarget, setRejectTarget] = useState(null)
  const [receiveTarget, setReceiveTarget] = useState(null)
  const [paymentTarget, setPaymentTarget] = useState(null)

  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorBanner, setErrorBanner] = useState('')

  const dashboardStats = useMemo(
    () => getPurchaseDashboardStats({ dateRange, customStart, customEnd }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [orders, dateRange, customStart, customEnd],
  )

  const reloadOrders = () => {
    setOrders(listPurchaseOrders())
  }

  const filteredOrders = useMemo(() => {
    const dateScoped = filterOrdersByDateBounds(orders, {
      dateRange,
      customStart,
      customEnd,
    })
    const q = searchQuery.trim().toLowerCase()
    const filtered = dateScoped.filter((po) => {
      const matchesSearch =
        !q ||
        po.poNumber.toLowerCase().includes(q) ||
        po.supplierName.toLowerCase().includes(q) ||
        (po.referenceNumber || '').toLowerCase().includes(q)
      const matchesSupplier =
        supplierFilter === 'All' || po.supplierId === supplierFilter
      const matchesStatus =
        statusFilter === 'All' || po.status === statusFilter
      const matchesPayment =
        paymentStatusFilter === 'All' || po.paymentStatus === paymentStatusFilter
      return (
        matchesSearch &&
        matchesSupplier &&
        matchesStatus &&
        matchesPayment
      )
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'date-asc':
          return (a.orderDate || '').localeCompare(b.orderDate || '')
        case 'amount-desc':
          return (b.grandTotal || 0) - (a.grandTotal || 0)
        case 'amount-asc':
          return (a.grandTotal || 0) - (b.grandTotal || 0)
        case 'po-asc':
          return a.poNumber.localeCompare(b.poNumber)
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
    supplierFilter,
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
    supplierFilter !== 'All' ||
    statusFilter !== 'All' ||
    paymentStatusFilter !== 'All' ||
    dateRange !== 'all'

  const resetFilters = () => {
    setSearchQuery('')
    setSupplierFilter('All')
    setStatusFilter('All')
    setPaymentStatusFilter('All')
    setDateRange('all')
    setCurrentPage(1)
  }

  const handleApproveConfirm = (poId, opts) => {
    try {
      const updated = approvePurchaseOrder(poId, {
        ...opts,
        actorName: user?.fullName,
      })
      reloadOrders()
      setApproveTarget(null)
      setNotice(`${updated.poNumber} status updated to ${updated.status}.`)
    } catch (err) {
      setErrorBanner(err.message)
      setApproveTarget(null)
    }
  }

  const handleRejectConfirm = (poId, opts) => {
    try {
      const updated = rejectPurchaseOrder(poId, {
        ...opts,
        actorName: user?.fullName,
      })
      reloadOrders()
      setRejectTarget(null)
      setNotice(`${updated.poNumber} marked as Rejected.`)
    } catch (err) {
      setErrorBanner(err.message)
      setRejectTarget(null)
    }
  }

  const handleReceiveConfirm = (poId, payload) => {
    const updated = receivePurchaseGoods(poId, payload, user?.fullName)
    reloadOrders()
    setReceiveTarget(null)
    setNotice(
      `Recorded goods receipt for ${updated.poNumber} (${updated.status}). Shared product stock updated.`,
    )
  }

  const handlePaymentConfirm = (poId, payload) => {
    const updated = recordPurchasePayment(poId, payload, user?.fullName)
    reloadOrders()
    setPaymentTarget(null)
    setNotice(
      `Payment recorded for ${updated.poNumber}. Payment status: ${updated.paymentStatus}.`,
    )
  }

  const kpiCards = [
    {
      label: 'Total Purchase Orders',
      value: dashboardStats.totalOrders,
      icon: ClipboardList,
      onClick: () => {
        setStatusFilter('All')
        setCurrentPage(1)
      },
      style: 'from-indigo-50/70 via-white to-white border-indigo-200/70',
      iconStyle: 'bg-indigo-600 text-white',
    },
    {
      label: 'Total Purchase Amount',
      value: formatCurrencyINR(dashboardStats.totalPurchaseAmount),
      icon: IndianRupee,
      onClick: resetFilters,
      style: 'from-teal-50/70 via-white to-white border-teal-200/70',
      iconStyle: 'bg-teal-600 text-white',
    },
    {
      label: 'Pending Approval',
      value: dashboardStats.pendingApproval,
      icon: Clock,
      onClick: () => {
        setStatusFilter('Pending Approval')
        setCurrentPage(1)
      },
      style: 'from-amber-50/80 via-white to-white border-amber-200/80',
      iconStyle: 'bg-amber-500 text-white',
    },
    {
      label: 'Approved Orders',
      value: dashboardStats.approvedOrders,
      icon: CheckCircle2,
      onClick: () => {
        setStatusFilter('Approved')
        setCurrentPage(1)
      },
      style: 'from-emerald-50/70 via-white to-white border-emerald-200/70',
      iconStyle: 'bg-emerald-600 text-white',
    },
    {
      label: 'Partially Received',
      value: dashboardStats.partiallyReceived,
      icon: Truck,
      onClick: () => {
        setStatusFilter('Partially Received')
        setCurrentPage(1)
      },
      style: 'from-sky-50/70 via-white to-white border-sky-200/70',
      iconStyle: 'bg-sky-600 text-white',
    },
    {
      label: 'Completed Purchases',
      value: dashboardStats.completedPurchases,
      icon: PackageCheck,
      onClick: () => {
        setStatusFilter('Received')
        setCurrentPage(1)
      },
      style: 'from-emerald-50/70 via-white to-white border-emerald-200/70',
      iconStyle: 'bg-emerald-700 text-white',
    },
    {
      label: 'Cancelled Orders',
      value: dashboardStats.cancelledOrders,
      icon: Ban,
      onClick: () => {
        setStatusFilter('Cancelled')
        setCurrentPage(1)
      },
      style: 'from-rose-50/70 via-white to-white border-rose-200/70',
      iconStyle: 'bg-rose-600 text-white',
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Purchase Orders"
        description="Create orders, record goods receipts, and track supplier payments."
        actions={
          <>
            <Link to={`${basePath}/orders/reports`}>
              <Button variant="outline" size="sm">
                <BarChart3 className="h-3.5 w-3.5" />
                Purchase Reports
              </Button>
            </Link>

            <PermissionGate anyOf={[PERMISSIONS.ORDERS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  exportPurchaseOrdersToCsv(filteredOrders)
                  setNotice(`Exported ${filteredOrders.length} purchase order(s) to CSV.`)
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export POs
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.ORDERS_CREATE}>
              <Button
                size="sm"
                onClick={() => navigate(`${basePath}/orders/new`)}
              >
                <Plus className="h-3.5 w-3.5" />
                Create Purchase Order
              </Button>
            </PermissionGate>
          </>
        }
      />

      {notice && (
        <AlertBanner
          tone="success"
          message={notice}
          onDismiss={() => setNotice('')}
        />
      )}

      {errorBanner && (
        <AlertBanner
          tone="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner('')}
        />
      )}

      {/* Date Range Controls for Overview + Analytics */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 shadow-2xs">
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
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <input
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              aria-label="Start date"
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-800"
            />
            <span className="text-slate-400">to</span>
            <input
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              aria-label="End date"
              className="h-8 rounded-lg border border-slate-200 px-2.5 text-xs text-slate-800"
            />
          </div>
        )}
      </div>

      {/* Purchase Dashboard KPIs */}
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
        {kpiCards.map((card, index) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              style={{ animationDelay: `${index * 35}ms` }}
              className={`animate-sf-card rounded-2xl border bg-gradient-to-br p-4 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${card.style}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-slate-600 leading-tight">
                  {card.label}
                </span>
                <div
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${card.iconStyle}`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-2 font-mono text-lg font-bold tracking-tight tabular-nums text-slate-950 truncate">
                {card.value}
              </p>
            </button>
          )
        })}
      </div>

      {/* Purchase Analytics Charts + Recent Purchases */}
      <div className="grid gap-5 xl:grid-cols-3">
        <PurchaseTrendChartCard
          data={dashboardStats.monthlyTrend}
          totalAmount={dashboardStats.totalPurchaseAmount}
        />
        <PurchaseStatusChartCard
          data={dashboardStats.statusChart}
          totalOrders={dashboardStats.totalOrders}
        />

        <Card className="animate-sf-card">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Recent Purchases</CardTitle>
            <CardDescription>Latest procurement activity across hubs</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {dashboardStats.recentPurchases.length === 0 ? (
              <p className="py-10 text-center text-xs text-slate-400">
                No recent purchases in this date range.
              </p>
            ) : (
              dashboardStats.recentPurchases.map((po) => (
                <Link
                  key={po.id}
                  to={`${basePath}/orders/${po.id}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5 transition-colors hover:border-slate-200 hover:bg-white"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-teal-700">
                        {po.poNumber}
                      </span>
                      <Badge tone={getPoStatusTone(po.status)} className="px-1.5 py-0 text-[10px]">
                        {po.status}
                      </Badge>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-slate-600">
                      {po.supplierName}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono text-xs font-semibold text-slate-950">
                      {formatCurrencyINR(po.grandTotal)}
                    </p>
                    <p className="text-[10px] text-slate-400">{po.orderDate}</p>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Filter & Search Bar */}
      <Card>
        <CardContent className="p-4 space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by PO number, supplier name, or reference..."
                className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by supplier"
                value={supplierFilter}
                onChange={(e) => {
                  setSupplierFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="All">All Suppliers</option>
                {suppliers.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by purchase status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="All">All PO Statuses</option>
                {PO_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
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
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
              >
                <option value="All">All Payment Statuses</option>
                {PAYMENT_STATUSES.map((ps) => (
                  <option key={ps} value={ps}>
                    {ps}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort purchase orders"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-[10px] border border-slate-200/90 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none cursor-pointer"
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
              {orders.length} purchase orders
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 font-medium text-teal-700 hover:text-teal-800 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Clear all filters
              </button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* PO Listing Table */}
      {isLoading ? (
        <Card>
          <CardContent className="p-6 space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </CardContent>
        </Card>
      ) : filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center space-y-3">
            <ClipboardList className="mx-auto h-9 w-9 text-slate-400" />
            <h3 className="text-base font-semibold text-slate-900">
              No purchase orders match your filters
            </h3>
            <p className="mx-auto max-w-md text-xs text-slate-500">
              Adjust your search, supplier, status, or date range filters, or create a new Purchase Order.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              {hasActiveFilters && (
                <Button variant="outline" size="sm" onClick={resetFilters}>
                  Reset Filters
                </Button>
              )}
              <PermissionGate requires={PERMISSIONS.ORDERS_CREATE}>
                <Button size="sm" onClick={() => navigate(`${basePath}/orders/new`)}>
                  <Plus className="h-3.5 w-3.5" />
                  Create Purchase Order
                </Button>
              </PermissionGate>
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <PurchaseTable
            orders={paginatedOrders}
            basePath={basePath}
            onApproveRequest={setApproveTarget}
            onRejectRequest={setRejectTarget}
            onReceiveRequest={setReceiveTarget}
            onPaymentRequest={setPaymentTarget}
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

      <ApprovePoModal
        key={`app-${approveTarget?.id || 'none'}`}
        po={approveTarget}
        onClose={() => setApproveTarget(null)}
        onConfirm={handleApproveConfirm}
      />

      <RejectPoModal
        key={`rej-${rejectTarget?.id || 'none'}`}
        po={rejectTarget}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleRejectConfirm}
      />

      <ReceiveGoodsModal
        key={`rcv-${receiveTarget?.id || 'none'}`}
        po={receiveTarget}
        onClose={() => setReceiveTarget(null)}
        onConfirmReceive={handleReceiveConfirm}
      />

      <RecordPaymentModal
        key={`pay-${paymentTarget?.id || 'none'}`}
        po={paymentTarget}
        onClose={() => setPaymentTarget(null)}
        onConfirmPayment={handlePaymentConfirm}
      />
    </div>
  )
}
