import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Boxes,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FolderTree,
  KeyRound,
  Plus,
  Power,
  Search,
  Unlink,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CreatePermissionModal } from '@/components/permissions/PermissionModals'
import { PermissionSubNav } from '@/components/permissions/PermissionSubNav'
import {
  AlertBanner,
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
import { PERMISSIONS, PERMISSION_ACTIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  createPermission,
  exportPermissionsCsv,
  getPermissionDashboardStats,
  listPermissionGroups,
  listPermissions,
  togglePermissionCatalogStatus,
} from '@/services/permissionService'

export function PermissionsDashboardPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.fullName || 'Aarav Mehta'

  const [permissions, setPermissions] = useState(() => listPermissions())
  const [groups, setGroups] = useState(() => listPermissionGroups())
  const [stats, setStats] = useState(() => getPermissionDashboardStats())

  const [searchQuery, setSearchQuery] = useState('')
  const [groupFilter, setGroupFilter] = useState('All')
  const [actionFilter, setActionFilter] = useState('All')
  const [assignmentFilter, setAssignmentFilter] = useState('All')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 12

  const [createPermOpen, setCreatePermOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const refresh = () => {
    setPermissions(listPermissions())
    setGroups(listPermissionGroups())
    setStats(getPermissionDashboardStats())
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return permissions.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.moduleLabel.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      const matchGroup = groupFilter === 'All' || p.moduleKey === groupFilter
      const matchAction =
        actionFilter === 'All' || p.action.toLowerCase() === actionFilter.toLowerCase()
      const matchAssigned =
        assignmentFilter === 'All' ||
        (assignmentFilter === 'Assigned' && p.assignedRolesCount > 0) ||
        (assignmentFilter === 'Unassigned' && p.assignedRolesCount === 0)
      return matchSearch && matchGroup && matchAction && matchAssigned
    })
  }, [permissions, searchQuery, groupFilter, actionFilter, assignmentFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const handleSavePermission = (payload) => {
    const created = createPermission(payload, actorName)
    refresh()
    setCreatePermOpen(false)
    setToast({
      tone: 'success',
      message: `Created permission "${created.code}" under ${created.moduleLabel}.`,
    })
  }

  const handleToggleStatus = (perm) => {
    try {
      const next = perm.status === 'Active' ? 'Inactive' : 'Active'
      const updated = togglePermissionCatalogStatus(perm.code, next, actorName)
      refresh()
      setToast({
        tone: 'success',
        message: `${updated.code} is now ${updated.status}.`,
      })
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleExport = () => {
    exportPermissionsCsv(
      ['Permission Code', 'Name', 'Module', 'Action', 'Assigned Roles', 'Updated Date', 'Status'],
      filtered.map((p) => [
        p.code,
        p.name,
        p.moduleLabel,
        p.action,
        p.assignedRolesCount,
        p.updatedDate,
        p.status,
      ]),
      'stockflow-permissions-catalog.csv',
    )
    setToast({ tone: 'info', message: `Exported ${filtered.length} permissions.` })
  }

  const hasFilters =
    Boolean(searchQuery) ||
    groupFilter !== 'All' ||
    actionFilter !== 'All' ||
    assignmentFilter !== 'All'

  return (
    <div className="space-y-4">
      <PageHeader
        title="Permission Management"
        description="Configure module permissions, role matrices, and access templates."
        actions={
          <div className="flex flex-wrap gap-2">
            <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button variant="outline" size="sm" onClick={handleExport}>
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </PermissionGate>
            <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_CREATE, PERMISSIONS.PERMISSIONS_MANAGE]}>
              <Button size="sm" onClick={() => setCreatePermOpen(true)}>
                <Plus className="h-3.5 w-3.5" />
                Create Permission
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <PermissionSubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      {/* Permission Dashboard KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        <Card className="animate-sf-card cursor-pointer" onClick={() => setAssignmentFilter('All')}>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total Permissions
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{stats.totalPermissions}</p>
            </div>
            <KeyRound className="h-5 w-5 text-slate-500" />
          </CardContent>
        </Card>

        <Card className="animate-sf-card">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Permission Groups
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">
                {stats.totalPermissionGroups}
              </p>
            </div>
            <FolderTree className="h-5 w-5 text-teal-600" />
          </CardContent>
        </Card>

        <Card className="animate-sf-card">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total Modules
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{stats.totalModules}</p>
            </div>
            <Boxes className="h-5 w-5 text-indigo-600" />
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer ${
            assignmentFilter === 'Assigned' ? 'border-emerald-500 ring-1 ring-emerald-500' : ''
          }`}
          onClick={() =>
            setAssignmentFilter((prev) => (prev === 'Assigned' ? 'All' : 'Assigned'))
          }
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                Assigned
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">
                {stats.assignedPermissions}
              </p>
            </div>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer ${
            assignmentFilter === 'Unassigned' ? 'border-amber-500 ring-1 ring-amber-500' : ''
          }`}
          onClick={() =>
            setAssignmentFilter((prev) => (prev === 'Unassigned' ? 'All' : 'Unassigned'))
          }
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                Unassigned
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-700">
                {stats.unassignedPermissions}
              </p>
            </div>
            <Unlink className="h-5 w-5 text-amber-600" />
          </CardContent>
        </Card>

        <Card className="animate-sf-card">
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-teal-600">
                Recently Updated
              </p>
              <p className="mt-1 text-2xl font-bold text-teal-700">
                {stats.recentlyUpdatedCount}
              </p>
            </div>
            <Clock className="h-5 w-5 text-teal-600" />
          </CardContent>
        </Card>
      </div>

      {/* Permission Catalog */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-teal-600" />
              <CardTitle>Permissions Catalog</CardTitle>
              <Badge tone="neutral">{filtered.length}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search code, name, module..."
                  className="h-9 w-56 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={groupFilter}
                onChange={(e) => {
                  setGroupFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Groups ({groups.length})</option>
                {groups.map((g) => (
                  <option key={g.key} value={g.key}>
                    {g.name}
                  </option>
                ))}
              </select>

              <select
                value={actionFilter}
                onChange={(e) => {
                  setActionFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Actions</option>
                {PERMISSION_ACTIONS.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>

              {hasFilters && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setSearchQuery('')
                    setGroupFilter('All')
                    setActionFilter('All')
                    setAssignmentFilter('All')
                    setCurrentPage(1)
                  }}
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginated.length === 0 ? (
            <div className="py-14 text-center">
              <KeyRound className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No permissions match your filters
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell className="whitespace-nowrap">Permission Code</TableHeaderCell>
                <TableHeaderCell>Permission Name</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Module Group</TableHeaderCell>
                <TableHeaderCell>Action</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap text-right">
                  Assigned Roles
                </TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Updated Date</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell className="text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((perm) => (
                  <TableRow key={perm.code}>
                    <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-teal-700">
                      <Link to={`${basePath}/permissions/${perm.code}`} className="hover:underline">
                        {perm.code}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <p className="text-xs font-semibold text-slate-900">{perm.name}</p>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-700">
                      {perm.moduleLabel}
                    </TableCell>
                    <TableCell>
                      <Badge tone="neutral">{perm.action}</Badge>
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-900">
                      {perm.assignedRolesCount}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs text-slate-500">
                      {perm.updatedDate}
                    </TableCell>
                    <TableCell>
                      <Badge tone={perm.status === 'Active' ? 'success' : 'neutral'} dot>
                        {perm.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <Link to={`${basePath}/permissions/${perm.code}`}>
                          <Button size="xs" variant="ghost" title="Permission Details">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <PermissionGate
                          anyOf={[PERMISSIONS.PERMISSIONS_EDIT, PERMISSIONS.PERMISSIONS_MANAGE]}
                        >
                          <Button
                            size="xs"
                            variant="ghost"
                            title={perm.status === 'Active' ? 'Deactivate' : 'Activate'}
                            onClick={() => handleToggleStatus(perm)}
                          >
                            <Power
                              className={`h-3.5 w-3.5 ${
                                perm.status === 'Active' ? 'text-amber-600' : 'text-emerald-600'
                              }`}
                            />
                          </Button>
                        </PermissionGate>
                      </div>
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

      {createPermOpen && (
        <CreatePermissionModal
          open={createPermOpen}
          groups={groups}
          onClose={() => setCreatePermOpen(false)}
          onSavePermission={handleSavePermission}
        />
      )}
    </div>
  )
}
