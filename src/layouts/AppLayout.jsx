import { useEffect, useMemo, useState } from 'react'
import { Outlet, useLocation, useNavigate } from 'react-router-dom'
import { GlobalSearchModal } from '@/components/layout/GlobalSearchModal'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopHeader } from '@/components/layout/TopHeader'
import { getNavigationForRole } from '@/config/navigation'
import { useAuth } from '@/hooks/useAuth'

export function AppLayout({ children }) {
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)

  const navigationGroups = useMemo(
    () => getNavigationForRole(user?.assignedRole, user),
    [user],
  )

  const homePath = user?.assignedRole?.homePath || '/workspace'
  const profilePath = `${homePath === '/' ? '' : homePath}/profile`

  const breadcrumbs = useMemo(() => {
    const allItems = navigationGroups.flatMap((group) =>
      group.items.map((item) => ({ ...item, groupLabel: group.label })),
    )
    const activeItem =
      allItems.find((item) => item.to === location.pathname) ||
      allItems.find(
        (item) =>
          item.to !== homePath && location.pathname.startsWith(`${item.to}/`),
      )
    const roleLabel = user?.assignedRole?.name || 'Workspace'

    if (location.pathname === profilePath) {
      return [
        { label: roleLabel, to: homePath },
        { label: 'Account & RBAC Summary' },
      ]
    }

    if (activeItem) {
      if (activeItem.to === homePath) {
        return [{ label: roleLabel }, { label: activeItem.label }]
      }
      if (location.pathname !== activeItem.to) {
        const isCategoriesRoute = activeItem.to.includes('/categories')
        const isSuppliersRoute = activeItem.to.includes('/suppliers')
        const isOrdersRoute = activeItem.to.includes('/orders')
        const isInvoicesRoute = activeItem.to.includes('/invoices')
        const isReturnsRoute = activeItem.to.includes('/returns')
        const isSalesRoute = activeItem.to.includes('/sales')
        const isWarehousesRoute = activeItem.to.includes('/warehouses')
        const isMovementsRoute = activeItem.to.includes('/movements')
        const isUsersRoute = activeItem.to.includes('/users')
        const isRoleAssignmentsRoute = activeItem.to.includes('/role-assignments')
        const isRolesRoute = activeItem.to.includes('/roles')
        const isPermissionsRoute = activeItem.to.includes('/permissions')
        const entityName = isCategoriesRoute
          ? 'Category'
          : isSuppliersRoute
            ? 'Supplier'
            : isOrdersRoute
              ? 'Purchase Order'
              : isInvoicesRoute
                ? 'Invoice'
                : isReturnsRoute
                  ? 'Return'
                  : isSalesRoute
                    ? 'Sales Order'
                : isWarehousesRoute
                  ? 'Warehouse'
                  : isUsersRoute
                    ? 'User'
                    : isRoleAssignmentsRoute
                      ? 'Role Assignment'
                      : isRolesRoute
                        ? 'Role'
                      : isPermissionsRoute
                        ? 'Permission'
                        : 'Product'
        const subTrail =
          isInvoicesRoute && location.pathname.endsWith('/sales/new')
            ? 'Create Sales Invoice'
            : isInvoicesRoute && location.pathname.endsWith('/purchase/new')
              ? 'Create Purchase Invoice'
              : isInvoicesRoute && location.pathname.endsWith('/edit')
                ? 'Edit Draft Invoice'
                : isOrdersRoute && location.pathname.endsWith('/reports')
            ? 'Purchase Reports'
            : isSalesRoute && location.pathname.endsWith('/customers')
              ? 'Customers'
              : isSalesRoute && location.pathname.includes('/customers/')
                ? 'Customer Details'
                : isSalesRoute && location.pathname.endsWith('/invoices')
                  ? 'Invoices'
                  : isSalesRoute && location.pathname.includes('/invoices/')
                    ? 'GST Invoice'
                    : isSalesRoute && location.pathname.endsWith('/returns')
                      ? 'Sales Returns'
                      : isSalesRoute && location.pathname.endsWith('/reports')
                        ? 'Sales Reports'
                        : isMovementsRoute && location.pathname.includes('/stock/')
                          ? 'Product Stock Details'
                          : isMovementsRoute && location.pathname.endsWith('/adjustments')
                            ? 'Stock Adjustments'
                            : isMovementsRoute && location.pathname.endsWith('/transfers')
                              ? 'Stock Transfers'
                              : isMovementsRoute && location.pathname.includes('/transfers/')
                                ? 'Transfer Details'
                                : isMovementsRoute && location.pathname.endsWith('/ledger')
                                  ? 'Movement History'
                                  : isMovementsRoute && location.pathname.endsWith('/alerts')
                                    ? 'Stock Alerts'
                                    : isMovementsRoute && location.pathname.endsWith('/valuation')
                                      ? 'Inventory Valuation'
                                      : isMovementsRoute && location.pathname.endsWith('/reports')
                                        ? 'Inventory Reports'
                                        : isMovementsRoute && location.pathname.endsWith('/settings')
                                          ? 'Inventory Settings'
                                          : isPermissionsRoute && location.pathname.endsWith('/matrix')
                                            ? 'Role Matrix'
                                            : isPermissionsRoute && location.pathname.endsWith('/templates')
                                              ? 'Templates & Compare'
                                              : isPermissionsRoute && location.pathname.endsWith('/history')
                                                ? 'Permission History'
                                                : location.pathname.endsWith('/new')
                                                  ? `Add ${entityName}`
                                                  : location.pathname.endsWith('/edit')
                                                    ? `Edit ${entityName}`
                                                    : `${entityName} Details`
        return [
          { label: roleLabel, to: homePath },
          { label: activeItem.label, to: activeItem.to },
          { label: subTrail },
        ]
      }
      return [
        { label: roleLabel, to: homePath },
        { label: activeItem.groupLabel },
        { label: activeItem.label },
      ]
    }

    return [{ label: roleLabel }]
  }, [navigationGroups, location.pathname, homePath, profilePath, user?.assignedRole?.name])

  useEffect(() => {
    const handleGlobalShortcut = (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleGlobalShortcut)
    return () => window.removeEventListener('keydown', handleGlobalShortcut)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="min-h-screen flex bg-[#f7f8fa] text-slate-900">
      <Sidebar
        navigationGroups={navigationGroups}
        user={user}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={handleLogout}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          breadcrumbs={breadcrumbs}
          homePath={homePath}
          profilePath={profilePath}
          user={user}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenSearch={() => setSearchOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1 min-w-0">
          <div className="animate-sf-page mx-auto w-full max-w-[1680px] px-3.5 py-3.5 sm:px-5 lg:px-6">
            {children || <Outlet />}
          </div>
        </main>
      </div>

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        navigationGroups={navigationGroups}
      />
    </div>
  )
}
