import { Menu, Search } from 'lucide-react'
import { Breadcrumb } from '@/components/layout/Breadcrumb'
import { NotificationsPanel } from '@/components/layout/NotificationsPanel'
import { UserProfileMenu } from '@/components/layout/UserProfileMenu'

export function TopHeader({
  breadcrumbs = [],
  homePath = '/workspace',
  profilePath = '/workspace/profile',
  user,
  onOpenMobileMenu,
  onOpenSearch,
  onLogout,
}) {
  return (
    <header className="sticky top-0 z-20 h-16 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
      <div className="flex h-full items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 lg:hidden cursor-pointer"
          >
            <Menu className="h-4 w-4" />
          </button>

          <Breadcrumb items={breadcrumbs} homePath={homePath} />
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search workspace"
            className="inline-flex h-9 items-center gap-2.5 rounded-[10px] border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-500 transition-all hover:border-slate-300 hover:bg-white hover:text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span className="hidden md:inline">Search workspace...</span>
            <kbd className="hidden md:inline-flex items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-400">
              Ctrl K
            </kbd>
          </button>

          <NotificationsPanel />

          <UserProfileMenu
            user={user}
            profilePath={profilePath}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  )
}
