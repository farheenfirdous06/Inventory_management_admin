import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck } from 'lucide-react'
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
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'

export function WorkspaceModulePage({
  title,
  description,
  requiredPermission,
  actions = [],
  phaseNote,
}) {
  const { user } = useAuth()
  const { can, assignedRole } = usePermission()
  const [feedback, setFeedback] = useState('')
  const homePath = assignedRole?.homePath || '/workspace'

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {requiredPermission}
          </Badge>
        }
        title={title}
        description={description}
        actions={
          <>
            <Link to={homePath}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Overview
              </Button>
            </Link>

            {actions.map((action) => (
              <PermissionGate key={action.label} requires={action.permission}>
                <Button
                  size="sm"
                  onClick={() =>
                    setFeedback(
                      `Action "${action.label}" verified with permission "${action.permission}".`,
                    )
                  }
                >
                  {action.label}
                </Button>
              </PermissionGate>
            ))}
          </>
        }
      />

      {feedback && (
        <AlertBanner
          tone="success"
          title="Authorized Action"
          message={feedback}
          onDismiss={() => setFeedback('')}
        />
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Module Access &amp; Action Readiness</CardTitle>
            <CardDescription>
              Route guarded by <code className="font-mono text-xs">{requiredPermission}</code> for{' '}
              <span className="font-medium text-slate-800">{user?.fullName}</span>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <div className="space-y-1">
                <p className="font-semibold">Route &amp; Layout Shell Verified</p>
                <p className="leading-relaxed text-emerald-800">
                  {phaseNote ||
                    'This module route is integrated with AppLayout, dynamic breadcrumbs, global search, and RBAC permission guards. Full transactional UI will be implemented in Phase 4+.'}
                </p>
              </div>
            </div>

            {actions.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Module Action Permissions
                </p>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {actions.map((action) => {
                    const allowed = can(action.permission)
                    return (
                      <div
                        key={action.permission}
                        className="flex items-center justify-between gap-3 px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-medium text-slate-900">{action.label}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {action.permission}
                          </p>
                        </div>
                        {allowed ? (
                          <Badge tone="success" dot>
                            Permitted
                          </Badge>
                        ) : (
                          <Badge tone="neutral">
                            <Lock className="h-3 w-3" />
                            Hidden / Locked
                          </Badge>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Active Security Context</CardTitle>
            <CardDescription>Resolved dynamically from session</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-500">Role</span>
              <span className="font-semibold text-slate-900">
                {assignedRole?.name}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-500">Navigation Preset</span>
              <span className="font-mono text-slate-800">
                {assignedRole?.navPreset || 'custom'}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-500">Facility Scope</span>
              <span className="font-medium text-slate-800">{user?.warehouse}</span>
            </div>
            <div className="flex items-start gap-2 rounded-xl border border-slate-200 p-3 text-slate-600">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <p className="leading-relaxed">
                Authorization checks evaluate permission keys directly—never hardcoded role names.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
