import {
  ACTIVE_ACCOUNT_STATUS,
  CRITICAL_SYSTEM_ROLE_IDS,
  findDynamicRoleById,
  getDynamicRoles,
} from '@/data/mockRoles'
import { readStoredUsers, writeStoredUsers } from '@/services/authService'
import { listPermissions } from '@/services/permissionService'
import { listDepartments, listUsers } from '@/services/userService'

let raActCounter = 0
function nextAssignmentActivityId() {
  raActCounter += 1
  return `UACT-RA-${Date.now()}-${raActCounter}`
}

function getAssignmentStatus(user, assignedRole) {
  if (!user.roleId || !assignedRole) return 'Unassigned'
  if (assignedRole.status !== 'Active') return 'Role Inactive'
  if (user.statusLabel === 'Pending Approval') return 'Pending Activation'
  return 'Assigned'
}

function buildAssignmentRecord(user, activeCatalogMap) {
  const assignedRole = user.assignedRole || null
  const assignmentStatus = getAssignmentStatus(user, assignedRole)
  const roleKeys = new Set(assignedRole?.permissionKeys || [])
  const activePermissions = assignedRole
    ? Array.from(activeCatalogMap.values()).filter(
        (p) => p.status === 'Active' && (roleKeys.has(p.key) || roleKeys.has(p.code)),
      )
    : []

  return {
    userId: user.id,
    employeeId: user.employeeId,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    profileImage: user.profileImage,
    department: user.department,
    designation: user.designation,
    accountStatus: user.accountStatus,
    statusLabel: user.statusLabel,
    roleId: user.roleId || '',
    assignedRole,
    roleName: assignedRole?.name || 'Unassigned',
    roleCode: assignedRole?.roleCode || '—',
    roleDescription: assignedRole?.description || 'No active role assigned yet.',
    isProtectedAdmin: CRITICAL_SYSTEM_ROLE_IDS.includes(user.roleId),
    isDeactivatedRole: Boolean(assignedRole && assignedRole.status !== 'Active'),
    assignmentDate: user.assignmentDate || '',
    lastUpdated: (user.assignmentUpdatedAt || user.assignmentDate || '').slice(0, 10),
    remarks: user.assignmentRemarks || '',
    assignmentStatus,
    permissions: activePermissions,
    permissionCount: activePermissions.length,
    activities: user.activities || [],
  }
}

export function listRoleAssignments() {
  const users = listUsers()
  const catalog = listPermissions()
  const activeCatalogMap = new Map(catalog.map((p) => [p.key, p]))
  return users.map((u) => buildAssignmentRecord(u, activeCatalogMap))
}

export function getRoleAssignmentByUserId(userId) {
  return listRoleAssignments().find((a) => a.userId === userId) || null
}

export function getRoleAssignmentStats() {
  const assignments = listRoleAssignments()
  const activeRoles = getDynamicRoles().filter((r) => r.status === 'Active')
  return {
    totalUsers: assignments.length,
    assignedUsers: assignments.filter((a) => Boolean(a.assignedRole)).length,
    unassignedUsers: assignments.filter((a) => !a.assignedRole).length,
    inactiveRoleWarnings: assignments.filter((a) => a.isDeactivatedRole).length,
    activeRolesCount: activeRoles.length,
  }
}

export function listAssignableRoles() {
  return getDynamicRoles().filter((r) => r.status === 'Active')
}

export function listAssignmentFilterRoles() {
  return getDynamicRoles()
}

export function listAssignmentDepartments() {
  return listDepartments()
}

function validateAdminProtection(rawUsers, targetUser, nextRoleId, currentUserId) {
  if (currentUserId && targetUser.id === currentUserId && CRITICAL_SYSTEM_ROLE_IDS.includes(targetUser.roleId) && nextRoleId !== targetUser.roleId) {
    throw new Error('You cannot remove or reassign your own active Admin role.')
  }
  if (CRITICAL_SYSTEM_ROLE_IDS.includes(targetUser.roleId) && nextRoleId !== targetUser.roleId) {
    const otherAdmins = rawUsers.filter(
      (u) => u.id !== targetUser.id && CRITICAL_SYSTEM_ROLE_IDS.includes(u.roleId),
    )
    if (otherAdmins.length === 0) {
      throw new Error('Critical system Admin assignment cannot be removed from the last Admin user.')
    }
  }
}

