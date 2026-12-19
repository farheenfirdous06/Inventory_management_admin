import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, ArrowLeftRight, Download, History, SlidersHorizontal } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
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
import {
  createStockAdjustment,
  createStockTransfer,
  exportInventoryCsv,
  filterRecordsByDate,
  getProductStockDetail,
} from '@/services/inventoryService'
import { getStockStatusTone } from '@/utils/inventoryValidation'

export function StockDetailPage() {
  const { productId } = useParams()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [detail, setDetail] = useState(() => getProductStockDetail(productId))
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [dateRange, setDateRange] = useState('all')
  const [activeTab, setActiveTab] = useState('movements')

  const [adjustOpen, setAdjustOpen] = useState(false)
  const [transferOpen, setTransferOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const refresh = () => setDetail(getProductStockDetail(productId))

  const scopedMovements = useMemo(() => {
    if (!detail) return []
    const byDate = filterRecordsByDate(detail.movements, 'timestamp', { dateRange })
    return warehouseFilter === 'All'
      ? byDate
      : byDate.filter((m) => m.warehouseId === warehouseFilter)
  }, [detail, warehouseFilter, dateRange])

  if (!detail) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Product stock record not found</p>
          <Link to={`${basePath}/movements`}>
            <Button variant="outline">Back to Inventory</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleExport = () => {
    exportInventoryCsv(
      ['Transaction ID', 'Timestamp', 'Warehouse', 'Type', 'Qty In', 'Qty Out', 'Prev', 'Updated', 'Reference'],
      scopedMovements.map((m) => [
        m.transactionId,
        m.timestamp,
        m.warehouseName,
        m.movementType,
        m.qtyIn,
        m.qtyOut,
        m.previousStock,
        m.updatedStock,
        m.referenceNumber,
      ]),
      `${detail.sku}-stock-details.csv`,
    )
    setNotice(`Exported stock movements for ${detail.sku}.`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex gap-2">
            <Badge tone={getStockStatusTone(detail.stockStatus)} dot>
              {detail.stockStatus}
            </Badge>
            <Badge tone="info">{detail.category}</Badge>
          </div>
        }
        title={detail.name}
        description={`SKU: ${detail.sku} • Barcode: ${detail.barcode} • Unit: ${detail.unit}`}
        actions={
          <>
            <Link to={`${basePath}/movements`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Stock
              </Button>
            </Link>
            <Link to={`${basePath}/movements/ledger`}>
              <Button variant="outline" size="sm">
                <History className="h-3.5 w-3.5" />
                Full Movement History
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="h-3.5 w-3.5" />
              Export
            </Button>
            <PermissionGate requires={PERMISSIONS.INVENTORY_ADJUST}>
              <Button variant="outline" size="sm" onClick={() => setAdjustOpen(true)}>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Adjust Stock
              </Button>
            </PermissionGate>
            <PermissionGate requires={PERMISSIONS.MOVEMENTS_TRANSFER}>
              <Button size="sm" onClick={() => setTransferOpen(true)}>
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Transfer Stock
              </Button>
            </PermissionGate>
          </>
        }
      />

      <InventorySubNav basePath={basePath} />

      {notice && <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <Card><CardContent className="p-4 flex items-center gap-3"><ProductThumbnail product={detail} size="md" /><div><p className="text-[11px] text-slate-500">Total Physical</p><p className="font-mono text-xl font-bold">{detail.totalPhysicalQty}</p></div></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Available Stock</p><p className="mt-1 font-mono text-xl font-bold text-teal-700">{detail.availableQty}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Reserved Stock</p><p className="mt-1 font-mono text-xl font-bold text-sky-700">{detail.reservedQty}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Damaged Stock</p><p className="mt-1 font-mono text-xl font-bold text-rose-600">{detail.damagedQty}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Avg Purchase Cost</p><p className="mt-1 font-mono text-xl font-bold">{formatCurrencyINR(detail.avgPurchaseCost)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-[11px] text-slate-500">Current Stock Value</p><p className="mt-1 font-mono text-xl font-bold text-emerald-700">{formatCurrencyINR(detail.stockValue)}</p></CardContent></Card>
      </div>

      {/* Warehouse-wise Stock */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Warehouse-wise Stock Breakdown</CardTitle>
          <CardDescription>
            Min Level: {detail.minStockLevel} • Max Level: {detail.maxStockLevel}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableHeaderCell>Warehouse</TableHeaderCell>
              <TableHeaderCell className="text-right">Sellable</TableHeaderCell>
              <TableHeaderCell className="text-right">Available</TableHeaderCell>
              <TableHeaderCell className="text-right">Reserved</TableHeaderCell>
              <TableHeaderCell className="text-right">Damaged</TableHeaderCell>
              <TableHeaderCell className="text-right">In Transit</TableHeaderCell>
              <TableHeaderCell className="text-right">Avg Cost</TableHeaderCell>
              <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
            </TableHead>
            <TableBody>
              {detail.warehouseBalances.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="text-xs font-semibold">
                    <Link to={`${basePath}/warehouses/${b.warehouseId}`} className="text-teal-700 hover:underline">
                      {b.warehouseName}
                    </Link>
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{b.sellableQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs font-bold text-teal-700">{b.availableQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-sky-700">{b.reservedQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-rose-600">{b.damagedQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-indigo-600">{b.inTransitQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs">{formatCurrencyINR(b.averageCost)}</TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(b.stockValue)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Filters + Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
          {[
            { id: 'movements', label: `Movements (${scopedMovements.length})` },
            { id: 'purchases', label: `Purchase History (${detail.purchases.length})` },
            { id: 'sales', label: `Sales History (${detail.sales.length})` },
            { id: 'adjustments', label: `Adjustments (${detail.adjustments.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                activeTab === t.id ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <select
            value={warehouseFilter}
            onChange={(e) => setWarehouseFilter(e.target.value)}
            aria-label="Filter movements by warehouse"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
          >
            <option value="All">All Warehouses</option>
            {detail.warehouseBalances.map((b) => (
              <option key={b.warehouseId} value={b.warehouseId}>
                {b.warehouseName}
              </option>
            ))}
          </select>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            aria-label="Filter movements by date"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs"
          >
            <option value="all">All Time</option>
            <option value="7d">Last 7 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="month">This Month</option>
          </select>
        </div>
      </div>

      {activeTab === 'movements' && (
        <Table>
          <TableHead>
            <TableHeaderCell>Transaction ID</TableHeaderCell>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell>Warehouse</TableHeaderCell>
            <TableHeaderCell>Movement Type</TableHeaderCell>
            <TableHeaderCell className="text-right">In</TableHeaderCell>
            <TableHeaderCell className="text-right">Out</TableHeaderCell>
            <TableHeaderCell className="text-right">Prev → New</TableHeaderCell>
            <TableHeaderCell>Reference</TableHeaderCell>
            <TableHeaderCell>By</TableHeaderCell>
          </TableHead>
          <TableBody>
            {scopedMovements.map((m) => (
              <TableRow key={m.id}>
                <TableCell className="font-mono text-xs">{m.transactionId}</TableCell>
                <TableCell className="text-xs">{String(m.timestamp).slice(0, 10)}</TableCell>
                <TableCell className="text-xs">{m.warehouseName}</TableCell>
                <TableCell><Badge tone="info">{m.movementType}</Badge></TableCell>
                <TableCell className="text-right font-mono text-xs text-emerald-700">{m.qtyIn || '—'}</TableCell>
                <TableCell className="text-right font-mono text-xs text-rose-600">{m.qtyOut || '—'}</TableCell>
                <TableCell className="text-right font-mono text-xs">{m.previousStock} → {m.updatedStock}</TableCell>
                <TableCell className="font-mono text-xs">{m.referenceNumber || '—'}</TableCell>
                <TableCell className="text-xs text-slate-600">{m.performedBy}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {activeTab === 'purchases' && (
        <Table>
          <TableHead>
            <TableHeaderCell>PO Number</TableHeaderCell>
            <TableHeaderCell>Supplier</TableHeaderCell>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell className="text-right">Ordered</TableHeaderCell>
            <TableHeaderCell className="text-right">Received</TableHeaderCell>
            <TableHeaderCell className="text-right">Unit Price</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableHead>
          <TableBody>
            {detail.purchases.map((po) => (
              <TableRow key={po.id}>
                <TableCell><Link to={`${basePath}/orders/${po.id}`} className="font-mono text-xs font-semibold text-teal-700 hover:underline">{po.poNumber}</Link></TableCell>
                <TableCell className="text-xs">{po.supplierName}</TableCell>
                <TableCell className="text-xs">{po.orderDate}</TableCell>
                <TableCell className="text-right font-mono text-xs">{po.orderedQty}</TableCell>
                <TableCell className="text-right font-mono text-xs text-emerald-700">{po.receivedQty}</TableCell>
                <TableCell className="text-right font-mono text-xs">{formatCurrencyINR(po.unitPrice)}</TableCell>
                <TableCell><Badge tone="info">{po.status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {activeTab === 'sales' && (
        <Table>
          <TableHead>
            <TableHeaderCell>Order #</TableHeaderCell>
            <TableHeaderCell>Customer</TableHeaderCell>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell className="text-right">Ordered</TableHeaderCell>
            <TableHeaderCell className="text-right">Returned</TableHeaderCell>
            <TableHeaderCell className="text-right">Selling Price</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableHead>
          <TableBody>
            {detail.sales.map((so) => (
              <TableRow key={so.id}>
                <TableCell><Link to={`${basePath}/sales/${so.id}`} className="font-mono text-xs font-semibold text-teal-700 hover:underline">{so.orderNumber}</Link></TableCell>
                <TableCell className="text-xs">{so.customerName}</TableCell>
                <TableCell className="text-xs">{so.orderDate}</TableCell>
                <TableCell className="text-right font-mono text-xs">{so.orderedQty}</TableCell>
                <TableCell className="text-right font-mono text-xs text-rose-600">{so.returnedQty}</TableCell>
                <TableCell className="text-right font-mono text-xs">{formatCurrencyINR(so.unitPrice)}</TableCell>
                <TableCell><Badge tone="info">{so.status}</Badge></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {activeTab === 'adjustments' && (
        <Table>
          <TableHead>
            <TableHeaderCell>Adjustment #</TableHeaderCell>
            <TableHeaderCell>Date</TableHeaderCell>
            <TableHeaderCell>Warehouse</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
            <TableHeaderCell className="text-right">Prev → New</TableHeaderCell>
            <TableHeaderCell>Reason</TableHeaderCell>
          </TableHead>
          <TableBody>
            {detail.adjustments.map((adj) => (
              <TableRow key={adj.id}>
                <TableCell className="font-mono text-xs font-semibold">{adj.adjustmentNumber}</TableCell>
                <TableCell className="text-xs">{adj.adjustmentDate}</TableCell>
                <TableCell className="text-xs">{adj.warehouseName}</TableCell>
                <TableCell><Badge tone="warning">{adj.adjustmentType}</Badge></TableCell>
                <TableCell className="text-right font-mono text-xs">{adj.previousQty} → {adj.newQty}</TableCell>
                <TableCell className="text-xs text-slate-600">{adj.reason}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <StockAdjustmentModal
        key={`det-adj-${adjustOpen}-${detail.id}`}
        open={adjustOpen}
        presetProductId={detail.id}
        onClose={() => setAdjustOpen(false)}
        onConfirmAdjustment={(payload) => {
          const adj = createStockAdjustment(payload, user?.fullName)
          refresh()
          setAdjustOpen(false)
          setNotice(`Applied ${adj.adjustmentNumber} (${adj.adjustmentType}).`)
        }}
      />

      <TransferFormModal
        key={`det-trf-${transferOpen}-${detail.id}`}
        open={transferOpen}
        presetProductId={detail.id}
        onClose={() => setTransferOpen(false)}
        onSaveTransfer={(payload, { asDraft }) => {
          const trf = createStockTransfer(payload, { asDraft, actorName: user?.fullName })
          refresh()
          setTransferOpen(false)
          setNotice(`Created stock transfer ${trf.transferNumber} (${trf.status}).`)
        }}
      />
    </div>
  )
}
