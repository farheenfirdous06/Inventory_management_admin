import { useMemo, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Boxes,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  LogOut,
  ShieldCheck,
  X,
} from 'lucide-react'

function isItemActivePath(item, pathname) {
  if (!item?.to) return false
  if (item.end) return pathname === item.to
  return pathname === item.to || pathname.startsWith(`${item.to}/`)
}

export function Sidebar({
  navigationGroups = [],
  user,
  collapsed = false,
  onToggleCollapse,
  mobileOpen = false,
  onCloseMobile,
  onLogout,
}) {
  const location = useLocation()
  const roleName = user?.assignedRole?.name || 'Pending Role'

  const activeGroupId = useMemo(() => {
    const matched = navigationGroups.find(
      (group) =>
        group.collapsible !== false &&
        group.items.some((item) => isItemActivePath(item, location.pathname)),
    )
    return matched?.id || null
  }, [navigationGroups, location.pathname])

  const defaultOpenGroupId = useMemo(() => {
    if (activeGroupId) return activeGroupId
    const firstCollapsible = navigationGroups.find((g) => g.collapsible !== false)
    return firstCollapsible?.id || null
  }, [activeGroupId, navigationGroups])

  const [openOverrides, setOpenOverrides] = useState({})
  const [prevActiveGroupId, setPrevActiveGroupId] = useState(activeGroupId)

  if (activeGroupId !== prevActiveGroupId) {
    setPrevActiveGroupId(activeGroupId)
    if (activeGroupId) {
      setOpenOverrides((prev) => ({ ...prev, [activeGroupId]: true }))
    }
  }

  const isGroupExpanded = (groupId) => {
    if (groupId in openOverrides) return openOverrides[groupId]
    return groupId === defaultOpenGroupId
  }

  const toggleGroup = (groupId) => {
    const current = isGroupExpanded(groupId)
    setOpenOverrides((prev) => ({ ...prev, [groupId]: !current }))
  }

  const renderNavContent = (isCompact) => (
    <div className="flex h-full flex-col bg-[#090d16] text-slate-100 select-none">
      {/* Brand Lockup */}
      <div
        className={`flex h-14 items-center border-b border-white/10 px-3.5 ${
          isCompact ? 'justify-center' : 'justify-between'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-600 text-white shadow-sm shadow-teal-600/30">
            <Boxes className="h-4 w-4" />
          </div>
          {!isCompact && (
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-white">
                StockFlow
              </p>
              <p className="truncate text-[11px] text-slate-400">
                Enterprise IMS
              </p>
            </div>
          )}
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
          className="hidden lg:inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
        >
          {isCompact ? (
            <ChevronRight className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeft className="h-3.5 w-3.5" />
          )}
        </button>

        {/* Mobile Close */}
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation drawer"
          className="inline-flex lg:hidden h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Hierarchical Collapsible Navigation */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 overflow-y-auto px-2.5 py-3 space-y-1.5"
      >
        {navigationGroups.map((group) => {
          // Top-level direct link group (e.g., Dashboard)
          if (group.collapsible === false) {
            return (
              <ul key={group.id} className="space-y-0.5 pb-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.id}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        title={isCompact ? item.label : undefined}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-all duration-150 ${
                            isCompact ? 'justify-center px-2' : ''
                          } ${
                            isActive
                              ? 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/25 shadow-2xs'
                              : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                          }`
                        }
                      >
                        {Icon && <Icon className="h-4 w-4 shrink-0" />}
                        {!isCompact && <span className="truncate">{item.label}</span>}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            )
          }

          // Compact icon-only desktop rail
          if (isCompact) {
            return (
              <ul
                key={group.id}
                className="space-y-0.5 border-t border-white/[0.07] pt-1.5"
              >
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.id}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        title={item.label}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `group flex items-center justify-center rounded-lg px-2 py-1.5 text-[13px] font-medium transition-all duration-150 ${
                            isActive
                              ? 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/25 shadow-2xs'
                              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                          }`
                        }
                      >
                        {Icon && <Icon className="h-4 w-4 shrink-0" />}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            )
          }

          const GroupIcon = group.icon
          const expanded = isGroupExpanded(group.id)
          const hasActiveChild = group.id === activeGroupId

          return (
            <div key={group.id} className="pt-0.5">
              <button
                type="button"
                onClick={() => toggleGroup(group.id)}
                aria-expanded={expanded}
                className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-[13px] font-semibold transition-colors cursor-pointer ${
                  hasActiveChild
                    ? 'text-white'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  {GroupIcon && (
                    <GroupIcon
                      className={`h-4 w-4 shrink-0 ${
                        hasActiveChild ? 'text-teal-400' : 'text-slate-400'
                      }`}
                    />
                  )}
                  <span className="truncate">{group.label}</span>
                </span>
                {expanded ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                )}
              </button>

              {expanded && (
                <ul className="mt-0.5 space-y-0.5 pl-3">
                  {group.items.map((item) => (
                    <li key={item.id}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onCloseMobile}
                        className={({ isActive }) =>
                          `group flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[12.5px] font-medium transition-all duration-150 ${
                            isActive
                              ? 'bg-teal-500/15 text-teal-300 ring-1 ring-teal-400/25 shadow-2xs'
                              : 'text-slate-400 hover:bg-white/[0.06] hover:text-white'
                          }`
                        }
                      >
                        {({ isActive }) => (
                          <>
                            <span
                              className={`h-1.5 w-1.5 shrink-0 rounded-full transition-colors ${
                                isActive
                                  ? 'bg-teal-400'
                                  : 'bg-slate-500 group-hover:bg-slate-300'
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </>
                        )}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )
        })}
      </nav>

      {/* Bottom Role & Logout Footer */}
      <div className="border-t border-white/10 p-2.5 space-y-2">
        {!isCompact && (
          <div className="rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-2">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-teal-300">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{roleName}</span>
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {user?.warehouse || 'Workspace Scope'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onLogout}
          title={isCompact ? 'Sign Out' : undefined}
          className={`flex w-full items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-400/30 hover:bg-rose-500/15 hover:text-rose-200 cursor-pointer ${
            isCompact ? 'justify-center px-2' : 'justify-center'
          }`}
        >
          <LogOut className="h-3.5 w-3.5 shrink-0" />
          {!isCompact && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Desktop Collapsible Rail */}
      <aside
        className={`hidden lg:block lg:shrink-0 transition-[width] duration-200 ease-out ${
          collapsed ? 'lg:w-[64px]' : 'lg:w-[clamp(204px,15.5vw,232px)]'
        }`}
      >
        <div
          className={`fixed inset-y-0 left-0 z-30 transition-[width] duration-200 ease-out ${
            collapsed ? 'w-[64px]' : 'w-[clamp(204px,15.5vw,232px)]'
          }`}
        >
          {renderNavContent(collapsed)}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="animate-sf-fade fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="animate-sf-page relative z-10 h-full w-[264px] max-w-[82vw] shadow-2xl">
            {renderNavContent(false)}
          </div>
        </div>
      )}
    </>
  )
}
