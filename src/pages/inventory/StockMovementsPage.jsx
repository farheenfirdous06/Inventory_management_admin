import { useMemo, useState } from 'react'
import { Download, Eye, History, Lock, Search, X } from 'lucide-react'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Modal,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { MOVEMENT_TYPES } from '@/data/mockInventory'
import { useAuth } from '@/hooks/useAuth'
import {
  exportInventoryCsv,
  filterRecordsByDate,
  listStockMovements,
} from '@/services/inventoryService'
import { listProducts } from '@/services/productService'
import { listWarehouses } from '@/services/warehouseService'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom' },
]

function getMovementTone(type) {
  if (type === 'Purchase Received' || type === 'Sales Return' || type === 'Warehouse Transfer In' || type === 'Opening Stock') {
    return 'success'
  }
  if (type === 'Sales Dispatched' || type === 'Warehouse Transfer Out') return 'info'
  if (type === 'Damaged Stock') return 'warning'
  if (type === 'Lost Stock' || type === 'Expired Stock') return 'danger'
  return 'neutral'
}

export function StockMovementsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const movements = useMemo(() => listStockMovements(), [])
  const products = useMemo(() => listProducts(), [])
  const warehouses = useMemo(() => listWarehouses(), [])

  const [searchQuery, setSearchQuery] = useState('')
  const [productFilter, setProductFilter] = useState('All')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')
  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [sortOrder, setSortOrder] = useState('newest')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 12

  const [selectedMovement, setSelectedMovement] = useState(null)
  const [toast, setToast] = useState(null)

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const dated = filterRecordsByDate(movements, 'timestamp', {
      dateRange,
      customStart,
      customEnd,
    })

    const matched = dated.filter((m) => {
      const matchSearch =
        !q ||
        m.transactionId.toLowerCase().includes(q) ||
        m.productName.toLowerCase().includes(q) ||
        m.sku.toLowerCase().includes(q) ||
        (m.referenceNumber || '').toLowerCase().includes(q)
      const matchProd = productFilter === 'All' || m.productId === productFilter
      const matchWh = warehouseFilter === 'All' || m.warehouseId === warehouseFilter
      const matchType = typeFilter === 'All' || m.movementType === typeFilter
      return matchSearch && matchProd && matchWh && matchType
    })

    return [...matched].sort((a, b) =>
      sortOrder === 'oldest'
        ? (a.timestamp || '').localeCompare(b.timestamp || '')
        : (b.timestamp || '').localeCompare(a.timestamp || ''),
    )
  }, [
    movements,
    searchQuery,
    productFilter,
    warehouseFilter,
    typeFilter,
    dateRange,
    customStart,
    customEnd,
    sortOrder,
  ])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const handleExport = () => {
    const headers = [
      'Transaction ID',
      'Timestamp',
      'Product',
      'SKU',
      'Warehouse',
      'Movement Type',
      'Qty In',
      'Qty Out',
      'Previous Stock',
      'Updated Stock',
      'Reference',
      'Performed By',
    ]
    const rows = filtered.map((m) => [
      m.transactionId,
      m.timestamp,
      m.productName,
      m.sku,
      m.warehouseName,
      m.movementType,
      m.qtyIn,
      m.qtyOut,
      m.previousStock,
      m.updatedStock,
      m.referenceNumber,
      m.performedBy,
    ])
    exportInventoryCsv(headers, rows, 'stock-movement-ledger.csv')
    setToast({ tone: 'info', message: `Exported ${filtered.length} immutable movement records.` })
  }

  const hasFilters =
    Boolean(searchQuery) ||
    productFilter !== 'All' ||
    warehouseFilter !== 'All' ||
    typeFilter !== 'All' ||
    dateRange !== 'all'

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Movement History"
        description="Log of all stock receipts, dispatches, transfers, and adjustments."
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export Ledger CSV
          </Button>
        }
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="h-4 w-4 text-teal-600" />
                <CardTitle>Audit Ledger</CardTitle>
                <Badge tone="neutral">{filtered.length}</Badge>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
                <Lock className="h-3 w-3" />
                Read-Only Ledger
              </span>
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
                  placeholder="Search ID, SKU, reference..."
                  className="h-9 w-52 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={productFilter}
                onChange={(e) => {
                  setProductFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 max-w-[180px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Products</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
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
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Movement Types</option>
                {MOVEMENT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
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

              <select
                value={sortOrder}
                onChange={(e) => setSortOrder(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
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
                    setProductFilter('All')
                    setWarehouseFilter('All')
                    setTypeFilter('All')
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
            <div className="py-14 text-center">
              <History className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No ledger transactions found
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Transaction ID</TableHeaderCell>
                <TableHeaderCell>Date & Time</TableHeaderCell>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell className="text-right">In</TableHeaderCell>
                <TableHeaderCell className="text-right">Out</TableHeaderCell>
                <TableHeaderCell className="text-right">Prev → New</TableHeaderCell>
                <TableHeaderCell>Reference</TableHeaderCell>
                <TableHeaderCell>By</TableHeaderCell>
                <TableHeaderCell className="text-right">Detail</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((m) => (
                  <TableRow key={m.id}>
                    <TableCell className="font-mono text-[11px] font-semibold text-slate-900">
                      {m.transactionId}
                    </TableCell>
                    <TableCell className="text-[11px] text-slate-600">
                      {m.timestamp ? m.timestamp.slice(0, 16).replace('T', ' ') : ''}
                    </TableCell>
                    <TableCell>
                      <div className="text-xs font-semibold text-slate-900">{m.productName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{m.sku}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{m.warehouseName}</TableCell>
                    <TableCell>
                      <Badge tone={getMovementTone(m.movementType)}>{m.movementType}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-emerald-700">
                      {m.qtyIn > 0 ? `+${m.qtyIn}` : '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-rose-700">
                      {m.qtyOut > 0 ? `-${m.qtyOut}` : '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs font-medium text-slate-800">
                      {m.previousStock} → <span className="font-bold">{m.updatedStock}</span>
                    </TableCell>
                    <TableCell className="font-mono text-[11px] text-slate-600">
                      {m.referenceNumber || m.relatedOrderId || '—'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{m.performedBy}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="xs"
                        variant="ghost"
                        onClick={() => setSelectedMovement(m)}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                    </TableCell>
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

      <Modal
        open={Boolean(selectedMovement)}
        onClose={() => setSelectedMovement(null)}
        title={`Ledger Transaction ${selectedMovement?.transactionId || ''}`}
        description="Immutable stock movement record"
        footer={
          <Button variant="outline" onClick={() => setSelectedMovement(null)}>
            Close
          </Button>
        }
      >
        {selectedMovement && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Product</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {selectedMovement.productName} ({selectedMovement.sku})
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Warehouse</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {selectedMovement.warehouseName}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Movement Type</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                {selectedMovement.movementType}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Stock Delta</p>
              <p className="mt-0.5 font-semibold text-slate-900">
                Prev {selectedMovement.previousStock} → New {selectedMovement.updatedStock} (+
                {selectedMovement.qtyIn} / -{selectedMovement.qtyOut})
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Related Reference</p>
              <p className="mt-0.5 font-mono font-semibold text-slate-900">
                {selectedMovement.relatedOrderType || 'Inventory'}:{' '}
                {selectedMovement.relatedOrderId || selectedMovement.referenceNumber || '—'}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Performed By</p>
              <p className="mt-0.5 font-semibold text-slate-900">{selectedMovement.performedBy}</p>
            </div>
            <div className="col-span-2 rounded-xl bg-slate-50 p-3">
              <p className="text-slate-400">Notes</p>
              <p className="mt-0.5 text-slate-700">{selectedMovement.notes || '—'}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
