export function getUserPermissions(user) {
  if (!user) return []
  const rolePermissions = user.assignedRole?.permissionKeys || user.assignedRole?.permissions || []
  const directPermissions = Array.isArray(user.directPermissions) ? user.directPermissions : []
  return Array.from(new Set([...rolePermissions, ...directPermissions]))
}

export function hasPermission(user, permissionKey) {
  if (!permissionKey) return true
  const granted = getUserPermissions(user)
  return granted.includes(permissionKey)
}

export function hasAnyPermission(user, requiredPermissions = []) {
  if (!requiredPermissions || requiredPermissions.length === 0) return true
  const granted = getUserPermissions(user)
  return requiredPermissions.some((key) => granted.includes(key))
}

export function hasAllPermissions(user, requiredPermissions = []) {
  if (!requiredPermissions || requiredPermissions.length === 0) return true
  const granted = getUserPermissions(user)
  return requiredPermissions.every((key) => granted.includes(key))
}

export function checkPermissions(user, required, mode = 'all') {
  if (!required) return true
  const keys = Array.isArray(required) ? required : [required]
  if (keys.length === 0) return true
  return mode === 'any'
    ? hasAnyPermission(user, keys)
    : hasAllPermissions(user, keys)
}

export function filterNavigationByPermissions(navigationGroups = [], user) {
  return navigationGroups
    .map((group) => ({
      ...group,
      items: group.items.filter((item) =>
        checkPermissions(user, item.requiredPermissions, item.permissionMode || 'all'),
      ),
    }))
    .filter((group) => group.items.length > 0)
}
