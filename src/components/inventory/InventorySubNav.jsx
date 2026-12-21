import { NavLink } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeftRight,
  BarChart3,
  Boxes,
  History,
  IndianRupee,
  Settings,
  SlidersHorizontal,
  Warehouse,
} from 'lucide-react'
import { PERMISSIONS } from '@/config/permissions'
import { usePermission } from '@/hooks/usePermission'

export function InventorySubNav({ basePath = '/admin' }) {
  const canViewWarehouses = usePermission(PERMISSIONS.WAREHOUSES_VIEW)
  const canViewReports = usePermission(PERMISSIONS.REPORTS_VIEW)
  const canViewSettings = usePermission(PERMISSIONS.SETTINGS_VIEW)

  const items = [
    { label: 'Dashboard & Stock', to: `${basePath}/movements`, end: true, icon: Boxes },
    ...(canViewWarehouses
      ? [{ label: 'Warehouses', to: `${basePath}/warehouses`, icon: Warehouse }]
      : []),
    { label: 'Adjustments', to: `${basePath}/movements/adjustments`, icon: SlidersHorizontal },
    { label: 'Transfers', to: `${basePath}/movements/transfers`, icon: ArrowLeftRight },
    { label: 'Movement History', to: `${basePath}/movements/ledger`, icon: History },
    { label: 'Stock Alerts', to: `${basePath}/movements/alerts`, icon: AlertTriangle },
    { label: 'Valuation', to: `${basePath}/movements/valuation`, icon: IndianRupee },
    ...(canViewReports
      ? [{ label: 'Reports', to: `${basePath}/movements/reports`, icon: BarChart3 }]
      : []),
    ...(canViewSettings
      ? [{ label: 'Settings', to: `${basePath}/movements/settings`, icon: Settings }]
      : []),
  ]

  return (
    <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs">
      {items.map((item) => {
        const Icon = item.icon
        return (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                isActive
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`h-3.5 w-3.5 ${isActive ? 'text-teal-400' : 'text-slate-400'}`}
                />
                <span>{item.label}</span>
              </>
            )}
          </NavLink>
        )
      })}
    </div>
  )
}
