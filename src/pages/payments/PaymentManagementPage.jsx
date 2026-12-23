import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Eye,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Wallet,
} from 'lucide-react'
import { PermissionButton } from '@/components/PermissionButton'
import {
  DeletePaymentModal,
  PaymentDetailModal,
  PaymentFormModal,
} from '@/components/payments/PaymentModals'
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
import { PAYMENT_TYPES } from '@/data/mockPayments'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import {
  createPayment,
  deletePayment,
  listPayments,
  updatePayment,
} from '@/services/paymentService'
import { getPaymentTypeTone } from '@/utils/paymentValidation'

export function PaymentManagementPage() {
  const { user } = useAuth()
  const { matches } = usePermission()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const canCreateOrEdit = matches(
    [PERMISSIONS.FINANCE_CREATE, PERMISSIONS.FINANCE_MANAGE],
    'any',
  )
  const canDelete = matches([PERMISSIONS.FINANCE_MANAGE], 'any')

  const [refreshTick, setRefreshTick] = useState(0)
  const [toast, setToast] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [formModalState, setFormModalState] = useState({
    open: false,
    payment: null,
    defaultType: 'Customer Payment',
  })
  const [viewPayment, setViewPayment] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filteredPayments = useMemo(() => {
    void refreshTick
    return listPayments({
      search: searchQuery,
      paymentType: typeFilter,
      dateFrom,
      dateTo,
    })
  }, [refreshTick, searchQuery, typeFilter, dateFrom, dateTo])

  const totalItems = filteredPayments.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedPayments = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredPayments.slice(start, start + pageSize)
  }, [filteredPayments, safePage, pageSize])

  const handleResetFilters = () => {
    setSearchQuery('')
    setTypeFilter('All')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }

  const handleSavePayment = (payload, editingId) => {
    if (editingId) {
      const updated = updatePayment(editingId, payload)
      setToast({
        tone: 'success',
        message: `Updated ${updated.id} (${formatCurrencyINR(updated.amount)}). Invoice ${updated.invoiceNumber} status is ${updated.invoicePaymentStatus}.`,
      })
    } else {
      const created = createPayment(payload)
      setToast({
        tone: 'success',
        message: `Recorded ${created.paymentType} ${created.id} (${formatCurrencyINR(created.amount)}). Invoice ${created.invoiceNumber} is now ${created.invoicePaymentStatus}.`,
      })
    }
    setFormModalState({ open: false, payment: null, defaultType: 'Customer Payment' })
    setRefreshTick((t) => t + 1)
  }

  const handleConfirmDelete = (target) => {
    try {
      const res = deletePayment(target.id)
      setDeleteTarget(null)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Deleted payment ${res.deletedId} and recalculated linked invoice balance.`,
      })
    } catch (error) {
      setDeleteTarget(null)
      setToast({ tone: 'error', message: error.message || 'Could not delete payment.' })
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            Invoice Settlements
          </Badge>
        }
        title="Payment Management"
        description="Record and manage customer receipts and supplier payments linked to invoices."
        actions={
          <>
            <PermissionButton
              anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.FINANCE_MANAGE]}
              size="sm"
              onClick={() =>
                setFormModalState({
                  open: true,
                  payment: null,
                  defaultType: 'Customer Payment',
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Customer Payment
            </PermissionButton>
            <PermissionButton
              anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.FINANCE_MANAGE]}
              variant="outline"
              size="sm"
              onClick={() =>
                setFormModalState({
                  open: true,
                  payment: null,
                  defaultType: 'Supplier Payment',
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Supplier Payment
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

      {/* Search & Filters */}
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
              placeholder="Search payment ID, customer/supplier, invoice #, or ref..."
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by payment type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Payment Types</option>
            {PAYMENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <input
              type="date"
              aria-label="Payment date from"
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
              aria-label="Payment date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setCurrentPage(1)
              }}
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            />
          </div>

          {(searchQuery || typeFilter !== 'All' || dateFrom || dateTo) && (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          {paginatedPayments.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Wallet className="mx-auto h-8 w-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-900">No payments found</p>
              <p className="text-xs text-slate-500">
                Record a customer receipt or supplier payment to get started.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Payment ID</TableHeaderCell>
                <TableHeaderCell>Payment Date</TableHeaderCell>
                <TableHeaderCell>Payment Type</TableHeaderCell>
                <TableHeaderCell>Customer / Supplier</TableHeaderCell>
                <TableHeaderCell>Invoice Number</TableHeaderCell>
                <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                <TableHeaderCell>Payment Method</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginatedPayments.map((payment) => {
                  const canEdit =
                    canCreateOrEdit &&
                    !payment.isReconciled &&
                    payment.invoiceStatus !== 'Cancelled'
                  const canRemove = canDelete && !payment.isReconciled

                  return (
                    <TableRow key={payment.id}>
                      <TableCell className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewPayment(payment)}
                          className="font-mono text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                        >
                          {payment.id}
                        </button>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {payment.paymentDate}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getPaymentTypeTone(payment.paymentType)} dot>
                          {payment.paymentType}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-900">
                        {payment.partyName}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Link
                          to={`${basePath}/invoices/${payment.invoiceId}`}
                          className="font-mono text-xs font-semibold text-slate-700 hover:text-teal-700 hover:underline"
                        >
                          {payment.invoiceNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                        {formatCurrencyINR(payment.amount)}
                      </TableCell>
                      <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                        <span>{payment.paymentMethod}</span>
                        {payment.referenceNumber && (
                          <p className="font-mono text-[10px] text-slate-400">
                            {payment.referenceNumber}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewPayment(payment)}
                            title="View Payment Details"
                            aria-label={`View ${payment.id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {canEdit && (
                            <button
                              type="button"
                              onClick={() =>
                                setFormModalState({
                                  open: true,
                                  payment,
                                  defaultType: payment.paymentType,
                                })
                              }
                              title="Edit Payment"
                              aria-label={`Edit ${payment.id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {canRemove && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(payment)}
                              title="Delete Payment"
                              aria-label={`Delete ${payment.id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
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

      <PaymentFormModal
        key={
          formModalState.payment?.id ||
          (formModalState.open ? `new-${formModalState.defaultType}` : 'closed-pay')
        }
        open={formModalState.open}
        payment={formModalState.payment}
        defaultType={formModalState.defaultType}
        onClose={() =>
          setFormModalState({
            open: false,
            payment: null,
            defaultType: 'Customer Payment',
          })
        }
        onSave={handleSavePayment}
      />

      <PaymentDetailModal
        open={Boolean(viewPayment)}
        payment={viewPayment}
        basePath={basePath}
        onClose={() => setViewPayment(null)}
      />

      <DeletePaymentModal
        open={Boolean(deleteTarget)}
        payment={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
