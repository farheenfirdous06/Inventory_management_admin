import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeftRight,
  Boxes,
  CheckCircle2,
  Download,
  Eye,
  IndianRupee,
  Lock,
  PackageX,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Warehouse,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  InventoryValueChartCard,
  MonthlyMovementChartCard,
  StockOverviewChartCard,
} from '@/components/inventory/InventoryCharts'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import { StockAdjustmentModal } from '@/components/inventory/StockAdjustmentModal'
import { TransferFormModal } from '@/components/inventory/StockTransferModals'
import { ProductThumbnail } from '@/components/products/ProductThumbnail'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import { listCategories } from '@/services/categoryService'
import {
  createStockAdjustment,
  createStockTransfer,
  exportInventoryCsv,
  getInventoryDashboardStats,
  listProductStockSummaries,
  updateStockTransfer,
} from '@/services/inventoryService'
import { listWarehouses } from '@/services/warehouseService'
import { getStockStatusTone } from '@/utils/inventoryValidation'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: '7 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom' },
]

const SORT_OPTIONS = [
  { value: 'name-asc', label: 'Product: A → Z' },
  { value: 'avail-asc', label: 'Available Stock: Low → High' },
  { value: 'avail-desc', label: 'Available Stock: High → Low' },
  { value: 'value-desc', label: 'Stock Value: High → Low' },
  { value: 'updated-desc', label: 'Recently Updated' },
]

