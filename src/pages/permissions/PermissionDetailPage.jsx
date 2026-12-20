import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Calendar, KeyRound, Power, Shield } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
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
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  getPermissionById,
  togglePermissionCatalogStatus,
} from '@/services/permissionService'

export function PermissionDetailPage() {
  const { permissionId } = useParams()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.fullName || 'Aarav Mehta'

  const [permission, setPermission] = useState(() => getPermissionById(permissionId))
  const [toast, setToast] = useState(null)

  if (!permission) {
    return (
      <div className="space-y-6">
        <PageHeader title="Permission Not Found" />
        <AlertBanner tone="error" message={`Permission "${permissionId}" could not be found.`} />
        <Link to={`${basePath}/permissions`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Permissions
          </Button>
        </Link>
      </div>
    )
  }

  const handleToggle = () => {
    try {
      const nextStatus = permission.status === 'Active' ? 'Inactive' : 'Active'
      const updated = togglePermissionCatalogStatus(permission.code, nextStatus, actorName)
      setPermission(updated)
      setToast({
        tone: 'success',
        message: `${updated.code} status updated to ${updated.status}.`,
      })
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={permission.name}
        description={`${permission.code} • ${permission.moduleLabel} • ${permission.action}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`${basePath}/permissions`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            </Link>
            <PermissionGate anyOf={[PERMISSIONS.PERMISSIONS_EDIT, PERMISSIONS.PERMISSIONS_MANAGE]}>
              <Button size="sm" variant="secondary" onClick={handleToggle}>
                <Power className="h-3.5 w-3.5" />
                {permission.status === 'Active' ? 'Deactivate' : 'Activate'}
              </Button>
            </PermissionGate>
          </div>
        }
      />

      <PermissionSubNav basePath={basePath} />

      {toast && (
        <AlertBanner tone={toast.tone} message={toast.message} onDismiss={() => setToast(null)} />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Code</p>
            <p className="mt-1 font-mono text-base font-bold text-teal-700">{permission.code}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Module & Action
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {permission.moduleLabel} • {permission.action}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Status</p>
            <div className="mt-2">
              <Badge tone={permission.status === 'Active' ? 'success' : 'neutral'} dot>
                {permission.status}
              </Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 text-xs">
            <p className="font-semibold uppercase tracking-wider text-slate-400">Dates</p>
            <p className="mt-1.5 flex items-center gap-1.5 text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Created: <span className="font-semibold">{permission.createdDate}</span>
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 text-slate-700">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              Updated: <span className="font-semibold">{permission.updatedDate}</span>
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <KeyRound className="h-4 w-4 text-teal-600" />
            <CardTitle>Permission Description</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-5 text-sm text-slate-700">
          {permission.description}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-teal-600" />
              <CardTitle>Assigned Roles ({permission.assignedRolesCount})</CardTitle>
            </div>
            <Link to={`${basePath}/permissions/matrix`}>
              <Button size="xs" variant="outline">
                Configure in Role Matrix
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="p-4">
          {permission.assignedRoles.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">
              This permission is not currently assigned to any role.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {permission.assignedRoles.map((r) => (
                <Link
                  key={r.id}
                  to={`${basePath}/roles/${r.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/50 p-3 hover:border-teal-300 hover:bg-white"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{r.name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {r.roleCode} • {r.roleType}
                    </p>
                  </div>
                  <Badge tone={r.status === 'Active' ? 'success' : 'neutral'}>{r.status}</Badge>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
