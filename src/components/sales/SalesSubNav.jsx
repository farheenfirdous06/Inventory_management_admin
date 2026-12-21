import { NavLink } from 'react-router-dom'
import {
  BarChart3,
  FileSpreadsheet,
  RotateCcw,
  ShoppingBag,
  Users,
} from 'lucide-react'
import { PERMISSIONS } from '@/config/permissions'
import { usePermission } from '@/hooks/usePermission'

export function SalesSubNav({ basePath = '/admin' }) {
  const canViewCustomers = usePermission(PERMISSIONS.CUSTOMERS_VIEW)
  const canViewReports = usePermission(PERMISSIONS.REPORTS_VIEW)

  const items = [
    { label: 'Sales Orders', to: `${basePath}/sales`, end: true, icon: ShoppingBag },
    ...(canViewCustomers
      ? [{ label: 'Customers', to: `${basePath}/sales/customers`, icon: Users }]
      : []),
    { label: 'Invoices', to: `${basePath}/sales/invoices`, icon: FileSpreadsheet },
    { label: 'Returns & Refunds', to: `${basePath}/sales/returns`, icon: RotateCcw },
    ...(canViewReports
      ? [{ label: 'Sales Reports', to: `${basePath}/sales/reports`, icon: BarChart3 }]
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
              `inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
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