export function InventoryDashboardPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [stockList, setStockList] = useState(() => listProductStockSummaries())
  const categories = useMemo(() => listCategories().filter((c) => !c.parentId), [])
  const warehouses = useMemo(() => listWarehouses(), [])

  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('2026-12-01')
  const [customEnd, setCustomEnd] = useState('2026-12-31')

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('name-asc')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)

  const [adjustModal, setAdjustModal] = useState({ open: false, productId: '' })
  const [transferModal, setTransferModal] = useState({ open: false, productId: '' })
  const [notice, setNotice] = useState('')

  const stats = useMemo(
    () => getInventoryDashboardStats({ dateRange, customStart, customEnd }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stockList, dateRange, customStart, customEnd],
  )

  const reload = () => setStockList(listProductStockSummaries())

  const filteredStock = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const scoped = stockList
      .map((p) => {
        if (warehouseFilter === 'All') return p
        const whBal = p.warehouseBalances.find((b) => b.warehouseId === warehouseFilter)
        if (!whBal) return null
        return {
          ...p,
          sellableQty: whBal.sellableQty,
          availableQty: whBal.availableQty,
          reservedQty: whBal.reservedQty,
          damagedQty: whBal.damagedQty,
          totalPhysicalQty: whBal.totalPhysicalQty,
          stockValue: whBal.stockValue,
          scopedWarehouseName: whBal.warehouseName,
        }
      })
      .filter(Boolean)
      .filter((p) => {
        const matchSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.sku.toLowerCase().includes(q) ||
          (p.barcode || '').toLowerCase().includes(q)
        const matchCat = categoryFilter === 'All' || p.categoryId === categoryFilter
        const matchStatus = statusFilter === 'All' || p.stockStatus === statusFilter
        return matchSearch && matchCat && matchStatus
      })

    return [...scoped].sort((a, b) => {
      switch (sortBy) {
        case 'avail-asc':
          return a.availableQty - b.availableQty
        case 'avail-desc':
          return b.availableQty - a.availableQty
        case 'value-desc':
          return b.stockValue - a.stockValue
        case 'updated-desc':
          return (b.lastStockUpdate || '').localeCompare(a.lastStockUpdate || '')
        case 'name-asc':
        default:
          return a.name.localeCompare(b.name)
      }
    })
  }, [stockList, searchQuery, categoryFilter, warehouseFilter, statusFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredStock.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedStock = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredStock.slice(start, start + pageSize)
  }, [filteredStock, safePage, pageSize])

  const hasFilters =
    Boolean(searchQuery) ||
    categoryFilter !== 'All' ||
    warehouseFilter !== 'All' ||
    statusFilter !== 'All'

  const resetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('All')
    setWarehouseFilter('All')
    setStatusFilter('All')
    setCurrentPage(1)
  }

  const kpiCards = [
    { label: 'Total Products', value: stats.kpis.totalProducts, icon: Boxes, onClick: resetFilters, style: 'from-indigo-50/70 via-white to-white border-indigo-200/70', iconStyle: 'bg-indigo-600 text-white' },
    { label: 'Total Physical Stock', value: stats.kpis.totalStockQuantity, icon: CheckCircle2, onClick: resetFilters, style: 'from-slate-100/80 via-white to-white border-slate-200', iconStyle: 'bg-slate-800 text-white' },
    { label: 'Available Stock', value: stats.kpis.availableStock, icon: Boxes, onClick: () => setStatusFilter('In Stock'), style: 'from-emerald-50/70 via-white to-white border-emerald-200/70', iconStyle: 'bg-emerald-600 text-white' },
    { label: 'Reserved Stock', value: stats.kpis.reservedStock, icon: Lock, onClick: resetFilters, style: 'from-sky-50/70 via-white to-white border-sky-200/70', iconStyle: 'bg-sky-600 text-white' },
    { label: 'Low Stock Products', value: stats.kpis.lowStockCount, icon: AlertTriangle, onClick: () => setStatusFilter('Low Stock'), style: 'from-amber-50/80 via-white to-white border-amber-200/80', iconStyle: 'bg-amber-500 text-white' },
    { label: 'Out of Stock', value: stats.kpis.outOfStockCount, icon: PackageX, onClick: () => setStatusFilter('Out of Stock'), style: 'from-rose-50/70 via-white to-white border-rose-200/70', iconStyle: 'bg-rose-600 text-white' },
    { label: 'Damaged Stock', value: stats.kpis.damagedStock, icon: ShieldAlert, onClick: resetFilters, style: 'from-rose-50/60 via-white to-white border-rose-200/70', iconStyle: 'bg-rose-500 text-white' },
    { label: 'Total Inventory Value', value: formatCurrencyINR(stats.kpis.totalInventoryValue), icon: IndianRupee, onClick: resetFilters, style: 'from-teal-50/70 via-white to-white border-teal-200/70', iconStyle: 'bg-teal-600 text-white' },
    { label: 'Total Warehouses', value: stats.kpis.totalWarehouses, icon: Warehouse, onClick: resetFilters, style: 'from-indigo-50/60 via-white to-white border-indigo-200/70', iconStyle: 'bg-indigo-500 text-white' },
  ]

  const handleExportStock = () => {
    exportInventoryCsv(
      ['Product', 'SKU', 'Barcode', 'Category', 'Total Physical', 'Available', 'Reserved', 'Damaged', 'Min', 'Max', 'Stock Value (INR)', 'Status'],
      filteredStock.map((p) => [
        p.name,
        p.sku,
        p.barcode,
        p.category,
        p.totalPhysicalQty,
        p.availableQty,
        p.reservedQty,
        p.damagedQty,
        p.minStockLevel,
        p.maxStockLevel,
        p.stockValue,
        p.stockStatus,
      ]),
      'stockflow-inventory-levels.csv',
    )
    setNotice(`Exported ${filteredStock.length} stock record(s) to CSV.`)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory & Stock"
        description="Stock balances and movement across warehouses."
        actions={
          <>
            <PermissionGate anyOf={[PERMISSIONS.MOVEMENTS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button variant="outline" size="sm" onClick={handleExportStock}>
                <Download className="h-3.5 w-3.5" />
                Export Stock
              </Button>
            </PermissionGate>
            <PermissionGate requires={PERMISSIONS.INVENTORY_ADJUST}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setAdjustModal({ open: true, productId: '' })}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Adjust Stock
              </Button>
            </PermissionGate>
            <PermissionGate requires={PERMISSIONS.MOVEMENTS_TRANSFER}>
              <Button
                size="sm"
                onClick={() => setTransferModal({ open: true, productId: '' })}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                New Transfer
              </Button>
            </PermissionGate>
          </>
        }
      />

      <InventorySubNav basePath={basePath} />

      {notice && <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      {/* Date Range Filter */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {DATE_PRESETS.map((p) => (
            <button
              key={p.value}
              type="button"
              onClick={() => setDateRange(p.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                dateRange === p.value ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        {dateRange === 'custom' && (
          <div className="flex items-center gap-2 text-xs">
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="h-8 rounded-lg border border-slate-200 px-2" />
            <span className="text-slate-400">to</span>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="h-8 rounded-lg border border-slate-200 px-2" />
          </div>
        )}
      </div>

      {/* 9 KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9">
        {kpiCards.map((card, i) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              style={{ animationDelay: `${i * 25}ms` }}
              className={`animate-sf-card rounded-2xl border bg-gradient-to-br p-3.5 text-left shadow-xs transition-all hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${card.style}`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="text-[11px] font-medium text-slate-600 leading-tight">
                  {card.label}
                </span>
                <div className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${card.iconStyle}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <p className="mt-1.5 font-mono text-base font-bold tabular-nums text-slate-950 truncate">
                {card.value}
              </p>
            </button>
          )
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-3">
        <StockOverviewChartCard data={stats.stockOverviewChart} totalProducts={stats.kpis.totalProducts} />
        <InventoryValueChartCard data={stats.inventoryValueChart} totalValue={stats.kpis.totalInventoryValue} />
        <MonthlyMovementChartCard
          data={stats.monthlyMovements}
          stockIn={stats.kpis.totalStockIn}
          stockOut={stats.kpis.totalStockOut}
        />
      </div>

      {/* Summary Panels: Low Stock, Top Stocked, Warehouse Summary, Recent Activities */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Low & Out-of-Stock Attention</CardTitle>
            <CardDescription>Products at or below minimum stock thresholds</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.lowStockProducts.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">All SKUs are healthy.</p>
            ) : (
              stats.lowStockProducts.map((p) => (
                <Link
                  key={p.id}
                  to={`${basePath}/movements/stock/${p.id}`}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs hover:bg-white"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-900">{p.name}</p>
                    <p className="font-mono text-[11px] text-slate-400">
                      {p.sku} • Min: {p.minStockLevel}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-slate-900">{p.availableQty} avail</span>
                    <Badge tone={getStockStatusTone(p.stockStatus)}>{p.stockStatus}</Badge>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Warehouse Stock Summary</CardTitle>
            <CardDescription>Facility capacity utilization and sellable stock value</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {stats.warehouseSummary.map((wh) => (
              <Link
                key={wh.id}
                to={`${basePath}/warehouses/${wh.id}`}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs hover:bg-white"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900 truncate">{wh.name}</span>
                    <Badge tone={wh.status === 'Active' ? 'success' : 'neutral'}>{wh.status}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    {wh.skuCount} SKUs • {wh.availableUnits} avail • {wh.utilizationPercent}% capacity
                  </p>
                </div>
                <span className="font-mono font-semibold text-teal-700 shrink-0">
                  {formatCurrencyINR(wh.stockValue)}
                </span>
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Stock Level Listing */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Stock Level Management</CardTitle>
              <CardDescription>
                Live product-wise and warehouse-filtered inventory balances
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button
                variant={statusFilter === 'Low Stock' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setStatusFilter(statusFilter === 'Low Stock' ? 'All' : 'Low Stock')
                  setCurrentPage(1)
                }}
              >
                Low Stock ({stats.kpis.lowStockCount})
              </Button>
              <Button
                variant={statusFilter === 'Out of Stock' ? 'danger' : 'outline'}
                size="sm"
                onClick={() => {
                  setStatusFilter(statusFilter === 'Out of Stock' ? 'All' : 'Out of Stock')
                  setCurrentPage(1)
                }}
              >
                Out of Stock ({stats.kpis.outOfStockCount})
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by product name, SKU, or barcode..."
                className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filter by category"
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={warehouseFilter}
                onChange={(e) => {
                  setWarehouseFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filter by warehouse"
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                <option value="All">All Warehouses</option>
                {warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                aria-label="Filter by stock status"
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                <option value="All">All Stock Statuses</option>
                <option value="In Stock">In Stock</option>
                <option value="Low Stock">Low Stock</option>
                <option value="Out of Stock">Out of Stock</option>
                <option value="Overstocked">Overstocked</option>
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort stock"
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>

          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>SKU / Barcode</TableHeaderCell>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell>Warehouse</TableHeaderCell>
              <TableHeaderCell className="text-right">Total</TableHeaderCell>
              <TableHeaderCell className="text-right">Available</TableHeaderCell>
              <TableHeaderCell className="text-right">Reserved</TableHeaderCell>
              <TableHeaderCell className="text-right">Damaged</TableHeaderCell>
              <TableHeaderCell className="text-right">Min / Max</TableHeaderCell>
              <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </TableHead>
            <TableBody>
              {paginatedStock.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="min-w-[190px]">
                    <div className="flex items-center gap-2.5">
                      <ProductThumbnail product={p} size="sm" />
                      <Link
                        to={`${basePath}/movements/stock/${p.id}`}
                        className="truncate text-xs font-semibold text-slate-900 hover:text-teal-700"
                      >
                        {p.name}
                      </Link>
                    </div>
                  </TableCell>
                  <TableCell className="whitespace-nowrap">
                    <p className="font-mono text-xs font-semibold text-slate-800">{p.sku}</p>
                    <p className="font-mono text-[10px] text-slate-400">{p.barcode}</p>
                  </TableCell>
                  <TableCell className="text-xs text-slate-600">{p.category}</TableCell>
                  <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                    {p.scopedWarehouseName ||
                      (p.warehouseBalances.length > 1
                        ? `${p.warehouseBalances.length} Hubs`
                        : p.warehouse)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">{p.totalPhysicalQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold text-teal-700">{p.availableQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-sky-700">{p.reservedQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-rose-600">{p.damagedQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-slate-500">
                    {p.minStockLevel} / {p.maxStockLevel}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrencyINR(p.stockValue)}
                  </TableCell>
                  <TableCell>
                    <Badge tone={getStockStatusTone(p.stockStatus)} dot>
                      {p.stockStatus}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <Link
                        to={`${basePath}/movements/stock/${p.id}`}
                        title="View stock details"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Link>
                      <PermissionGate requires={PERMISSIONS.INVENTORY_ADJUST}>
                        <button
                          type="button"
                          onClick={() => setAdjustModal({ open: true, productId: p.id })}
                          title="Adjust stock"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                        </button>
                      </PermissionGate>
                      <PermissionGate requires={PERMISSIONS.MOVEMENTS_TRANSFER}>
                        <button
                          type="button"
                          onClick={() => setTransferModal({ open: true, productId: p.id })}
                          title="Transfer stock"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                        >
                          <ArrowLeftRight className="h-3.5 w-3.5" />
                        </button>
                      </PermissionGate>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredStock.length}
            pageSize={pageSize}
            pageSizeOptions={[8, 16, 24]}
            onPageChange={setCurrentPage}
            onPageSizeChange={(size) => {
              setPageSize(size)
              setCurrentPage(1)
            }}
          />
        </CardContent>
      </Card>

      <StockAdjustmentModal
        key={`dash-adj-${adjustModal.open}-${adjustModal.productId}`}
        open={adjustModal.open}
        presetProductId={adjustModal.productId}
        onClose={() => setAdjustModal({ open: false, productId: '' })}
        onConfirmAdjustment={(payload) => {
          const adj = createStockAdjustment(payload, user?.fullName)
          reload()
          setAdjustModal({ open: false, productId: '' })
          setNotice(
            `Applied ${adj.adjustmentNumber} (${adj.adjustmentType}) for ${adj.productName}.`,
          )
        }}
      />

      <TransferFormModal
        key={`dash-trf-${transferModal.open}-${transferModal.productId}`}
        open={transferModal.open}
        presetProductId={transferModal.productId}
        onClose={() => setTransferModal({ open: false, productId: '' })}
        onSaveTransfer={(payload, { asDraft, editingId }) => {
          const saved = editingId
            ? updateStockTransfer(editingId, payload, { submit: !asDraft, actorName: user?.fullName })
            : createStockTransfer(payload, { asDraft, actorName: user?.fullName })
          reload()
          setTransferModal({ open: false, productId: '' })
          setNotice(`Transfer ${saved.transferNumber} saved (${saved.status}).`)
        }}
      />
    </div>
  )
}
