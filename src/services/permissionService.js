import { PERMISSIONS, PERMISSION_ACTIONS } from '@/config/permissions'
import {
  readStoredPermissionGroups,
  readStoredPermissionHistory,
  readStoredPermissionTemplates,
  readStoredPermissionsCatalog,
  writeStoredPermissionHistory,
  writeStoredPermissionTemplates,
  writeStoredPermissionsCatalog,
} from '@/data/mockPermissions'
import {
  CRITICAL_SYSTEM_ROLE_IDS,
  getDynamicRoles,
  writeDynamicRoles,
} from '@/data/mockRoles'

let permCounter = 0
function nextPermId(prefix) {
  permCounter += 1
  return `${prefix}-${Date.now()}-${permCounter}`
}

const ADMIN_LOCKED_KEYS = [
  PERMISSIONS.DASHBOARD_VIEW,
  PERMISSIONS.USERS_VIEW,
  PERMISSIONS.USERS_MANAGE,
  PERMISSIONS.ROLES_VIEW,
  PERMISSIONS.ROLES_MANAGE,
  PERMISSIONS.PERMISSIONS_VIEW,
  PERMISSIONS.PERMISSIONS_MANAGE,
]

function appendHistory({
  action,
  roleId = '',
  roleName = 'Global Catalog',
  changedBy = 'Aarav Mehta',
  previousValue = '—',
  newValue = '—',
}) {
  const existing = readStoredPermissionHistory()
  const entry = {
    id: nextPermId('PHST'),
    action,
    roleId,
    roleName,
    changedBy,
    timestamp: new Date().toISOString(),
    previousValue,
    newValue,
  }
  writeStoredPermissionHistory([entry, ...existing])
  return entry
}

export function listPermissionGroups() {
  return readStoredPermissionGroups().sort((a, b) => (a.order || 99) - (b.order || 99))
}

export function listPermissions() {
  const catalog = readStoredPermissionsCatalog()
  const groups = listPermissionGroups()
  const groupMap = new Map(groups.map((g) => [g.key, g]))
  const roles = getDynamicRoles()

  return catalog.map((perm) => {
    const group = groupMap.get(perm.moduleKey)
    const assignedRoles = roles.filter(
      (r) =>
        Array.isArray(r.permissionKeys) &&
        (r.permissionKeys.includes(perm.key) || r.permissionKeys.includes(perm.code)),
    )
    return {
      ...perm,
      moduleLabel: group?.name || perm.moduleKey,
      assignedRolesCount: assignedRoles.length,
      assignedRoles,
    }
  })
}

export function getPermissionById(idOrCode) {
  const list = listPermissions()
  return (
    list.find(
      (p) =>
        p.id === idOrCode ||
        p.code.toUpperCase() === String(idOrCode || '').toUpperCase() ||
        p.key === idOrCode,
    ) || null
  )
}

export function createPermission(payload, actorName = 'Aarav Mehta') {
  const name = String(payload.name || '').trim()
  const moduleKey = String(payload.moduleKey || '').trim().toLowerCase()
  const action = String(payload.action || '').trim()
  if (name.length < 2) throw new Error('Permission name is required.')
  if (!moduleKey) throw new Error('Select a permission group/module.')
  if (!action) throw new Error('Select a permission action.')

  const code = String(payload.code || `${moduleKey}_${action}`)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_]+/g, '_')
  const key = String(payload.key || `${moduleKey}.${action.toLowerCase()}`)
    .trim()
    .toLowerCase()

  const catalog = readStoredPermissionsCatalog()
  if (catalog.some((p) => p.code.toUpperCase() === code || p.key === key)) {
    throw new Error(`Permission code "${code}" already exists.`)
  }

  const today = new Date().toISOString().slice(0, 10)
  const record = {
    id: code,
    key,
    code,
    name,
    moduleKey,
    action,
    description: String(payload.description || `${action} access for ${moduleKey}.`).trim(),
    status: payload.status || 'Active',
    isSystem: false,
    createdDate: today,
    updatedDate: today,
  }

  writeStoredPermissionsCatalog([...catalog, record])
  appendHistory({
    action: 'Permission Created',
    roleName: 'Permission Catalog',
    changedBy: actorName,
    previousValue: '—',
    newValue: `${code} (${name})`,
  })
  return getPermissionById(code)
}

export function togglePermissionCatalogStatus(code, nextStatus, actorName = 'Aarav Mehta') {
  const catalog = readStoredPermissionsCatalog()
  const idx = catalog.findIndex((p) => p.code === code || p.id === code)
  if (idx === -1) throw new Error('Permission not found.')

  const target = catalog[idx]
  if (ADMIN_LOCKED_KEYS.includes(target.key) && nextStatus !== 'Active') {
    throw new Error(`Core governance permission "${target.code}" must remain Active.`)
  }

  const today = new Date().toISOString().slice(0, 10)
  const updated = {
    ...target,
    status: nextStatus,
    updatedDate: today,
  }
  const next = [...catalog]
  next[idx] = updated
  writeStoredPermissionsCatalog(next)

  appendHistory({
    action: 'Permission Status Updated',
    roleName: 'Permission Catalog',
    changedBy: actorName,
    previousValue: `${target.code}: ${target.status}`,
    newValue: `${target.code}: ${nextStatus}`,
  })
  return getPermissionById(updated.code)
}

