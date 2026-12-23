import { useMemo, useState } from 'react'
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Eye,
  IndianRupee,
  Pencil,
  Plus,
  Receipt,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react'
import { PermissionButton } from '@/components/PermissionButton'
import {
  DeleteExpenseModal,
  ExpenseDetailModal,
  ExpenseFormModal,
} from '@/components/expenses/ExpenseModals'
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
import { EXPENSE_PAYMENT_STATUSES } from '@/data/mockExpenses'
import { usePermission } from '@/hooks/usePermission'
import {
  createExpense,
  deleteExpense,
  getExpenseStats,
  listExpenseCategories,
  listExpenses,
  updateExpense,
  updateExpenseStatus,
} from '@/services/expenseService'
import { getExpenseStatusTone } from '@/utils/expenseValidation'

export function ExpenseManagementPage() {
  const { matches } = usePermission()
  const canCreateOrEdit = matches(
    [PERMISSIONS.FINANCE_CREATE, PERMISSIONS.FINANCE_MANAGE],
    'any',
  )
  const canDelete = matches([PERMISSIONS.FINANCE_MANAGE], 'any')

  const [refreshTick, setRefreshTick] = useState(0)
  const [toast, setToast] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  const [formModalState, setFormModalState] = useState({ open: false, expense: null })
  const [viewExpense, setViewExpense] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const categories = useMemo(() => {
    void refreshTick
    return listExpenseCategories()
  }, [refreshTick])

  const stats = useMemo(() => {
    void refreshTick
    return getExpenseStats()
  }, [refreshTick])

  const filteredExpenses = useMemo(() => {
    void refreshTick
    return listExpenses({
      search: searchQuery,
      category: categoryFilter,
      paymentStatus: statusFilter,
      dateFrom,
      dateTo,
    })
  }, [refreshTick, searchQuery, categoryFilter, statusFilter, dateFrom, dateTo])

  const totalItems = filteredExpenses.length
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedExpenses = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredExpenses.slice(start, start + pageSize)
  }, [filteredExpenses, safePage, pageSize])

  const handleResetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('All')
    setStatusFilter('All')
    setDateFrom('')
    setDateTo('')
    setCurrentPage(1)
  }

  const handleFilterThisMonth = () => {
    const now = new Date()
    const startOfMonth = `${now.toISOString().slice(0, 7)}-01`
    const endDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0))
      .toISOString()
      .slice(0, 10)
    setStatusFilter('All')
    setCategoryFilter('All')
    setDateFrom(startOfMonth)
    setDateTo(endDay)
    setCurrentPage(1)
  }

  const handleSaveExpense = (payload, editingId) => {
    if (editingId) {
      const updated = updateExpense(editingId, payload)
      setToast({
        tone: 'success',
        message: `Updated expense ${updated.id} (${updated.title}).`,
      })
    } else {
      const created = createExpense(payload)
      setToast({
        tone: 'success',
        message: `Added expense ${created.id} (${formatCurrencyINR(created.amount)}).`,
      })
    }
    setFormModalState({ open: false, expense: null })
    setRefreshTick((t) => t + 1)
  }

  const handleStatusUpdate = (expense, nextStatus) => {
    try {
      const updated = updateExpenseStatus(expense.id, nextStatus)
      setRefreshTick((t) => t + 1)
      if (viewExpense?.id === updated.id) {
        setViewExpense(updated)
      }
      setToast({
        tone: 'success',
        message: `Expense ${updated.id} marked as ${updated.paymentStatus}.`,
      })
    } catch (error) {
      setToast({ tone: 'error', message: error.message || 'Unable to update status.' })
    }
  }

  const handleConfirmDelete = (target) => {
    try {
      const res = deleteExpense(target.id)
      setDeleteTarget(null)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Deleted expense ${res.deletedId} (${res.title}).`,
      })
    } catch (error) {
      setDeleteTarget(null)
      setToast({ tone: 'error', message: error.message || 'Could not delete expense.' })
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            Operating Costs
          </Badge>
        }
        title="Expense Management"
        description="Track operational warehouse, utility, payroll, and transport expenses."
        actions={
          <PermissionButton
            anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.FINANCE_MANAGE]}
            size="sm"
            onClick={() => setFormModalState({ open: true, expense: null })}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Expense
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

      {/* 1. Expense Dashboard Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          className="cursor-pointer transition-all hover:border-slate-300"
          onClick={handleResetFilters}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total Expenses
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-950">
                {formatCurrencyINR(stats.totalExpenses)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.totalCount} records
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <IndianRupee className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-emerald-300"
          onClick={() => {
            setStatusFilter('Paid')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                Paid Expenses
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-950">
                {formatCurrencyINR(stats.paidExpenses)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.paidCount} settled
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-amber-300"
          onClick={() => {
            setStatusFilter('Pending')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                Pending Expenses
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-950">
                {formatCurrencyINR(stats.pendingExpenses)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.pendingCount} awaiting payment
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock3 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-teal-300"
          onClick={handleFilterThisMonth}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-600">
                Total Expenses This Month
              </p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-950">
                {formatCurrencyINR(stats.thisMonthExpenses)}
              </p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {stats.thisMonthCount} in {stats.currentMonthPrefix}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <CalendarDays className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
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
              placeholder="Search by expense title..."
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by payment status"
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value)
              setCurrentPage(1)
            }}
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
          >
            <option value="All">All Statuses</option>
            {EXPENSE_PAYMENT_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <input
              type="date"
              aria-label="Expense date from"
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
              aria-label="Expense date to"
              value={dateTo}
              onChange={(e) => {
                setDateTo(e.target.value)
                setCurrentPage(1)
              }}
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs text-slate-700"
            />
          </div>

          {(searchQuery ||
            categoryFilter !== 'All' ||
            statusFilter !== 'All' ||
            dateFrom ||
            dateTo) && (
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Expense Listing */}
      <Card>
        <CardContent className="p-0">
          {paginatedExpenses.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Receipt className="mx-auto h-8 w-8 text-slate-400" />
              <p className="text-sm font-semibold text-slate-900">No expenses found</p>
              <p className="text-xs text-slate-500">
                Adjust filters or record a new business expense.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Expense ID</TableHeaderCell>
                <TableHeaderCell>Expense Title</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                <TableHeaderCell>Expense Date</TableHeaderCell>
                <TableHeaderCell>Payment Method</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginatedExpenses.map((expense) => (
                  <TableRow key={expense.id}>
                    <TableCell className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setViewExpense(expense)}
                        className="font-mono text-xs font-semibold text-teal-700 hover:underline cursor-pointer"
                      >
                        {expense.id}
                      </button>
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-slate-900">
                      {expense.title}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone="neutral">{expense.category}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                      {formatCurrencyINR(expense.amount)}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                      {expense.expenseDate}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                      {expense.paymentMethod}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone={getExpenseStatusTone(expense.paymentStatus)} dot>
                        {expense.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setViewExpense(expense)}
                          title="View Expense Details"
                          aria-label={`View ${expense.id}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {canCreateOrEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                setFormModalState({ open: true, expense })
                              }
                              title="Edit Expense"
                              aria-label={`Edit ${expense.id}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>

                            {expense.paymentStatus === 'Pending' ? (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(expense, 'Paid')}
                                title="Mark as Paid"
                                aria-label={`Mark ${expense.id} as Paid`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-emerald-200 text-emerald-700 hover:bg-emerald-50 cursor-pointer"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleStatusUpdate(expense, 'Pending')}
                                title="Update Status to Pending"
                                aria-label={`Mark ${expense.id} as Pending`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-200 text-amber-700 hover:bg-amber-50 cursor-pointer"
                              >
                                <RefreshCw className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </>
                        )}

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(expense)}
                            title="Delete Expense"
                            aria-label={`Delete ${expense.id}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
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

      <ExpenseFormModal
        key={
          formModalState.expense?.id ||
          (formModalState.open ? 'new-expense' : 'closed-expense')
        }
        open={formModalState.open}
        expense={formModalState.expense}
        onClose={() => setFormModalState({ open: false, expense: null })}
        onSave={handleSaveExpense}
      />

      <ExpenseDetailModal
        open={Boolean(viewExpense)}
        expense={viewExpense}
        canUpdateStatus={canCreateOrEdit}
        onStatusChange={handleStatusUpdate}
        onClose={() => setViewExpense(null)}
      />

      <DeleteExpenseModal
        open={Boolean(deleteTarget)}
        expense={deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
