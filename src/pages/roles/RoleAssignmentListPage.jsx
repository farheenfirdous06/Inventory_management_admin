import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  Search,
  UserCheck,
  UserCog,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  AssignOrChangeRoleModal,
  BulkAssignRoleModal,
  RemoveAssignmentModal,
} from '@/components/roles/RoleAssignmentModals'
import { UserAvatar } from '@/components/users/UserAvatar'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  PageHeader,
  Pagination,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  assignRoleToUser,
  bulkAssignRoleToUsers,
  getRoleAssignmentStats,
  listAssignableRoles,
  listAssignmentDepartments,
  listAssignmentFilterRoles,
  listRoleAssignments,
  removeRoleAssignment,
} from '@/services/roleAssignmentService'
import { getUserStatusTone } from '@/utils/userValidation'

const SORT_OPTIONS = [
  { value: 'date-desc', label: 'Assignment Date: Newest' },
  { value: 'name-asc', label: 'User Name: A → Z' },
  { value: 'role-asc', label: 'Role: A → Z' },
  { value: 'dept-asc', label: 'Department: A → Z' },
]

export function RoleAssignmentListPage() {
  const { user: currentUser } = useAuth()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'
  const actorName = currentUser?.fullName || 'Aarav Mehta'

  const [assignments, setAssignments] = useState(() => listRoleAssignments())
  const [stats, setStats] = useState(() => getRoleAssignmentStats())
  const activeRoles = useMemo(() => listAssignableRoles(), [])
  const allRoles = useMemo(() => listAssignmentFilterRoles(), [])
  const departments = useMemo(() => listAssignmentDepartments(), [])

  const [searchQuery, setSearchQuery] = useState('')
  const [roleFilter, setRoleFilter] = useState('All')
  const [departmentFilter, setDepartmentFilter] = useState('All')
  const [sortBy, setSortBy] = useState('date-desc')
  const [currentPage, setCurrentPage] = useState(1)
  const pageSize = 8

  const [selectedIds, setSelectedIds] = useState([])
  const [modalState, setModalState] = useState({ open: false, mode: 'assign', target: null })
  const [bulkOpen, setBulkOpen] = useState(false)
  const [removeTarget, setRemoveTarget] = useState(null)
  const [toast, setToast] = useState(null)

  const refreshData = () => {
    setAssignments(listRoleAssignments())
    setStats(getRoleAssignmentStats())
  }

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const matched = assignments.filter((a) => {
      const matchSearch =
        !q ||
        a.userId.toLowerCase().includes(q) ||
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.roleName.toLowerCase().includes(q)
      const matchRole =
        roleFilter === 'All'
          ? true
          : roleFilter === 'UNASSIGNED'
            ? !a.roleId
            : roleFilter === 'INACTIVE_ROLE'
              ? a.isDeactivatedRole
              : a.roleId === roleFilter
      const matchDept = departmentFilter === 'All' || a.department === departmentFilter
      return matchSearch && matchRole && matchDept
    })

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.fullName.localeCompare(b.fullName)
        case 'role-asc':
          return a.roleName.localeCompare(b.roleName)
        case 'dept-asc':
          return a.department.localeCompare(b.department)
        case 'date-desc':
        default:
          return (b.assignmentDate || '').localeCompare(a.assignmentDate || '')
      }
    })
  }, [assignments, searchQuery, roleFilter, departmentFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginated = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filtered.slice(start, start + pageSize)
  }, [filtered, safePage])

  const selectedAssignments = useMemo(
    () => assignments.filter((a) => selectedIds.includes(a.userId)),
    [assignments, selectedIds],
  )

  const allOnPageSelected =
    paginated.length > 0 && paginated.every((a) => selectedIds.includes(a.userId))

  const toggleSelect = (userId, checked) => {
    setSelectedIds((prev) =>
      checked ? Array.from(new Set([...prev, userId])) : prev.filter((id) => id !== userId),
    )
  }

  const toggleSelectAllOnPage = (checked) => {
    const pageIds = paginated.map((a) => a.userId)
    setSelectedIds((prev) =>
      checked
        ? Array.from(new Set([...prev, ...pageIds]))
        : prev.filter((id) => !pageIds.includes(id)),
    )
  }

  const handleAssignOrChange = (payload) => {
    const updated = assignRoleToUser(payload, actorName, currentUser?.id)
    refreshData()
    setModalState({ open: false, mode: 'assign', target: null })
    setToast({
      tone: 'success',
      message: `Assigned "${updated.roleName}" to ${updated.fullName} (${updated.permissionCount} permissions active).`,
    })
  }

  const handleBulkConfirm = (payload) => {
    const res = bulkAssignRoleToUsers(payload, actorName, currentUser?.id)
    refreshData()
    setBulkOpen(false)
    setSelectedIds([])
    setToast({
      tone: res.skipped.length > 0 ? 'warning' : 'success',
      message:
        res.skipped.length > 0
          ? `Assigned "${res.roleName}" to ${res.updatedCount} user(s). Skipped ${res.skipped.length}: ${res.skipped[0]}`
          : `Assigned "${res.roleName}" to ${res.updatedCount} selected user(s).`,
    })
  }

  const handleRemoveConfirm = (userId, opts) => {
    const updated = removeRoleAssignment(userId, opts, actorName, currentUser?.id)
    refreshData()
    setRemoveTarget(null)
    setToast({
      tone: 'success',
      message: `Removed previous assignment and reassigned ${updated.fullName} to "${updated.roleName}".`,
    })
  }

  const hasFilters = Boolean(searchQuery) || roleFilter !== 'All' || departmentFilter !== 'All'

  const clearFilters = () => {
    setSearchQuery('')
    setRoleFilter('All')
    setDepartmentFilter('All')
    setCurrentPage(1)
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Role Assignments"
        description="Assign, change, and audit organizational roles across workspace users."
        actions={
          <PermissionGate anyOf={[PERMISSIONS.ROLES_MANAGE, PERMISSIONS.USERS_MANAGE]}>
            <Button
              size="sm"
              onClick={() => setModalState({ open: true, mode: 'assign', target: null })}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Assign Role
            </Button>
          </PermissionGate>
        }
      />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      {/* KPI Overview */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="cursor-pointer transition-all hover:border-slate-300" onClick={clearFilters}>
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total Users
              </p>
              <p className="mt-1 text-2xl font-bold text-slate-950">{stats.totalUsers}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
              <Users className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className="cursor-pointer transition-all hover:border-emerald-300"
          onClick={() => {
            setRoleFilter('All')
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                Assigned Roles
              </p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">{stats.assignedUsers}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:border-amber-300 ${
            roleFilter === 'UNASSIGNED' ? 'border-amber-500 ring-1 ring-amber-500' : ''
          }`}
          onClick={() => {
            setRoleFilter((prev) => (prev === 'UNASSIGNED' ? 'All' : 'UNASSIGNED'))
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                Unassigned Users
              </p>
              <p className="mt-1 text-2xl font-bold text-amber-700">{stats.unassignedUsers}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
              <Clock className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>

        <Card
          className={`cursor-pointer transition-all hover:border-rose-300 ${
            roleFilter === 'INACTIVE_ROLE' ? 'border-rose-500 ring-1 ring-rose-500' : ''
          }`}
          onClick={() => {
            setRoleFilter((prev) => (prev === 'INACTIVE_ROLE' ? 'All' : 'INACTIVE_ROLE'))
            setCurrentPage(1)
          }}
        >
          <CardContent className="flex items-center justify-between p-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-600">
                Inactive Role Alerts
              </p>
              <p className="mt-1 text-2xl font-bold text-rose-700">{stats.inactiveRoleWarnings}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
              <AlertTriangle className="h-4.5 w-4.5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 px-4 py-2.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
            <Badge tone="brand">{selectedIds.length} selected</Badge>
            <span>Ready for bulk role assignment</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <PermissionGate anyOf={[PERMISSIONS.ROLES_MANAGE, PERMISSIONS.USERS_MANAGE]}>
              <Button size="xs" onClick={() => setBulkOpen(true)}>
                <Layers className="h-3.5 w-3.5" />
                Bulk Assign / Change Role
              </Button>
            </PermissionGate>
            <Button size="xs" variant="ghost" onClick={() => setSelectedIds([])}>
              Clear Selection
            </Button>
          </div>
        </div>
      )}

      {/* Main Table Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-teal-600" />
              <CardTitle>User Role Assignments</CardTitle>
              <Badge tone="neutral">{filtered.length}</Badge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 w-full sm:w-56">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value)
                    setCurrentPage(1)
                  }}
                  placeholder="Search user, ID, email..."
                  className="h-9 w-full rounded-[10px] border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter by role"
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Roles</option>
                <option value="UNASSIGNED">Unassigned Only</option>
                <option value="INACTIVE_ROLE">Inactive Role Warnings</option>
                {allRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}{r.status !== 'Active' ? ' (Inactive)' : ''}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by department"
                value={departmentFilter}
                onChange={(e) => {
                  setDepartmentFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
              >
                <option value="All">All Departments</option>
                {departments.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort role assignments"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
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
          {paginated.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No role assignments match your filters
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell className="w-10">
                  <Checkbox
                    aria-label="Select all users on page"
                    checked={allOnPageSelected}
                    onChange={(e) => toggleSelectAllOnPage(e.target.checked)}
                  />
                </TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">User ID</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">User Name</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Email</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Department</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Current Role</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Account Status</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap">Assignment Date</TableHeaderCell>
                <TableHeaderCell className="whitespace-nowrap text-right">Actions</TableHeaderCell>
              </TableHead>
              <TableBody>
                {paginated.map((row) => {
                  const isChecked = selectedIds.includes(row.userId)
                  return (
                    <TableRow key={row.userId} className={isChecked ? 'bg-teal-50/30' : ''}>
                      <TableCell>
                        <Checkbox
                          aria-label={`Select ${row.fullName}`}
                          checked={isChecked}
                          onChange={(e) => toggleSelect(row.userId, e.target.checked)}
                        />
                      </TableCell>
                      <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-slate-900">
                        {row.userId}
                      </TableCell>
                      <TableCell className="max-w-[190px]">
                        <div className="flex items-center gap-2.5">
                          <UserAvatar name={row.fullName} src={row.profileImage} size="sm" />
                          <div className="min-w-0">
                            <Link
                              to={`${basePath}/role-assignments/${row.userId}`}
                              className="block truncate text-xs font-semibold text-slate-950 hover:text-teal-700 hover:underline"
                            >
                              {row.fullName}
                            </Link>
                            <p className="truncate text-[11px] text-slate-500">{row.designation}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="max-w-[175px] truncate text-xs text-slate-600" title={row.email}>
                        {row.email}
                      </TableCell>
                      <TableCell className="max-w-[145px] truncate text-xs text-slate-700" title={row.department}>
                        {row.department}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          {row.assignedRole ? (
                            <Badge tone={row.assignedRole.badgeTone || 'info'}>
                              {row.roleName}
                            </Badge>
                          ) : (
                            <Badge tone="neutral">Unassigned</Badge>
                          )}
                          {row.isDeactivatedRole && (
                            <span
                              title="This role has been deactivated in Role Management and cannot be assigned to new users."
                              className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700 border border-rose-200"
                            >
                              <AlertTriangle className="h-3 w-3" />
                              Inactive
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getUserStatusTone(row.statusLabel)} dot>
                          {row.statusLabel}
                        </Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-xs text-slate-600">
                        {row.assignmentDate || '—'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`${basePath}/role-assignments/${row.userId}`}>
                            <Button size="xs" variant="ghost" title="Assignment Details">
                              <Eye className="h-3.5 w-3.5" />
                            </Button>
                          </Link>

                          <PermissionGate anyOf={[PERMISSIONS.ROLES_MANAGE, PERMISSIONS.USERS_MANAGE]}>
                            <Button
                              size="xs"
                              variant="ghost"
                              title={row.roleId ? 'Change Assigned Role' : 'Assign Role'}
                              onClick={() =>
                                setModalState({
                                  open: true,
                                  mode: row.roleId ? 'change' : 'assign',
                                  target: row,
                                })
                              }
                            >
                              <UserCog className="h-3.5 w-3.5 text-teal-600" />
                            </Button>

                            {row.roleId && (
                              <Button
                                size="xs"
                                variant="ghost"
                                title={
                                  row.isProtectedAdmin
                                    ? 'Protected Admin assignment'
                                    : 'Remove Role Assignment'
                                }
                                onClick={() => setRemoveTarget(row)}
                              >
                                <UserMinus
                                  className={`h-3.5 w-3.5 ${
                                    row.isProtectedAdmin ? 'text-slate-300' : 'text-rose-500'
                                  }`}
                                />
                              </Button>
                            )}
                          </PermissionGate>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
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

      {modalState.open && (
        <AssignOrChangeRoleModal
          open={modalState.open}
          mode={modalState.mode}
          targetAssignment={modalState.target}
          users={assignments}
          activeRoles={activeRoles}
          onClose={() => setModalState({ open: false, mode: 'assign', target: null })}
          onConfirm={handleAssignOrChange}
        />
      )}

      {bulkOpen && (
        <BulkAssignRoleModal
          open={bulkOpen}
          selectedAssignments={selectedAssignments}
          activeRoles={activeRoles}
          onClose={() => setBulkOpen(false)}
          onConfirm={handleBulkConfirm}
        />
      )}

      {removeTarget && (
        <RemoveAssignmentModal
          open={Boolean(removeTarget)}
          targetAssignment={removeTarget}
          activeRoles={activeRoles}
          onClose={() => setRemoveTarget(null)}
          onConfirm={handleRemoveConfirm}
        />
      )}
    </div>
  )
}
