import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Copy,
  Edit3,
  Lock,
  Power,
  Shield,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  DeleteRoleModal,
  DuplicateRoleModal,
  RoleStatusModal,
} from '@/components/roles/RoleModals'
import { UserAvatar } from '@/components/users/UserAvatar'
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
  Select,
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
  assignUserToRole,
  deleteRole,
  duplicateRole,
  getRoleById,
  listRoles,
  toggleRoleStatus,
} from '@/services/roleService'
import { listUsers } from '@/services/userService'
import { getRoleStatusTone, getRoleTypeTone } from '@/utils/roleValidation'
import { getUserStatusTone } from '@/utils/userValidation'

export function RoleDetailPage() {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user: currentUser } = useAuth()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'
  const actorName = currentUser?.name || currentUser?.fullName || 'Aarav Mehta'

  const [role, setRole] = useState(() => getRoleById(roleId))
  const [allUsers, setAllUsers] = useState(() => listUsers())
  const allRoles = useMemo(() => listRoles(), [])

  const [dupOpen, setDupOpen] = useState(false)
  const [statusOpen, setStatusOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [assignModalOpen, setAssignModalOpen] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState('')
  const [assignError, setAssignError] = useState('')
  const [toast, setToast] = useState(() => location.state?.toast || null)

  const refresh = () => {
    setRole(getRoleById(roleId))
    setAllUsers(listUsers())
  }

  if (!role) {
    return (
      <div className="space-y-6">
        <PageHeader title="Role Not Found" />
        <AlertBanner tone="error" message={`Role "${roleId}" could not be found.`} />
        <Link to={`${basePath}/roles`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Roles
          </Button>
        </Link>
      </div>
    )
  }

  const assignableUsers = allUsers.filter((u) => u.roleId !== role.id)

  const handleDuplicateConfirm = (sourceId, overrides) => {
    const cloned = duplicateRole(sourceId, overrides)
    setDupOpen(false)
    navigate(`${basePath}/roles/${cloned.id}`, {
      state: {
        toast: {
          tone: 'success',
          message: `Duplicated into "${cloned.name}" (${cloned.roleCode}).`,
        },
      },
    })
  }

  const handleToggleStatus = (id, nextStatus) => {
    try {
      const updated = toggleRoleStatus(id, nextStatus)
      refresh()
      setStatusOpen(false)
      setToast({
        tone: 'success',
        message: `Role "${updated.name}" is now ${updated.status}.`,
      })
    } catch (err) {
      setStatusOpen(false)
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleDelete = (id) => {
    try {
      const res = deleteRole(id)
      navigate(`${basePath}/roles`, {
        state: {
          toast: {
            tone: 'success',
            message: `Deleted custom role "${res.deletedName}".`,
          },
        },
      })
    } catch (err) {
      setDeleteOpen(false)
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleAssignUser = () => {
    if (!selectedUserId) {
      setAssignError('Select a user to assign.')
      return
    }
    try {
      assignUserToRole(selectedUserId, role.id, actorName)
      refresh()
      setAssignModalOpen(false)
      setSelectedUserId('')
      setAssignError('')
      setToast({
        tone: 'success',
        message: `User assigned to "${role.name}". Role Assignment Overview updated.`,
      })
    } catch (err) {
      setAssignError(err.message || 'Unable to assign user.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={role.name}
        description={`${role.id} • ${role.roleCode} • ${role.roleType} Role`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`${basePath}/roles`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Roles
              </Button>
            </Link>

            <PermissionGate requiredPermissions={[PERMISSIONS.ROLES_MANAGE]}>
              <Button variant="outline" size="sm" onClick={() => setDupOpen(true)}>
                <Copy className="h-3.5 w-3.5 text-indigo-600" />
                Duplicate
              </Button>
              {!role.isProtectedSystem && (
                <Button variant="secondary" size="sm" onClick={() => setStatusOpen(true)}>
                  <Power className="h-3.5 w-3.5 text-amber-600" />
                  {role.status === 'Active' ? 'Deactivate' : 'Activate'}
                </Button>
              )}
              <Link to={`${basePath}/roles/${role.id}/edit`}>
                <Button size="sm">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Role
                </Button>
              </Link>
              {!role.isSystem && (
                <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </Button>
              )}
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

      {/* Role Profile Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Status & Type
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone={getRoleStatusTone(role.status)} dot>
                {role.status}
              </Badge>
              <Badge tone={getRoleTypeTone(role.roleType)}>{role.roleType}</Badge>
              {role.isProtectedSystem && (
                <Badge tone="brand">
                  <Lock className="mr-1 h-3 w-3" />
                  Protected
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Role Code
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-slate-950">{role.roleCode}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Assigned Users
            </p>
            <p className="mt-1 text-2xl font-bold text-teal-700">{role.assignedUsersCount}</p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-slate-400">Dates</p>
            <div className="mt-1.5 space-y-0.5 text-slate-700">
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Created: <span className="font-semibold">{role.createdDate}</span>
              </p>
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                Updated: <span className="font-semibold">{role.updatedDate}</span>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Role Description & Notes */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Shield className="h-4 w-4 text-teal-600" />
            <CardTitle>Role Information</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 p-5 text-xs">
          <div>
            <p className="font-semibold text-slate-500">Description</p>
            <p className="mt-1 text-sm text-slate-900">{role.description}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-500">Governance Notes</p>
            <p className="mt-1 text-slate-700">{role.notes || 'No notes provided.'}</p>
          </div>
        </CardContent>
      </Card>

      {/* Assigned Users List */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-teal-600" />
              <CardTitle>Assigned Users ({role.assignedUsersCount})</CardTitle>
            </div>

            <PermissionGate requiredPermissions={[PERMISSIONS.ROLES_MANAGE]}>
              {role.status === 'Active' && assignableUsers.length > 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedUserId(assignableUsers[0]?.id || '')
                    setAssignError('')
                    setAssignModalOpen(true)
                  }}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Assign User to Role
                </Button>
              )}
            </PermissionGate>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {role.assignedUsers.length === 0 ? (
            <div className="py-12 text-center">
              <Users className="mx-auto h-9 w-9 text-slate-300" />
              <p className="mt-2 text-sm font-semibold text-slate-700">
                No users assigned to this role
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Assign users here or from the User Management directory.
              </p>
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>User</TableHeaderCell>
                <TableHeaderCell>Email</TableHeaderCell>
                <TableHeaderCell>Department</TableHeaderCell>
                <TableHeaderCell>Designation</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {role.assignedUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell>
                      <div className="flex items-center gap-2.5">
                        <UserAvatar name={u.fullName} src={u.profileImage} size="sm" />
                        <div>
                          <Link
                            to={`${basePath}/users/${u.id}`}
                            className="text-xs font-semibold text-teal-700 hover:underline"
                          >
                            {u.fullName}
                          </Link>
                          <p className="font-mono text-[11px] text-slate-500">
                            {u.id} • {u.employeeId}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{u.email}</TableCell>
                    <TableCell className="text-xs text-slate-700">{u.department}</TableCell>
                    <TableCell className="text-xs text-slate-600">{u.designation}</TableCell>
                    <TableCell>
                      <Badge tone={getUserStatusTone(u.statusLabel)} dot>
                        {u.statusLabel}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {dupOpen && (
        <DuplicateRoleModal
          role={role}
          existingRoles={allRoles}
          onClose={() => setDupOpen(false)}
          onConfirm={handleDuplicateConfirm}
        />
      )}

      {statusOpen && (
        <RoleStatusModal
          role={role}
          onClose={() => setStatusOpen(false)}
          onConfirm={handleToggleStatus}
        />
      )}

      {deleteOpen && (
        <DeleteRoleModal
          role={role}
          onClose={() => setDeleteOpen(false)}
          onConfirm={handleDelete}
        />
      )}

      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title={`Assign User to ${role.name}`}
        description="Select a user to assign this role."
        footer={
          <>
            <Button variant="outline" onClick={() => setAssignModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleAssignUser}>Confirm Assignment</Button>
          </>
        }
      >
        <div className="space-y-3">
          {assignError && <AlertBanner tone="error" message={assignError} />}
          <Select
            id="assign-user-select"
            label="Select User"
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            {assignableUsers.map((u) => (
              <option key={u.id} value={u.id}>
                {u.fullName} ({u.email}) — Current: {u.assignedRole?.name || 'Unassigned'}
              </option>
            ))}
          </Select>
        </div>
      </Modal>
    </div>
  )
}
