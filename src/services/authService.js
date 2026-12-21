import {
  ACTIVE_ACCOUNT_STATUS,
  PENDING_ACCOUNT_STATUS,
  findDynamicRoleById,
} from '@/data/mockRoles'
import { INITIAL_MOCK_USERS } from '@/data/mockUsers'

export const USERS_STORAGE_KEY = 'stockflow_mock_users_v3'
const SESSION_STORAGE_KEY = 'stockflow_auth_session_v3'

export function readStoredUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(INITIAL_MOCK_USERS))
      return [...INITIAL_MOCK_USERS]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...INITIAL_MOCK_USERS]
    }
    // Seed any newly added mock directory accounts without overwriting edits/registrations
    const existingIds = new Set(parsed.map((u) => u.id))
    const existingEmails = new Set(parsed.map((u) => String(u.email || '').toLowerCase()))
    const templateMap = new Map(INITIAL_MOCK_USERS.map((u) => [u.id, u]))
    const enrichedExisting = parsed.map((u) => {
      const tpl = templateMap.get(u.id)
      return tpl ? { ...tpl, ...u } : u
    })
    const additions = INITIAL_MOCK_USERS.filter(
      (u) => !existingIds.has(u.id) && !existingEmails.has(u.email.toLowerCase()),
    )
    if (additions.length > 0) {
      const merged = [...enrichedExisting, ...additions]
      localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(merged))
      return merged
    }
    return enrichedExisting
  } catch {
    return [...INITIAL_MOCK_USERS]
  }
}

export function writeStoredUsers(users) {
  localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))

  try {
    const syncSession = (storage) => {
      if (!storage || typeof storage.getItem !== 'function') return
      const raw = storage.getItem(SESSION_STORAGE_KEY)
      if (!raw) return
      const parsed = JSON.parse(raw)
      if (!parsed?.user?.id) return
      const freshUser = (users || []).find((u) => u.id === parsed.user.id)
      if (!freshUser) return
      const { password: _pwd, ...withoutPassword } = freshUser
      storage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify({ ...parsed, user: withoutPassword }),
      )
    }
    syncSession(localStorage)
    syncSession(typeof sessionStorage !== 'undefined' ? sessionStorage : null)
  } catch {
    // Ignore storage sync errors in restricted environments
  }

  if (
    typeof window !== 'undefined' &&
    typeof window.dispatchEvent === 'function' &&
    typeof Event === 'function'
  ) {
    window.dispatchEvent(new Event('stockflow:users-updated'))
  }
  return users
}

function hydrateSafeUser(user) {
  const { password: _password, ...withoutPassword } = user
  const assignedRole = findDynamicRoleById(user.roleId)
  const rawStatus = String(user.accountStatus || '').toLowerCase()
  const accountStatus =
    rawStatus === 'inactive' || rawStatus === 'disabled'
      ? 'inactive'
      : rawStatus === 'suspended'
        ? 'suspended'
        : assignedRole && user.accountStatus !== PENDING_ACCOUNT_STATUS
          ? ACTIVE_ACCOUNT_STATUS
          : PENDING_ACCOUNT_STATUS

  return {
    ...withoutPassword,
    accountStatus,
    assignedRole,
  }
}

function persistSession(safeUser, rememberMe = true) {
  const payload = JSON.stringify({
    user: safeUser,
    authenticatedAt: new Date().toISOString(),
  })

  if (rememberMe) {
    localStorage.setItem(SESSION_STORAGE_KEY, payload)
    sessionStorage.removeItem(SESSION_STORAGE_KEY)
  } else {
    sessionStorage.setItem(SESSION_STORAGE_KEY, payload)
    localStorage.removeItem(SESSION_STORAGE_KEY)
  }
}

export function getCurrentSessionUser() {
  try {
    const raw =
      localStorage.getItem(SESSION_STORAGE_KEY) ||
      sessionStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed?.user) return null
    return hydrateSafeUser(parsed.user)
  } catch {
    return null
  }
}

export async function loginUser({ email, password, rememberMe = true }) {
  await new Promise((resolve) => setTimeout(resolve, 400))

  const normalizedEmail = email.trim().toLowerCase()
  const users = readStoredUsers()
  const matched = users.find(
    (item) => item.email.toLowerCase() === normalizedEmail && item.password === password,
  )

  if (!matched) {
    throw new Error('Invalid email or password. Please verify your credentials.')
  }

  const rawStatus = String(matched.accountStatus || '').toLowerCase()
  if (rawStatus === 'disabled' || rawStatus === 'inactive') {
    throw new Error('This account has been deactivated. Contact your workspace administrator.')
  }
  if (rawStatus === 'suspended') {
    throw new Error('This account has been suspended. Contact your workspace administrator.')
  }

  const now = new Date().toISOString()
  const updatedUsers = users.map((item) =>
    item.id === matched.id
      ? {
          ...item,
          lastLoginAt: now,
        }
      : item,
  )
  writeStoredUsers(updatedUsers)

  const safeUser = hydrateSafeUser({ ...matched, lastLoginAt: now })
  persistSession(safeUser, rememberMe)
  return safeUser
}

export async function registerUser({ fullName, email, phone, password }) {
  await new Promise((resolve) => setTimeout(resolve, 450))

  const normalizedEmail = email.trim().toLowerCase()
  const users = readStoredUsers()

  const exists = users.some((item) => item.email.toLowerCase() === normalizedEmail)
  if (exists) {
    throw new Error('An account with this email address is already registered.')
  }

  const newUser = {
    id: `USR-${1000 + users.length + 1}`,
    fullName: fullName.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    emailVerified: true,
    phoneVerified: true,
    password,
    roleId: null,
    accountStatus: PENDING_ACCOUNT_STATUS,
    warehouse: 'Pending Assignment',
    createdAt: new Date().toISOString(),
  }

  writeStoredUsers([...users, newUser])
  return {
    user: hydrateSafeUser(newUser),
    message:
      'Your account has been created with a Pending Role Assignment status. An administrator will assign your role and permissions.',
  }
}

export async function requestPasswordReset(email) {
  await new Promise((resolve) => setTimeout(resolve, 400))

  const normalizedEmail = email.trim().toLowerCase()
  const users = readStoredUsers()
  const matched = users.find((item) => item.email.toLowerCase() === normalizedEmail)

  if (!matched) {
    throw new Error('No workspace account was found for that email address.')
  }

  return {
    email: matched.email,
    message: `Password reset instructions have been prepared for ${matched.email}.`,
  }
}

export function logoutUser() {
  localStorage.removeItem(SESSION_STORAGE_KEY)
  sessionStorage.removeItem(SESSION_STORAGE_KEY)
}

export function getDemoAccountsWithRoles() {
  return INITIAL_MOCK_USERS.map((user) => ({
    ...hydrateSafeUser(user),
    password: user.password,
  }))
}

export function generateMockOtp() {
  return String(Math.floor(100000 + Math.random() * 900000))
}
