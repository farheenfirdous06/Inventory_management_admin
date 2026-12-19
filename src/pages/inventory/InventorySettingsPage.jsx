import { useMemo, useState } from 'react'
import { Save, Settings, ShieldAlert } from 'lucide-react'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  PageHeader,
  Select,
} from '@/components/ui'
import { DEFAULT_INVENTORY_SETTINGS } from '@/data/mockInventory'
import { useAuth } from '@/hooks/useAuth'
import { getInventorySettings, saveInventorySettings } from '@/services/inventoryService'
import { listWarehouses } from '@/services/warehouseService'

export function InventorySettingsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const warehouses = useMemo(() => listWarehouses(), [])
  const [settings, setSettings] = useState(() => getInventorySettings())
  const [toast, setToast] = useState(null)

  const handleSave = (event) => {
    event.preventDefault()
    const saved = saveInventorySettings({
      ...settings,
      nearExpiryDays: Math.max(1, Number(settings.nearExpiryDays) || 30),
    })
    setSettings(saved)
    setToast({
      tone: 'success',
      message: 'Inventory preferences saved to centralized configuration.',
    })
  }

  const handleReset = () => {
    const reset = saveInventorySettings(DEFAULT_INVENTORY_SETTINGS)
    setSettings(reset)
    setToast({ tone: 'info', message: 'Inventory settings restored to safe defaults.' })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inventory Settings"
        description="Warehouse defaults and stock rules."
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Settings className="h-4 w-4 text-teal-600" />
              <CardTitle>Core Warehouse & Valuation Defaults</CardTitle>
            </div>
            <CardDescription>
              Controls default receiving hub, frontend valuation calculations, and adjustment defaults
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
            <Select
              id="set-wh"
              label="Default Receiving Warehouse"
              value={settings.defaultWarehouseId}
              onChange={(e) => setSettings((p) => ({ ...p, defaultWarehouseId: e.target.value }))}
            >
              {warehouses
                .filter((w) => w.status === 'Active')
                .map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({w.code})
                  </option>
                ))}
            </Select>

            <Select
              id="set-val"
              label="Default Stock Valuation Method"
              value={settings.valuationMethod}
              onChange={(e) => setSettings((p) => ({ ...p, valuationMethod: e.target.value }))}
            >
              <option value="Weighted Average Cost">Weighted Average Cost</option>
            </Select>

            <FormField
              id="set-reason"
              label="Default Stock Adjustment Reason"
              value={settings.defaultAdjustmentReason}
              onChange={(e) =>
                setSettings((p) => ({ ...p, defaultAdjustmentReason: e.target.value }))
              }
            />

            <FormField
              id="set-expiry"
              label="Near-Expiry Alert Window (Days)"
              type="number"
              min="1"
              max="365"
              value={String(settings.nearExpiryDays)}
              onChange={(e) => setSettings((p) => ({ ...p, nearExpiryDays: e.target.value }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              <CardTitle>Controls, Approvals & Notifications</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-5">
            <label className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Allow Negative Stock (Disabled by Default)
                </p>
                <p className="text-[11px] text-slate-500">
                  Recommended OFF: critical dispatch and adjustment guardrails enforce non-negative sellable quantities.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.allowNegativeStock)}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, allowNegativeStock: e.target.checked }))
                }
                className="h-4 w-4 accent-teal-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Require Approval Before Stock Transfer Dispatch
                </p>
                <p className="text-[11px] text-slate-500">
                  New transfers enter Pending Approval before warehouse staff can dispatch stock.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.requireTransferApproval)}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, requireTransferApproval: e.target.checked }))
                }
                className="h-4 w-4 accent-teal-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">Enable Low Stock Alerts</p>
                <p className="text-[11px] text-slate-500">
                  Generate automated Low Stock alerts when sellable inventory drops below minimum threshold.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.lowStockAlertsEnabled)}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, lowStockAlertsEnabled: e.target.checked }))
                }
                className="h-4 w-4 accent-teal-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">
                  Immutable Movement Audit Tracking
                </p>
                <p className="text-[11px] text-slate-500">
                  Record every stock change across Purchases, Sales, Transfers, and Adjustments.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.trackAllMovements)}
                onChange={(e) =>
                  setSettings((p) => ({ ...p, trackAllMovements: e.target.checked }))
                }
                className="h-4 w-4 accent-teal-600"
              />
            </label>

            <label className="flex items-center justify-between gap-4 py-3">
              <div>
                <p className="text-xs font-semibold text-slate-900">In-App Stock Alert Notifications</p>
                <p className="text-[11px] text-slate-500">
                  Show critical low-stock & damaged alerts in Inventory views.
                </p>
              </div>
              <input
                type="checkbox"
                checked={Boolean(settings.inAppAlerts)}
                onChange={(e) => setSettings((p) => ({ ...p, inAppAlerts: e.target.checked }))}
                className="h-4 w-4 accent-teal-600"
              />
            </label>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={handleReset}>
            Reset Defaults
          </Button>
          <Button type="submit">
            <Save className="h-4 w-4" />
            Save Inventory Settings
          </Button>
        </div>
      </form>
    </div>
  )
}