export function assignRoleToUser(
  { userId, roleId, assignmentDate, remarks = '' },
  actorName = 'Aarav Mehta',
  currentUserId = null,
) {
  if (!userId) throw new Error('Select a user to assign.')
  if (!roleId) throw new Error('Select an active role.')
  if (!assignmentDate) throw new Error('Assignment date is required.')

  const role = findDynamicRoleById(roleId)
  if (!role) throw new Error('Selected role does not exist.')
  if (role.status !== 'Active') {
    throw new Error(`Role "${role.name}" is inactive and cannot be assigned.`)
  }

  const rawUsers = readStoredUsers()
  const idx = rawUsers.findIndex((u) => u.id === userId)
  if (idx === -1) throw new Error('Selected user not found.')

  const target = rawUsers[idx]
  if (target.roleId === roleId) {
    throw new Error(`${target.fullName} is already assigned to "${role.name}".`)
  }

  validateAdminProtection(rawUsers, target, roleId, currentUserId)

  const prevRole = target.roleId ? findDynamicRoleById(target.roleId) : null
  const nowIso = new Date().toISOString()
  const trimmedRemarks = String(remarks || '').trim()

  const nextUsers = [...rawUsers]
  nextUsers[idx] = {
    ...target,
    roleId,
    accountStatus:
      target.accountStatus === 'pending_role_assignment'
        ? ACTIVE_ACCOUNT_STATUS
        : target.accountStatus,
    roleAssignedAt: assignmentDate,
    roleAssignmentUpdatedAt: nowIso,
    roleAssignmentRemarks: trimmedRemarks,
    activities: [
      {
        id: nextAssignmentActivityId(),
        action: prevRole ? 'Role Changed' : 'Role Assigned',
        detail: prevRole
          ? `Changed role from "${prevRole.name}" to "${role.name}" (${role.roleCode})${trimmedRemarks ? ` • ${trimmedRemarks}` : ''}.`
          : `Assigned role "${role.name}" (${role.roleCode}) effective ${assignmentDate}${trimmedRemarks ? ` • ${trimmedRemarks}` : ''}.`,
        actor: actorName,
        timestamp: nowIso,
      },
      ...(target.activities || []),
    ],
  }

  writeStoredUsers(nextUsers)
  return getRoleAssignmentByUserId(userId)
}

