import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Clock,
  Columns3,
  Download,
  PauseCircle,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { UserStatusModal } from '@/components/users/UserStatusModal'
import { UserTable } from '@/components/users/UserTable'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Modal,
  PageHeader,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { USER_STATUSES } from '@/data/mockUsers'
import { useAuth } from '@/hooks/useAuth'
import {
  bulkDeleteUsers,
  bulkUpdateUserStatus,
  changeUserStatus,
  deleteUser,
  exportUsersToCsv,
  getAvailableRoles,
  getUserDashboardStats,
  listDepartments,
  listUsers,
} from '@/services/userService'

const SORT_OPTIONS = [
  { value: 'created-desc', label: 'Registered: Newest First' },
  { value: 'created-asc', label: 'Registered: Oldest First' },
  { value: 'name-asc', label: 'Name: A → Z' },
  { value: 'name-desc', label: 'Name: Z → A' },
  { value: 'login-desc', label: 'Last Login: Recent First' },
]

const DATE_PRESETS = [
  { value: 'all', label: 'All Dates' },
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'custom', label: 'Custom Range' },
]

const COLUMN_OPTIONS = [
  { key: 'userId', label: 'User ID' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone Number' },
  { key: 'role', label: 'Assigned Role' },
  { key: 'department', label: 'Department' },
  { key: 'status', label: 'Status' },
  { key: 'registered', label: 'Registration Date' },
  { key: 'lastLogin', label: 'Last Login' },
]

export function UserListPage() {
  const { user: currentUser } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'
  const actorName = currentUser?.name || currentUser?.fullName || 'Aarav Mehta'

  const [users, setUsers] = useState(() => listUsers())
  const [stats, setStats] = useState(() => getUserDashboardStats())
  const [referenceNowMs] = useState(() => Date.now())
  const roles = useMemo(() => getAvailableRoles(), [])
  const [departments, setDepartments] = useState(() => listDepartments())

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [recentOnly, setRecentOnly] = useState(false)
  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [sortBy, setSortBy] = useState('created-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8
  const [isLoading] = useState(false)

  const [columnsOpen, setColumnsOpen] = useState(false)
  const [visibleColumns, setVisibleColumns] = useState({
    userId: true,
    email: true,
    phone: true,
    role: true,
    department: true,
    status: true,
    registered: true,
    lastLogin: true,
  })

  const [selectedIds, setSelectedIds] = useState([])
  const [statusTarget, setStatusTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false)
  const [bulkActionConfirm, setBulkActionConfirm] = useState(null)
  const [toast, setToast] = useState(() => location.state?.toast || null)

  const refreshData = () => {
    setUsers(listUsers())
    setStats(getUserDashboardStats())
    setDepartments(listDepartments())
  }

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const todayStr = new Date(referenceNowMs).toISOString().slice(0, 10)

    const matched = users.filter((u) => {
      const matchSearch =
        !q ||
        u.id.toLowerCase().includes(q) ||
        u.employeeId.toLowerCase().includes(q) ||
        u.fullName.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.phone.toLowerCase().includes(q) ||
        u.department.toLowerCase().includes(q) ||
        u.designation.toLowerCase().includes(q)

      const matchRole =
        roleFilter === 'All' ||
        (roleFilter === 'Unassigned' ? !u.roleId : u.roleId === roleFilter)

      const matchDept =
        departmentFilter === 'All' || u.department === departmentFilter

      const matchStatus = statusFilter === 'All' || u.statusLabel === statusFilter

      const regDate = u.registrationDate
      const regMs = new Date(u.createdAt || regDate || 0).getTime()
      let matchDate = true
      if (dateRange === 'today') {
        matchDate = regDate === todayStr
      } else if (dateRange === '7d') {
        matchDate = Number.isFinite(regMs) && regMs >= referenceNowMs - 7 * 86400000
      } else if (dateRange === '30d') {
        matchDate = Number.isFinite(regMs) && regMs >= referenceNowMs - 30 * 86400000
      } else if (dateRange === 'custom') {
        if (customStart && regDate < customStart) matchDate = false
        if (customEnd && regDate > customEnd) matchDate = false
      }

      const matchRecent =
        !recentOnly || (Number.isFinite(regMs) && regMs >= referenceNowMs - 30 * 86400000)

      return matchSearch && matchRole && matchDept && matchStatus && matchDate && matchRecent
    })

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case 'created-asc':
          return (a.createdAt || '').localeCompare(b.createdAt || '')
        case 'name-asc':
          return a.fullName.localeCompare(b.fullName)
        case 'name-desc':
          return b.fullName.localeCompare(a.fullName)
        case 'login-desc':
          return (b.lastLoginAt || '').localeCompare(a.lastLoginAt || '')
        case 'created-desc':
        default:
          return (b.createdAt || '').localeCompare(a.createdAt || '')
      }
    })
  }, [
    users,
    searchQuery,
    roleFilter,
    departmentFilter,
    statusFilter,
    dateRange,
    customStart,
    customEnd,
    recentOnly,
    referenceNowMs,
    sortBy,
  ])

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedUsers = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredUsers.slice(start, start + pageSize)
  }, [filteredUsers, safePage])

  const handleToggleSelect = (userId, checked) => {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, userId])) : prev.filter((id) => id !== userId),
    )
  }

  const handleToggleSelectAll = (checked) => {
    const pageIds = paginatedUsers.map((u) => u.id)
    setSelectedIds((prev) =>
      checked
        ? Array.from(new Set([...prev, ...pageIds]))
        : prev.filter((id) => !pageIds.includes(id)),
    )
  }

  const handleConfirmStatusChange = (userId, nextStatus, reason) => {
    const updated = changeUserStatus(
      userId,
      nextStatus,
      reason,
      actorName,
      currentUser?.id,
    )
    refreshData()
    setStatusTarget(null)
    setToast({
      tone: 'success',
      message: `${updated.fullName} is now "${updated.statusLabel}".`,
    })
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    try {
      const res = deleteUser(deleteTarget.id, currentUser?.id)
      refreshData()
      setSelectedIds((prev) => prev.filter((id) => id !== deleteTarget.id))
      setDeleteTarget(null)
      setToast({
        tone: 'success',
        message: `Deleted user "${res.deletedName}" from the directory.`,
      })
    } catch (err) {
      setDeleteTarget(null)
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleConfirmBulkStatus = () => {
    if (!bulkActionConfirm || selectedIds.length === 0) return
    const res = bulkUpdateUserStatus(
      selectedIds,
      bulkActionConfirm,
      actorName,
      currentUser?.id,
    )
    refreshData()
    setBulkActionConfirm(null)
    setSelectedIds([])
    setToast({
      tone: res.skipped.length > 0 ? 'warning' : 'success',
      message:
        res.skipped.length > 0
          ? `Updated ${res.updated} user(s) to ${bulkActionConfirm}. Skipped ${res.skipped.length}: ${res.skipped[0]}`
          : `Updated ${res.updated} selected user(s) to ${bulkActionConfirm}.`,
    })
  }

  const handleConfirmBulkDelete = () => {
    const res = bulkDeleteUsers(selectedIds, currentUser?.id)
    refreshData()
    setBulkDeleteOpen(false)
    setSelectedIds([])
    setToast({
      tone: res.skipped.length > 0 ? 'warning' : 'success',
      message:
        res.skipped.length > 0
          ? `Deleted ${res.deleted} user(s). Skipped ${res.skipped.length}: ${res.skipped[0]}`
          : `Deleted ${res.deleted} selected user(s).`,
    })
  }

  const handleBulkExport = () => {
    const selectedUsers = users.filter((u) => selectedIds.includes(u.id))
    const listToExport = selectedUsers.length > 0 ? selectedUsers : filteredUsers
    exportUsersToCsv(listToExport, 'stockflow-users.csv')
    setToast({
      tone: 'info',
      message: `Exported ${listToExport.length} user record(s) to CSV.`,
    })
  }

  const clearFilters = () => {
    setSearchQuery('')
    setRoleFilter('All')
    setDepartmentFilter('All')
    setStatusFilter('All')
    setDateRange('all')
    setCustomStart('')
    setCustomEnd('')
    setRecentOnly(false)
    setCurrentPage(1)
  }

  const hasFilters =
    Boolean(searchQuery) ||
    roleFilter !== 'All' ||
    departmentFilter !== 'All' ||
    statusFilter !== 'All' ||
    dateRange !== 'all' ||
    recentOnly

  return (
    <div className="space-y-4">
      <PageHeader
        title="User Management"
        description="Manage team accounts, departments, and status."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGate anyOf={[PERMISSIONS.USERS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button variant="outline" size="sm" onClick={handleBulkExport}>
                <Download className="h-3.5 w-3.5" />
                Export CSV
              </Button>
            </PermissionGate>
            <PermissionGate anyOf={[PERMISSIONS.USERS_CREATE, PERMISSIONS.USERS_MANAGE]}>
              <Button size="sm" onClick={() => navigate(`${basePath}/users/new`)}>
                <UserPlus className="h-3.5 w-3.5" />
                Add New User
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

      {/* User Management Dashboard KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card
          className="animate-sf-card cursor-pointer transition-all hover:border-slate-300"
          onClick={clearFilters}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Total Users
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{stats.totalUsers}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Users className="h-5 w-5" />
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
                Active Users
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.activeUsers}</p>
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
                Inactive Users
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-800">{stats.inactiveUsers}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-500">
              <PauseCircle className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer transition-all hover:border-amber-300 ${
            statusFilter === 'Pending Approval' ? 'border-amber-500 ring-1 ring-amber-500' : ''
          }`}
          onClick={() => {
            setStatusFilter((prev) =>
              prev === 'Pending Approval' ? 'All' : 'Pending Approval',
            )
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-600">
                Pending Users
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{stats.pendingUsers}</p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`animate-sf-card cursor-pointer transition-all hover:border-teal-300 ${
            recentOnly ? 'border-teal-500 ring-1 ring-teal-500' : ''
          }`}
          onClick={() => {
            setRecentOnly((prev) => !prev)
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-teal-600">
                Recently Added
              </p>
              <p className="mt-1 text-2xl font-bold text-teal-700">
                {stats.recentlyAddedUsers}
              </p>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-600">
              <Sparkles className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Action Toolbar */}
      {selectedIds.length > 0 && (
        <div className="animate-sf-card flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200 bg-teal-50/70 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
            <Badge tone="brand">{selectedIds.length} selected</Badge>
            <span>Bulk actions apply to selected users</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGate requiredPermissions={[PERMISSIONS.USERS_MANAGE]}>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => setBulkActionConfirm('Active')}
              >
                <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                Bulk Activate
              </Button>
              <Button
                size="xs"
                variant="secondary"
                onClick={() => setBulkActionConfirm('Inactive')}
              >
                <UserMinus className="h-3.5 w-3.5 text-slate-600" />
                Bulk Deactivate
              </Button>
            </PermissionGate>
            <PermissionGate anyOf={[PERMISSIONS.USERS_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button size="xs" variant="outline" onClick={handleBulkExport}>
                <Download className="h-3.5 w-3.5" />
                Bulk Export
              </Button>
            </PermissionGate>
            <PermissionGate anyOf={[PERMISSIONS.USERS_DELETE, PERMISSIONS.USERS_MANAGE]}>
              <Button
                size="xs"
                variant="danger"
                onClick={() => setBulkDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Bulk Delete
              </Button>
            </PermissionGate>
            <Button size="xs" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      {/* Main Directory Card */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-teal-600" />
                <CardTitle>User Directory</CardTitle>
                <Badge tone="neutral">{filteredUsers.length}</Badge>
              </div>

              <div className="relative">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setColumnsOpen((prev) => !prev)}
                >
                  <Columns3 className="h-3.5 w-3.5" />
                  Columns
                </Button>
                {columnsOpen && (
                  <div className="absolute right-0 z-30 mt-2 w-52 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl">
                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Visible Columns
                    </p>
                    <div className="space-y-1.5">
                      {COLUMN_OPTIONS.map((col) => (
                        <label
                          key={col.key}
                          className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          <input
                            type="checkbox"
                            checked={visibleColumns[col.key] !== false}
                            onChange={(e) =>
                              setVisibleColumns((prev) => ({
                                ...prev,
                                [col.key]: e.target.checked,
                              }))
                            }
                            className="h-3.5 w-3.5 accent-teal-600"
                          />
                          <span>{col.label}</span>
                        </label>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Filters & Search */}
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
                  placeholder="Search name, ID, email, phone..."
                  className="h-9 w-60 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-700 outline-none focus:border-teal-500"
                />
              </div>

              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Roles</option>
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
                <option value="Unassigned">Unassigned</option>
              </select>

              <select
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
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
                {USER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <select
                value={dateRange}
                onChange={(e) => {
                  setDateRange(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 outline-none"
              >
                {DATE_PRESETS.map((d) => (
                  <option key={d.value} value={d.value}>
                    {d.label}
                  </option>
                ))}
              </select>

              {dateRange === 'custom' && (
                <div className="flex items-center gap-1.5">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 px-2.5 text-xs"
                  />
                  <span className="text-xs text-slate-400">to</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-9 rounded-xl border border-slate-200 px-2.5 text-xs"
                  />
                </div>
              )}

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
          {isLoading ? (
            <div className="space-y-3 p-5">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : paginatedUsers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-14 text-center">
              <Users className="h-10 w-10 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No users match your filters
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Try clearing filters or add a new team member to the directory.
              </p>
            </div>
          ) : (
            <UserTable
              users={paginatedUsers}
              visibleColumns={visibleColumns}
              selectedIds={selectedIds}
              basePath={basePath}
              currentUserId={currentUser?.id}
              onToggleSelect={handleToggleSelect}
              onToggleSelectAll={handleToggleSelectAll}
              onOpenStatusModal={(u) => setStatusTarget(u)}
              onRequestDelete={(u) => setDeleteTarget(u)}
            />
          )}
        </CardContent>

        {totalPages > 1 && (
          <div className="border-t border-slate-100 px-5 py-3">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredUsers.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
            />
          </div>
        )}
      </Card>

      {statusTarget && (
        <UserStatusModal
          user={statusTarget}
          onClose={() => setStatusTarget(null)}
          onConfirm={handleConfirmStatusChange}
        />
      )}

      {/* Single User Delete Confirmation */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete User Account"
        description="This permanently removes the user from the frontend directory."
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Are you sure you want to delete{' '}
          <span className="font-semibold text-slate-950">{deleteTarget?.fullName}</span> (
          {deleteTarget?.email})?
        </p>
      </Modal>

      {/* Bulk Status Change Confirmation */}
      <Modal
        open={Boolean(bulkActionConfirm)}
        onClose={() => setBulkActionConfirm(null)}
        title={`Bulk ${bulkActionConfirm === 'Active' ? 'Activate' : 'Deactivate'} Users`}
        description={`Applies "${bulkActionConfirm}" status to ${selectedIds.length} selected account(s).`}
        footer={
          <>
            <Button variant="outline" onClick={() => setBulkActionConfirm(null)}>
              Cancel
            </Button>
            <Button onClick={handleConfirmBulkStatus}>Confirm Bulk Update</Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Protected rules still prevent deactivating your own signed-in session, activating users without a role, or removing the last active Admin.
        </p>
      </Modal>

      {/* Bulk Delete Confirmation */}
      <Modal
        open={bulkDeleteOpen}
        onClose={() => setBulkDeleteOpen(false)}
        title="Bulk Delete Users"
        description={`Confirm permanent removal of ${selectedIds.length} selected user(s).`}
        footer={
          <>
            <Button variant="outline" onClick={() => setBulkDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmBulkDelete}>
              Delete Selected Users
            </Button>
          </>
        }
      >
        <p className="text-xs text-slate-600">
          Your own active session and the last Active Admin account are automatically protected from deletion.
        </p>
      </Modal>
    </div>
  )
}
