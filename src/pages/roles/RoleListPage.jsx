import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Download,
  Layers,
  PauseCircle,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  DeleteRoleModal,
  DuplicateRoleModal,
  RoleStatusModal,
} from '@/components/roles/RoleModals'
import { RoleTable } from '@/components/roles/RoleTable'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
  Pagination,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { ROLE_STATUSES, ROLE_TYPES } from '@/data/mockRoles'
import { useAuth } from '@/hooks/useAuth'
import {
  deleteRole,
  duplicateRole,
  exportRolesToCsv,
  getRoleDashboardStats,
  listRoles,
  toggleRoleStatus,
} from '@/services/roleService'
import { getRoleStatusTone } from '@/utils/roleValidation'

const SORT_OPTIONS = [
  { value: 'updated-desc', label: 'Last Updated: Newest' },
  { value: 'created-desc', label: 'Created: Newest First' },
  { value: 'name-asc', label: 'Name: A → Z' },
  { value: 'name-desc', label: 'Name: Z → A' },
  { value: 'users-desc', label: 'Assigned Users: High → Low' },
]

export function RoleListPage() {
  const { user: currentUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'

  const [roles, setRoles] = useState(() => listRoles())
  const [stats, setStats] = useState(() => getRoleDashboardStats())

  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('updated-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  const [duplicateTarget, setDuplicateTarget] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [toast, setToast] = useState(() => location.state?.toast || null)

  const refreshData = () => {
    setRoles(listRoles())
    setStats(getRoleDashboardStats())
  }

  const filteredRoles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matched = roles.filter((r) => {
      const matchSearch =
        !q ||
        r.id.toLowerCase().includes(q) ||
        r.name.toLowerCase().includes(q) ||
        r.roleCode.toLowerCase().includes(q) ||
        (r.description || '').toLowerCase().includes(q)
      const matchType = typeFilter === 'All' || r.roleType === typeFilter
      const matchStatus = statusFilter === 'All' || r.status === statusFilter
      return matchSearch && matchType && matchStatus
    })

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case 'created-desc':
          return (b.createdAt || '').localeCompare(a.createdAt || '')
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        case 'users-desc':
          return b.assignedUsersCount - a.assignedUsersCount
        case 'updated-desc':
        default:
          return (b.updatedAt || '').localeCompare(a.updatedAt || '')
      }
    })
  }, [roles, searchQuery, typeFilter, statusFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredRoles.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedRoles = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredRoles.slice(start, start + pageSize)
  }, [filteredRoles, safePage])

  const handleConfirmDuplicate = (sourceId, overrides) => {
    const cloned = duplicateRole(sourceId, overrides)
    refreshData()
    setDuplicateTarget(null)
    setToast({
      tone: 'success',
      message: `Created duplicate role "${cloned.name}" (${cloned.roleCode}). It is now available in User Management dropdowns.`,
    })
  }

  const handleConfirmToggleStatus = (roleId, nextStatus) => {
    try {
      const updated = toggleRoleStatus(roleId, nextStatus)
      refreshData()
      setStatusTarget(null)
      setToast({
        tone: 'success',
        message: `Role "${updated.name}" is now ${updated.status}.`,
      })
    } catch (err) {
      setStatusTarget(null)
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleConfirmDelete = (roleId) => {
    try {
      const res = deleteRole(roleId)
      refreshData()
      setDeleteTarget(null)
      setToast({
        tone: 'success',
        message: `Deleted custom role "${res.deletedName}".`,
      })
    } catch (err) {
      setDeleteTarget(null)
      setToast({ tone: 'error', message: err.message })
    }
  }

  const clearFilters = () => {
    setSearchQuery('')
    setTypeFilter('All')
    setStatusFilter('All')
    setCurrentPage(1)
  }

  const hasFilters = Boolean(searchQuery) || typeFilter !== 'All' || statusFilter !== 'All'

  return (
    <div className="space-y-4">
      <PageHeader
        title="Role Management"
        description="Manage workspace roles and user assignments."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGate anyOf={[PERMISSIONS.ROLES_MANAGE, PERMISSIONS.REPORTS_EXPORT]}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  exportRolesToCsv(filteredRoles)
                  setToast({
                    tone: 'info',
                    message: `Exported ${filteredRoles.length} role(s) to CSV.`,
                  })
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </PermissionGate>
            <PermissionGate anyOf={[PERMISSIONS.ROLES_CREATE, PERMISSIONS.ROLES_MANAGE]}>
              <Button size="sm" onClick={() => navigate(`${basePath}/roles/new`)}>
                <Plus className="h-3.5 w-3.5" />
                Create New Role
              </Button>
            </PermissionGate>
          </div>
        }
      />

      {toast && (
        <AlertBanner
          tone={toast.tone}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Role Management Dashboard KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card
          className="animate-sf-card cursor-pointer transition-all hover:border-slate-300"
          onClick={clearFilters}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Roles
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{stats.totalRoles}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Shield className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer transition-all hover:border-emerald-300 ${
            statusFilter === 'Active' ? 'border-emerald-500 ring-1 ring-emerald-500' : ''
          }`}
          onClick={() => {
            setStatusFilter((prev) => (prev === 'Active' ? 'All' : 'Active'))
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
                Active Roles
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.activeRoles}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer transition-all hover:border-slate-300 ${
            statusFilter === 'Inactive' ? 'border-slate-500 ring-1 ring-slate-500' : ''
          }`}
          onClick={() => {
            setStatusFilter((prev) => (prev === 'Inactive' ? 'All' : 'Inactive'))
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Inactive Roles
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{stats.inactiveRoles}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <PauseCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer transition-all hover:border-teal-300 ${
            typeFilter === 'System' ? 'border-teal-500 ring-1 ring-teal-500' : ''
          }`}
          onClick={() => {
            setTypeFilter((prev) => (prev === 'System' ? 'All' : 'System'))
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                System Roles
              </p>
              <p className="mt-1 text-2xl font-bold text-teal-700">{stats.systemRoles}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer transition-all hover:border-indigo-300 ${
            typeFilter === 'Custom' ? 'border-indigo-500 ring-1 ring-indigo-500' : ''
          }`}
          onClick={() => {
            setTypeFilter((prev) => (prev === 'Custom' ? 'All' : 'Custom'))
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                Custom Roles
              </p>
              <p className="mt-1 text-2xl font-bold text-indigo-700">{stats.customRoles}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <Layers className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Role Assignment Overview */}
      <Card>
        <CardHeader className="border-b border-slate-100 pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Role Assignment Overview</CardTitle>
              <CardDescription>
                Live distribution across {stats.totalAssignedUsers} assigned user account(s)
              </CardDescription>
            </div>
            <Link to={`${basePath}/users`}>
              <Button size="xs" variant="outline">
                <Users className="h-3.5 w-3.5" />
                Open User Directory
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-3">
          {roles.map((r) => (
            <Link
              key={r.id}
              to={`${basePath}/roles/${r.id}`}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50/50 p-3 transition-colors hover:border-teal-300 hover:bg-white"
            >
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-900">{r.name}</p>
                <p className="font-mono text-[11px] text-slate-500">
                  {r.roleCode} • {r.roleType}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={getRoleStatusTone(r.status)}>{r.status}</Badge>
                <span className="rounded-lg bg-slate-900 px-2 py-0.5 text-xs font-semibold text-white">
                  {r.assignedUsersCount}
                </span>
              </div>
            </Link>
          ))}
        </CardContent>
      </Card>

      {/* Role Listing Table */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-teal-600" />
              <CardTitle>All Roles</CardTitle>
              <Badge tone="neutral">{filteredRoles.length}</Badge>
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
                  placeholder="Search name, code, ID..."
                  className="h-9 w-56 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={typeFilter}
                onChange={(e) => {
                  setTypeFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Types</option>
                {ROLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Statuses</option>
                {ROLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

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
          {paginatedRoles.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Shield className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No roles match your search or filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Reset filters or create a new custom role.
              </p>
            </div>
          ) : (
            <RoleTable
              roles={paginatedRoles}
              basePath={basePath}
              onDuplicate={(r) => setDuplicateTarget(r)}
              onToggleStatus={(r) => setStatusTarget(r)}
              onRequestDelete={(r) => setDeleteTarget(r)}
            />
          )}
        </CardContent>

        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredRoles.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>

      {duplicateTarget && (
        <DuplicateRoleModal
          role={duplicateTarget}
          existingRoles={roles}
          onClose={() => setDuplicateTarget(null)}
          onConfirm={handleConfirmDuplicate}
        />
      )}

      {statusTarget && (
        <RoleStatusModal
          role={statusTarget}
          onClose={() => setStatusTarget(null)}
          onConfirm={handleConfirmToggleStatus}
        />
      )}

      {deleteTarget && (
        <DeleteRoleModal
          role={deleteTarget}
          onClose={() => setDeleteTarget(null)}
          onConfirm={handleConfirmDelete}
        />
      )}
    </div>
  )
}
