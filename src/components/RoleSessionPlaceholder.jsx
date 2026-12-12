import { useNavigate } from 'react-router-dom'
import { Boxes, CheckCircle2, KeyRound, LogOut, ShieldCheck, UserCheck, Warehouse } from 'lucide-react'
import { Badge, Button, Card, CardContent, PageHeader } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'

export function RoleSessionPlaceholder() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const assignedRole = user?.assignedRole

  return (
    <main className="min-h-screen sf-canvas-bg flex items-center justify-center p-5 sm:p-8">
      <div className="animate-sf-page w-full max-w-2xl">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-[10px] bg-slate-950 text-white shadow-sm">
            <Boxes className="h-5 w-5 text-teal-400" />
          </div>
          <span className="text-lg font-semibold tracking-tight text-slate-950">
            StockFlow IMS
          </span>
        </div>

        <Card className="border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.08)]">
          <CardContent className="p-7 sm:p-8">
            <PageHeader
              badge={
                <Badge tone="success" dot>
                  Phase 2 Authentication Verified
                </Badge>
              }
              title={`Welcome, ${user?.fullName}`}
              description={`Signed in as ${user?.email}`}
              actions={
                <Button variant="outline" size="sm" onClick={handleLogout}>
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </Button>
              }
            />

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-700" />
                  Dynamic Role
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900">
                  {assignedRole?.name || 'Unassigned'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Warehouse className="h-3.5 w-3.5 text-teal-700" />
                  Assigned Scope
                </div>
                <p className="mt-1.5 text-sm font-semibold text-slate-900 truncate">
                  {user?.warehouse}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5">
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <UserCheck className="h-3.5 w-3.5 text-teal-700" />
                  Operator ID
                </div>
                <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900">
                  {user?.id}
                </p>
              </div>
            </div>

            {assignedRole?.permissions?.length > 0 && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-white p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                  <KeyRound className="h-3.5 w-3.5 text-teal-700" />
                  Assigned Dynamic Permissions
                </div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {assignedRole.permissions.map((perm) => (
                    <Badge key={perm} tone="neutral">
                      {perm}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs leading-relaxed text-emerald-900">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p>
                Authentication and dynamic role resolution are active. Phase 3+ operational dashboards and the Role &amp; Permission Management module will be built after your approval.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
