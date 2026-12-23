import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Check,
  Eye,
  PackageCheck,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { PermissionButton } from '@/components/PermissionButton'
import {
  ApproveRejectReturnModal,
  CompleteReturnModal,
  DeleteReturnModal,
  ReturnDetailModal,
} from '@/components/returns/ReturnModals'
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
import { RETURN_STATUSES, RETURN_TYPES } from '@/data/mockReturns'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import {
  approveReturn,
  completeReturn,
  deletePendingReturn,
  listReturns,
  rejectReturn,
} from '@/services/returnService'
import {
  getErpReturnStatusTone,
  getReturnTypeBadgeTone,
} from '@/utils/returnValidation'

export function ReturnsManagementPage() {
  const { user } = useAuth()
  const { matches } = usePermission()
  const location = useLocation()
  const navigate = useNavigate()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const canCreateOrEdit = matches(
    [
      PERMISSIONS.SALES_EDIT,
      PERMISSIONS.ORDERS_EDIT,
      PERMISSIONS.MOVEMENTS_DISPATCH,
      PERMISSIONS.INVENTORY_ADJUST,
    ],
    'any',
  )
  const canApprove = matches(
    [
      PERMISSIONS.SALES_APPROVE,
      PERMISSIONS.ORDERS_APPROVE,
      PERMISSIONS.MOVEMENTS_APPROVE,
    ],
    'any',
  )

  const [refreshTick, setRefreshTick] = useState(0)
  const [toast, setToast] = useState(() =>
    location.state?.notice ? { tone: 'success', message: location.state.notice } : null,
  )

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [viewRecord, setViewRecord] = useState(null)
  const [decisionState, setDecisionState] = useState({
    open: false,
    record: null,
    mode: 'approve',
  })
  const [completeTarget, setCompleteTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const filteredReturns = useMemo(() => {
    void refreshTick
    return listReturns({
      search: searchQuery,
      returnType: typeFilter,
      status: statusFilter,
      dateFrom,
      dateTo,
    })
  }, [refreshTick, searchQuery, typeFilter, statusFilter, dateFrom, dateTo])

  const totalItems = filteredReturns.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedReturns = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredReturns.slice(start, start + pageSize)
  }, [filteredReturns, safePage, pageSize])

  const handleResetFilters = () => {
    setSearchQuery('')
    setTypeFilter('All')
    setStatusFilter('All')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }

  const handleDecisionConfirm = (record, reason) => {
    try {
      const updated =
        decisionState.mode === 'approve'
          ? approveReturn(record.id)
          : rejectReturn(record.id, reason)
      setDecisionState({ open: false, record: null, mode: 'approve' })
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Return ${updated.id} has been ${updated.status}.`,
      })
    } catch (error) {
      setDecisionState({ open: false, record: null, mode: 'approve' })
      setToast({ tone: 'error', message: error.message || 'Unable to update return.' })
    }
  }

  const handleCompleteConfirm = (record, options) => {
    try {
      const completed = completeReturn(record.id, {
        ...options,
        performedBy: user?.fullName || user?.name || 'Admin User',
      })
      setCompleteTarget(null)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Completed ${completed.id}. Inventory stock${
          completed.paymentAdjustment ? ` and Payment Management (${completed.paymentAdjustment.paymentId})` : ''
        } updated.`,
      })
    } catch (error) {
      setCompleteTarget(null)
      setToast({ tone: 'error', message: error.message || 'Unable to complete return.' })
    }
  }

  const handleDeleteConfirm = (record) => {
    try {
      const res = deletePendingReturn(record.id)
      setDeleteTarget(null)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Deleted pending return ${res.deletedId}.`,
      })
    } catch (error) {
      setDeleteTarget(null)
      setToast({ tone: 'error', message: error.message || 'Unable to delete return.' })
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            Returns & Adjustments
          </Badge>
        }
        title="Sales & Purchase Returns"
        description="Manage customer sales returns and supplier purchase returns with inventory stock and payment adjustments."
        actions={
          <PermissionButton
            anyOf={[
              PERMISSIONS.SALES_EDIT,
              PERMISSIONS.ORDERS_EDIT,
              PERMISSIONS.MOVEMENTS_DISPATCH,
              PERMISSIONS.INVENTORY_ADJUST,
            ]}
            size="sm"
            onClick={() => navigate(`${basePath}/returns/new`)}
          >
            <Plus className="h-3.5 w-3.5" />
            Create Return
          </PermissionButton>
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
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="Search Return ID, Transaction ID, or Customer / Supplier..."
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by return type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Return Types</option>
            {RETURN_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by return status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Statuses</option>
            {RETURN_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <input
              type="date"
              aria-label="Return date from"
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
              aria-label="Return date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setCurrentPage(1)
              }}
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            />
          </div>

          {(searchQuery || typeFilter !== 'All' || statusFilter !== 'All' || dateFrom || dateTo) && (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Listing Table */}
      <Card>
        <CardContent className="p-0">
          {paginatedReturns.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <RotateCcw className="mx-auto h-8 w-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-900">No returns found</p>
              <p className="text-xs text-slate-500">
                Adjust filters or create a Sales or Purchase Return.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Return ID</TableHeaderCell>
                <TableHeaderCell>Return Type</TableHeaderCell>
                <TableHeaderCell>Original Transaction ID</TableHeaderCell>
                <TableHeaderCell>Customer / Supplier</TableHeaderCell>
                <TableHeaderCell>Return Date</TableHeaderCell>
                <TableHeaderCell className="text-right">Total Amount</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginatedReturns.map((ret) => {
                  const isSales = ret.returnType === 'Sales Return'
                  const txnHref = isSales
                    ? `${basePath}/invoices/${ret.originalTxnId}`
                    : `${basePath}/orders/${ret.originalTxnId}`

                  return (
                    <TableRow key={ret.id}>
                      <TableCell className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setViewRecord(ret)}
                          className="font-mono text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                        >
                          {ret.id}
                        </button>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getReturnTypeBadgeTone(ret.returnType)}>
                          {ret.returnType}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Link
                          to={txnHref}
                          className="font-mono text-xs font-semibold text-slate-700 hover:text-teal-700 hover:underline"
                        >
                          {ret.originalTxnNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-900">
                        {ret.partyName}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                        {ret.returnDate}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                        {formatCurrencyINR(ret.totalAmount)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getErpReturnStatusTone(ret.status)} dot>
                          {ret.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => setViewRecord(ret)}
                            title="View Return Details"
                            aria-label={`View ${ret.id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {ret.status === 'Pending' && canCreateOrEdit && (
                            <Link
                              to={`${basePath}/returns/${ret.id}/edit`}
                              title="Edit Pending Return"
                              aria-label={`Edit ${ret.id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Link>
                          )}

                          {ret.status === 'Pending' && canApprove && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  setDecisionState({ open: true, record: ret, mode: 'approve' })
                                }
                                title="Approve Return"
                                aria-label={`Approve ${ret.id}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              >
                                <Check className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  setDecisionState({ open: true, record: ret, mode: 'reject' })
                                }
                                title="Reject Return"
                                aria-label={`Reject ${ret.id}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}

                          {ret.status === 'Approved' && canCreateOrEdit && (
                            <button
                              type="button"
                              onClick={() => setCompleteTarget(ret)}
                              title="Complete Return & Update Stock"
                              aria-label={`Complete ${ret.id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 text-teal-700 hover:bg-teal-50 cursor-pointer"
                            >
                              <PackageCheck className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {ret.status === 'Pending' && canCreateOrEdit && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(ret)}
                              title="Delete Pending Return"
                              aria-label={`Delete ${ret.id}`}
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

      <ReturnDetailModal
        open={Boolean(viewRecord)}
        record={viewRecord}
        basePath={basePath}
        onClose={() => setViewRecord(null)}
      />

      <ApproveRejectReturnModal
        open={decisionState.open}
        record={decisionState.record}
        mode={decisionState.mode}
        onClose={() =>
          setDecisionState({ open: false, record: null, mode: 'approve' })
        }
        onConfirm={handleDecisionConfirm}
      />

      <CompleteReturnModal
        key={completeTarget?.id || 'closed-complete-ret'}
        open={Boolean(completeTarget)}
        record={completeTarget}
        onClose={() => setCompleteTarget(null)}
        onConfirm={handleCompleteConfirm}
      />

      <DeleteReturnModal
        open={Boolean(deleteTarget)}
        record={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
      />
    </div>
  )
}
