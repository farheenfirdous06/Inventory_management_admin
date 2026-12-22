export const GST_RATES_STORAGE_KEY = 'stockflow_gst_rates_v1'
export const GST_SETTINGS_STORAGE_KEY = 'stockflow_gst_settings_v1'

export const GST_TYPES = [
  'GST 0%',
  'GST 5%',
  'GST 12%',
  'GST 18%',
  'GST 28%',
  'Custom GST Rate',
]

export const GST_SLAB_PRESETS = {
  'GST 0%': { name: 'GST 0%', percentage: 0 },
  'GST 5%': { name: 'GST 5%', percentage: 5 },
  'GST 12%': { name: 'GST 12%', percentage: 12 },
  'GST 18%': { name: 'GST 18%', percentage: 18 },
  'GST 28%': { name: 'GST 28%', percentage: 28 },
}

export const GST_STATUSES = ['Active', 'Inactive']

export const GST_REGISTRATION_TYPES = ['Regular', 'Composition', 'Unregistered']

export const GST_CALCULATION_METHODS = ['Exclusive', 'Inclusive']

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
]

export const INITIAL_GST_RATES = [
  {
    id: 'GST-0',
    name: 'GST 0%',
    type: 'GST 0%',
    percentage: 0,
    description: 'Exempt and zero-rated essential supplies.',
    status: 'Active',
    isSystem: true,
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
  },
  {
    id: 'GST-5',
    name: 'GST 5%',
    type: 'GST 5%',
    percentage: 5,
    description: 'Concessional 5% slab for basic consumables and packaging materials.',
    status: 'Active',
    isSystem: true,
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
  },
  {
    id: 'GST-12',
    name: 'GST 12%',
    type: 'GST 12%',
    percentage: 12,
    description: 'Standard 12% slab for safety footwear, PPE, and utility supplies.',
    status: 'Active',
    isSystem: true,
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
  },
  {
    id: 'GST-18',
    name: 'GST 18%',
    type: 'GST 18%',
    percentage: 18,
    description: 'Standard 18% commercial slab for hardware, electronics, and equipment.',
    status: 'Active',
    isSystem: true,
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
  },
  {
    id: 'GST-28',
    name: 'GST 28%',
    type: 'GST 28%',
    percentage: 28,
    description: 'Highest 28% GST slab for specialized heavy machinery and premium items.',
    status: 'Active',
    isSystem: true,
    createdAt: '2026-01-10T09:00:00Z',
    updatedAt: '2026-12-10T10:00:00Z',
  },
]

export const INITIAL_GST_SETTINGS = {
  companyGstin: '27AAACS9999K1Z5',
  state: 'Maharashtra',
  registrationType: 'Regular',
  calculationMethod: 'Exclusive',
  updatedAt: '2026-12-10T10:00:00Z',
}

export function readStoredGstRates() {
  try {
    const raw = localStorage.getItem(GST_RATES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(GST_RATES_STORAGE_KEY, JSON.stringify(INITIAL_GST_RATES))
      return INITIAL_GST_RATES.map((r) => ({ ...r }))
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return INITIAL_GST_RATES.map((r) => ({ ...r }))
    }
    return parsed
  } catch {
    return INITIAL_GST_RATES.map((r) => ({ ...r }))
  }
}

export function writeStoredGstRates(rates) {
  try {
    localStorage.setItem(GST_RATES_STORAGE_KEY, JSON.stringify(rates))
  } catch {
    // ignore storage quota errors
  }
  return rates
}

export function readStoredGstSettings() {
  try {
    const raw = localStorage.getItem(GST_SETTINGS_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(GST_SETTINGS_STORAGE_KEY, JSON.stringify(INITIAL_GST_SETTINGS))
      return { ...INITIAL_GST_SETTINGS }
    }
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') {
      return { ...INITIAL_GST_SETTINGS }
    }
    return { ...INITIAL_GST_SETTINGS, ...parsed }
  } catch {
    return { ...INITIAL_GST_SETTINGS }
  }
}

export function writeStoredGstSettings(settings) {
  try {
    localStorage.setItem(GST_SETTINGS_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // ignore storage quota errors
  }
  return settings
}
