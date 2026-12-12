import { KeyRound, Mail, Phone, ShieldCheck, UserCheck, Warehouse } from 'lucide-react'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  PageHeader,
} from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'

export function AccountSummaryPage() {
  const { user } = useAuth()
  const { permissions, assignedRole } = usePermission()

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="success" dot>
            Verified Operator Session
          </Badge>
        }
        title="Account & RBAC Summary"
        description="Your authenticated profile, contact verification status, and active dynamic permissions."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Operator Profile</CardTitle>
            <CardDescription>Session credentials &amp; scope</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <UserCheck className="h-3.5 w-3.5" />
                Full Name
              </span>
              <span className="font-semibold text-slate-900">{user?.fullName}</span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Mail className="h-3.5 w-3.5" />
                Email
              </span>
              <span className="font-medium text-slate-800">{user?.email}</span>
            </div>
            {user?.phone && (
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <Phone className="h-3.5 w-3.5" />
                  Phone
                </span>
                <span className="font-medium tabular-nums text-slate-800">
                  {user.phone}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Warehouse className="h-3.5 w-3.5" />
                Facility
              </span>
              <span className="font-medium text-slate-800">{user?.warehouse}</span>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle>Assigned Role &amp; Permission Keys</CardTitle>
                <CardDescription>{assignedRole?.description}</CardDescription>
              </div>
              <Badge tone="brand">
                <ShieldCheck className="h-3.5 w-3.5" />
                {assignedRole?.name}
              </Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-slate-700">
              <KeyRound className="h-4 w-4 text-teal-700" />
              <span>{permissions.length} Active Permissions</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {permissions.map((perm) => (
                <Badge key={perm} tone="neutral">
                  <span className="font-mono">{perm}</span>
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
