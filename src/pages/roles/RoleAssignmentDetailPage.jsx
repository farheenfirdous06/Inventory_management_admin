import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  KeyRound,
  Shield,
  UserCheck,
  UserCog,
  UserMinus,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  AssignOrChangeRoleModal,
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
  PageHeader,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  assignRoleToUser,
  getRoleAssignmentByUserId,
  listAssignableRoles,
  listRoleAssignments,
  removeRoleAssignment,
} from '@/services/roleAssignmentService'
import { getUserStatusTone } from '@/utils/userValidation'

export function RoleAssignmentDetailPage() {
  const { userId } = useParams()
  const { user: currentUser } = useAuth()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'
  const actorName = currentUser?.fullName || 'Aarav Mehta'

  const [assignment, setAssignment] = useState(() => getRoleAssignmentByUserId(userId))
  const allAssignments = useMemo(() => listRoleAssignments(), [])
  const activeRoles = useMemo(() => listAssignableRoles(), [])

  const [changeOpen, setChangeOpen] = useState(false)
  const [removeOpen, setRemoveOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const refresh = () => {
    setAssignment(getRoleAssignmentByUserId(userId))
  }

  const permissionsByModule = useMemo(() => {
    if (!assignment?.permissions?.length) return []
    const grouped = new Map()
    assignment.permissions.forEach((p) => {
      if (!grouped.has(p.moduleLabel)) grouped.set(p.moduleLabel, [])
      grouped.get(p.moduleLabel).push(p)
    })
    return Array.from(grouped.entries())
  }, [assignment])

  if (!assignment) {
    return (
      <div className="space-y-4">
        <PageHeader title="Assignment Not Found" />
        <AlertBanner tone="error" message={`No user record found for "${userId}".`} />
        <Link to={`${basePath}/role-assignments`}>
          <Button variant="outline" size="sm">
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Role Assignments
          </Button>
        </Link>
      </div>
    )
  }

  const statusTone =
    assignment.assignmentStatus === 'Assigned'
      ? 'success'
      : assignment.assignmentStatus === 'Role Inactive'
        ? 'danger'
        : assignment.assignmentStatus === 'Pending Activation'
          ? 'warning'
          : 'neutral'

  const roleActivities = assignment.activities.filter(
    (act) =>
      act.action?.toLowerCase().includes('role') ||
      act.action?.toLowerCase().includes('account'),
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Role Assignment — ${assignment.fullName}`}
        description={`${assignment.userId} • ${assignment.department} • ${assignment.email}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`${basePath}/role-assignments`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            </Link>
            <PermissionGate anyOf={[PERMISSIONS.ROLES_MANAGE, PERMISSIONS.USERS_MANAGE]}>
              <Button size="sm" onClick={() => setChangeOpen(true)}>
                <UserCog className="h-3.5 w-3.5" />
                {assignment.roleId ? 'Change Role' : 'Assign Role'}
              </Button>
              {assignment.roleId && (
                <Button variant="outline" size="sm" onClick={() => setRemoveOpen(true)}>
                  <UserMinus className="h-3.5 w-3.5 text-rose-600" />
                  Remove Role
                </Button>
              )}
            </PermissionGate>
          </div>
        }
      />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      {assignment.isDeactivatedRole && (
        <AlertBanner
          tone="warning"
          message={`Assigned role "${assignment.roleName}" is currently Inactive in Role Management. Reassign this user to an active role if they require workspace access.`}
        />
      )}

      {/* Overview Cards */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* User Information */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-teal-600" />
              <CardTitle>User Information</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center gap-3">
              <UserAvatar name={assignment.fullName} src={assignment.profileImage} size="md" />
              <div>
                <Link
                  to={`${basePath}/users/${assignment.userId}`}
                  className="text-sm font-semibold text-slate-950 hover:text-teal-700 hover:underline"
                >
                  {assignment.fullName}
                </Link>
                <p className="text-slate-500">
                  {assignment.designation} • {assignment.employeeId}
                </p>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Email</span>
                <span className="font-medium text-slate-800">{assignment.email}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Department</span>
                <span className="font-medium text-slate-800">{assignment.department}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Account Status</span>
                <Badge tone={getUserStatusTone(assignment.statusLabel)} dot>
                  {assignment.statusLabel}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Assigned Role Summary */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-teal-600" />
              <CardTitle>Assigned Role</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              {assignment.assignedRole ? (
                <Link
                  to={`${basePath}/roles/${assignment.roleId}`}
                  className="text-sm font-bold text-slate-950 hover:text-teal-700 hover:underline"
                >
                  {assignment.roleName}
                </Link>
              ) : (
                <span className="text-sm font-bold text-slate-500">Unassigned</span>
              )}
              <span className="font-mono text-[11px] font-semibold text-slate-500">
                {assignment.roleCode}
              </span>
            </div>

            <p className="text-slate-600 leading-relaxed">{assignment.roleDescription}</p>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-2.5">
              <Badge tone={statusTone} dot>
                {assignment.assignmentStatus}
              </Badge>
              {assignment.assignedRole && (
                <Badge tone={assignment.assignedRole.status === 'Active' ? 'success' : 'danger'}>
                  Role: {assignment.assignedRole.status}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Dates & Status */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-600" />
              <CardTitle>Assignment Metadata</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Assignment Date</span>
              <span className="font-semibold text-slate-900">
                {assignment.assignmentDate || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Last Updated</span>
              <span className="font-semibold text-slate-900">
                {assignment.lastUpdated || '—'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Active Permissions</span>
              <span className="font-semibold text-teal-700">{assignment.permissionCount}</span>
            </div>
            <div className="border-t border-slate-100 pt-2">
              <p className="text-slate-500">Remarks</p>
              <p className="mt-0.5 text-slate-800">{assignment.remarks || 'No remarks added.'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Effective Permissions (from Phase 5.3) */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-teal-600" />
              <CardTitle>
                Effective Permissions ({assignment.permissionCount})
              </CardTitle>
            </div>
            <Link to={`${basePath}/permissions/matrix`}>
              <Button size="xs" variant="outline">
                Configure in Permission Matrix
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {permissionsByModule.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              No active permissions are granted to this user.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {permissionsByModule.map(([moduleName, perms]) => (
                <div
                  key={moduleName}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3"
                >
                  <p className="text-xs font-semibold text-slate-900">{moduleName}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {perms.map((p) => (
                      <Badge key={p.code} tone="neutral">
                        {p.action}
                      </Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assignment History */}
      <Card>
        <CardHeader>
          <CardTitle>Assignment Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {roleActivities.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
              No role assignment activity logged yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {roleActivities.slice(0, 6).map((act) => (
                <div key={act.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">{act.action}</p>
                    <p className="text-slate-600">{act.detail}</p>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <p>{act.actor}</p>
                    <p>{act.timestamp ? act.timestamp.slice(0, 16).replace('T', ' ') : ''}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {changeOpen && (
        <AssignOrChangeRoleModal
          open={changeOpen}
          mode={assignment.roleId ? 'change' : 'assign'}
          targetAssignment={assignment}
          users={allAssignments}
          activeRoles={activeRoles}
          onClose={() => setChangeOpen(false)}
          onConfirm={(payload) => {
            const updated = assignRoleToUser(payload, actorName, currentUser?.id)
            refresh()
            setChangeOpen(false)
            setToast({
              tone: 'success',
              message: `Updated role to "${updated.roleName}" (${updated.permissionCount} permissions).`,
            })
          }}
        />
      )}

      {removeOpen && (
        <RemoveAssignmentModal
          open={removeOpen}
          targetAssignment={assignment}
          activeRoles={activeRoles}
          onClose={() => setRemoveOpen(false)}
          onConfirm={(uId, opts) => {
            const updated = removeRoleAssignment(uId, opts, actorName, currentUser?.id)
            refresh()
            setRemoveOpen(false)
            setToast({
              tone: 'success',
              message: `Removed previous assignment and reassigned to "${updated.roleName}".`,
            })
          }}
        />
      )}
    </div>
  )
}
