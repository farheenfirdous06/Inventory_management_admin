import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertTriangle, Check, Settings2, X } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Modal,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { ALERT_TYPES } from '@/data/mockInventory'
import { useAuth } from '@/hooks/useAuth'
import {
  dismissAlert,
  listProductStockSummaries,
  listStockAlerts,
  markAlertReviewed,
  updateProductStockThresholds,
} from '@/services/inventoryService'
import { listWarehouses } from '@/services/warehouseService'
import { getAlertSeverityTone } from '@/utils/inventoryValidation'

export function StockAlertsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.name || 'Aarav Mehta'

  const [alerts, setAlerts] = useState(() => listStockAlerts())
  const [summaries, setSummaries] = useState(() => listProductStockSummaries())
  const warehouses = useMemo(() => listWarehouses(), [])

  const [typeFilter, setTypeFilter] = useState('All')
  const [warehouseFilter, setWarehouseFilter] = useState('All')
  const [thresholdProduct, setThresholdProduct] = useState(null)
  const [minStock, setMinStock] = useState('')
  const [maxStock, setMaxStock] = useState('')
  const [reorderLevel, setReorderLevel] = useState('')
  const [toast, setToast] = useState(null)

  const refresh = () => {
    setAlerts(listStockAlerts())
    setSummaries(listProductStockSummaries())
  }

  const filteredAlerts = useMemo(
    () =>
      alerts.filter(
        (a) =>
          (typeFilter === 'All' || a.alertType === typeFilter) &&
          (warehouseFilter === 'All' || a.warehouseId === warehouseFilter),
      ),
    [alerts, typeFilter, warehouseFilter],
  )

  const countsByType = useMemo(() => {
    const map = {}
    ALERT_TYPES.forEach((t) => {
      map[t] = alerts.filter((a) => a.alertType === t).length
    })
    return map
  }, [alerts])

  const openThresholdEditor = (productId) => {
    const prod = summaries.find((p) => p.id === productId)
    if (!prod) return
    setThresholdProduct(prod)
    setMinStock(String(prod.minStockLevel ?? 0))
    setMaxStock(String(prod.maxStockLevel ?? 100))
    setReorderLevel(String(prod.reorderLevel ?? 10))
  }

  const handleSaveThresholds = () => {
    if (!thresholdProduct) return
    try {
      updateProductStockThresholds(
        thresholdProduct.id,
        {
          minStockLevel: Number(minStock) || 0,
          maxStockLevel: Number(maxStock) || 0,
          reorderLevel: Number(reorderLevel) || 0,
        },
        actorName,
      )
      refresh()
      setToast({
        tone: 'success',
        message: `Updated min/max thresholds for ${thresholdProduct.name}. Alerts recalculated.`,
      })
      setThresholdProduct(null)
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Stock Alerts"
        description="Low-stock, out-of-stock, damaged, and expiry alerts."
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {ALERT_TYPES.map((type) => (
          <Card
            key={type}
            className={`cursor-pointer transition-colors ${
              typeFilter === type ? 'border-teal-500 ring-1 ring-teal-500' : ''
            }`}
            onClick={() => setTypeFilter((prev) => (prev === type ? 'All' : type))}
          >
            <CardContent className="p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {type}
              </p>
              <p className="mt-1 text-xl font-bold text-slate-950">{countsByType[type] || 0}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <CardTitle>Active Stock Alerts</CardTitle>
              <Badge tone="warning">{filteredAlerts.length}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Alert Types</option>
                {ALERT_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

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

              {(typeFilter !== 'All' || warehouseFilter !== 'All') && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setTypeFilter('All')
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
          {filteredAlerts.length === 0 ? (
            <div className="py-14 text-center">
              <AlertTriangle className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No active stock alerts matching filters
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>Warehouse</TableHeaderCell>
                <TableHeaderCell>Alert Type</TableHeaderCell>
                <TableHeaderCell>Severity</TableHeaderCell>
                <TableHeaderCell className="text-right">Current Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Threshold</TableHeaderCell>
                <TableHeaderCell className="text-right">Rec. Reorder</TableHeaderCell>
                <TableHeaderCell>Alert Date</TableHeaderCell>
                <TableHeaderCell>Review</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {filteredAlerts.map((a) => (
                  <TableRow key={a.key}>
                    <TableCell>
                      <Link
                        to={`${basePath}/movements/stock/${a.productId}`}
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {a.productName}
                      </Link>
                      <div className="font-mono text-[11px] text-slate-500">{a.sku}</div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{a.warehouseName}</TableCell>
                    <TableCell>
                      <Badge tone={getAlertSeverityTone(a.severity)}>{a.alertType}</Badge>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-slate-700">
                      {a.severity}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-950">
                      {a.currentQty}
                    </TableCell>
                    <TableCell className="text-right text-xs text-slate-600">{a.minLevel}</TableCell>
                    <TableCell className="text-right text-xs font-semibold text-teal-700">
                      {a.recommendedReorder > 0 ? a.recommendedReorder : '—'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">{a.alertDate}</TableCell>
                    <TableCell>
                      {a.reviewed ? (
                        <Badge tone="success">Reviewed</Badge>
                      ) : (
                        <Badge tone="neutral">Open</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <PermissionGate anyOf={[PERMISSIONS.INVENTORY_ADJUST, PERMISSIONS.MOVEMENTS_CYCLE_COUNT]}>
                          <Button
                            size="xs"
                            variant="outline"
                            title="Configure Min/Max Thresholds"
                            onClick={() => openThresholdEditor(a.productId)}
                          >
                            <Settings2 className="h-3 w-3" />
                          </Button>
                        </PermissionGate>
                        {!a.reviewed && (
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => setAlerts(markAlertReviewed(a.key))}
                          >
                            <Check className="h-3 w-3" />
                            Review
                          </Button>
                        )}
                        <Button
                          size="xs"
                          variant="ghost"
                          onClick={() => setAlerts(dismissAlert(a.key))}
                        >
                          Dismiss
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Modal
        open={Boolean(thresholdProduct)}
        onClose={() => setThresholdProduct(null)}
        title={`Configure Thresholds — ${thresholdProduct?.name || ''}`}
        description="Update minimum, maximum, and reorder stock levels to dynamically recalculate alerts."
        footer={
          <>
            <Button variant="outline" onClick={() => setThresholdProduct(null)}>
              Cancel
            </Button>
            <Button onClick={handleSaveThresholds}>Save Thresholds</Button>
          </>
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="th-min"
            label="Minimum Stock Level"
            type="number"
            min="0"
            value={minStock}
            onChange={(e) => setMinStock(e.target.value)}
          />
          <FormField
            id="th-reorder"
            label="Reorder Level"
            type="number"
            min="0"
            value={reorderLevel}
            onChange={(e) => setReorderLevel(e.target.value)}
          />
          <FormField
            id="th-max"
            label="Maximum Stock Level"
            type="number"
            min="0"
            value={maxStock}
            onChange={(e) => setMaxStock(e.target.value)}
          />
        </div>
      </Modal>
    </div>
  )
}
