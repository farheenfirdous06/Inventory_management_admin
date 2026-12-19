import { CRITICAL_SYSTEM_ROLE_IDS } from '@/data/mockRoles'

const ROLE_CODE_REGEX = /^[A-Z0-9_-]{2,24}$/

export function getRoleStatusTone(status) {
  return status === 'Active' ? 'success' : 'neutral'
}

export function getRoleTypeTone(roleType) {
  return roleType === 'System' ? 'brand' : 'info'
}

export function suggestRoleCode(name = '', roleType = 'Custom', existingRoles = []) {
  const prefix = roleType === 'System' ? 'SYS' : 'CUST'
  const words = String(name)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9\s]+/g, '')
    .split(/\s+/)
    .filter(Boolean)

  const stem =
    words.length === 0
      ? 'ROLE'
      : words.length === 1
        ? words[0].slice(0, 6)
        : words
            .map((w) => w.slice(0, 3))
            .join('-')
            .slice(0, 12)

  let candidate = `${prefix}-${stem}`
  const existingCodes = new Set(
    existingRoles.map((r) => String(r.roleCode || '').toUpperCase()),
  )
  let seq = 2
  while (existingCodes.has(candidate)) {
    candidate = `${prefix}-${stem}-${seq}`
    seq += 1
  }
  return candidate
}

export function validateRoleForm(
  formData,
  { existingRoles = [], editingRoleId = null } = {},
) {
  const errors = {}
  const trimmedName = String(formData.name || '').trim()
  const normalizedCode = String(formData.roleCode || '').trim().toUpperCase()

  if (trimmedName.length < 2) {
    errors.name = 'Role name must be at least 2 characters.'
  } else {
    const dupName = existingRoles.some(
      (r) => r.id !== editingRoleId && r.name.trim().toLowerCase() === trimmedName.toLowerCase(),
    )
    if (dupName) {
      errors.name = `Role name "${trimmedName}" already exists.`
    }
  }

  if (!normalizedCode) {
    errors.roleCode = 'Role code is required.'
  } else if (!ROLE_CODE_REGEX.test(normalizedCode)) {
    errors.roleCode = 'Use 2–24 uppercase letters, numbers, hyphens, or underscores.'
  } else {
    const dupCode = existingRoles.some(
      (r) =>
        r.id !== editingRoleId &&
        String(r.roleCode || '').toUpperCase() === normalizedCode,
    )
    if (dupCode) {
      errors.roleCode = `Role code "${normalizedCode}" is already in use.`
    }
  }

  if (!formData.description || formData.description.trim().length < 5) {
    errors.description = 'Description must be at least 5 characters.'
  }

  if (editingRoleId && CRITICAL_SYSTEM_ROLE_IDS.includes(editingRoleId)) {
    if (formData.status !== 'Active') {
      errors.status = 'Critical system Admin role must remain Active.'
    }
    if (formData.roleType !== 'System') {
      errors.roleType = 'Critical system Admin role must remain System type.'
    }
  }

  return errors
}
