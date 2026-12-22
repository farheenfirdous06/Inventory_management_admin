import {
  GST_CALCULATION_METHODS,
  GST_REGISTRATION_TYPES,
  GST_STATUSES,
  GST_TYPES,
} from '../data/mockGst.js'

export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/

export function roundGstCurrency(value) {
  return Math.round((Number(value) || 0) * 100) / 100
}

export function resolveGstSupplyType(companyState, partyState) {
  if (!companyState || !partyState) return 'CGST_SGST'
  return companyState.trim().toLowerCase() === partyState.trim().toLowerCase()
    ? 'CGST_SGST'
    : 'IGST'
}

export function splitGstRates(gstRate, supplyMode = 'CGST_SGST') {
  const rate = Math.min(100, Math.max(0, Number(gstRate) || 0))
  if (supplyMode === 'IGST') {
    return {
      cgstRate: 0,
      sgstRate: 0,
      igstRate: roundGstCurrency(rate),
    }
  }
  const halfRate = roundGstCurrency(rate / 2)
  return {
    cgstRate: halfRate,
    sgstRate: roundGstCurrency(rate - halfRate),
    igstRate: 0,
  }
}

export function splitOrderTaxBreakdown(taxTotal, gstMode = 'CGST_SGST') {
  const tax = roundGstCurrency(Math.max(0, Number(taxTotal) || 0))
  if (gstMode === 'IGST') {
    return {
      cgstAmount: 0,
      sgstAmount: 0,
      igstAmount: tax,
    }
  }
  const cgstAmount = roundGstCurrency(tax / 2)
  const sgstAmount = roundGstCurrency(tax - cgstAmount)
  return {
    cgstAmount,
    sgstAmount,
    igstAmount: 0,
  }
}

export function calculateGstBreakdown({
  amount = 0,
  gstRate = 0,
  companyState = '',
  partyState = '',
  gstMode = null,
  calculationMethod = 'Exclusive',
  registrationType = 'Regular',
}) {
  const supplyMode =
    gstMode === 'CGST_SGST' || gstMode === 'IGST'
      ? gstMode
      : resolveGstSupplyType(companyState, partyState)

  const inputAmount = roundGstCurrency(Math.max(0, Number(amount) || 0))
  const effectiveRate =
    registrationType === 'Unregistered'
      ? 0
      : Math.min(100, Math.max(0, Number(gstRate) || 0))

  let taxableAmount
  let taxAmount
  let totalAmount

  if (calculationMethod === 'Inclusive' && effectiveRate > 0) {
    taxableAmount = roundGstCurrency(inputAmount / (1 + effectiveRate / 100))
    taxAmount = roundGstCurrency(inputAmount - taxableAmount)
    totalAmount = inputAmount
  } else {
    taxableAmount = inputAmount
    taxAmount = roundGstCurrency(taxableAmount * (effectiveRate / 100))
    totalAmount = roundGstCurrency(taxableAmount + taxAmount)
  }

  const rateSplit = splitGstRates(effectiveRate, supplyMode)
  const amountSplit = splitOrderTaxBreakdown(taxAmount, supplyMode)

  return {
    supplyMode,
    transactionType: supplyMode === 'CGST_SGST' ? 'Intra-state' : 'Inter-state',
    calculationMethod,
    registrationType,
    gstRate: effectiveRate,
    taxableAmount,
    taxAmount,
    totalAmount,
    ...rateSplit,
    ...amountSplit,
  }
}

