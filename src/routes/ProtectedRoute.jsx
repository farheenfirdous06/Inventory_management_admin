import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { PENDING_ACCOUNT_STATUS } from '@/data/mockRoles'
import { useAuth } from '@/hooks/useAuth'
import { checkPermissions } from '@/utils/rbac'

export function ProtectedRoute({
  requireAssignedRole = false,
  requiredPermissions = [],
  permissionMode = 'all',
}) {
  const { isAuthenticated, user } = useAuth()
  const location = useLocation()

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  const isPending =
    user.accountStatus === PENDING_ACCOUNT_STATUS || !user.assignedRole

  if (requireAssignedRole && isPending) {
    return <Navigate to="/pending-approval" replace />
  }

  if (
    requireAssignedRole &&
    (user.accountStatus === 'inactive' ||
      user.accountStatus === 'suspended' ||
      user.assignedRole?.status !== 'Active')
  ) {
    return (
      <Navigate
        to="/unauthorized"
        state={{ from: location, reason: 'inactive-role-or-account' }}
        replace
      />
    )
  }

  if (requiredPermissions.length > 0) {
    if (!checkPermissions(user, requiredPermissions, permissionMode)) {
      return (
        <Navigate
          to="/unauthorized"
          state={{ from: location, requiredPermissions }}
          replace
        />
      )
    }
  }

  return <Outlet />
}
