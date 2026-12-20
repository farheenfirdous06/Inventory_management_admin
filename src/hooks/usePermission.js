import { useMemo } from 'react'
import { useAuth } from '@/hooks/useAuth'
import {
  checkPermissions,
  getUserPermissions,
  hasAllPermissions,
  hasAnyPermission,
  hasPermission,
} from '@/utils/rbac'

export function usePermission() {
  const { user } = useAuth()

  return useMemo(() => {
    const permissions = getUserPermissions(user)
    return {
      permissions,
      assignedRole: user?.assignedRole || null,
      can: (permissionOrModule, maybeAction = null) =>
        hasPermission(user, permissionOrModule, maybeAction),
      canModule: (moduleKey, action) => hasPermission(user, moduleKey, action),
      canAny: (keys) => hasAnyPermission(user, keys),
      canAll: (keys) => hasAllPermissions(user, keys),
      matches: (required, mode = 'all') => checkPermissions(user, required, mode),
    }
  }, [user])
}
