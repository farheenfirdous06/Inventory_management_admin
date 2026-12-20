import { NavLink } from 'react-router-dom'
import { Grid3X3, History, KeyRound, Layers } from 'lucide-react'

export function PermissionSubNav({ basePath = '/admin' }) {
  const items = [
    { label: 'Dashboard & Catalog', to: `${basePath}/permissions`, end: true, icon: KeyRound },
    { label: 'Role Matrix', to: `${basePath}/permissions/matrix`, icon: Grid3X3 },
    { label: 'Templates & Compare', to: `${basePath}/permissions/templates`, icon: Layers },
    { label: 'History', to: `${basePath}/permissions/history`, icon: History },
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