export function getPermissionDashboardStats() {
  const permissions = listPermissions()
  const groups = listPermissionGroups()
  const assignedPermissions = permissions.filter((p) => p.assignedRolesCount > 0).length
  const unassignedPermissions = permissions.length - assignedPermissions

  const nowMs = Date.now()
  const thirtyDaysAgoMs = nowMs - 30 * 86400000
  const recentlyUpdated = permissions.filter((p) => {
    const t = new Date(p.updatedDate || 0).getTime()
    return Number.isFinite(t) && t >= thirtyDaysAgoMs
  })

  return {
    totalPermissions: permissions.length,
    totalPermissionGroups: groups.length,
    totalModules: new Set(groups.map((g) => g.routeBase)).size,
    assignedPermissions,
    unassignedPermissions,
    recentlyUpdatedCount: recentlyUpdated.length,
    recentPermissions: [...permissions]
      .sort((a, b) => (b.updatedDate || '').localeCompare(a.updatedDate || ''))
      .slice(0, 6),
  }
}

export function getRolePermissionMatrixData(roleId) {
  const groups = listPermissionGroups()
  const catalog = listPermissions().filter((p) => p.status === 'Active')
  const roles = getDynamicRoles()
  const role = roles.find((r) => r.id === roleId) || roles[0] || null
  const grantedSet = new Set(role?.permissionKeys || [])

  const rows = groups.map((group) => {
    const groupPerms = catalog.filter((p) => p.moduleKey === group.key)
    const actionsMap = {}
    PERMISSION_ACTIONS.forEach((action) => {
      const matched = groupPerms.find(
        (p) => p.action.toLowerCase() === action.toLowerCase(),
      )
      if (matched) actionsMap[action] = matched
    })
    const extraPerms = groupPerms.filter(
      (p) => !PERMISSION_ACTIONS.some((a) => a.toLowerCase() === p.action.toLowerCase()),
    )
    const enabledCount = groupPerms.filter(
      (p) => grantedSet.has(p.key) || grantedSet.has(p.code),
    ).length
    return {
      group,
      permissions: groupPerms,
      actionsMap,
      extraPerms,
      totalCount: groupPerms.length,
      enabledCount,
    }
  })

  return { role, rows, grantedKeys: Array.from(grantedSet) }
}

export function updateRolePermissions(
  roleId,
  nextPermissionKeys = [],
  { actorName = 'Aarav Mehta', actionLabel = 'Role Permissions Updated' } = {},
) {
  const roles = getDynamicRoles()
  const idx = roles.findIndex((r) => r.id === roleId)
  if (idx === -1) throw new Error('Role not found.')

  const target = roles[idx]
  const prevKeys = Array.from(new Set(target.permissionKeys || []))
  let nextKeys = Array.from(new Set(nextPermissionKeys))

  if (CRITICAL_SYSTEM_ROLE_IDS.includes(roleId)) {
    nextKeys = Array.from(new Set([...nextKeys, ...ADMIN_LOCKED_KEYS]))
  }

  const catalogMap = new Map(readStoredPermissionsCatalog().map((p) => [p.key, p.code]))
  const prevCount = prevKeys.length
  const nextCount = nextKeys.length

  const added = nextKeys.filter((k) => !prevKeys.includes(k))
  const removed = prevKeys.filter((k) => !nextKeys.includes(k))

  const now = new Date().toISOString()
  const next = [...roles]
  next[idx] = {
    ...target,
    permissionKeys: nextKeys,
    updatedAt: now,
  }
  writeDynamicRoles(next)

  const formatSample = (keys) => {
    if (keys.length === 0) return 'None'
    const codes = keys.slice(0, 4).map((k) => catalogMap.get(k) || k)
    return keys.length > 4 ? `${codes.join(', ')} (+${keys.length - 4} more)` : codes.join(', ')
  }

  appendHistory({
    action: actionLabel,
    roleId: target.id,
    roleName: target.name,
    changedBy: actorName,
    previousValue: `${prevCount} permissions${removed.length > 0 ? ` (Removed: ${formatSample(removed)})` : ''}`,
    newValue: `${nextCount} permissions${added.length > 0 ? ` (Added: ${formatSample(added)})` : ''}`,
  })

  return next[idx]
}

export function bulkAssignPermissionsToRole(roleId, keysToAdd = [], actorName = 'Aarav Mehta') {
  const roles = getDynamicRoles()
  const role = roles.find((r) => r.id === roleId)
  if (!role) throw new Error('Role not found.')
  const merged = Array.from(new Set([...(role.permissionKeys || []), ...keysToAdd]))
  return updateRolePermissions(roleId, merged, {
    actorName,
    actionLabel: 'Permissions Bulk Assigned',
  })
}

