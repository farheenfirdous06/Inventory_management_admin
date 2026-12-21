import { Link, useLocation } from 'react-router-dom'
import { ShieldAlert } from 'lucide-react'
import { Button, Card, CardContent } from '@/components/ui'
import { useAuth } from '@/hooks/useAuth'
import { getAuthenticatedHomePath } from '@/utils/validation'

export function UnauthorizedPage() {
  const { user } = useAuth()
  const location = useLocation()
  const homePath = getAuthenticatedHomePath(user)
  const roleLabel = user?.assignedRole?.name || 'Pending Assignment'
  const blockedPath = location.state?.from?.pathname
  const isInactive = location.state?.reason === 'inactive-role-or-account'

  return (
    <main className="min-h-screen sf-canvas-bg flex items-center justify-center p-6">
      <div className="animate-sf-page w-full max-w-md">
        <Card className="border-slate-200/90 shadow-[0_20px_50px_-15px_rgba(15,23,42,0.08)]">
          <CardContent className="p-7 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-semibold text-slate-950">Access Denied</h1>
            <p className="mt-2 text-sm text-slate-600">
              {isInactive
                ? `Your account or assigned role (${roleLabel}) is currently inactive.`
                : `Your current role (${roleLabel}) does not have permission to view${blockedPath ? ` ${blockedPath}` : ' this page'}.`}
            </p>
            <div className="mt-6 flex justify-center">
              <Link to={homePath}>
                <Button>Return to Workspace</Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
