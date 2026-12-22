import {
  GST_SLAB_PRESETS,
  readStoredGstRates,
  readStoredGstSettings,
  writeStoredGstRates,
  writeStoredGstSettings,
} from '../data/mockGst.js'
import {
  calculateGstBreakdown,
  roundGstCurrency,
  validateGstRateForm,
  validateGstSettingsForm,
} from '../utils/gstUtils.js'

let gstCounter = 0
function nextGstId() {
  gstCounter += 1
  return `GST-${Date.now()}-${gstCounter}`
}

export function listGstRates({ search = '', status = 'All', type = 'All' } = {}) {
  const rates = readStoredGstRates()
    .slice()
    .sort((a, b) => Number(a.percentage) - Number(b.percentage) || a.name.localeCompare(b.name))

  const q = search.trim().toLowerCase()
  return rates.filter((rate) => {
    if (status !== 'All' && rate.status !== status) return false
    if (type === 'Standard' && rate.type === 'Custom GST Rate') return false
    if (type === 'Custom' && rate.type !== 'Custom GST Rate') return false
    if (q) {
      const hay = `${rate.name} ${rate.percentage}% ${rate.type} ${rate.description || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
}

export function getActiveGstRates() {
  return readStoredGstRates()
    .filter((rate) => rate.status === 'Active')
    .sort((a, b) => Number(a.percentage) - Number(b.percentage))
}

export function getGstRateOptions(includeRatePercent = null) {
  const active = getActiveGstRates()
  const options = active.map((rate) => ({
    value: String(rate.percentage),
    label:
      rate.name.toLowerCase() === `gst ${rate.percentage}%`
        ? `${rate.percentage}% GST`
        : `${rate.name} (${rate.percentage}%)`,
    percentage: Number(rate.percentage),
    name: rate.name,
    status: rate.status,
  }))

  if (
    includeRatePercent !== null &&
    includeRatePercent !== undefined &&
    includeRatePercent !== ''
  ) {
    const numeric = roundGstCurrency(includeRatePercent)
    const exists = options.some((opt) => Number(opt.value) === numeric)
    if (!exists && Number.isFinite(numeric)) {
      const storedMatch = readStoredGstRates().find((r) => Number(r.percentage) === numeric)
      options.push({
        value: String(numeric),
        label: storedMatch
          ? `${storedMatch.name} (${numeric}% • Inactive)`
          : `${numeric}% GST`,
        percentage: numeric,
        name: storedMatch?.name || `GST ${numeric}%`,
        status: storedMatch?.status || 'Inactive',
      })
      options.sort((a, b) => a.percentage - b.percentage)
    }
  }

  return options
}

export function getGstRateById(rateId) {
  return readStoredGstRates().find((r) => r.id === rateId) || null
}

export function createGstRate(payload) {
  const existing = readStoredGstRates()
  const preset = GST_SLAB_PRESETS[payload.type]
  const percentage =
    payload.percentage !== undefined && payload.percentage !== ''
      ? payload.percentage
      : preset?.percentage ?? ''

  const normalizedPayload = {
    name: (payload.name || preset?.name || '').trim(),
    type: payload.type || 'Custom GST Rate',
    percentage,
    description: (payload.description || '').trim(),
    status: payload.status || 'Active',
  }

  const errors = validateGstRateForm(normalizedPayload, existing, null)
  if (Object.keys(errors).length > 0) {
    const err = new Error(Object.values(errors)[0])
    err.validationErrors = errors
    throw err
  }

  const now = new Date().toISOString()
  const newRate = {
    id: nextGstId(),
    name: normalizedPayload.name,
    type: normalizedPayload.type,
    percentage: roundGstCurrency(normalizedPayload.percentage),
    description: normalizedPayload.description,
    status: normalizedPayload.status,
    isSystem: false,
    createdAt: now,
    updatedAt: now,
  }

  writeStoredGstRates([...existing, newRate])
  return newRate
}

export function updateGstRate(rateId, payload) {
  const existing = readStoredGstRates()
  const idx = existing.findIndex((r) => r.id === rateId)
  if (idx === -1) {
    throw new Error('GST rate not found.')
  }

  const current = existing[idx]
  const normalizedPayload = {
    name: (payload.name ?? current.name).trim(),
    type: payload.type ?? current.type,
    percentage: payload.percentage ?? current.percentage,
    description: (payload.description ?? current.description ?? '').trim(),
    status: payload.status ?? current.status,
  }

  const errors = validateGstRateForm(normalizedPayload, existing, rateId)
  if (Object.keys(errors).length > 0) {
    const err = new Error(Object.values(errors)[0])
    err.validationErrors = errors
    throw err
  }

  const updated = {
    ...current,
    name: normalizedPayload.name,
    type: normalizedPayload.type,
    percentage: roundGstCurrency(normalizedPayload.percentage),
    description: normalizedPayload.description,
    status: normalizedPayload.status,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredGstRates(next)
  return updated
}

export function toggleGstRateStatus(rateId) {
  const existing = readStoredGstRates()
  const idx = existing.findIndex((r) => r.id === rateId)
  if (idx === -1) {
    throw new Error('GST rate not found.')
  }

  const current = existing[idx]
  const nextStatus = current.status === 'Active' ? 'Inactive' : 'Active'

  if (nextStatus === 'Inactive') {
    const remainingActive = existing.filter((r) => r.id !== rateId && r.status === 'Active')
    if (remainingActive.length === 0) {
      throw new Error('At least one GST rate must remain Active for transactions.')
    }
  }

  const updated = {
    ...current,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredGstRates(next)
  return updated
}

export function getGstSettings() {
  return readStoredGstSettings()
}

export function saveGstSettings(payload) {
  const current = readStoredGstSettings()
  const normalized = {
    companyGstin: (payload.companyGstin ?? current.companyGstin ?? '').trim().toUpperCase(),
    state: (payload.state ?? current.state ?? '').trim(),
    registrationType: payload.registrationType ?? current.registrationType ?? 'Regular',
    calculationMethod: payload.calculationMethod ?? current.calculationMethod ?? 'Exclusive',
  }

  const errors = validateGstSettingsForm(normalized)
  if (Object.keys(errors).length > 0) {
    const err = new Error(Object.values(errors)[0])
    err.validationErrors = errors
    throw err
  }

  const saved = {
    ...normalized,
    updatedAt: new Date().toISOString(),
  }

  return writeStoredGstSettings(saved)
}

export function calculateConfiguredGst({ amount, gstRate, partyState, gstMode = null }) {
  const settings = getGstSettings()
  return calculateGstBreakdown({
    amount,
    gstRate,
    companyState: settings.state,
    partyState,
    gstMode,
    calculationMethod: settings.calculationMethod,
    registrationType: settings.registrationType,
  })
}
