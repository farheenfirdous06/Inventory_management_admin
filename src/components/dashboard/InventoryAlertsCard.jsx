import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  PackagePlus,
  Search,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { usePermission } from '@/hooks/usePermission'

const ALERT_FILTERS = ['All', 'Out of Stock', 'Low Stock', 'Critical']

export function InventoryAlertsCard({
  alerts = [],
  basePath = '/admin',
  loading,
  onRestockSubmit,
}) {
  const { can } = usePermission()
  const [filter, setFilter] = useState('All')
  const [query, setQuery] = useState('')
  const [restockItem, setRestockItem] = useState(null)
  const [restockQty, setRestockQty] = useState(50)

  const visibleAlerts = useMemo(() => {
    const q = query.trim().toLowerCase()
    return alerts.filter((item) => {
      const matchesFilter =
        filter === 'All' ||
        (filter === 'Critical' ? item.severity === 'Critical' : item.status === filter)
      const matchesQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.warehouse.toLowerCase().includes(q)
      return matchesFilter && matchesQuery
    })
  }, [alerts, filter, query])

  const canViewInventory = can(PERMISSIONS.INVENTORY_VIEW)

  const openRestockModal = (item) => {
    const suggested = Math.max(item.reorderPoint * 2 - item.stockQty, 25)
    setRestockQty(suggested)
    setRestockItem(item)
  }

  const handleConfirmRestock = (event) => {
    event.preventDefault()
    if (!restockItem) return
    onRestockSubmit?.({
      item: restockItem,
      quantity: Math.max(1, Number(restockQty) || 1),
    })
    setRestockItem(null)
  }

  return (
    <Card
      id="inventory-alerts"
      className="flex flex-col transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5"
    >
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Inventory Alerts</CardTitle>
            <Badge tone="danger" dot>
              {alerts.length} active
            </Badge>
          </div>
          <CardDescription>
            Low stock, out-of-stock, and critical threshold notifications
          </CardDescription>
        </div>

        {canViewInventory && (
          <Link
            to={`${basePath}/inventory`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </CardHeader>

      <CardContent className="flex-1 space-y-4 pt-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1">
            {ALERT_FILTERS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  filter === tab
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-48">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter alerts..."
              aria-label="Filter inventory alerts"
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50/70 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {loading ? (
          <div className="space-y-2.5">
            {[1, 2, 3, 4].map((row) => (
              <Skeleton key={row} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : visibleAlerts.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
            <CheckCircle2 className="h-7 w-7 text-emerald-500" />
            <p className="mt-2 text-sm font-medium text-slate-800">
              No matching stock alerts
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Try clearing the filter or search query.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 overflow-hidden">
            {visibleAlerts.map((item, idx) => {
              const isOut = item.status === 'Out of Stock'
              const ratioPct = Math.min(
                100,
                Math.round((item.stockQty / Math.max(1, item.reorderPoint)) * 100),
              )
              return (
                <div
                  key={item.id}
                  style={{ animationDelay: `${idx * 40}ms` }}
                  className="animate-sf-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 transition-colors hover:bg-slate-50/80"
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        isOut
                          ? 'bg-rose-50 text-rose-600'
                          : 'bg-amber-50 text-amber-600'
                      }`}
                    >
                      {isOut ? (
                        <AlertOctagon className="h-4 w-4" />
                      ) : (
                        <AlertTriangle className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-xs sm:text-sm font-semibold text-slate-900">
                          {item.name}
                        </p>
                        <Badge tone={isOut ? 'danger' : 'warning'} dot>
                          {item.status}
                        </Badge>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        <span className="font-mono">{item.sku}</span> • {item.warehouse}
                      </p>

                      {/* Stock depletion bar */}
                      <div className="mt-2 flex items-center gap-2.5 max-w-xs">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${
                              isOut ? 'bg-rose-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.max(4, ratioPct)}%` }}
                          />
                        </div>
                        <span className="text-[11px] font-medium tabular-nums text-slate-600">
                          {item.stockQty} / {item.reorderPoint} min
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <PermissionGate requires={PERMISSIONS.ORDERS_CREATE}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openRestockModal(item)}
                      >
                        <PackagePlus className="h-3.5 w-3.5 text-teal-700" />
                        Restock
                      </Button>
                    </PermissionGate>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </CardContent>

      <Modal
        open={Boolean(restockItem)}
        onClose={() => setRestockItem(null)}
        title="Quick Replenishment Request"
        description={restockItem ? `${restockItem.sku} • ${restockItem.name}` : ''}
        footer={
          <>
            <Button variant="outline" onClick={() => setRestockItem(null)}>
              Cancel
            </Button>
            <Button type="submit" form="quick-restock-form">
              Queue Restock Request
            </Button>
          </>
        }
      >
        {restockItem && (
          <form id="quick-restock-form" onSubmit={handleConfirmRestock} className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Warehouse</span>
                <span className="font-medium text-slate-900">{restockItem.warehouse}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Stock / Reorder Point</span>
                <span className="font-semibold text-rose-600 tabular-nums">
                  {restockItem.stockQty} / {restockItem.reorderPoint}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Unit Cost</span>
                <span className="font-medium tabular-nums text-slate-900">
                  {formatCurrencyINR(restockItem.unitCost)}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="quick-restock-qty"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Recommended Order Quantity
              </label>
              <input
                id="quick-restock-qty"
                type="number"
                min={1}
                required
                value={restockQty}
                onChange={(e) => setRestockQty(e.target.value)}
                className="h-10 w-full rounded-[10px] border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-slate-900 focus:outline-none focus:ring-3 focus:ring-slate-900/10"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl bg-teal-50/70 border border-teal-200/80 px-3.5 py-2.5 text-xs">
              <span className="font-medium text-teal-950">Estimated PO Total</span>
              <span className="text-sm font-semibold tabular-nums text-teal-800">
                {formatCurrencyINR(Math.max(0, Number(restockQty) || 0) * restockItem.unitCost)}
              </span>
            </div>
          </form>
        )}
      </Modal>
    </Card>
  )
}
