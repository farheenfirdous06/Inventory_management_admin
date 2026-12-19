import { PERMISSIONS } from '@/config/permissions'
import {
  CRITICAL_SYSTEM_ROLE_IDS,
  findDynamicRoleById,
  getDynamicRoles,
  writeDynamicRoles,
} from '@/data/mockRoles'
import { readStoredUsers, writeStoredUsers } from '@/services/authService'
import { listUsers } from '@/services/userService'
import { suggestRoleCode, validateRoleForm } from '@/utils/roleValidation'

function enrichRole(role, users) {
  const assignedUsers = users.filter((u) => u.roleId === role.id)
  return {
    ...role,
    isProtectedSystem: CRITICAL_SYSTEM_ROLE_IDS.includes(role.id),
    assignedUsersCount: assignedUsers.length,
    assignedUsers,
    createdDate: (role.createdAt || '').slice(0, 10),
    updatedDate: (role.updatedAt || '').slice(0, 10),
  }
}

export function listRoles() {
  const roles = getDynamicRoles()
  const users = listUsers()
  return roles.map((role) => enrichRole(role, users))
}

export function getRoleById(roleId) {
  return listRoles().find((r) => r.id === roleId) || null
}

export function getRoleDashboardStats() {
  const roles = listRoles()
  return {
    totalRoles: roles.length,
    activeRoles: roles.filter((r) => r.status === 'Active').length,
    inactiveRoles: roles.filter((r) => r.status === 'Inactive').length,
    systemRoles: roles.filter((r) => r.roleType === 'System').length,
    customRoles: roles.filter((r) => r.roleType === 'Custom').length,
    totalAssignedUsers: roles.reduce((sum, r) => sum + r.assignedUsersCount, 0),
  }
}

export function createRole(payload) {
  const existing = getDynamicRoles()
  const errors = validateRoleForm(payload, { existingRoles: existing })
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const trimmedName = payload.name.trim()
  const normalizedCode = payload.roleCode.trim().toUpperCase()
  const slug = trimmedName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
  let newId = `role_${slug || 'custom'}`
  if (existing.some((r) => r.id === newId)) {
    newId = `${newId}_${Date.now()}`
  }

  const isSystem = payload.roleType === 'System'
  const now = new Date().toISOString()

  const newRole = {
    id: newId,
    roleCode: normalizedCode,
    name: trimmedName,
    description: payload.description.trim(),
    roleType: isSystem ? 'System' : 'Custom',
    status: payload.status || 'Active',
    navPreset: 'custom',
    homePath: '/workspace',
    badgeTone: isSystem ? 'brand' : 'info',
    isSystem,
    notes: (payload.notes || '').trim(),
    createdAt: now,
    updatedAt: now,
    permissionKeys: [PERMISSIONS.DASHBOARD_VIEW],
  }

  writeDynamicRoles([newRole, ...existing])
  return getRoleById(newId)
}

export function updateRole(roleId, payload) {
  const existing = getDynamicRoles()
  const idx = existing.findIndex((r) => r.id === roleId)
  if (idx === -1) throw new Error('Role not found.')

  const target = existing[idx]
  if (CRITICAL_SYSTEM_ROLE_IDS.includes(roleId) && payload.name.trim() !== target.name) {
    throw new Error('Critical system Admin role name cannot be modified.')
  }

  const errors = validateRoleForm(payload, {
    existingRoles: existing,
    editingRoleId: roleId,
  })
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const nextType = target.isSystem ? target.roleType : payload.roleType || target.roleType
  const now = new Date().toISOString()

  const updated = {
    ...target,
    name: payload.name.trim(),
    roleCode: target.isSystem ? target.roleCode : payload.roleCode.trim().toUpperCase(),
    description: payload.description.trim(),
    roleType: nextType,
    isSystem: nextType === 'System',
    status: payload.status || target.status,
    notes: (payload.notes ?? target.notes ?? '').trim(),
    updatedAt: now,
  }

  const next = [...existing]
  next[idx] = updated
  writeDynamicRoles(next)
  return getRoleById(roleId)
}

export function toggleRoleStatus(roleId, nextStatus) {
  const existing = getDynamicRoles()
  const idx = existing.findIndex((r) => r.id === roleId)
  if (idx === -1) throw new Error('Role not found.')
  const target = existing[idx]

  if (CRITICAL_SYSTEM_ROLE_IDS.includes(roleId) && nextStatus !== 'Active') {
    throw new Error('Critical system Admin role cannot be deactivated.')
  }

  const now = new Date().toISOString()
  const next = [...existing]
  next[idx] = {
    ...target,
    status: nextStatus,
    updatedAt: now,
  }
  writeDynamicRoles(next)
  return getRoleById(roleId)
}

