import { readStoredPermissionsCatalog } from '@/data/mockPermissions'

export function isAccessActive(user) {
  if (!user) return false
  if (user.accountStatus && user.accountStatus !== 'active') return false
  if (!user.assignedRole) return false
  if (user.assignedRole.status && user.assignedRole.status !== 'Active') return false
  return true
}

export function getSubjectPermissionKeys(subject) {
  if (!subject) return []
  // Enforce active account & active role status when evaluating a User subject
  if ('accountStatus' in subject && subject.accountStatus && subject.accountStatus !== 'active') {
    return []
  }
  const roleObj = subject.assignedRole || (subject.roleCode ? subject : null)
  if (roleObj && roleObj.status && roleObj.status !== 'Active') {
    return []
  }

  // Accepts either a User ({ assignedRole, directPermissions }) or a Role ({ permissionKeys })
  const rolePermissions =
    subject.assignedRole?.permissionKeys ||
    subject.assignedRole?.permissions ||
    subject.permissionKeys ||
    subject.permissions ||
    []
  const directPermissions = Array.isArray(subject.directPermissions)
    ? subject.directPermissions
    : []
  return Array.from(new Set([...rolePermissions, ...directPermissions]))
}

export function getUserPermissions(user) {
  return getSubjectPermissionKeys(user)
}

export function hasPermission(subject, permissionOrModule, maybeAction = null) {
  if (!subject) return false
  if (!permissionOrModule) return true

  const granted = getSubjectPermissionKeys(subject)
  if (granted.length === 0) return false

  const catalog = readStoredPermissionsCatalog()

  if (maybeAction) {
    const modQuery = String(permissionOrModule).trim().toLowerCase()
    const actQuery = String(maybeAction).trim().toLowerCase()
    const matchedEntries = catalog.filter(
      (entry) =>
        entry.status === 'Active' &&
        (entry.moduleKey.toLowerCase() === modQuery ||
          entry.code.toLowerCase() === `${modQuery}_${actQuery}`) &&
        entry.action.toLowerCase() === actQuery,
    )
    if (matchedEntries.length === 0) return false
    return matchedEntries.some(
      (entry) => granted.includes(entry.key) || granted.includes(entry.code),
    )
  }

  const target = String(permissionOrModule).trim()
  const catalogMatch = catalog.find(
    (entry) =>
      entry.key === target || entry.code.toUpperCase() === target.toUpperCase(),
  )
  if (catalogMatch) {
    if (catalogMatch.status !== 'Active') return false
    return granted.includes(catalogMatch.key) || granted.includes(catalogMatch.code)
  }

  return granted.includes(target)
}

export function hasAnyPermission(subject, requiredPermissions = []) {
  if (!requiredPermissions || requiredPermissions.length === 0) return true
  return requiredPermissions.some((key) => hasPermission(subject, key))
}

export function hasAllPermissions(subject, requiredPermissions = []) {
  if (!requiredPermissions || requiredPermissions.length === 0) return true
  return requiredPermissions.every((key) => hasPermission(subject, key))
}

export function checkPermissions(subject, required, mode = 'all') {
  if (!required) return true
  const keys = Array.isArray(required) ? required : [required]
  if (keys.length === 0) return true
  return mode === 'any'
    ? hasAnyPermission(subject, keys)
    : hasAllPermissions(subject, keys)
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
