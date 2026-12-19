import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeftRight,
  CheckCircle2,
  Download,
  Eye,
  PackageCheck,
  Plus,
  Search,
  Send,
  Truck,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import {
  ReceiveTransferModal,
  TransferFormModal,
} from '@/components/inventory/StockTransferModals'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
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
import { TRANSFER_STATUSES } from '@/data/mockInventory'
import { useAuth } from '@/hooks/useAuth'
import {
  approveStockTransfer,
  createStockTransfer,
  dispatchStockTransfer,
  exportInventoryCsv,
  listStockTransfers,
  receiveStockTransfer,
  updateStockTransfer,
} from '@/services/inventoryService'
import { listWarehouses } from '@/services/warehouseService'
import { getTransferStatusTone } from '@/utils/inventoryValidation'

export function StockTransfersPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.name || 'Aarav Mehta'

  const [transfers, setTransfers] = useState(() => listStockTransfers())
  const warehouses = useMemo(() => listWarehouses(), [])

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const [createOpen, setCreateOpen] = useState(false)
  const [editingTransfer, setEditingTransfer] = useState(null)
  const [receivingTransfer, setReceivingTransfer] = useState(null)
  const [toast, setToast] = useState(null)

  const refreshData = () => {
    setTransfers(listStockTransfers())
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return transfers.filter((t) => {
      const matchSearch =
        !q ||
        t.transferNumber.toLowerCase().includes(q) ||
        t.sourceWarehouseName.toLowerCase().includes(q) ||
        t.destinationWarehouseName.toLowerCase().includes(q) ||
        (t.items || []).some((i) => i.productName.toLowerCase().includes(q))
      const matchStatus = statusFilter === 'All' || t.status === statusFilter
      const matchWh =
        warehouseFilter === 'All' ||
        t.sourceWarehouseId === warehouseFilter ||
        t.destinationWarehouseId === warehouseFilter
      return matchSearch && matchStatus && matchWh
    })
  }, [transfers, searchQuery, statusFilter, warehouseFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const inTransitCount = useMemo(
    () =>
      transfers.filter((t) => ['In Transit', 'Partially Received'].includes(t.status)).length,
    [transfers],
  )

  const handleSaveTransfer = (formData, { asDraft, editingId }) => {
    if (editingId) {
      const updated = updateStockTransfer(editingId, formData, { submit: !asDraft, actorName })
      setToast({ tone: 'success', message: `${updated.transferNumber} updated (${updated.status}).` })
      setEditingTransfer(null)
    } else {
      const created = createStockTransfer(formData, { asDraft, actorName })
      setToast({ tone: 'success', message: `${created.transferNumber} created (${created.status}).` })
      setCreateOpen(false)
    }
    refreshData()
  }

  const handleQuickApprove = (trf) => {
    try {
      const updated = approveStockTransfer(trf.id, actorName)
      refreshData()
      setToast({ tone: 'success', message: `${updated.transferNumber} approved for dispatch.` })
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleQuickDispatch = (trf) => {
    try {
      const updated = dispatchStockTransfer(trf.id, actorName)
      refreshData()
      setToast({
        tone: 'info',
        message: `${updated.transferNumber} dispatched. Source stock deducted and moved to In Transit.`,
      })
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleConfirmReceive = (transferId, payload) => {
    const updated = receiveStockTransfer(transferId, payload, actorName)
    refreshData()
    setReceivingTransfer(null)
    setToast({
      tone: 'success',
      message: `${updated.transferNumber} receipt recorded (${updated.status}). Destination inventory updated.`,
    })
  }

  const handleExport = () => {
    const headers = [
      'Transfer #',
      'Date',
      'Source Warehouse',
      'Destination Warehouse',
      'Items',
      'Total Qty',
      'Status',
      'Reason',
    ]
    const rows = filtered.map((t) => [
      t.transferNumber,
      t.transferDate,
      t.sourceWarehouseName,
      t.destinationWarehouseName,
      (t.items || []).length,
      (t.items || []).reduce((s, i) => s + i.transferQty, 0),
      t.status,
      t.reason,
    ])
    exportInventoryCsv(headers, rows, 'stock-transfers.csv')
    setToast({ tone: 'info', message: `Exported ${filtered.length} stock transfers.` })
  }

  const hasFilters =
    Boolean(searchQuery) || statusFilter !== 'All' || warehouseFilter !== 'All'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Transfers"
        description="Move stock between warehouses."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <PermissionGate anyOf={[PERMISSIONS.MOVEMENTS_TRANSFER]}>
              <Button size="sm" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create Transfer
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner
          tone={toast.tone}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Total Transfers
            </p>
            <p className="mt-1 text-2xl font-bold text-slate-950">{transfers.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
              In Transit / Partial Receipt
            </p>
            <p className="mt-1 text-2xl font-bold text-amber-700">{inTransitCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Completed Transfers
            </p>
            <p className="mt-1 text-2xl font-bold text-emerald-700">
              {transfers.filter((t) => t.status === 'Completed').length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <ArrowLeftRight className="h-4 w-4 text-teal-600" />
              <CardTitle>Transfer Orders</CardTitle>
              <Badge tone="neutral">{filtered.length}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search transfer # or product..."
                  className="h-9 w-56 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Statuses</option>
                {TRANSFER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={warehouseFilter}
                onChange={(e) => {
                  setWarehouseFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Warehouses</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('')
                    setStatusFilter('All')
                    setWarehouseFilter('All')
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginated.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Truck className="h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">No stock transfers found</p>
              <p className="mt-1 text-xs text-slate-500">
                Create an inter-warehouse stock transfer or clear filters.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Transfer #</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Route (Source → Destination)</TableHeaderCell>
                <TableHeaderCell className="text-right">Qty / Received</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((t) => {
                  const totalQty = (t.items || []).reduce((s, i) => s + i.transferQty, 0)
                  const recQty = (t.items || []).reduce(
                    (s, i) => s + (i.receivedQty || 0) + (i.damagedQty || 0),
                    0,
                  )
                  return (
                    <TableRow key={t.id}>
                      <TableCell>
                        <Link
                          to={`${basePath}/movements/transfers/${t.id}`}
                          className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                        >
                          {t.transferNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">{t.transferDate}</TableCell>
                      <TableCell>
                        <div className="text-xs font-semibold text-slate-900">
                          {t.sourceWarehouseName} → {t.destinationWarehouseName}
                        </div>
                        <div className="text-[11px] text-slate-500">{t.reason}</div>
                      </TableCell>
                      <TableCell className="text-right text-xs">
                        <span className="font-semibold text-slate-900">{totalQty}</span>
                        <span className="text-slate-400"> / {recQty}</span>
                      </TableCell>
                      <TableCell>
                        <Badge tone={getTransferStatusTone(t.status)}>{t.status}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1.5">
                          <PermissionGate anyOf={[PERMISSIONS.MOVEMENTS_TRANSFER]}>
                            {t.status === 'Draft' && (
                              <Button
                                size="xs"
                                variant="outline"
                                onClick={() => setEditingTransfer(t)}
                              >
                                Edit Draft
                              </Button>
                            )}
                            {['Draft', 'Pending Approval'].includes(t.status) && (
                              <Button
                                size="xs"
                                variant="secondary"
                                onClick={() => handleQuickApprove(t)}
                              >
                                <CheckCircle2 className="h-3 w-3" />
                                Approve
                              </Button>
                            )}
                            {t.status === 'Approved' && (
                              <Button
                                size="xs"
                                onClick={() => handleQuickDispatch(t)}
                              >
                                <Send className="h-3 w-3" />
                                Dispatch
                              </Button>
                            )}
                            {['In Transit', 'Partially Received'].includes(t.status) && (
                              <Button
                                size="xs"
                                onClick={() => setReceivingTransfer(t)}
                              >
                                <PackageCheck className="h-3 w-3" />
                                Receive
                              </Button>
                            )}
                          </PermissionGate>

                          <Link to={`${basePath}/movements/transfers/${t.id}`}>
                            <Button size="xs" variant="ghost">
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>

      {createOpen && (
        <TransferFormModal
          open={createOpen}
          onClose={() => setCreateOpen(false)}
          onSaveTransfer={handleSaveTransfer}
        />
      )}

      {editingTransfer && (
        <TransferFormModal
          open={Boolean(editingTransfer)}
          transfer={editingTransfer}
          onClose={() => setEditingTransfer(null)}
          onSaveTransfer={handleSaveTransfer}
        />
      )}

      {receivingTransfer && (
        <ReceiveTransferModal
          transfer={receivingTransfer}
          onClose={() => setReceivingTransfer(null)}
          onConfirmReceive={handleConfirmReceive}
        />
      )}
    </div>
  )
}
