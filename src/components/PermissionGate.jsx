import { usePermission } from '@/hooks/usePermission'

export function PermissionGate({
  requires,
  requiredPermissions,
  anyOf,
  mode = 'all',
  fallback = null,
  children,
}) {
  const { matches } = usePermission()

  const resolvedRequirements = requires ?? requiredPermissions ?? anyOf
  const resolvedMode = anyOf ? 'any' : mode

  if (!matches(resolvedRequirements, resolvedMode)) {
    return fallback
  }

  return children
}
