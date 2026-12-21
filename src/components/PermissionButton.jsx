import { Button } from '@/components/Button'
import { usePermission } from '@/hooks/usePermission'

export function PermissionButton({
  requires,
  requiredPermissions,
  anyOf,
  mode = 'all',
  behavior = 'hide',
  disabled = false,
  title,
  onClick,
  children,
  ...props
}) {
  const { matches } = usePermission()
  const resolvedRequirements = requires ?? requiredPermissions ?? anyOf
  const resolvedMode = anyOf ? 'any' : mode
  const allowed = matches(resolvedRequirements, resolvedMode)

  if (!allowed && behavior === 'hide') {
    return null
  }

  return (
    <Button
      {...props}
      disabled={disabled || !allowed}
      title={!allowed ? 'Missing required permission' : title}
      onClick={(event) => {
        if (!allowed) {
          event.preventDefault()
          return
        }
        onClick?.(event)
      }}
    >
      {children}
    </Button>
  )
}
