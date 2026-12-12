import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, KeyRound, LogOut, ShieldCheck, User, Warehouse } from 'lucide-react'
import { Badge } from '@/components/ui'

export function UserProfileMenu({ user, profilePath = '/workspace/profile', onLogout }) {
  const [open, setOpen] = useState(false)
  const containerRef = useRef(null)

  const initials = (user?.fullName || 'Operator')
    .split(' ')
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const roleName = user?.assignedRole?.name || 'Pending Role'
  const permissionCount = user?.assignedRole?.permissionKeys?.length || 0

  useEffect(() => {
    if (!open) return undefined
    const handleOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false)
      }
    }
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', handleOutside)
    document.addEventListener('keydown', handleEsc)
    return () => {
      document.removeEventListener('mousedown', handleOutside)
      document.removeEventListener('keydown', handleEsc)
    }
  }, [open])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        className="inline-flex items-center gap-2.5 rounded-[10px] border border-slate-200 bg-white py-1.5 pl-1.5 pr-2.5 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer"
      >
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-950 text-[11px] font-semibold text-teal-300">
          {initials}
        </div>
        <div className="hidden sm:block text-left leading-tight">
          <p className="max-w-[120px] truncate text-xs font-semibold text-slate-900">
            {user?.fullName}
          </p>
          <p className="max-w-[120px] truncate text-[11px] text-slate-500">
            {roleName}
          </p>
        </div>
        <ChevronDown
          className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="menu"
          className="animate-sf-dropdown absolute right-0 z-40 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl shadow-slate-900/10"
        >
          <div className="rounded-xl bg-slate-50/90 p-3 border border-slate-100">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-950">
                  {user?.fullName}
                </p>
                <p className="truncate text-xs text-slate-500">{user?.email}</p>
              </div>
              <Badge tone="brand">{roleName}</Badge>
            </div>

            <div className="mt-3 space-y-1.5 border-t border-slate-200/70 pt-2.5 text-[11px] text-slate-600">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Warehouse className="h-3.5 w-3.5 text-teal-700" />
                  Facility Scope
                </span>
                <span className="truncate font-medium text-slate-800">
                  {user?.warehouse || 'Unassigned'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <KeyRound className="h-3.5 w-3.5 text-teal-700" />
                  Permissions
                </span>
                <span className="font-medium text-slate-800">
                  {permissionCount} granted
                </span>
              </div>
            </div>
          </div>

          <div className="mt-1.5 space-y-0.5">
            <Link
              to={profilePath}
              role="menuitem"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100/80 hover:text-slate-950"
            >
              <User className="h-4 w-4 text-slate-400" />
              Account &amp; RBAC Summary
            </Link>

            <div className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-teal-700" />
              <span>Dynamic Role Governance Active</span>
            </div>
          </div>

          <div className="mt-1.5 border-t border-slate-100 pt-1.5">
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onLogout?.()
              }}
              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
