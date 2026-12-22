import { useMemo, useState } from 'react'
import {
  Activity,
  CheckCircle2,
  Lock,
  Search,
  ShieldAlert,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import {
  ACCESS_ACTIONS,
  ACTIVITY_ACTIONS,
  LOG_STATUSES,
} from '@/data/mockActivityLogs'
import {
  getLogsSummaryStats,
  listAccessLogs,
  listActivityLogs,
  listLogModules,
} from '@/services/activityLogService'

function getActionTone(action) {
  switch (action) {
    case 'Create':
    case 'Login':
      return 'success'
    case 'Update':
      return 'brand'
    case 'Logout':
      return 'neutral'
    case 'Delete':
    case 'Failed Login':
    case 'Restricted Access':
      return 'danger'
    default:
      return 'info'
  }
}

function getStatusTone(status) {
  switch (status) {
    case 'Success':
      return 'success'
    case 'Failed':
    case 'Blocked':
      return 'danger'
    default:
      return 'neutral'
  }
}

export function ActivityAccessLogsPage() {
  const [activeTab, setActiveTab] = useState('activity')

  const activityLogs = useMemo(() => listActivityLogs(), [])
  const accessLogs = useMemo(() => listAccessLogs(), [])
  const stats = useMemo(() => getLogsSummaryStats(), [])

  const [searchQuery, setSearchQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState('All')
  const [actionFilter, setActionFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [dateFilter, setDateFilter] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 10

  const currentSource = activeTab === 'activity' ? activityLogs : accessLogs
  const moduleOptions = useMemo(() => listLogModules(currentSource), [currentSource])
  const actionOptions = activeTab === 'activity' ? ACTIVITY_ACTIONS : ACCESS_ACTIONS

  const switchTab = (tab) => {
    setActiveTab(tab)
    setModuleFilter('All')
    setActionFilter('All')
    setStatusFilter('All')
    setCurrentPage(1)
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return currentSource.filter((item) => {
      const matchSearch =
        !q ||
        item.userName.toLowerCase().includes(q) ||
        (item.module || '').toLowerCase().includes(q) ||
        (item.detail || '').toLowerCase().includes(q) ||
        (item.target || '').toLowerCase().includes(q)
      const matchModule = moduleFilter === 'All' || item.module === moduleFilter
      const matchAction = actionFilter === 'All' || item.action === actionFilter
      const matchStatus = statusFilter === 'All' || item.status === statusFilter
      const matchDate = !dateFilter || item.date === dateFilter
      return matchSearch && matchModule && matchAction && matchStatus && matchDate
    })
  }, [currentSource, searchQuery, moduleFilter, actionFilter, statusFilter, dateFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const hasFilters =
    Boolean(searchQuery) ||
    moduleFilter !== 'All' ||
    actionFilter !== 'All' ||
    statusFilter !== 'All' ||
    Boolean(dateFilter)

  const clearFilters = () => {
    setSearchQuery('')
    setModuleFilter('All')
    setActionFilter('All')
    setStatusFilter('All')
    setDateFilter('')
    setCurrentPage(1)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity & Access Logs"
        description="Read-only audit log of user actions, logins, logouts, and restricted access attempts."
        actions={
          <Badge tone="neutral">
            <Lock className="h-3 w-3" />
            Read-Only Audit Trail
          </Badge>
        }
      />

      {/* Summary KPI Cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card
          className="cursor-pointer transition-all hover:border-slate-300"
          onClick={() => {
            switchTab('activity')
            clearFilters()
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Activity Events
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{stats.totalActivities}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Activity className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-emerald-300"
          onClick={() => {
            setActiveTab('access')
            setModuleFilter('All')
            setActionFilter('Login')
            setStatusFilter('Success')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                Successful Logins
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.successfulLogins}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-amber-300"
          onClick={() => {
            setActiveTab('access')
            setModuleFilter('All')
            setActionFilter('Failed Login')
            setStatusFilter('Failed')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                Failed Logins
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{stats.failedLogins}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <XCircle className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-rose-300"
          onClick={() => {
            setActiveTab('access')
            setModuleFilter('All')
            setActionFilter('Restricted Access')
            setStatusFilter('Blocked')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
                Restricted Attempts
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-700">
                {stats.restrictedAttempts}
              </p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <ShieldAlert className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs Switcher */}
      <div className="flex flex-wrap gap-1 rounded-xl border border-slate-200/90 bg-white p-1 shadow-2xs w-fit">
        <button
          type="button"
          onClick={() => switchTab('activity')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'activity'
              ? 'bg-slate-950 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
          }`}
        >
          <Activity
            className={`h-3.5 w-3.5 ${activeTab === 'activity' ? 'text-teal-400' : 'text-slate-400'}`}
          />
          Activity Logs ({activityLogs.length})
        </button>

        <button
          type="button"
          onClick={() => switchTab('access')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'access'
              ? 'bg-slate-950 text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
          }`}
        >
          <UserCheck
            className={`h-3.5 w-3.5 ${activeTab === 'access' ? 'text-teal-400' : 'text-slate-400'}`}
          />
          Access Logs ({accessLogs.length})
        </button>
      </div>

      {/* Logs Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              {activeTab === 'activity' ? (
                <Activity className="h-4 w-4 text-teal-600" />
              ) : (
                <ShieldAlert className="h-4 w-4 text-teal-600" />
              )}
              <CardTitle>
                {activeTab === 'activity' ? 'User Activity Logs' : 'Access & Security Logs'}
              </CardTitle>
              <Badge tone="neutral">{filtered.length}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search user name..."
                  className="h-9 w-full rounded-[10px] border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter by module"
                value={moduleFilter}
                onChange={(e) => {
                  setModuleFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Modules</option>
                {moduleOptions.map((mod) => (
                  <option key={mod} value={mod}>
                    {mod}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by action"
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Actions</option>
                {actionOptions.map((act) => (
                  <option key={act} value={act}>
                    {act}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Statuses</option>
                {LOG_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <input
                type="date"
                aria-label="Filter by date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
              />

              {hasFilters && (
                <Button size="sm" variant="ghost" onClick={clearFilters}>
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginated.length === 0 ? (
            <div className="py-12 text-center">
              <Activity className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No log entries match your filters
              </p>
            </div>
          ) : activeTab === 'activity' ? (
            <Table>
              <TableHead>
                <TableHeaderCell className="whitespace-nowrap">User Name</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Role</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Action</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Module</TableHeaderCell>
                <TableHeaderCell>Details</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Date</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Time</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap font-semibold text-slate-900 text-xs">
                      {row.userName}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone="neutral">{row.roleName}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone={getActionTone(row.action)}>{row.action}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs font-medium text-slate-700">
                      {row.module}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate text-xs text-slate-600" title={row.detail}>
                      {row.detail}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-600">
                      {row.date}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-slate-500">
                      {row.time}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone={getStatusTone(row.status)} dot>
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell className="whitespace-nowrap">User Name</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Event / Action</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Module</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Target / Path</TableHeaderCell>
                <TableHeaderCell>Details</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Date</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Time</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell className="whitespace-nowrap">
                      <p className="text-xs font-semibold text-slate-900">{row.userName}</p>
                      <p className="text-[11px] text-slate-500">{row.roleName}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone={getActionTone(row.action)}>{row.action}</Badge>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-700">
                      {row.module}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-slate-600">
                      {row.target || '—'}
                    </TableCell>
                    <TableCell className="max-w-[260px] truncate text-xs text-slate-600" title={row.detail}>
                      {row.detail}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-600">
                      {row.date}
                    </TableCell>
                    <TableCell className="whitespace-nowrap font-mono text-xs text-slate-500">
                      {row.time}
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Badge tone={getStatusTone(row.status)} dot>
                        {row.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>

        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filtered.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>
    </div>
  )
}
