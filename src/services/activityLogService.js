import {
  INITIAL_ACCESS_LOGS,
  INITIAL_ACTIVITY_LOGS,
} from '@/data/mockActivityLogs'
import { readStoredPermissionHistory } from '@/data/mockPermissions'
import { findDynamicRoleById } from '@/data/mockRoles'
import { readStoredUsers } from '@/services/authService'

function formatParts(timestamp) {
  if (!timestamp) return { date: '—', time: '—' }
  const date = timestamp.slice(0, 10)
  const time = timestamp.slice(11, 16)
  return { date, time }
}

function resolveRoleName(roleId, fallbackRoleName) {
  if (!roleId) return fallbackRoleName || 'Unassigned'
  const dynamicRole = findDynamicRoleById(roleId)
  return dynamicRole?.name || fallbackRoleName || 'Unassigned'
}

function normalizeUserActivities() {
  const users = readStoredUsers()
  const items = []

  users.forEach((user) => {
    const roleName = resolveRoleName(user.roleId, 'Unassigned')
    const list = Array.isArray(user.activities) ? user.activities : []
    list.forEach((act) => {
      const actionLower = String(act.action || '').toLowerCase()
      let action = 'Update'
      let module = 'User Management'

      if (actionLower.includes('signed in') || actionLower.includes('login')) {
        action = 'Login'
        module = 'Authentication'
      } else if (actionLower.includes('created') || actionLower.includes('registered')) {
        action = 'Create'
        module = 'User Management'
      } else if (actionLower.includes('role')) {
        action = actionLower.includes('removed') ? 'Delete' : 'Update'
        module = 'Role Assignment'
      } else if (actionLower.includes('deleted')) {
        action = 'Delete'
        module = 'User Management'
      }

      const { date, time } = formatParts(act.timestamp)
      items.push({
        id: `U-${act.id}`,
        userId: user.id,
        userName: act.actor || user.fullName,
        roleName: act.actor && act.actor !== user.fullName ? 'Admin' : roleName,
        action,
        module,
        detail: act.detail || act.action,
        timestamp: act.timestamp,
        date,
        time,
        status: 'Success',
      })
    })
  })

  return items
}

function normalizePermissionActivities() {
  const history = readStoredPermissionHistory()
  const users = readStoredUsers()
  const byName = new Map(users.map((u) => [u.fullName.toLowerCase(), u]))

  return history.map((evt) => {
    const matchedUser = byName.get(String(evt.changedBy || '').toLowerCase())
    const roleName = matchedUser
      ? resolveRoleName(matchedUser.roleId, 'Admin')
      : 'Admin'
    const actLower = String(evt.action || '').toLowerCase()
    const action = actLower.includes('created')
      ? 'Create'
      : actLower.includes('removed')
        ? 'Delete'
        : 'Update'
    const { date, time } = formatParts(evt.timestamp)

    return {
      id: `P-${evt.id}`,
      userId: matchedUser?.id || '',
      userName: evt.changedBy || 'Aarav Mehta',
      roleName,
      action,
      module: 'Permission Management',
      detail: `${evt.action} (${evt.roleName}): ${evt.newValue}`,
      timestamp: evt.timestamp,
      date,
      time,
      status: 'Success',
    }
  })
}

export function listActivityLogs() {
  const seeded = INITIAL_ACTIVITY_LOGS.map((item) => {
    const { date, time } = formatParts(item.timestamp)
    return {
      ...item,
      roleName: resolveRoleName(item.roleId, item.roleName),
      date,
      time,
    }
  })

  const liveUserLogs = normalizeUserActivities()
  const livePermLogs = normalizePermissionActivities()

  const merged = [...seeded, ...liveUserLogs, ...livePermLogs]
  const seen = new Set()
  return merged
    .filter((entry) => {
      if (seen.has(entry.id)) return false
      seen.add(entry.id)
      return true
    })
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
}

export function listAccessLogs() {
  return INITIAL_ACCESS_LOGS.map((item) => {
    const { date, time } = formatParts(item.timestamp)
    return {
      ...item,
      roleName: resolveRoleName(item.roleId, item.roleName),
      date,
      time,
    }
  }).sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
}

export function getLogsSummaryStats() {
  const activities = listActivityLogs()
  const accessLogs = listAccessLogs()

  return {
    totalActivities: activities.length,
    totalAccessEvents: accessLogs.length,
    successfulLogins: accessLogs.filter((l) => l.action === 'Login' && l.status === 'Success').length,
    failedLogins: accessLogs.filter((l) => l.action === 'Failed Login').length,
    restrictedAttempts: accessLogs.filter((l) => l.action === 'Restricted Access').length,
  }
}

export function listLogModules(entries = []) {
  return Array.from(new Set(entries.map((e) => e.module).filter(Boolean))).sort()
}
