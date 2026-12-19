import { useMemo, useState } from 'react'
import { BarChart3, Download, Printer } from 'lucide-react'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import { listCategories } from '@/services/categoryService'
import { exportInventoryCsv, getInventoryReports } from '@/services/inventoryService'
import { listProducts } from '@/services/productService'
import { listWarehouses } from '@/services/warehouseService'
import { getStockStatusTone, getTransferStatusTone } from '@/utils/inventoryValidation'

const REPORT_TABS = [
  { id: 'currentStock', label: '1. Current Stock' },
  { id: 'warehouseWise', label: '2. Warehouse Stock' },
  { id: 'productWise', label: '3. Product Stock' },
  { id: 'lowStockReport', label: '4. Low Stock' },
  { id: 'outOfStockReport', label: '5. Out of Stock' },
  { id: 'adjustments', label: '6. Stock Adjustments' },
  { id: 'transfers', label: '7. Stock Transfers' },
  { id: 'movements', label: '8. Stock Movements' },
  { id: 'damagedStockReport', label: '9. Damaged Stock' },
  { id: 'valuation', label: '10. Inventory Valuation' },
  { id: 'purchaseVsSales', label: '11. Purchase vs Sales' },
  { id: 'agingReport', label: '12. Stock Aging' },
]

export function InventoryReportsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const warehouses = useMemo(() => listWarehouses(), [])
  const categories = useMemo(() => listCategories(), [])
  const products = useMemo(() => listProducts(), [])

  const [activeReport, setActiveReport] = useState('currentStock')
  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [productFilter, setProductFilter] = useState('All')
  const [searchQuery, setSearchQuery] = useState('')
  const [toast, setToast] = useState(null)

  const reports = useMemo(
    () =>
      getInventoryReports({
        dateRange,
        customStart,
        customEnd,
        warehouseId: warehouseFilter,
        categoryId: categoryFilter,
        productId: productFilter,
      }),
    [dateRange, customStart, customEnd, warehouseFilter, categoryFilter, productFilter],
  )

  const q = searchQuery.trim().toLowerCase()
  const filterText = (arr, keys) =>
    !q
      ? arr
      : arr.filter((row) =>
          keys.some((k) => String(row[k] ?? '').toLowerCase().includes(q)),
        )

  const handleExportActive = () => {
    const filename = `inventory-report-${activeReport}.csv`
    if (activeReport === 'warehouseWise') {
      exportInventoryCsv(
        ['Code', 'Warehouse', 'Type', 'Physical Units', 'Available', 'Reserved', 'Damaged', 'Value'],
        reports.warehouseWise.map((w) => [
          w.code,
          w.name,
          w.type,
          w.totalPhysicalUnits,
          w.availableUnits,
          w.reservedUnits,
          w.damagedUnits,
          w.stockValue,
        ]),
        filename,
      )
    } else if (activeReport === 'adjustments') {
      exportInventoryCsv(
        ['Adjustment #', 'Date', 'Product', 'Warehouse', 'Type', 'Delta Qty', 'New Qty', 'Reason'],
        reports.adjustments.map((a) => [
          a.adjustmentNumber,
          a.adjustmentDate,
          a.productName,
          a.warehouseName,
          a.adjustmentType,
          a.adjustmentQty,
          a.newQty,
          a.reason,
        ]),
        filename,
      )
    } else if (activeReport === 'transfers') {
      exportInventoryCsv(
        ['Transfer #', 'Date', 'Source', 'Destination', 'Status', 'Reason'],
        reports.transfers.map((t) => [
          t.transferNumber,
          t.transferDate,
          t.sourceWarehouseName,
          t.destinationWarehouseName,
          t.status,
          t.reason,
        ]),
        filename,
      )
    } else if (activeReport === 'movements') {
      exportInventoryCsv(
        ['Txn ID', 'Timestamp', 'Product', 'Warehouse', 'Type', 'In', 'Out', 'Prev', 'New'],
        reports.movements.map((m) => [
          m.transactionId,
          m.timestamp,
          m.productName,
          m.warehouseName,
          m.movementType,
          m.qtyIn,
          m.qtyOut,
          m.previousStock,
          m.updatedStock,
        ]),
        filename,
      )
    } else if (activeReport === 'purchaseVsSales') {
      exportInventoryCsv(
        ['SKU', 'Product', 'Purchased In', 'Sales Dispatched', 'Sales Returned', 'Net Flow', 'Available'],
        reports.purchaseVsSales.map((r) => [
          r.sku,
          r.productName,
          r.purchasedUnits,
          r.soldUnits,
          r.returnedUnits,
          r.netFlow,
          r.currentAvailable,
        ]),
        filename,
      )
    } else if (activeReport === 'agingReport') {
      exportInventoryCsv(
        ['SKU', 'Product', 'Available Qty', 'Value', 'Days Since Activity', 'Bucket'],
        reports.agingReport.map((r) => [
          r.sku,
          r.productName,
          r.availableQty,
          r.stockValue,
          r.daysSinceActivity,
          r.agingBucket,
        ]),
        filename,
      )
    } else if (activeReport === 'valuation') {
      exportInventoryCsv(
        ['SKU', 'Product', 'Category', 'Sellable Qty', 'Avg Cost', 'Value'],
        reports.valuation.productWise.map((r) => [
          r.sku,
          r.productName,
          r.category,
          r.sellableQty,
          r.averageCost,
          r.stockValue,
        ]),
        filename,
      )
    } else {
      const list = reports[activeReport] || reports.currentStock
      exportInventoryCsv(
        ['SKU', 'Product', 'Category', 'Available', 'Reserved', 'Damaged', 'Status', 'Value'],
        list.map((r) => [
          r.sku,
          r.name,
          r.category,
          r.scopedAvailable,
          r.scopedReserved,
          r.scopedDamaged,
          r.scopedStatus,
          r.scopedValue,
        ]),
        filename,
      )
    }
    setToast({ tone: 'info', message: `Exported ${filename}` })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Reports"
        description="Stock, movement, and valuation reports."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print
            </Button>
            <Button size="sm" onClick={handleExportActive}>
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        }
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-wrap gap-1.5">
            {REPORT_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveReport(tab.id)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  activeReport === tab.id
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-950'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter current table..."
              className="h-9 w-48 rounded-xl border border-slate-200 px-3 text-xs outline-none focus:border-teal-500"
            />
            <select
              value={warehouseFilter}
              onChange={(e) => setWarehouseFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="All">All Warehouses</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={productFilter}
              onChange={(e) => setProductFilter(e.target.value)}
              className="h-9 max-w-[180px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="All">All Products</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="all">All Dates</option>
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="month">This Month</option>
              <option value="custom">Custom</option>
            </select>
            {dateRange === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 px-2.5 text-xs"
                />
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-9 rounded-xl border border-slate-200 px-2.5 text-xs"
                />
              </>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {['currentStock', 'productWise', 'lowStockReport', 'outOfStockReport', 'damagedStockReport'].includes(
            activeReport,
          ) && (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Available</TableHeaderCell>
                <TableHeaderCell className="text-right">Reserved</TableHeaderCell>
                <TableHeaderCell className="text-right">Damaged</TableHeaderCell>
                <TableHeaderCell className="text-right">Min Level</TableHeaderCell>
                <TableHeaderCell className="text-right">Value</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports[activeReport], ['name', 'sku', 'category']).map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="text-xs font-semibold text-slate-900">{r.name}</div>
                      <div className="font-mono text-[11px] text-slate-500">{r.sku}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{r.category}</TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-950">
                      {r.scopedAvailable}
                    </TableCell>
                    <TableCell className="text-right text-xs text-amber-700">
                      {r.scopedReserved}
                    </TableCell>
                    <TableCell className="text-right text-xs text-rose-700">
                      {r.scopedDamaged}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-500">
                      {r.minStockLevel}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-900">
                      {formatCurrencyINR(r.scopedValue)}
                    </TableCell>
                    <TableCell>
                      <Badge tone={getStockStatusTone(r.scopedStatus)}>{r.scopedStatus}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeReport === 'warehouseWise' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Code</TableHeaderCell>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell className="text-right">Available</TableHeaderCell>
                <TableHeaderCell className="text-right">Reserved</TableHeaderCell>
                <TableHeaderCell className="text-right">Damaged</TableHeaderCell>
                <TableHeaderCell className="text-right">Utilization</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.warehouseWise, ['name', 'code', 'city']).map((w) => (
                  <TableRow key={w.id}>
                    <TableCell className="font-mono text-xs font-semibold text-slate-900">
                      {w.code}
                    </TableCell>
                    <TableCell className="text-xs font-semibold text-slate-900">{w.name}</TableCell>
                    <TableCell className="text-xs text-slate-600">{w.type}</TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-950">
                      {w.availableUnits}
                    </TableCell>
                    <TableCell className="text-right text-xs text-amber-700">
                      {w.reservedUnits}
                    </TableCell>
                    <TableCell className="text-right text-xs text-rose-700">
                      {w.damagedUnits}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-700">
                      {w.utilizationPercent}%
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-900">
                      {formatCurrencyINR(w.stockValue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeReport === 'adjustments' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Adjustment #</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell className="text-right">Delta</TableHeaderCell>
                <TableHeaderCell className="text-right">New Qty</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.adjustments, ['adjustmentNumber', 'productName', 'sku']).map(
                  (a) => (
                    <TableRow key={a.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {a.adjustmentNumber}
                      </TableCell>
                      <TableCell className="text-xs">{a.adjustmentDate}</TableCell>
                      <TableCell className="text-xs font-semibold">{a.productName}</TableCell>
                      <TableCell className="text-xs">{a.warehouseName}</TableCell>
                      <TableCell className="text-xs">{a.adjustmentType}</TableCell>
                      <TableCell className="text-right text-xs">{a.adjustmentQty}</TableCell>
                      <TableCell className="text-right text-xs font-bold">{a.newQty}</TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          )}

          {activeReport === 'transfers' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Transfer #</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Route</TableHeaderCell>
                <TableHeaderCell className="text-right">Items</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.transfers, ['transferNumber', 'sourceWarehouseName', 'destinationWarehouseName']).map(
                  (t) => (
                    <TableRow key={t.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {t.transferNumber}
                      </TableCell>
                      <TableCell className="text-xs">{t.transferDate}</TableCell>
                      <TableCell className="text-xs font-semibold">
                        {t.sourceWarehouseName} → {t.destinationWarehouseName}
                      </TableCell>
                      <TableCell className="text-right text-xs">{(t.items || []).length}</TableCell>
                      <TableCell>
                        <Badge tone={getTransferStatusTone(t.status)}>{t.status}</Badge>
                      </TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          )}

          {activeReport === 'movements' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Txn ID</TableHeaderCell>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell className="text-right">In</TableHeaderCell>
                <TableHeaderCell className="text-right">Out</TableHeaderCell>
                <TableHeaderCell className="text-right">Updated</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.movements, ['transactionId', 'productName', 'sku', 'movementType']).map(
                  (m) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-mono text-xs font-semibold">
                        {m.transactionId}
                      </TableCell>
                      <TableCell className="text-xs font-semibold">{m.productName}</TableCell>
                      <TableCell className="text-xs">{m.warehouseName}</TableCell>
                      <TableCell className="text-xs">{m.movementType}</TableCell>
                      <TableCell className="text-right text-xs text-emerald-700">
                        {m.qtyIn || '—'}
                      </TableCell>
                      <TableCell className="text-right text-xs text-rose-700">
                        {m.qtyOut || '—'}
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold">{m.updatedStock}</TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          )}

          {activeReport === 'valuation' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Sellable Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Avg Cost</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.valuation.productWise, ['productName', 'sku', 'category']).map(
                  (r) => (
                    <TableRow key={r.productId}>
                      <TableCell className="text-xs font-semibold">{r.productName}</TableCell>
                      <TableCell className="text-xs">{r.category}</TableCell>
                      <TableCell className="text-right text-xs">{r.sellableQty}</TableCell>
                      <TableCell className="text-right text-xs">
                        {formatCurrencyINR(r.averageCost)}
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold">
                        {formatCurrencyINR(r.stockValue)}
                      </TableCell>
                    </TableRow>
                  ),
                )}
              </TableBody>
            </Table>
          )}

          {activeReport === 'purchaseVsSales' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell className="text-right">Purchased In</TableHeaderCell>
                <TableHeaderCell className="text-right">Sales Dispatched</TableHeaderCell>
                <TableHeaderCell className="text-right">Sales Returned</TableHeaderCell>
                <TableHeaderCell className="text-right">Net Flow</TableHeaderCell>
                <TableHeaderCell className="text-right">Current Available</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.purchaseVsSales, ['productName', 'sku']).map((r) => (
                  <TableRow key={r.productId}>
                    <TableCell>
                      <div className="text-xs font-semibold text-slate-900">{r.productName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{r.sku}</div>
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-emerald-700">
                      +{r.purchasedUnits}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-rose-700">
                      -{r.soldUnits}
                    </TableCell>
                    <TableCell className="text-right text-xs text-teal-700">
                      +{r.returnedUnits}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-900">
                      {r.netFlow}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-800">
                      {r.currentAvailable}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeReport === 'agingReport' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell className="text-right">Available Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
                <TableHeaderCell className="text-right">Days Since Activity</TableHeaderCell>
                <TableHeaderCell>Aging Bucket</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filterText(reports.agingReport, ['productName', 'sku', 'agingBucket']).map((r) => (
                  <TableRow key={r.productId}>
                    <TableCell>
                      <div className="text-xs font-semibold text-slate-900">{r.productName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{r.sku}</div>
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold">{r.availableQty}</TableCell>
                    <TableCell className="text-right text-xs font-semibold">
                      {formatCurrencyINR(r.stockValue)}
                    </TableCell>
                    <TableCell className="text-right text-xs">{r.daysSinceActivity}d</TableCell>
                    <TableCell>
                      <Badge tone={r.agingBucket === '60+ Days' ? 'warning' : 'neutral'}>
                        {r.agingBucket}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