export function calculateLineGstTotals({
  qty = 0,
  unitPrice = 0,
  discountPercent = 0,
  taxPercent = 0,
  calculationMethod = 'Exclusive',
  registrationType = 'Regular',
}) {
  const safeQty = Math.max(0, Number(qty) || 0)
  const safePrice = Math.max(0, Number(unitPrice) || 0)
  const discPct = Math.min(100, Math.max(0, Number(discountPercent) || 0))
  const rawTaxPct = Math.min(100, Math.max(0, Number(taxPercent) || 0))
  const effectiveTaxPct = registrationType === 'Unregistered' ? 0 : rawTaxPct

  const lineSubtotal = roundGstCurrency(safeQty * safePrice)
  const lineDiscount = roundGstCurrency(lineSubtotal * (discPct / 100))
  const netAmount = roundGstCurrency(Math.max(0, lineSubtotal - lineDiscount))

  if (calculationMethod === 'Inclusive' && effectiveTaxPct > 0) {
    const lineTaxable = roundGstCurrency(netAmount / (1 + effectiveTaxPct / 100))
    const lineTax = roundGstCurrency(netAmount - lineTaxable)
    return {
      lineSubtotal,
      lineDiscount,
      lineTaxable,
      lineTax,
      lineTotal: netAmount,
    }
  }

  const lineTaxable = netAmount
  const lineTax = roundGstCurrency(lineTaxable * (effectiveTaxPct / 100))
  const lineTotal = roundGstCurrency(lineTaxable + lineTax)

  return {
    lineSubtotal,
    lineDiscount,
    lineTaxable,
    lineTax,
    lineTotal,
  }
}

export function getGstStatusTone(status) {
  return status === 'Active' ? 'success' : 'neutral'
}

export function validateGstRateForm(formData, existingRates = [], editingId = null) {
  const errors = {}

  const name = (formData.name || '').trim()
  if (!name || name.length < 2) {
    errors.name = 'GST name must be at least 2 characters.'
  } else if (
    existingRates.some(
      (r) => r.id !== editingId && r.name.trim().toLowerCase() === name.toLowerCase(),
    )
  ) {
    errors.name = `GST name "${name}" already exists.`
  }

  if (!formData.type || !GST_TYPES.includes(formData.type)) {
    errors.type = 'Select a valid GST type.'
  }

  const rawPct = String(formData.percentage ?? '').trim()
  const percentage = Number(rawPct)
  if (rawPct === '' || !Number.isFinite(percentage) || percentage < 0 || percentage > 100) {
    errors.percentage = 'Enter a valid GST percentage between 0 and 100.'
  } else if (Math.round(percentage * 100) !== percentage * 100) {
    errors.percentage = 'GST percentage can have at most 2 decimal places.'
  } else if (
    existingRates.some(
      (r) => r.id !== editingId && Number(r.percentage) === roundGstCurrency(percentage),
    )
  ) {
    errors.percentage = `A ${roundGstCurrency(percentage)}% GST rate already exists.`
  }

  if (!formData.status || !GST_STATUSES.includes(formData.status)) {
    errors.status = 'Select a valid status.'
  }

  return errors
}

export function validateGstSettingsForm(formData) {
  const errors = {}

  if (!formData.registrationType || !GST_REGISTRATION_TYPES.includes(formData.registrationType)) {
    errors.registrationType = 'Select a valid GST registration type.'
  }

  if (!formData.state || !formData.state.trim()) {
    errors.state = 'Company state is required for Intra/Inter-state GST selection.'
  }

  if (!formData.calculationMethod || !GST_CALCULATION_METHODS.includes(formData.calculationMethod)) {
    errors.calculationMethod = 'Select a valid GST calculation method.'
  }

  const gstin = (formData.companyGstin || '').trim().toUpperCase()
  if (formData.registrationType !== 'Unregistered') {
    if (!gstin) {
      errors.companyGstin = 'Company GSTIN is required for Regular and Composition registrations.'
    } else if (!GSTIN_REGEX.test(gstin)) {
      errors.companyGstin = 'Enter a valid 15-character GSTIN (e.g. 27AAACS9999K1Z5).'
    }
  } else if (gstin && !GSTIN_REGEX.test(gstin)) {
    errors.companyGstin = 'Enter a valid 15-character GSTIN or leave blank for Unregistered.'
  }

  return errors
}
