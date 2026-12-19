const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function getSupplierStatusTone(status) {
  if (status === 'Active') return 'success'
  if (status === 'Pending Verification') return 'warning'
  return 'neutral'
}
const PHONE_DIGITS_REGEX = /^\+?[0-9\s()-]{8,20}$/
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/
const CODE_REGEX = /^[A-Z0-9-]+$/
const PIN_REGEX = /^[A-Za-z0-9\s-]{4,10}$/

export function isValidPhoneNumber(value) {
  if (!value || !PHONE_DIGITS_REGEX.test(value.trim())) return false
  const digits = value.replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 15
}

export function isValidEmailAddress(value) {
  return Boolean(value && EMAIL_REGEX.test(value.trim()))
}

export function validateContactPerson(contact) {
  const errors = {}
  if (!contact?.name || contact.name.trim().length < 2) {
    errors.name = 'Contact name must be at least 2 characters.'
  }
  if (!isValidEmailAddress(contact?.email)) {
    errors.email = 'Enter a valid email address.'
  }
  if (!isValidPhoneNumber(contact?.phone)) {
    errors.phone = 'Enter a valid 10–15 digit phone number.'
  }
  return errors
}

export function validateSupplierForm(formData, existingSuppliers = [], editingId = null) {
  const errors = {}

  const trimmedName = (formData.name || '').trim()
  if (!trimmedName || trimmedName.length < 2) {
    errors.name = 'Supplier / company name must be at least 2 characters.'
  }

  const normalizedCode = (formData.code || '').trim().toUpperCase()
  if (!normalizedCode) {
    errors.code = 'Supplier code is required.'
  } else if (!CODE_REGEX.test(normalizedCode)) {
    errors.code = 'Supplier code may contain only letters, numbers, and hyphens.'
  } else if (
    existingSuppliers.some(
      (s) => s.id !== editingId && s.code.toUpperCase() === normalizedCode,
    )
  ) {
    errors.code = `Supplier code "${normalizedCode}" is already in use.`
  }

  if (formData.website && formData.website.trim()) {
    try {
      const parsed = new URL(formData.website.trim())
      if (!['http:', 'https:'].includes(parsed.protocol)) {
        errors.website = 'Website URL must start with http:// or https://.'
      }
    } catch {
      errors.website = 'Enter a valid website URL (e.g. https://company.com).'
    }
  }

  if (!formData.primaryContactName || formData.primaryContactName.trim().length < 2) {
    errors.primaryContactName = 'Primary contact person name is required.'
  }

  if (!formData.email || !formData.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!isValidEmailAddress(formData.email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!formData.phone || !formData.phone.trim()) {
    errors.phone = 'Primary phone number is required.'
  } else if (!isValidPhoneNumber(formData.phone)) {
    errors.phone = 'Enter a valid 10–15 digit phone number.'
  }

  if (formData.altPhone && formData.altPhone.trim() && !isValidPhoneNumber(formData.altPhone)) {
    errors.altPhone = 'Alternative phone must be a valid 10–15 digit number.'
  }

  const additionalContacts = Array.isArray(formData.contacts) ? formData.contacts : []
  const contactErrors = {}
  additionalContacts.forEach((contact, idx) => {
    const cErr = validateContactPerson(contact)
    if (Object.keys(cErr).length > 0) {
      contactErrors[contact.id || idx] = cErr
    }
  })
  if (Object.keys(contactErrors).length > 0) {
    errors.contactItems = contactErrors
  }

  if (!formData.city || !formData.city.trim()) {
    errors.city = 'City is required.'
  }

  if (formData.pinCode && formData.pinCode.trim() && !PIN_REGEX.test(formData.pinCode.trim())) {
    errors.pinCode = 'PIN / postal code must be 4–10 characters.'
  }

  const gstin = (formData.gstin || '').trim().toUpperCase()
  if (gstin && !GSTIN_REGEX.test(gstin)) {
    errors.gstin = 'Enter a valid 15-character GSTIN (e.g. 27AAACZ1234F1Z5).'
  }

  const pan = (formData.panNumber || '').trim().toUpperCase()
  if (pan && !PAN_REGEX.test(pan)) {
    errors.panNumber = 'Enter a valid 10-character PAN (e.g. AAACZ1234F).'
  }

  if (formData.creditLimit !== '' && formData.creditLimit !== undefined) {
    const credit = Number(formData.creditLimit)
    if (!Number.isFinite(credit) || credit < 0) {
      errors.creditLimit = 'Credit limit must be 0 or a positive amount.'
    }
  }

  const accountNum = (formData.accountNumber || '').trim()
  if (accountNum && !/^[0-9]{9,18}$/.test(accountNum)) {
    errors.accountNumber = 'Account number must be 9 to 18 digits.'
  }

  const ifsc = (formData.ifscCode || '').trim().toUpperCase()
  if (ifsc && !IFSC_REGEX.test(ifsc)) {
    errors.ifscCode = 'Enter a valid 11-character IFSC code (e.g. HDFC0000240).'
  }

  return errors
}