export function bulkAssignRoleToUsers(
  { userIds = [], roleId, assignmentDate, remarks = '' },
  actorName = 'Aarav Mehta',
  currentUserId = null,
) {
  if (!Array.isArray(userIds) || userIds.length === 0) {
    throw new Error('Select at least one user for bulk role assignment.')
  }
  if (!roleId) throw new Error('Select an active role.')
  if (!assignmentDate) throw new Error('Assignment date is required.')

  const role = findDynamicRoleById(roleId)
  if (!role) throw new Error('Selected role does not exist.')
  if (role.status !== 'Active') {
    throw new Error(`Role "${role.name}" is inactive and cannot be assigned.`)
  }

  const rawUsers = readStoredUsers()
  const nowIso = new Date().toISOString()
  const trimmedRemarks = String(remarks || '').trim()

  let updatedCount = 0
  const updatedNames = []
  const skipped = []

  const selectedSet = new Set(userIds)
  const nextUsers = rawUsers.map((target) => {
    if (!selectedSet.has(target.id)) return target

    if (target.roleId === roleId) {
      skipped.push(`${target.fullName} (already ${role.name})`)
      return target
    }

    if (CRITICAL_SYSTEM_ROLE_IDS.includes(target.roleId)) {
      if (currentUserId && target.id === currentUserId) {
        skipped.push(`${target.fullName} (cannot reassign own Admin role)`)
        return target
      }
      const remainingAdmins = rawUsers.filter(
        (u) =>
          u.id !== target.id &&
          CRITICAL_SYSTEM_ROLE_IDS.includes(u.roleId) &&
          !selectedSet.has(u.id),
      )
      if (remainingAdmins.length === 0) {
        skipped.push(`${target.fullName} (critical Admin protection)`)
        return target
      }
    }

    const prevRole = target.roleId ? findDynamicRoleById(target.roleId) : null
    updatedCount += 1
    updatedNames.push(target.fullName)

    return {
      ...target,
      roleId,
      accountStatus:
        target.accountStatus === 'pending_role_assignment'
          ? ACTIVE_ACCOUNT_STATUS
          : target.accountStatus,
      roleAssignedAt: assignmentDate,
      roleAssignmentUpdatedAt: nowIso,
      roleAssignmentRemarks: trimmedRemarks,
      activities: [
        {
          id: nextAssignmentActivityId(),
          action: prevRole ? 'Bulk Role Changed' : 'Bulk Role Assigned',
          detail: prevRole
            ? `Bulk updated role from "${prevRole.name}" to "${role.name}"${trimmedRemarks ? ` • ${trimmedRemarks}` : ''}.`
            : `Bulk assigned role "${role.name}" effective ${assignmentDate}${trimmedRemarks ? ` • ${trimmedRemarks}` : ''}.`,
          actor: actorName,
          timestamp: nowIso,
        },
        ...(target.activities || []),
      ],
    }
  })

  if (updatedCount > 0) {
    writeStoredUsers(nextUsers)
  }

  return {
    roleName: role.name,
    updatedCount,
    updatedNames,
    skipped,
  }
}

export function removeRoleAssignment(
  userId,
  { replacementRoleId, reason = '' } = {},
  actorName = 'Aarav Mehta',
  currentUserId = null,
) {
  const rawUsers = readStoredUsers()
  const idx = rawUsers.findIndex((u) => u.id === userId)
  if (idx === -1) throw new Error('User not found.')

  const target = rawUsers[idx]
  if (!target.roleId) {
    throw new Error(`${target.fullName} does not currently have an assigned role.`)
  }

  if (CRITICAL_SYSTEM_ROLE_IDS.includes(target.roleId)) {
    throw new Error('Critical system Admin role assignments are protected and cannot be removed.')
  }
  if (currentUserId && target.id === currentUserId) {
    throw new Error('You cannot remove your own active role assignment.')
  }

  if (!replacementRoleId) {
    throw new Error('Users cannot be left without a valid role. Select a replacement active role.')
  }
  if (replacementRoleId === target.roleId) {
    throw new Error('Replacement role must differ from the role being removed.')
  }

  const nextRole = findDynamicRoleById(replacementRoleId)
  if (!nextRole || nextRole.status !== 'Active') {
    throw new Error('Replacement role must be an active role.')
  }

  const prevRole = findDynamicRoleById(target.roleId)
  const nowIso = new Date().toISOString()
  const today = nowIso.slice(0, 10)
  const note = String(reason || '').trim()

  const nextUsers = [...rawUsers]
  nextUsers[idx] = {
    ...target,
    roleId: replacementRoleId,
    roleAssignedAt: today,
    roleAssignmentUpdatedAt: nowIso,
    roleAssignmentRemarks: note || `Reassigned after removing ${prevRole?.name || 'previous role'}`,
    activities: [
      {
        id: nextAssignmentActivityId(),
        action: 'Role Assignment Removed',
        detail: `Removed "${prevRole?.name || target.roleId}" and transitioned to "${nextRole.name}"${note ? ` • ${note}` : ''}.`,
        actor: actorName,
        timestamp: nowIso,
      },
      ...(target.activities || []),
    ],
  }

  writeStoredUsers(nextUsers)
  return getRoleAssignmentByUserId(userId)
}
