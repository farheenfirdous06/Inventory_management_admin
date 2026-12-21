import { findDynamicRoleById, getDynamicRoles } from '@/data/mockRoles'
import {
  USER_DEPARTMENTS,
  USER_DEPARTMENTS_STORAGE_KEY,
  USER_DESIGNATIONS,
  USER_DESIGNATIONS_STORAGE_KEY,
} from '@/data/mockUsers'
import {
  readStoredUsers,
  writeStoredUsers,
} from '@/services/authService'
import { listWarehouses } from '@/services/warehouseService'
import {
  getUserStatusLabel,
  toAccountStatusCode,
  validateUserForm,
} from '@/utils/userValidation'

function readStoredList(key, defaults) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaults))
      return [...defaults]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [...defaults]
  } catch {
    return [...defaults]
  }
}

function writeStoredList(key, items) {
  localStorage.setItem(key, JSON.stringify(items))
}

let userActCounter = 0
function nextActivityId() {
  userActCounter += 1
  return `UACT-${Date.now()}-${userActCounter}`
}

function enrichUser(raw) {
  const assignedRole = findDynamicRoleById(raw.roleId)
  const statusLabel = getUserStatusLabel(raw.accountStatus)
  const registrationDate = (raw.createdAt || raw.joiningDate || '').slice(0, 10)
  const assignmentDate = raw.roleAssignedAt || (raw.roleId ? registrationDate : '')
  const assignmentUpdatedAt = raw.roleAssignmentUpdatedAt || (raw.roleId ? raw.createdAt || registrationDate : '')

  return {
    ...raw,
    password: raw.password,
    employeeId: raw.employeeId || `EMP-${String(raw.id || '').replace(/\D/g, '') || '0000'}`,
    department: raw.department || 'Operations & Logistics',
    designation: raw.designation || assignedRole?.name || 'Team Member',
    profileImage: raw.profileImage || '',
    joiningDate: raw.joiningDate || registrationDate,
    address: raw.address || '',
    lastLoginAt: raw.lastLoginAt || null,
    registrationDate,
    assignmentDate,
    assignmentUpdatedAt,
    assignmentRemarks: raw.roleAssignmentRemarks || '',
    statusLabel,
    assignedRole,
    activities: Array.isArray(raw.activities) ? raw.activities : [],
  }
}

export function listUsers() {
  return readStoredUsers()
    .map(enrichUser)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
}

export function getUserById(userId) {
  return listUsers().find((u) => u.id === userId) || null
}

export function getAvailableRoles() {
  return getDynamicRoles()
}

export function listDepartments() {
  const stored = readStoredList(USER_DEPARTMENTS_STORAGE_KEY, USER_DEPARTMENTS)
  const fromUsers = readStoredUsers()
    .map((u) => (u.department || '').trim())
    .filter(Boolean)
  const map = new Map()
  ;[...stored, ...fromUsers].forEach((d) => {
    const key = d.toLowerCase()
    if (!map.has(key)) map.set(key, d)
  })
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b))
}

export function addDepartment(name) {
  const trimmed = String(name || '').trim()
  if (trimmed.length < 2) {
    throw new Error('Department name must be at least 2 characters.')
  }
  const existing = listDepartments()
  const matched = existing.find((d) => d.toLowerCase() === trimmed.toLowerCase())
  if (matched) return { added: matched, list: existing, duplicate: true }

  const stored = readStoredList(USER_DEPARTMENTS_STORAGE_KEY, USER_DEPARTMENTS)
  writeStoredList(USER_DEPARTMENTS_STORAGE_KEY, [...stored, trimmed])
  return { added: trimmed, list: listDepartments(), duplicate: false }
}

export function listDesignations() {
  const stored = readStoredList(USER_DESIGNATIONS_STORAGE_KEY, USER_DESIGNATIONS)
  const fromUsers = readStoredUsers()
    .map((u) => (u.designation || '').trim())
    .filter(Boolean)
  const map = new Map()
  ;[...stored, ...fromUsers].forEach((d) => {
    const key = d.toLowerCase()
    if (!map.has(key)) map.set(key, d)
  })
  return Array.from(map.values()).sort((a, b) => a.localeCompare(b))
}

export function addDesignation(name) {
  const trimmed = String(name || '').trim()
  if (trimmed.length < 2) {
    throw new Error('Designation title must be at least 2 characters.')
  }
  const existing = listDesignations()
  const matched = existing.find((d) => d.toLowerCase() === trimmed.toLowerCase())
  if (matched) return { added: matched, list: existing, duplicate: true }

  const stored = readStoredList(USER_DESIGNATIONS_STORAGE_KEY, USER_DESIGNATIONS)
  writeStoredList(USER_DESIGNATIONS_STORAGE_KEY, [...stored, trimmed])
  return { added: trimmed, list: listDesignations(), duplicate: false }
}

export function listWarehouseScopes() {
  const warehouses = listWarehouses().filter((w) => w.status === 'Active')
  const names = warehouses.map((w) => w.name)
  return ['All Warehouses', 'Pending Assignment', ...names]
}

