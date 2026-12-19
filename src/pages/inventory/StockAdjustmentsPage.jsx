import { useMemo, useState } from 'react'
import { Download, Plus, Search, SlidersHorizontal, X } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import { StockAdjustmentModal } from '@/components/inventory/StockAdjustmentModal'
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
import { ADJUSTMENT_TYPES } from '@/data/mockInventory'
import { useAuth } from '@/hooks/useAuth'
import {
  createStockAdjustment,
  exportInventoryCsv,
  filterRecordsByDate,
  listStockAdjustments,
} from '@/services/inventoryService'
import { listWarehouses } from '@/services/warehouseService'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom' },
]

function getAdjustmentTone(type) {
  if (type === 'Increase Stock' || type === 'Opening Stock') return 'success'
  if (type === 'Damaged Stock') return 'warning'
  if (type === 'Lost Stock' || type === 'Expired Stock' || type === 'Decrease Stock') return 'danger'
  return 'info'
}

export function StockAdjustmentsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.name || 'Aarav Mehta'

  const [adjustments, setAdjustments] = useState(() => listStockAdjustments())
  const warehouses = useMemo(() => listWarehouses(), [])

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const [modalOpen, setModalOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const refreshData = () => {
    setAdjustments(listStockAdjustments())
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const dated = filterRecordsByDate(adjustments, 'adjustmentDate', {
      dateRange,
      customStart,
      customEnd,
    })

    return dated.filter((a) => {
      const matchSearch =
        !q ||
        a.adjustmentNumber.toLowerCase().includes(q) ||
        a.productName.toLowerCase().includes(q) ||
        a.sku.toLowerCase().includes(q) ||
        (a.reason || '').toLowerCase().includes(q)
      const matchType = typeFilter === 'All' || a.adjustmentType === typeFilter
      const matchWh = warehouseFilter === 'All' || a.warehouseId === warehouseFilter
      return matchSearch && matchType && matchWh
    })
  }, [adjustments, searchQuery, typeFilter, warehouseFilter, dateRange, customStart, customEnd])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const handleConfirmAdjustment = (payload) => {
    const rec = createStockAdjustment(payload, actorName)
    refreshData()
    setModalOpen(false)
    setToast({
      tone: 'success',
      message: `${rec.adjustmentNumber} applied (${rec.productName}: ${rec.previousQty} → ${rec.newQty}) and logged to ledger.`,
    })
  }

  const handleExport = () => {
    const headers = [
      'Adjustment No',
      'Date',
      'Product',
      'SKU',
      'Warehouse',
      'Type',
      'Previous Qty',
      'Adjustment Qty',
      'New Qty',
      'Reason',
      'Performed By',
    ]
    const rows = filtered.map((a) => [
      a.adjustmentNumber,
      a.adjustmentDate,
      a.productName,
      a.sku,
      a.warehouseName,
      a.adjustmentType,
      a.previousQty,
      a.adjustmentQty,
      a.newQty,
      a.reason,
      a.performedBy,
    ])
    exportInventoryCsv(headers, rows, 'stock-adjustments.csv')
    setToast({ tone: 'info', message: `Exported ${filtered.length} adjustment records.` })
  }

  const hasFilters =
    Boolean(searchQuery) || typeFilter !== 'All' || warehouseFilter !== 'All' || dateRange !== 'all'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Adjustments"
        description="Record stock count corrections and damaged units."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
            <PermissionGate anyOf={[PERMISSIONS.INVENTORY_ADJUST, PERMISSIONS.MOVEMENTS_CYCLE_COUNT]}>
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                New Adjustment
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

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <SlidersHorizontal className="h-4 w-4 text-teal-600" />
              <CardTitle>Adjustment Register</CardTitle>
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
                  placeholder="Search no., SKU, product..."
                  className="h-9 w-56 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Types</option>
                {ADJUSTMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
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

              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                {DATE_PRESETS.map((p) => (
                  <option key={p.value} value={p.value}>
                    {p.label}
                  </option>
                ))}
              </select>

              {dateRange === 'custom' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 px-2.5 text-xs"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 px-2.5 text-xs"
                  />
                </div>
              )}

              {hasFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSearchQuery('')
                    setTypeFilter('All')
                    setWarehouseFilter('All')
                    setDateRange('all')
                    setCustomStart('')
                    setCustomEnd('')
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
              <SlidersHorizontal className="h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No stock adjustments match your filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust filter criteria or create a new cycle count / stock adjustment.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Adjustment #</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell className="text-right">Previous</TableHeaderCell>
                <TableHeaderCell className="text-right">Delta Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">New Sellable</TableHeaderCell>
                <TableHeaderCell>Reason</TableHeaderCell>
                <TableHeaderCell>By</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((adj) => (
                  <TableRow key={adj.id}>
                    <TableCell className="font-mono text-xs font-semibold text-slate-900">
                      {adj.adjustmentNumber}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{adj.adjustmentDate}</TableCell>
                    <TableCell>
                      <div className="text-xs font-semibold text-slate-900">{adj.productName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{adj.sku}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{adj.warehouseName}</TableCell>
                    <TableCell>
                      <Badge tone={getAdjustmentTone(adj.adjustmentType)}>{adj.adjustmentType}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-600">
                      {adj.previousQty}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-900">
                      {adj.adjustmentQty}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-950">
                      {adj.newQty}
                    </TableCell>
                    <TableCell className="max-w-[220px] truncate text-xs text-slate-600">
                      {adj.reason}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{adj.performedBy}</TableCell>
                  </TableRow>
                ))}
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

      {modalOpen && (
        <StockAdjustmentModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          onConfirmAdjustment={handleConfirmAdjustment}
        />
      )}
    </div>
  )
}
