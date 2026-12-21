import { Link } from 'react-router-dom'
import { Copy, Edit3, Eye, Lock, Power, Trash2, Users } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  Badge,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { getRoleStatusTone, getRoleTypeTone } from '@/utils/roleValidation'

export function RoleTable({
  roles = [],
  basePath = '/admin',
  onDuplicate,
  onToggleStatus,
  onRequestDelete,
}) {
  return (
    <Table>
      <TableHead>
        <TableHeaderCell className="whitespace-nowrap">Role ID</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap">Role Name</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap">Role Code</TableHeaderCell>
        <TableHeaderCell>Role Description</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap">Role Type</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap text-right">Assigned Users</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap">Created Date</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap">Last Updated</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap">Status</TableHeaderCell>
        <TableHeaderCell className="whitespace-nowrap text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {roles.map((role) => (
          <TableRow key={role.id}>
            <TableCell className="whitespace-nowrap font-mono text-xs font-semibold text-slate-800">
              {role.id}
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <div className="flex items-center gap-1.5">
                <Link
                  to={`${basePath}/roles/${role.id}`}
                  className="text-xs font-semibold text-slate-950 hover:text-teal-700 hover:underline"
                >
                  {role.name}
                </Link>
                {role.isProtectedSystem && (
                  <Lock
                    className="h-3 w-3 text-teal-600"
                    title="Protected Critical System Role"
                  />
                )}
              </div>
            </TableCell>
            <TableCell className="whitespace-nowrap font-mono text-xs text-slate-600">
              {role.roleCode}
            </TableCell>
            <TableCell className="max-w-[260px]">
              <p className="line-clamp-2 text-xs text-slate-600">{role.description}</p>
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <Badge tone={getRoleTypeTone(role.roleType)}>{role.roleType}</Badge>
            </TableCell>
            <TableCell className="whitespace-nowrap text-right">
              <Link
                to={`${basePath}/roles/${role.id}`}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
              >
                <Users className="h-3 w-3 text-slate-500" />
                {role.assignedUsersCount}
              </Link>
            </TableCell>
            <TableCell className="whitespace-nowrap text-xs text-slate-600">
              {role.createdDate}
            </TableCell>
            <TableCell className="whitespace-nowrap text-xs text-slate-500">
              {role.updatedDate}
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <Badge tone={getRoleStatusTone(role.status)} dot>
                {role.status}
              </Badge>
            </TableCell>
            <TableCell>
              <div className="flex items-center justify-end gap-1">
                <Link to={`${basePath}/roles/${role.id}`}>
                  <Button size="xs" variant="ghost" title="View Role Profile">
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                </Link>

                <PermissionGate anyOf={[PERMISSIONS.ROLES_EDIT, PERMISSIONS.ROLES_MANAGE]}>
                  <Link to={`${basePath}/roles/${role.id}/edit`}>
                    <Button size="xs" variant="ghost" title="Edit Role">
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                  </Link>
                </PermissionGate>
                <PermissionGate anyOf={[PERMISSIONS.ROLES_CREATE, PERMISSIONS.ROLES_MANAGE]}>
                  <Button
                    size="xs"
                    variant="ghost"
                    title="Duplicate Role"
                    onClick={() => onDuplicate?.(role)}
                  >
                    <Copy className="h-3.5 w-3.5 text-indigo-600" />
                  </Button>
                </PermissionGate>
                {!role.isProtectedSystem && (
                  <PermissionGate requiredPermissions={[PERMISSIONS.ROLES_MANAGE]}>
                    <Button
                      size="xs"
                      variant="ghost"
                      title={role.status === 'Active' ? 'Deactivate Role' : 'Activate Role'}
                      onClick={() => onToggleStatus?.(role)}
                    >
                      <Power
                        className={`h-3.5 w-3.5 ${
                          role.status === 'Active' ? 'text-amber-600' : 'text-emerald-600'
                        }`}
                      />
                    </Button>
                  </PermissionGate>
                )}
                {!role.isSystem && (
                  <PermissionGate anyOf={[PERMISSIONS.ROLES_DELETE, PERMISSIONS.ROLES_MANAGE]}>
                    <Button
                      size="xs"
                      variant="ghost"
                      title="Delete Role"
                      onClick={() => onRequestDelete?.(role)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                    </Button>
                  </PermissionGate>
                )}
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
