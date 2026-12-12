import { usePermission } from '@/hooks/usePermission'

export function PermissionGate({
  requires,
  mode = 'all',
  fallback = null,
  children,
}) {
  const { matches } = usePermission()

  if (!matches(requires, mode)) {
    return fallback
  }

  return children
}
