import { Calendar, Download, PackagePlus, RefreshCw, ShoppingBag, ArrowLeftRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { PermissionGate } from '@/components/PermissionGate'
import { Badge, Button } from '@/components/ui'
import { DATE_RANGE_OPTIONS } from '@/data/mockDashboardData'
import { PERMISSIONS } from '@/config/permissions'

function getGreetingPrefix() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

export function DashboardWelcome({
  user,
  basePath = '/admin',
  dateRange,
  onDateRangeChange,
  customStart,
  customEnd,
  onCustomStartChange,
  onCustomEndChange,
  isRefreshing,
  onRefresh,
  onQuickAction,
}) {
  const navigate = useNavigate()
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const roleName = user?.assignedRole?.name || 'Operator'
  const firstName = (user?.fullName || 'Operator').split(' ')[0]

  return (
    <section
      aria-label="Dashboard header"
      className="animate-sf-card relative overflow-hidden rounded-2xl border border-slate-200/90 bg-gradient-to-br from-white via-white to-teal-50/50 p-3.5 sm:p-4 shadow-xs"
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-gradient-to-r from-teal-600 via-indigo-600 to-sky-500" />
      <div className="flex flex-col gap-3.5 xl:flex-row xl:items-center xl:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={user?.assignedRole?.badgeTone || 'brand'} dot>
              {roleName} Workspace
            </Badge>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              {formattedDate}
            </span>
          </div>

          <h1 className="mt-1.5 text-[clamp(1.15rem,1.4vw,1.45rem)] font-semibold tracking-[-0.025em] text-slate-950">
            {getGreetingPrefix()}, {firstName}
          </h1>
          <p className="mt-0.5 text-xs sm:text-[13px] text-slate-500">
            Monitor real-time stock health, sales velocity, and procurement activity across {user?.warehouse || 'your facilities'}.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          {/* Quick Actions + Refresh */}
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGate requires={PERMISSIONS.INVENTORY_CREATE}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`${basePath}/inventory/new`)}
              >
                <PackagePlus className="h-3.5 w-3.5 text-teal-700" />
                Add Product
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.ORDERS_CREATE}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`${basePath}/orders`)}
              >
                <ShoppingBag className="h-3.5 w-3.5 text-teal-700" />
                New Purchase
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.MOVEMENTS_VIEW}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate(`${basePath}/movements`)}
              >
                <ArrowLeftRight className="h-3.5 w-3.5 text-teal-700" />
                Stock Ledger
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.REPORTS_EXPORT}>
              <Button
                variant="primary"
                size="sm"
                onClick={() => onQuickAction?.('export')}
              >
                <Download className="h-3.5 w-3.5" />
                Export Snapshot
              </Button>
            </PermissionGate>

            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              disabled={isRefreshing}
              aria-label="Refresh dashboard"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-teal-700' : ''}`}
              />
              Refresh
            </Button>
          </div>

          {/* Date Range Selector */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Select date range"
              className="inline-flex flex-wrap items-center gap-1 rounded-[10px] border border-slate-200 bg-slate-100/75 p-1"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onDateRangeChange(opt.value)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-all cursor-pointer ${
                    dateRange === opt.value
                      ? 'bg-white text-slate-950 shadow-2xs font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {dateRange === 'custom' && (
              <div className="animate-sf-dropdown flex flex-wrap items-center gap-1.5">
                <input
                  type="date"
                  aria-label="Custom start date"
                  value={customStart}
                  onChange={(e) => onCustomStartChange(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  aria-label="Custom end date"
                  value={customEnd}
                  onChange={(e) => onCustomEndChange(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus:border-slate-900 focus:outline-none"
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
