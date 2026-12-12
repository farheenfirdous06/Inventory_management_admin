import { useNavigate } from 'react-router-dom'
import { Boxes, Clock, LogOut, Mail, Phone, ShieldAlert } from 'lucide-react'
import { Badge, Button, Card, CardContent } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'

export function PendingApprovalPage() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleSignOut = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <main className="min-h-screen sf-canvas-bg flex items-center justify-center p-5 sm:p-8">
      <div className="animate-sf-page w-full max-w-lg">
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
            <div className="flex items-start gap-3.5 border-b border-slate-100 pb-5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
                <Clock className="h-5 w-5" />
              </div>
              <div>
                <Badge tone="warning" dot>
                  Pending Role Assignment
                </Badge>
                <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-950">
                  Awaiting administrator approval
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Your account is verified, but no dynamic role has been assigned yet.
                </p>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Account Holder</span>
                <span className="font-semibold text-slate-900">{user?.fullName}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-1.5 text-slate-500">
                  <Mail className="h-3.5 w-3.5" />
                  Email
                </span>
                <span className="font-medium text-slate-800">{user?.email}</span>
              </div>
              {user?.phone && (
                <div className="flex items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <Phone className="h-3.5 w-3.5" />
                    Phone
                  </span>
                  <span className="font-medium tabular-nums text-slate-800">
                    {user.phone}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Account ID</span>
                <span className="font-mono font-medium text-slate-700">{user?.id}</span>
              </div>
            </div>

            <div className="mt-5 flex items-start gap-2.5 rounded-[10px] border border-slate-200 bg-white p-3.5 text-xs text-slate-600">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <p className="leading-relaxed">
                Public registration prevents self-selected privileges. Once an administrator assigns a dynamic role and permissions in the Role &amp; Permission Management module, signing in will unlock your workspace.
              </p>
            </div>

            <div className="mt-6 flex justify-end">
              <Button variant="outline" onClick={handleSignOut}>
                <LogOut className="h-4 w-4" />
                Sign Out &amp; Return to Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