export function getUserDashboardStats() {
  const users = listUsers()
  const nowMs = Date.now()
  const thirtyDaysAgoMs = nowMs - 30 * 86400000

  const activeUsers = users.filter((u) => u.statusLabel === 'Active').length
  const inactiveUsers = users.filter((u) => u.statusLabel === 'Inactive').length
  const suspendedUsers = users.filter((u) => u.statusLabel === 'Suspended').length
  const pendingUsers = users.filter((u) => u.statusLabel === 'Pending Approval').length
  const recentlyAddedUsers = users.filter((u) => {
    const t = new Date(u.createdAt || u.joiningDate || 0).getTime()
    return Number.isFinite(t) && t >= thirtyDaysAgoMs
  }).length

  return {
    totalUsers: users.length,
    activeUsers,
    inactiveUsers,
    suspendedUsers,
    pendingUsers,
    recentlyAddedUsers,
    recentUsers: users.slice(0, 5),
  }
}

export function generateNextEmployeeId() {
  const existing = readStoredUsers()
  const maxNum = existing.reduce((max, u) => {
    const match = /(\d+)$/.exec(u.employeeId || '')
    return Math.max(max, match ? Number(match[1]) : 1000)
  }, 1000)
  return `EMP-${maxNum + 1}`
}

export function createUser(payload, actorName = 'Aarav Mehta') {
  const rawList = readStoredUsers()
  const errors = validateUserForm(payload, { existingUsers: rawList })
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const maxUserNum = rawList.reduce((max, u) => {
    const match = /(\d+)$/.exec(u.id || '')
    return Math.max(max, match ? Number(match[1]) : 1000)
  }, 1000)

  const newId = `USR-${maxUserNum + 1}`
  const now = new Date().toISOString()
  const accountStatus = toAccountStatusCode(payload.statusLabel || 'Active')
  const roleObj = findDynamicRoleById(payload.roleId)

  const dept = payload.department.trim()
  const desig = payload.designation.trim()
  if (!listDepartments().some((d) => d.toLowerCase() === dept.toLowerCase())) {
    addDepartment(dept)
  }
  if (!listDesignations().some((d) => d.toLowerCase() === desig.toLowerCase())) {
    addDesignation(desig)
  }

  const warehouseScopes = listWarehouseScopes()
  const defaultWarehouse = warehouseScopes.find((w) => w !== 'Pending Assignment') || 'All Warehouses'

  const newUser = {
    id: newId,
    employeeId: payload.employeeId.trim().toUpperCase(),
    fullName: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim(),
    profileImage: payload.profileImage || '',
    department: dept,
    designation: desig,
    emailVerified: true,
    phoneVerified: true,
    password: 'Password@123',
    roleId: payload.roleId || null,
    accountStatus,
    warehouse: payload.warehouse || (roleObj?.id === 'role_admin' ? 'All Warehouses' : defaultWarehouse),
    joiningDate: payload.joiningDate,
    address: payload.address.trim(),
    createdAt: now,
    lastLoginAt: null,
    activities: [
      {
        id: nextActivityId(),
        action: 'Account Created',
        detail: `Provisioned by ${actorName} (${payload.statusLabel || 'Active'}${roleObj ? `, Role: ${roleObj.name}` : ''}).`,
        actor: actorName,
        timestamp: now,
      },
    ],
  }

  writeStoredUsers([newUser, ...rawList])
  return getUserById(newId)
}