export function duplicateRole(sourceRoleId, overrides = {}) {
  const existing = getDynamicRoles()
  const source = existing.find((r) => r.id === sourceRoleId)
  if (!source) throw new Error('Source role not found.')

  let candidateName = overrides.name?.trim() || `${source.name} (Copy)`
  let copyIdx = 2
  while (existing.some((r) => r.name.toLowerCase() === candidateName.toLowerCase())) {
    candidateName = `${source.name} (Copy ${copyIdx})`
    copyIdx += 1
  }

  const candidateCode =
    overrides.roleCode?.trim().toUpperCase() ||
    suggestRoleCode(candidateName, 'Custom', existing)

  const errors = validateRoleForm(
    {
      name: candidateName,
      roleCode: candidateCode,
      description: source.description,
      roleType: 'Custom',
      status: 'Active',
    },
    { existingRoles: existing },
  )
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const now = new Date().toISOString()
  const newId = `role_copy_${Date.now()}`

  const cloned = {
    ...source,
    id: newId,
    name: candidateName,
    roleCode: candidateCode,
    roleType: 'Custom',
    isSystem: false,
    navPreset: 'custom',
    homePath: '/workspace',
    badgeTone: 'info',
    status: 'Active',
    notes: source.notes ? `Duplicated from ${source.name}. ${source.notes}` : `Duplicated from ${source.name}.`,
    createdAt: now,
    updatedAt: now,
    permissionKeys: Array.isArray(source.permissionKeys) && source.permissionKeys.length > 0
      ? [...source.permissionKeys]
      : [PERMISSIONS.DASHBOARD_VIEW],
  }

  writeDynamicRoles([cloned, ...existing])
  return getRoleById(newId)
}

export function deleteRole(roleId) {
  const existing = getDynamicRoles()
  const target = existing.find((r) => r.id === roleId)
  if (!target) throw new Error('Role not found.')

  if (target.isSystem || CRITICAL_SYSTEM_ROLE_IDS.includes(roleId)) {
    throw new Error(`System role "${target.name}" is protected and cannot be deleted.`)
  }

  const assignedUsers = listUsers().filter((u) => u.roleId === roleId)
  if (assignedUsers.length > 0) {
    throw new Error(
      `Cannot delete "${target.name}" because ${assignedUsers.length} user(s) are assigned to it. Reassign those users first.`,
    )
  }

  writeDynamicRoles(existing.filter((r) => r.id !== roleId))
  return { deletedId: roleId, deletedName: target.name }
}

export function assignUserToRole(userId, roleId, actorName = 'Aarav Mehta') {
  const role = findDynamicRoleById(roleId)
  if (!role) throw new Error('Target role not found.')
  if (role.status !== 'Active') {
    throw new Error(`Cannot assign user to inactive role "${role.name}".`)
  }

  const users = readStoredUsers()
  const idx = users.findIndex((u) => u.id === userId)
  if (idx === -1) throw new Error('User not found.')

  const target = users[idx]
  if (
    CRITICAL_SYSTEM_ROLE_IDS.includes(target.roleId) &&
    target.roleId !== roleId
  ) {
    const otherAdmins = users.filter(
      (u) => u.id !== userId && u.roleId === 'role_admin',
    )
    if (otherAdmins.length === 0) {
      throw new Error('Cannot reassign the last Admin user away from Admin role.')
    }
  }

  const now = new Date().toISOString()
  const next = [...users]
  next[idx] = {
    ...target,
    roleId,
    activities: [
      {
        id: `UACT-${Date.now()}`,
        action: 'Role Assigned',
        detail: `Assigned role "${role.name}" (${role.roleCode}) from Role Management.`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }
  writeStoredUsers(next)
  return getRoleById(roleId)
}

export function exportRolesToCsv(roles = [], filename = 'stockflow-roles.csv') {
  const headers = [
    'Role ID',
    'Role Name',
    'Role Code',
    'Description',
    'Role Type',
    'Assigned Users',
    'Created Date',
    'Last Updated',
    'Status',
  ]
  const esc = (v) => {
    const s = String(v ?? '')
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  const rows = roles.map((r) => [
    r.id,
    r.name,
    r.roleCode,
    r.description,
    r.roleType,
    r.assignedUsersCount,
    r.createdDate,
    r.updatedDate,
    r.status,
  ])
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