export function bulkRemovePermissionsFromRole(roleId, keysToRemove = [], actorName = 'Aarav Mehta') {
  const roles = getDynamicRoles()
  const role = roles.find((r) => r.id === roleId)
  if (!role) throw new Error('Role not found.')
  const removeSet = new Set(keysToRemove)
  const remaining = (role.permissionKeys || []).filter((k) => !removeSet.has(k))
  return updateRolePermissions(roleId, remaining, {
    actorName,
    actionLabel: 'Permissions Bulk Removed',
  })
}

export function copyRolePermissions(
  sourceRoleId,
  targetRoleId,
  { mode = 'replace', actorName = 'Aarav Mehta' } = {},
) {
  if (sourceRoleId === targetRoleId) {
    throw new Error('Source and target roles must be different.')
  }
  const roles = getDynamicRoles()
  const source = roles.find((r) => r.id === sourceRoleId)
  const target = roles.find((r) => r.id === targetRoleId)
  if (!source || !target) throw new Error('Select valid source and target roles.')

  const sourceKeys = source.permissionKeys || []
  const nextKeys =
    mode === 'merge'
      ? Array.from(new Set([...(target.permissionKeys || []), ...sourceKeys]))
      : [...sourceKeys]

  return updateRolePermissions(targetRoleId, nextKeys, {
    actorName,
    actionLabel: `Permissions Copied from ${source.name}`,
  })
}

export function compareRolesPermissions(roleAId, roleBId) {
  const roles = getDynamicRoles()
  const roleA = roles.find((r) => r.id === roleAId)
  const roleB = roles.find((r) => r.id === roleBId)
  if (!roleA || !roleB) return null

  const setA = new Set(roleA.permissionKeys || [])
  const setB = new Set(roleB.permissionKeys || [])
  const permissions = listPermissions()
  const groups = listPermissionGroups()

  const shared = []
  const onlyA = []
  const onlyB = []

  permissions.forEach((p) => {
    const inA = setA.has(p.key) || setA.has(p.code)
    const inB = setB.has(p.key) || setB.has(p.code)
    if (inA && inB) shared.push(p)
    else if (inA) onlyA.push(p)
    else if (inB) onlyB.push(p)
  })

  const byGroup = groups.map((g) => {
    const gPerms = permissions.filter((p) => p.moduleKey === g.key)
    return {
      group: g,
      items: gPerms.map((p) => ({
        ...p,
        inA: setA.has(p.key) || setA.has(p.code),
        inB: setB.has(p.key) || setB.has(p.code),
      })),
    }
  })

  return {
    roleA,
    roleB,
    shared,
    onlyA,
    onlyB,
    byGroup,
  }
}

export function listPermissionTemplates() {
  return readStoredPermissionTemplates()
}

export function savePermissionTemplate(payload, actorName = 'Aarav Mehta') {
  const name = String(payload.name || '').trim()
  if (name.length < 2) throw new Error('Template name is required.')
  const templates = readStoredPermissionTemplates()

  if (payload.id) {
    const idx = templates.findIndex((t) => t.id === payload.id)
    if (idx === -1) throw new Error('Template not found.')
    const target = templates[idx]
    const updated = {
      ...target,
      name: target.isSystem ? target.name : name,
      description: String(payload.description || target.description).trim(),
      permissionKeys: Array.from(new Set(payload.permissionKeys || [])),
      updatedAt: new Date().toISOString(),
    }
    const next = [...templates]
    next[idx] = updated
    writeStoredPermissionTemplates(next)
    appendHistory({
      action: 'Permission Template Updated',
      roleName: `Template: ${updated.name}`,
      changedBy: actorName,
      previousValue: `${(target.permissionKeys || []).length} permissions`,
      newValue: `${updated.permissionKeys.length} permissions`,
    })
    return updated
  }

  if (templates.some((t) => t.name.toLowerCase() === name.toLowerCase())) {
    throw new Error(`Template "${name}" already exists.`)
  }

  const created = {
    id: nextPermId('tpl'),
    name,
    description: String(payload.description || 'Custom reusable permission template.').trim(),
    isSystem: false,
    permissionKeys: Array.from(new Set(payload.permissionKeys || [])),
    updatedAt: new Date().toISOString(),
  }
  writeStoredPermissionTemplates([...templates, created])
  appendHistory({
    action: 'Permission Template Created',
    roleName: `Template: ${created.name}`,
    changedBy: actorName,
    previousValue: '—',
    newValue: `${created.permissionKeys.length} permissions`,
  })
  return created
}

export function applyTemplateToRole(templateId, roleId, actorName = 'Aarav Mehta') {
  const template = listPermissionTemplates().find((t) => t.id === templateId)
  if (!template) throw new Error('Template not found.')
  return updateRolePermissions(roleId, [...(template.permissionKeys || [])], {
    actorName,
    actionLabel: `Template Applied: ${template.name}`,
  })
}

export function listPermissionHistory() {
  return readStoredPermissionHistory().sort(
    (a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''),
  )
}

export function exportPermissionsCsv(headers = [], rows = [], filename = 'permissions-export.csv') {
  const esc = (v) => {
    const s = String(v ?? '')
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
