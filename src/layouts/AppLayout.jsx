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
    const activeItem = allItems.find((item) => item.to === location.pathname)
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

        <main className="flex-1">
          <div className="animate-sf-page mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">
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
