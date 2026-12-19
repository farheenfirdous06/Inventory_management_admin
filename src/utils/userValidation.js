import { ACTIVE_ACCOUNT_STATUS, PENDING_ACCOUNT_STATUS } from '@/data/mockRoles'
import { validateEmail, validatePhone } from '@/utils/validation'

export function getUserStatusLabel(accountStatus) {
  const code = String(accountStatus || '').toLowerCase()
  if (code === 'active') return 'Active'
  if (code === 'inactive' || code === 'disabled') return 'Inactive'
  if (code === 'suspended') return 'Suspended'
  if (code === 'pending_role_assignment' || code === 'pending approval' || code === 'pending') {
    return 'Pending Approval'
  }
  return 'Pending Approval'
}

export function toAccountStatusCode(statusLabel) {
  switch (statusLabel) {
    case 'Active':
      return ACTIVE_ACCOUNT_STATUS
    case 'Inactive':
      return 'inactive'
    case 'Suspended':
      return 'suspended'
    case 'Pending Approval':
    default:
      return PENDING_ACCOUNT_STATUS
  }
}

export function getUserStatusTone(statusLabel) {
  switch (statusLabel) {
    case 'Active':
      return 'success'
    case 'Inactive':
      return 'neutral'
    case 'Suspended':
      return 'danger'
    case 'Pending Approval':
      return 'warning'
    default:
      return 'neutral'
  }
}

export function getInitials(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'U'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function validateUserForm(
  formData,
  { existingUsers = [], editingUserId = null } = {},
) {
  const errors = {}

  if (!formData.fullName || formData.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  const emailErr = validateEmail(formData.email)
  if (emailErr) {
    errors.email = emailErr
  } else {
    const normalizedEmail = formData.email.trim().toLowerCase()
    const dupEmail = existingUsers.some(
      (u) => u.id !== editingUserId && String(u.email || '').toLowerCase() === normalizedEmail,
    )
    if (dupEmail) {
      errors.email = 'Another user with this email already exists.'
    }
  }

  const phoneErr = validatePhone(formData.phone)
  if (phoneErr) {
    errors.phone = phoneErr
  }

  const normalizedEmp = String(formData.employeeId || '').trim().toUpperCase()
  if (!normalizedEmp) {
    errors.employeeId = 'Employee ID is required.'
  } else {
    const dupEmp = existingUsers.some(
      (u) =>
        u.id !== editingUserId &&
        String(u.employeeId || '').trim().toUpperCase() === normalizedEmp,
    )
    if (dupEmp) {
      errors.employeeId = `Employee ID "${normalizedEmp}" is already assigned.`
    }
  }

  if (!formData.department || !formData.department.trim()) {
    errors.department = 'Department is required.'
  }

  if (!formData.designation || formData.designation.trim().length < 2) {
    errors.designation = 'Designation is required.'
  }

  if (formData.statusLabel === 'Active' && !formData.roleId) {
    errors.roleId = 'An Active user must have an assigned role.'
  }

  if (!formData.joiningDate) {
    errors.joiningDate = 'Joining date is required.'
  }

  if (!formData.address || formData.address.trim().length < 5) {
    errors.address = 'Address must be at least 5 characters.'
  }

  return errors
}
