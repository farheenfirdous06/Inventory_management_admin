import { PENDING_ACCOUNT_STATUS } from '@/data/mockRoles'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_ALLOWED_REGEX = /^[+]?[\d\s()-]+$/

export function validateEmail(email) {
  if (!email || !email.trim()) {
    return 'Email address is required.'
  }
  if (!EMAIL_REGEX.test(email.trim())) {
    return 'Enter a valid work email address.'
  }
  return ''
}

export function validatePhone(phone) {
  if (!phone || !phone.trim()) {
    return 'Phone number is required.'
  }
  const trimmed = phone.trim()
  if (!PHONE_ALLOWED_REGEX.test(trimmed)) {
    return 'Phone number may contain only digits, spaces, +, -, and parentheses.'
  }
  const digitsOnly = trimmed.replace(/\D/g, '')
  if (digitsOnly.length < 10 || digitsOnly.length > 15) {
    return 'Enter a valid 10 to 15 digit phone number.'
  }
  return ''
}

export function getPasswordStrength(password = '') {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /\d/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password),
  }

  const score = Object.values(checks).filter(Boolean).length

  let label = 'Weak'
  let colorClass = 'bg-rose-500'
  if (score >= 4) {
    label = 'Strong'
    colorClass = 'bg-emerald-500'
  } else if (score >= 3) {
    label = 'Medium'
    colorClass = 'bg-amber-500'
  }

  return { checks, score, label, colorClass }
}

export function validateLoginForm({ email, password }) {
  const errors = {}
  const emailError = validateEmail(email)
  if (emailError) errors.email = emailError

  if (!password) {
    errors.password = 'Password is required.'
  }

  return errors
}

export function validateRegisterForm({
  fullName,
  email,
  phone,
  password,
  confirmPassword,
  acceptTerms,
  emailVerified = false,
  phoneVerified = false,
}) {
  const errors = {}

  if (!fullName || fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  const emailError = validateEmail(email)
  if (emailError) {
    errors.email = emailError
  } else if (!emailVerified) {
    errors.email = 'Please verify your email address with OTP before registering.'
  }

  const phoneError = validatePhone(phone)
  if (phoneError) {
    errors.phone = phoneError
  } else if (!phoneVerified) {
    errors.phone = 'Please verify your phone number with OTP before registering.'
  }

  if (!password) {
    errors.password = 'Password is required.'
  } else if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters long.'
  } else {
    const { score } = getPasswordStrength(password)
    if (score < 3) {
      errors.password = 'Include uppercase, lowercase, and a number or symbol.'
    }
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (confirmPassword !== password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  if (!acceptTerms) {
    errors.acceptTerms = 'You must accept the Terms and Conditions to continue.'
  }

  return errors
}

export function getAuthenticatedHomePath(user) {
  if (!user) return '/login'
  if (user.accountStatus === PENDING_ACCOUNT_STATUS || !user.assignedRole) {
    return '/pending-approval'
  }
  return user.assignedRole.homePath || '/workspace'
}
