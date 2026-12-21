import { Link } from 'react-router-dom'
import { Edit3, Eye, ShieldCheck, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { UserAvatar } from '@/components/users/UserAvatar'
import {
  Badge,
  Button,
  Checkbox,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { getUserStatusTone } from '@/utils/userValidation'

function formatLastLogin(ts) {
  if (!ts) return 'Never'
  return ts.slice(0, 16).replace('T', ' ')
}

export function UserTable({
  users = [],
  visibleColumns = {},
  selectedIds = [],
  basePath = '/admin',
  currentUserId = '',
  onToggleSelect,
  onToggleSelectAll,
  onOpenStatusModal,
  onRequestDelete,
}) {
  const allSelected =
    users.length > 0 && users.every((u) => selectedIds.includes(u.id))

  const show = (colKey) => visibleColumns[colKey] !== false

  return (
    <Table>
      <TableHead>
        <TableHeaderCell className="w-10">
          <Checkbox
            aria-label="Select all users on page"
            checked={allSelected}
            onChange={(e) => onToggleSelectAll?.(e.target.checked)}
          />
        </TableHeaderCell>
        {show('userId') && <TableHeaderCell className="whitespace-nowrap">User ID</TableHeaderCell>}
        <TableHeaderCell className="whitespace-nowrap">User</TableHeaderCell>
        {show('email') && <TableHeaderCell className="whitespace-nowrap">Email</TableHeaderCell>}
        {show('phone') && <TableHeaderCell className="whitespace-nowrap">Phone Number</TableHeaderCell>}
        {show('role') && <TableHeaderCell className="whitespace-nowrap">Assigned Role</TableHeaderCell>}
        {show('department') && <TableHeaderCell className="whitespace-nowrap">Department</TableHeaderCell>}
        {show('status') && <TableHeaderCell className="whitespace-nowrap">Status</TableHeaderCell>}
        {show('registered') && <TableHeaderCell className="whitespace-nowrap">Registration Date</TableHeaderCell>}
        {show('lastLogin') && <TableHeaderCell className="whitespace-nowrap">Last Login</TableHeaderCell>}
        <TableHeaderCell className="whitespace-nowrap text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {users.map((u) => {
          const isChecked = selectedIds.includes(u.id)
          const isSelf = u.id === currentUserId
          return (
            <TableRow key={u.id} className={isChecked ? 'bg-teal-50/30' : ''}>
              <TableCell>
                <Checkbox
                  aria-label={`Select ${u.fullName}`}
                  checked={isChecked}
                  onChange={(e) => onToggleSelect?.(u.id, e.target.checked)}
                />
              </TableCell>
              {show('userId') && (
                <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-slate-900">
                  {u.id}
                </TableCell>
              )}
              <TableCell className="max-w-[190px]">
                <div className="flex items-center gap-2.5">
                  <UserAvatar name={u.fullName} src={u.profileImage} size="sm" />
                  <div className="min-w-0">
                    <Link
                      to={`${basePath}/users/${u.id}`}
                      className="block truncate text-xs font-semibold text-slate-950 hover:text-teal-700 hover:underline"
                    >
                      {u.fullName}
                      {isSelf && (
                        <span className="ml-1.5 text-[10px] font-semibold text-teal-600">
                          (You)
                        </span>
                      )}
                    </Link>
                    <p className="truncate text-[11px] text-slate-500">
                      {u.designation} • {u.employeeId}
                    </p>
                  </div>
                </div>
              </TableCell>
              {show('email') && (
                <TableCell className="max-w-[170px] truncate text-xs text-slate-700" title={u.email}>
                  {u.email}
                </TableCell>
              )}
              {show('phone') && (
                <TableCell className="whitespace-nowrap text-xs text-slate-600">
                  {u.phone}
                </TableCell>
              )}
              {show('role') && (
                <TableCell>
                  {u.assignedRole ? (
                    <Badge tone={u.assignedRole.badgeTone || 'info'}>
                      {u.assignedRole.name}
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Unassigned</Badge>
                  )}
                </TableCell>
              )}
              {show('department') && (
                <TableCell className="max-w-[140px] truncate text-xs text-slate-700" title={u.department}>
                  {u.department}
                </TableCell>
              )}
              {show('status') && (
                <TableCell>
                  <Badge tone={getUserStatusTone(u.statusLabel)} dot>
                    {u.statusLabel}
                  </Badge>
                </TableCell>
              )}
              {show('registered') && (
                <TableCell className="whitespace-nowrap text-xs text-slate-600">
                  {u.registrationDate}
                </TableCell>
              )}
              {show('lastLogin') && (
                <TableCell className="whitespace-nowrap text-[11px] text-slate-500">
                  {formatLastLogin(u.lastLoginAt)}
                </TableCell>
              )}
              <TableCell>
                <div className="flex items-center justify-end gap-1">
                  <Link to={`${basePath}/users/${u.id}`}>
                    <Button size="xs" variant="ghost" title="View User Profile">
                      <Eye className="h-3.5 w-3.5" />
                    </Button>
                  </Link>

                  <PermissionGate anyOf={[PERMISSIONS.USERS_EDIT, PERMISSIONS.USERS_MANAGE]}>
                    <Link to={`${basePath}/users/${u.id}/edit`}>
                      <Button size="xs" variant="ghost" title="Edit User">
                        <Edit3 className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </PermissionGate>
                  <PermissionGate requiredPermissions={[PERMISSIONS.USERS_MANAGE]}>
                    <Button
                      size="xs"
                      variant="ghost"
                      title="Change Account Status"
                      onClick={() => onOpenStatusModal?.(u)}
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                    </Button>
                  </PermissionGate>
                  {!isSelf && (
                    <PermissionGate anyOf={[PERMISSIONS.USERS_DELETE, PERMISSIONS.USERS_MANAGE]}>
                      <Button
                        size="xs"
                        variant="ghost"
                        title="Delete User"
                        onClick={() => onRequestDelete?.(u)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                      </Button>
                    </PermissionGate>
                  )}
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
