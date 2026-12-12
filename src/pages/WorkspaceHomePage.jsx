import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  KeyRound,
  Layers,
  Lock,
  PackagePlus,
  ShieldCheck,
  Warehouse,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { getNavigationForRole } from '@/config/navigation'
import { PERMISSION_MODULES, PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'

export function WorkspaceHomePage({ heading, subtitle }) {
  const { user } = useAuth()
  const { permissions, assignedRole, can } = usePermission()
  const [actionFeedback, setActionFeedback] = useState('')

  const navigationGroups = useMemo(
    () => getNavigationForRole(assignedRole, user),
    [assignedRole, user],
  )

  const accessibleNavItems = useMemo(
    () => navigationGroups.flatMap((group) => group.items),
    [navigationGroups],
  )

  const moduleReadiness = useMemo(() => {
    return PERMISSION_MODULES.map((mod) => {
      const granted = mod.permissions.filter((p) => can(p.key))
      return {
        ...mod,
        grantedCount: granted.length,
        totalCount: mod.permissions.length,
        hasAccess: granted.length > 0,
      }
    })
  }, [can])

  const triggerDemoAction = (label) => {
    setActionFeedback(
      `Action "${label}" authorized by your dynamic permission set (${assignedRole?.name}).`,
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone={assignedRole?.badgeTone || 'brand'} dot>
            {assignedRole?.name || 'Dynamic Role'} • Phase 3 RBAC Active
          </Badge>
        }
        title={heading || `${assignedRole?.name || 'Workspace'} Overview`}
        description={
          subtitle ||
          assignedRole?.description ||
          'Permission-governed workspace powered by the common layout and dynamic RBAC engine.'
        }
        actions={
          <>
            <PermissionGate requires={PERMISSIONS.INVENTORY_CREATE}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerDemoAction('Create SKU')}
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Create SKU
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.ORDERS_APPROVE}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerDemoAction('Approve Purchase Order')}
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                Approve PO
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.ORDERS_RECEIVE}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => triggerDemoAction('Receive Shipment')}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                Receive Stock
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.REPORTS_EXPORT}>
              <Button
                size="sm"
                onClick={() => triggerDemoAction('Export Audit Snapshot')}
              >
                <Download className="h-3.5 w-3.5" />
                Export Snapshot
              </Button>
            </PermissionGate>
          </>
        }
      />

      {actionFeedback && (
        <AlertBanner
          tone="success"
          title="Permission Check Passed"
          message={actionFeedback}
          onDismiss={() => setActionFeedback('')}
        />
      )}

      {/* Summary Cards */}
      <section aria-label="Workspace RBAC summary" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Assigned Dynamic Role</span>
              <ShieldCheck className="h-4 w-4 text-teal-700" />
            </div>
            <p className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
              {assignedRole?.name || 'Unassigned'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {assignedRole?.isSystem ? 'Built-in preset role' : 'Custom dynamic role'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Granted Permissions</span>
              <KeyRound className="h-4 w-4 text-teal-700" />
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-slate-950">
              {permissions.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Module-scoped action keys
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Accessible Views</span>
              <Layers className="h-4 w-4 text-teal-700" />
            </div>
            <p className="mt-2 text-xl font-semibold tabular-nums tracking-tight text-slate-950">
              {accessibleNavItems.length}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Filtered sidebar destinations
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-5">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Facility Scope</span>
              <Warehouse className="h-4 w-4 text-teal-700" />
            </div>
            <p className="mt-2 truncate text-base font-semibold tracking-tight text-slate-950">
              {user?.warehouse || 'Unassigned'}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Active operator: {user?.id}
            </p>
          </CardContent>
        </Card>
      </section>

      {/* Accessible Navigation Quick Links */}
      <Card>
        <CardHeader>
          <CardTitle>Permitted Workspace Modules</CardTitle>
          <CardDescription>
            Sidebar and route visibility are dynamically derived from your assigned permissions—not hardcoded role names.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {accessibleNavItems.map((item) => {
              const Icon = item.icon
              return (
                <Link
                  key={item.id}
                  to={item.to}
                  className="group flex items-start justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 transition-all duration-150 hover:border-slate-300 hover:bg-white hover:shadow-xs"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-slate-200 bg-white text-slate-700 group-hover:border-teal-200 group-hover:text-teal-700 transition-colors">
                      {Icon && <Icon className="h-4 w-4" />}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {item.label}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {item.description}
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="mt-1 h-4 w-4 shrink-0 text-slate-300 transition-transform group-hover:translate-x-0.5 group-hover:text-slate-700" />
                </Link>
              )
            })}
          </div>
        </CardContent>
      </Card>

      {/* Module-wise RBAC Matrix */}
      <Card>
        <CardHeader>
          <CardTitle>Module Permission Matrix</CardTitle>
          <CardDescription>
            Live evaluation of centralized module permissions for {user?.fullName}.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0 sm:p-6 sm:pt-0">
          <Table>
            <TableHead>
              <TableHeaderCell>Module</TableHeaderCell>
              <TableHeaderCell>Coverage</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>Granted Actions</TableHeaderCell>
            </TableHead>
            <TableBody>
              {moduleReadiness.map((mod) => (
                <TableRow key={mod.moduleKey}>
                  <TableCell>
                    <p className="text-xs sm:text-sm font-semibold text-slate-900">
                      {mod.moduleLabel}
                    </p>
                    <p className="text-xs text-slate-500">{mod.description}</p>
                  </TableCell>
                  <TableCell className="text-xs font-mono tabular-nums text-slate-700 whitespace-nowrap">
                    {mod.grantedCount} / {mod.totalCount}
                  </TableCell>
                  <TableCell>
                    {mod.hasAccess ? (
                      <Badge tone="success" dot>
                        Enabled
                      </Badge>
                    ) : (
                      <Badge tone="neutral">
                        <Lock className="h-3 w-3" />
                        Restricted
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1.5">
                      {mod.permissions.map((perm) => {
                        const granted = can(perm.key)
                        return (
                          <span
                            key={perm.key}
                            className={`inline-flex items-center rounded-md px-2 py-0.5 font-mono text-[11px] ${
                              granted
                                ? 'bg-teal-50 text-teal-800 border border-teal-200/80 font-medium'
                                : 'bg-slate-100 text-slate-400 line-through'
                            }`}
                          >
                            {perm.action}
                          </span>
                        )
                      })}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
