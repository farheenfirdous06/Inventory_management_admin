import { useMemo, useState } from 'react'
import { Download, IndianRupee, Layers, PackageCheck, Warehouse } from 'lucide-react'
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
import { exportInventoryCsv, getInventoryValuation } from '@/services/inventoryService'

const TABS = [
  { id: 'product', label: 'Product-Wise Valuation' },
  { id: 'warehouse', label: 'Warehouse-Wise Valuation' },
  { id: 'category', label: 'Category-Wise Valuation' },
]

export function InventoryValuationPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [activeTab, setActiveTab] = useState('product')
  const [toast, setToast] = useState(null)

  const valuation = useMemo(
    () => getInventoryValuation({ warehouseId: warehouseFilter }),
    [warehouseFilter],
  )

  const handleExport = () => {
    if (activeTab === 'product') {
      exportInventoryCsv(
        ['SKU', 'Product', 'Category', 'Sellable Units', 'Damaged (Excluded)', 'Avg Purchase Cost', 'Stock Value'],
        valuation.productWise.map((r) => [
          r.sku,
          r.productName,
          r.category,
          r.sellableQty,
          r.damagedQty,
          r.averageCost,
          r.stockValue,
        ]),
        'inventory-valuation-products.csv',
      )
    } else if (activeTab === 'warehouse') {
      exportInventoryCsv(
        ['Warehouse', 'Sellable Units', 'Damaged Units', 'Stock Value'],
        valuation.warehouseWise.map((r) => [
          r.warehouseName,
          r.units,
          r.damagedUnits,
          r.stockValue,
        ]),
        'inventory-valuation-warehouses.csv',
      )
    } else {
      exportInventoryCsv(
        ['Category', 'Sellable Units', 'Stock Value'],
        valuation.categoryWise.map((r) => [r.category, r.units, r.stockValue]),
        'inventory-valuation-categories.csv',
      )
    }
    setToast({ tone: 'info', message: 'Valuation CSV exported.' })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Valuation"
        description="Stock value by product, warehouse, and category."
        actions={
          <Button variant="outline" size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export Valuation CSV
          </Button>
        }
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Valuation
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">
                {formatCurrencyINR(valuation.totalValue)}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <IndianRupee className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Sellable Units Valued
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">
                {valuation.totalUnits.toLocaleString('en-IN')}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <PackageCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Scope Filter
              </p>
              <select
                value={warehouseFilter}
                onChange={(e) => setWarehouseFilter(e.target.value)}
                className="mt-1 h-9 w-full rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 outline-none"
              >
                <option value="All">All Warehouses</option>
                {valuation.warehouses.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Warehouse className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-teal-600" />
              <CardTitle>Valuation Breakdown</CardTitle>
            </div>
            <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
              {TABS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === t.id
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-950'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {activeTab === 'product' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Sellable Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Damaged (Excluded)</TableHeaderCell>
                <TableHeaderCell className="text-right">Avg Purchase Cost</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {valuation.productWise.map((row) => (
                  <TableRow key={row.productId}>
                    <TableCell>
                      <div className="text-xs font-semibold text-slate-900">{row.productName}</div>
                      <div className="font-mono text-[11px] text-slate-500">{row.sku}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">{row.category}</TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-900">
                      {row.sellableQty} {row.unit}
                    </TableCell>
                    <TableCell className="text-right text-xs text-amber-700">
                      {row.damagedQty > 0 ? row.damagedQty : '—'}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-700">
                      {formatCurrencyINR(row.averageCost)}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-950">
                      {formatCurrencyINR(row.stockValue)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {activeTab === 'warehouse' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell className="text-right">Sellable Units</TableHeaderCell>
                <TableHeaderCell className="text-right">Damaged Units (Excluded)</TableHeaderCell>
                <TableHeaderCell className="text-right">Valuation Share</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {valuation.warehouseWise.map((row) => {
                  const pct =
                    valuation.totalValue > 0
                      ? ((row.stockValue / valuation.totalValue) * 100).toFixed(1)
                      : '0.0'
                  return (
                    <TableRow key={row.warehouseId}>
                      <TableCell className="text-xs font-semibold text-slate-900">
                        {row.warehouseName}
                      </TableCell>
                      <TableCell className="text-right text-xs font-semibold text-slate-900">
                        {row.units}
                      </TableCell>
                      <TableCell className="text-right text-xs text-amber-700">
                        {row.damagedUnits}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge tone="neutral">{pct}%</Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold text-slate-950">
                        {formatCurrencyINR(row.stockValue)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}

          {activeTab === 'category' && (
            <Table>
              <TableHead>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Sellable Units</TableHeaderCell>
                <TableHeaderCell className="text-right">Valuation Share</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {valuation.categoryWise.map((row) => {
                  const pct =
                    valuation.totalValue > 0
                      ? ((row.stockValue / valuation.totalValue) * 100).toFixed(1)
                      : '0.0'
                  return (
                    <TableRow key={row.category}>
                      <TableCell className="text-xs font-semibold text-slate-900">
                        {row.category}
                      </TableCell>
                      <TableCell className="text-right text-xs font-semibold text-slate-900">
                        {row.units}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge tone="neutral">{pct}%</Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs font-bold text-slate-950">
                        {formatCurrencyINR(row.stockValue)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
