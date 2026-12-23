import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Ban,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileSpreadsheet,
  IndianRupee,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react'
import { PermissionButton } from '@/components/PermissionButton'
import { CancelInvoiceModal } from '@/components/invoices/CancelInvoiceModal'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import {
  INVOICE_CATEGORIES,
  INVOICE_PAYMENT_STATUSES,
  INVOICE_STATUSES,
} from '@/data/mockInvoices'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import {
  cancelInvoice,
  listInvoicesByCategory,
} from '@/services/invoiceService'
import { downloadInvoiceAsPdf } from '@/utils/invoicePdf'
import {
  getInvoicePaymentBadgeTone,
  getInvoiceStatusBadgeTone,
} from '@/utils/invoiceValidation'

export function InvoiceManagementPage() {
  const { user } = useAuth()
  const { matches } = usePermission()
  const location = useLocation()
  const navigate = useNavigate()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const canManageSalesInvoice = matches(
    [PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_EDIT],
    'any',
  )
  const canManagePurchaseInvoice = matches(
    [PERMISSIONS.FINANCE_CREATE, PERMISSIONS.ORDERS_CREATE, PERMISSIONS.ORDERS_EDIT],
    'any',
  )
  const canCancelInvoice = matches(
    [PERMISSIONS.FINANCE_MANAGE, PERMISSIONS.SALES_DELETE, PERMISSIONS.ORDERS_DELETE],
    'any',
  )

  const initialTab = location.state?.category === 'purchase' ? 'purchase' : 'sales'
  const [activeCategory, setActiveCategory] = useState(initialTab)
  const [refreshTick, setRefreshTick] = useState(0)
  const [toast, setToast] = useState(() =>
    location.state?.notice ? { tone: 'success', message: location.state.notice } : null,
  )

  const [searchQuery, setSearchQuery] = useState('')
  const [invoiceStatusFilter, setInvoiceStatusFilter] = useState('All')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [cancelTarget, setCancelTarget] = useState(null)

  const salesCount = useMemo(() => {
    void refreshTick
    return listInvoicesByCategory('sales').length
  }, [refreshTick])

  const purchaseCount = useMemo(() => {
    void refreshTick
    return listInvoicesByCategory('purchase').length
  }, [refreshTick])

  const categoryStats = useMemo(() => {
    void refreshTick
    const allInCategory = listInvoicesByCategory(activeCategory)
    const draftCount = allInCategory.filter((inv) => inv.invoiceStatus === 'Draft').length
    const finalizedInvoices = allInCategory.filter((inv) => inv.invoiceStatus === 'Finalized')
    const finalizedAmount = finalizedInvoices.reduce(
      (sum, inv) => sum + (Number(inv.grandTotal) || 0),
      0,
    )
    const unpaidBalance = allInCategory
      .filter((inv) => inv.invoiceStatus !== 'Cancelled' && inv.paymentStatus !== 'Paid')
      .reduce((sum, inv) => sum + (Number(inv.outstandingAmount) || 0), 0)

    return {
      totalCount: allInCategory.length,
      draftCount,
      finalizedAmount,
      unpaidBalance,
    }
  }, [refreshTick, activeCategory])

  const filteredInvoices = useMemo(() => {
    void refreshTick
    return listInvoicesByCategory(activeCategory, {
      search: searchQuery,
      invoiceStatus: invoiceStatusFilter,
      paymentStatus: paymentStatusFilter,
      dateFrom,
      dateTo,
    })
  }, [
    refreshTick,
    activeCategory,
    searchQuery,
    invoiceStatusFilter,
    paymentStatusFilter,
    dateFrom,
    dateTo,
  ])

  const totalItems = filteredInvoices.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedInvoices = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredInvoices.slice(start, start + pageSize)
  }, [filteredInvoices, safePage, pageSize])

  const handleCategorySwitch = (catId) => {
    setActiveCategory(catId)
    setCurrentPage(1)
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setInvoiceStatusFilter('All')
    setPaymentStatusFilter('All')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }

  const handleConfirmCancel = (invoice, reason) => {
    try {
      const cancelled = cancelInvoice(invoice.id, reason)
      setCancelTarget(null)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Invoice ${cancelled.invoiceNumber} has been cancelled.`,
      })
    } catch (error) {
      setCancelTarget(null)
      setToast({ tone: 'error', message: error.message || 'Unable to cancel invoice.' })
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            GST Billing
          </Badge>
        }
        title="Invoice Management"
        description="Create, finalize, print, and manage Sales and Purchase GST invoices."
        actions={
          <>
            <PermissionButton
              anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_CREATE]}
              size="sm"
              onClick={() => navigate(`${basePath}/invoices/sales/new`)}
            >
              <Plus className="h-3.5 w-3.5" />
              Create Sales Invoice
            </PermissionButton>
            <PermissionButton
              anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.ORDERS_CREATE]}
              variant="outline"
              size="sm"
              onClick={() => navigate(`${basePath}/invoices/purchase/new`)}
            >
              <Plus className="h-3.5 w-3.5" />
              Create Purchase Invoice
            </PermissionButton>
          </>
        }
      />

      {toast && (
        <AlertBanner
          tone={toast.tone}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Summary Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          className="cursor-pointer transition-all hover:border-slate-300"
          onClick={handleResetFilters}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total {activeCategory === 'sales' ? 'Sales' : 'Purchase'} Invoices
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{categoryStats.totalCount}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <FileSpreadsheet className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-amber-300"
          onClick={() => {
            setInvoiceStatusFilter('Draft')
            setPaymentStatusFilter('All')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                Draft Invoices
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{categoryStats.draftCount}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock3 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-emerald-300"
          onClick={() => {
            setInvoiceStatusFilter('Finalized')
            setPaymentStatusFilter('All')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                Finalized Value
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-950">
                {formatCurrencyINR(categoryStats.finalizedAmount)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-rose-300"
          onClick={() => {
            setInvoiceStatusFilter('All')
            setPaymentStatusFilter('Unpaid')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
                Unpaid / Due Balance
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-950">
                {formatCurrencyINR(categoryStats.unpaidBalance)}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <IndianRupee className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Category Switcher: Sales Invoices vs Purchase Invoices */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs w-fit">
        {INVOICE_CATEGORIES.map((cat) => {
          const isActive = activeCategory === cat.id
          const count = cat.id === 'sales' ? salesCount : purchaseCount
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategorySwitch(cat.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] ${
                  isActive ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-700'
                }`}
              >
                {count}
              </span>
            </button>
          )
        })}
      </div>

      {/* Filters Bar */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[210px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder={
                activeCategory === 'sales'
                  ? 'Search invoice #, customer, GSTIN...'
                  : 'Search invoice #, supplier, supplier inv #...'
              }
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by invoice status"
            value={invoiceStatusFilter}
            onChange={(e) => {
              setInvoiceStatusFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Invoice Statuses</option>
            {INVOICE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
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
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Payment Statuses</option>
            {INVOICE_PAYMENT_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <input
              type="date"
              aria-label="Invoice date from"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value)
                setCurrentPage(1)
              }}
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            />
            <span>to</span>
            <input
              type="date"
              aria-label="Invoice date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setCurrentPage(1)
              }}
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            />
          </div>

          {(searchQuery ||
            invoiceStatusFilter !== 'All' ||
            paymentStatusFilter !== 'All' ||
            dateFrom ||
            dateTo) && (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Invoice Table */}
      <Card>
        <CardContent className="p-0">
          {paginatedInvoices.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FileSpreadsheet className="mx-auto h-8 w-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-900">
                No {activeCategory === 'sales' ? 'sales' : 'purchase'} invoices found
              </p>
              <p className="text-xs text-slate-500">
                Try clearing filters or create a new invoice.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Invoice Number</TableHeaderCell>
                <TableHeaderCell>Invoice Date</TableHeaderCell>
                <TableHeaderCell>
                  {activeCategory === 'sales' ? 'Customer' : 'Supplier'}
                </TableHeaderCell>
                <TableHeaderCell className="text-right">Subtotal</TableHeaderCell>
                <TableHeaderCell className="text-right">GST Amount</TableHeaderCell>
                <TableHeaderCell className="text-right">Grand Total</TableHeaderCell>
                <TableHeaderCell>Payment Status</TableHeaderCell>
                <TableHeaderCell>Invoice Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginatedInvoices.map((inv) => {
                  const canEditDraft =
                    inv.invoiceStatus === 'Draft' &&
                    (inv.invoiceType === 'sales'
                      ? canManageSalesInvoice
                      : canManagePurchaseInvoice)

                  return (
                    <TableRow key={inv.id}>
                      <TableCell className="whitespace-nowrap">
                        <Link
                          to={`${basePath}/invoices/${inv.id}`}
                          className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                        >
                          {inv.invoiceNumber}
                        </Link>
                        {inv.invoiceType === 'purchase' && inv.supplierInvoiceNumber && (
                          <p className="font-mono text-[10px] text-slate-400">
                            Ref: {inv.supplierInvoiceNumber}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {inv.invoiceDate}
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-900">
                        {inv.partyName}
                        {inv.partyGstin && (
                          <p className="font-mono text-[10px] text-slate-400">{inv.partyGstin}</p>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                        {formatCurrencyINR(inv.subtotal)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                        {formatCurrencyINR(inv.gstAmount)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                        {formatCurrencyINR(inv.grandTotal)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getInvoicePaymentBadgeTone(inv.paymentStatus)} dot>
                          {inv.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getInvoiceStatusBadgeTone(inv.invoiceStatus)} dot>
                          {inv.invoiceStatus}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Link
                            to={`${basePath}/invoices/${inv.id}`}
                            title="View Invoice"
                            aria-label={`View ${inv.invoiceNumber}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </Link>

                          {canEditDraft && (
                            <Link
                              to={`${basePath}/invoices/${inv.invoiceType}/${inv.id}/edit`}
                              title="Edit Draft Invoice"
                              aria-label={`Edit ${inv.invoiceNumber}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              navigate(`${basePath}/invoices/${inv.id}?print=1`)
                            }
                            title="Print Invoice"
                            aria-label={`Print ${inv.invoiceNumber}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" />
                          </button>

                          <button
                            type="button"
                            onClick={() => downloadInvoiceAsPdf(inv)}
                            title="Download Invoice as PDF"
                            aria-label={`Download PDF ${inv.invoiceNumber}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>

                          {canCancelInvoice && inv.invoiceStatus !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => setCancelTarget(inv)}
                              title="Cancel Invoice"
                              aria-label={`Cancel ${inv.invoiceNumber}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Ban className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {totalItems > 0 && (
          <div className="px-4 pb-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={totalItems}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={(size) => {
                setPageSize(size)
                setCurrentPage(1)
              }}
            />
          </div>
        )}
      </Card>

      <CancelInvoiceModal
        open={Boolean(cancelTarget)}
        invoice={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  )
}