export function updateUser(userId, payload, actorName = 'Aarav Mehta') {
  const rawList = readStoredUsers()
  const idx = rawList.findIndex((u) => u.id === userId)
  if (idx === -1) throw new Error('User not found.')

  const errors = validateUserForm(payload, {
    existingUsers: rawList,
    editingUserId: userId,
  })
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const target = rawList[idx]
  const nextStatusCode = toAccountStatusCode(payload.statusLabel)
  const prevStatusLabel = getUserStatusLabel(target.accountStatus)

  // Safety guard: never deactivate/suspend the last Active Admin
  if (
    target.roleId === 'role_admin' &&
    prevStatusLabel === 'Active' &&
    payload.statusLabel !== 'Active'
  ) {
    const otherActiveAdmins = rawList.filter(
      (u) => u.id !== userId && u.roleId === 'role_admin' && getUserStatusLabel(u.accountStatus) === 'Active',
    )
    if (otherActiveAdmins.length === 0) {
      throw new Error('Cannot deactivate or suspend the last active Admin user.')
    }
  }

  const now = new Date().toISOString()
  const dept = payload.department.trim()
  const desig = payload.designation.trim()
  if (!listDepartments().some((d) => d.toLowerCase() === dept.toLowerCase())) {
    addDepartment(dept)
  }
  if (!listDesignations().some((d) => d.toLowerCase() === desig.toLowerCase())) {
    addDesignation(desig)
  }

  const updated = {
    ...target,
    fullName: payload.fullName.trim(),
    email: payload.email.trim().toLowerCase(),
    phone: payload.phone.trim(),
    profileImage: payload.profileImage ?? target.profileImage ?? '',
    employeeId: payload.employeeId.trim().toUpperCase(),
    department: dept,
    designation: desig,
    roleId: payload.roleId || null,
    accountStatus: nextStatusCode,
    warehouse: payload.warehouse || target.warehouse || 'All Warehouses',
    joiningDate: payload.joiningDate,
    address: payload.address.trim(),
    activities: [
      {
        id: nextActivityId(),
        action: 'Profile Updated',
        detail: `User details updated (${payload.department.trim()} / ${payload.designation.trim()} • ${payload.statusLabel}).`,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }

  const next = [...rawList]
  next[idx] = updated
  writeStoredUsers(next)
  return getUserById(userId)
}

export function changeUserStatus(
  userId,
  nextStatusLabel,
  reason = '',
  actorName = 'Aarav Mehta',
  currentUserId = null,
) {
  const rawList = readStoredUsers()
  const idx = rawList.findIndex((u) => u.id === userId)
  if (idx === -1) throw new Error('User not found.')
  const target = rawList[idx]

  if (currentUserId && target.id === currentUserId && nextStatusLabel !== 'Active') {
    throw new Error('You cannot deactivate or suspend your own active session account.')
  }

  if (nextStatusLabel === 'Active' && !target.roleId) {
    throw new Error('Assign a role to this user before activating the account.')
  }

  const prevLabel = getUserStatusLabel(target.accountStatus)
  if (target.roleId === 'role_admin' && prevLabel === 'Active' && nextStatusLabel !== 'Active') {
    const otherActiveAdmins = rawList.filter(
      (u) => u.id !== userId && u.roleId === 'role_admin' && getUserStatusLabel(u.accountStatus) === 'Active',
    )
    if (otherActiveAdmins.length === 0) {
      throw new Error('At least one Active Admin account must remain active.')
    }
  }

  const now = new Date().toISOString()
  const nextCode = toAccountStatusCode(nextStatusLabel)
  const detail = reason?.trim()
    ? `Status changed from ${prevLabel} to ${nextStatusLabel}. Note: ${reason.trim()}`
    : `Status changed from ${prevLabel} to ${nextStatusLabel}.`

  const next = [...rawList]
  next[idx] = {
    ...target,
    accountStatus: nextCode,
    activities: [
      {
        id: nextActivityId(),
        action: `Status Changed (${nextStatusLabel})`,
        detail,
        actor: actorName,
        timestamp: now,
      },
      ...(target.activities || []),
    ],
  }
  writeStoredUsers(next)
  return getUserById(userId)
}

export function deleteUser(userId, currentUserId = null) {
  const rawList = readStoredUsers()
  const target = rawList.find((u) => u.id === userId)
  if (!target) throw new Error('User not found.')

  if (currentUserId && target.id === currentUserId) {
    throw new Error('You cannot delete your own currently signed-in account.')
  }

  if (target.roleId === 'role_admin' && getUserStatusLabel(target.accountStatus) === 'Active') {
    const otherActiveAdmins = rawList.filter(
      (u) => u.id !== userId && u.roleId === 'role_admin' && getUserStatusLabel(u.accountStatus) === 'Active',
    )
    if (otherActiveAdmins.length === 0) {
      throw new Error('Cannot delete the last Active Admin user.')
    }
  }

  writeStoredUsers(rawList.filter((u) => u.id !== userId))
  return { deletedId: userId, deletedName: target.fullName }
}

export function bulkUpdateUserStatus(
  userIds = [],
  nextStatusLabel,
  actorName = 'Aarav Mehta',
  currentUserId = null,
) {
  const results = { updated: 0, skipped: [] }
  userIds.forEach((id) => {
    try {
      changeUserStatus(
        id,
        nextStatusLabel,
        'Bulk status action',
        actorName,
        currentUserId,
      )
      results.updated += 1
    } catch (err) {
      const u = getUserById(id)
      results.skipped.push(`${u?.fullName || id}: ${err.message}`)
    }
  })
  return results
}

export function bulkDeleteUsers(userIds = [], currentUserId = null) {
  const results = { deleted: 0, skipped: [] }
  userIds.forEach((id) => {
    try {
      deleteUser(id, currentUserId)
      results.deleted += 1
    } catch (err) {
      const u = getUserById(id)
      results.skipped.push(`${u?.fullName || id}: ${err.message}`)
    }
  })
  return results
}

export function exportUsersToCsv(users = [], filename = 'users-directory.csv') {
  const headers = [
    'User ID',
    'Employee ID',
    'Full Name',
    'Email',
    'Phone Number',
    'Assigned Role',
    'Department',
    'Designation',
    'Status',
    'Registration Date',
    'Last Login',
    'Address',
  ]
  const esc = (v) => {
    const s = String(v ?? '')
    return s.includes(',') || s.includes('"') || s.includes('\n')
      ? `"${s.replace(/"/g, '""')}"`
      : s
  }
  const rows = users.map((u) => [
    u.id,
    u.employeeId,
    u.fullName,
    u.email,
    u.phone,
    u.assignedRole?.name || 'Unassigned',
    u.department,
    u.designation,
    u.statusLabel,
    u.registrationDate,
    u.lastLoginAt || 'Never',
    u.address,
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
