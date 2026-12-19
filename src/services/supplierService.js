import { readStoredPurchases } from '../data/mockPurchases.js'
import {
  readStoredSuppliers,
  writeStoredSuppliers,
} from '../data/mockSuppliers.js'
import { validateContactPerson, validateSupplierForm } from '../utils/supplierValidation.js'
import { listCategories } from './categoryService.js'
import { listProducts, reassignProductsSupplier } from './productService.js'

let idCounter = 0
function nextId(prefix) {
  idCounter += 1
  return `${prefix}-${Date.now()}-${idCounter}`
}

function createActivity(action, detail, actor = 'Admin User') {
  return {
    id: nextId('SA'),
    action,
    detail,
    actor,
    timestamp: new Date().toISOString(),
  }
}

export function maskAccountNumber(accountNumber) {
  const raw = String(accountNumber || '').trim()
  if (!raw) return '—'
  if (raw.length <= 4) return raw
  return `•••• ${raw.slice(-4)}`
}

export function getPurchaseHistoryForSupplier(supplier) {
  if (!supplier) return []
  const supplierName = (supplier.name || '').trim().toLowerCase()
  const purchases = readStoredPurchases()
  return purchases
    .filter(
      (po) =>
        (po.supplierId && po.supplierId === supplier.id) ||
        (po.supplierSnapshot?.name &&
          po.supplierSnapshot.name.trim().toLowerCase() === supplierName),
    )
    .map((po) => ({
      id: po.id,
      poNumber: po.poNumber || po.id,
      date: po.orderDate,
      items: (po.items || []).reduce((sum, item) => sum + (Number(item.orderedQty) || 0), 0),
      lineCount: (po.items || []).length,
      amount: po.pricing?.grandTotal ?? 0,
      amountPaid: po.amountPaid ?? 0,
      remainingBalance: po.remainingBalance ?? 0,
      paymentStatus: po.paymentStatus || 'Unpaid',
      deliveryStatus: po.deliveryStatus || 'Pending',
      status: po.status,
    }))
    .sort((a, b) => (b.date || '').localeCompare(a.date || ''))
}

function resolveSupplierProducts(supplier, allProducts, categoriesById) {
  const linkedIds = new Set(supplier.suppliedProductIds || [])
  return allProducts
    .filter((p) => p.supplierId === supplier.id || linkedIds.has(p.id))
    .map((p) => {
      const cat = categoriesById.get(p.categoryId)
      const sub = p.subcategoryId ? categoriesById.get(p.subcategoryId) : null
      return {
        ...p,
        categoryName: cat?.name || p.category || 'Uncategorized',
        subcategoryName: sub?.name || p.subcategory || '',
      }
    })
}

function enrichSupplier(supplier, allProducts, categoriesById) {
  const productsSupplied = resolveSupplierProducts(supplier, allProducts, categoriesById)
  const purchaseHistory = getPurchaseHistoryForSupplier(supplier)
  const activePurchases = purchaseHistory.filter(
    (po) => !['Cancelled', 'Rejected'].includes(po.status),
  )
  const totalPurchaseValue = activePurchases.reduce((sum, po) => sum + (po.amount || 0), 0)
  const outstandingBalance = activePurchases.reduce(
    (sum, po) => sum + (po.remainingBalance || 0),
    0,
  )
  const locationParts = [supplier.city, supplier.state].filter(Boolean)

  return {
    ...supplier,
    locationLabel: locationParts.join(', ') || supplier.country || '—',
    productCount: productsSupplied.length,
    productsSupplied,
    purchaseCount: purchaseHistory.length,
    totalPurchaseValue,
    outstandingBalance,
    hasPurchaseTransactions: purchaseHistory.length > 0,
    lastPurchaseDate: purchaseHistory[0]?.date || null,
  }
}

export function listSuppliers() {
  const raw = readStoredSuppliers()
  const products = listProducts()
  const categories = listCategories()
  const categoriesById = new Map(categories.map((c) => [c.id, c]))
  return raw.map((sup) => enrichSupplier(sup, products, categoriesById))
}

/**
 * Future Phase 4.5 Purchase Management helper:
 * Deactivated and pending-verification suppliers are excluded from new PO selection.
 */
export function listSelectableSuppliersForPurchase() {
  return listSuppliers().filter((sup) => sup.status === 'Active')
}

export function getSupplierById(supplierId) {
  return listSuppliers().find((sup) => sup.id === supplierId) || null
}

export function getProductsForSupplier(supplierId) {
  const raw = readStoredSuppliers().find((s) => s.id === supplierId)
  if (!raw) return []
  const products = listProducts()
  const categories = listCategories()
  const categoriesById = new Map(categories.map((c) => [c.id, c]))
  return resolveSupplierProducts(raw, products, categoriesById)
}

export function getSupplierOverviewStats() {
  const suppliers = listSuppliers()
  const now = new Date()
  const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  return {
    totalSuppliers: suppliers.length,
    activeSuppliers: suppliers.filter((s) => s.status === 'Active').length,
    inactiveSuppliers: suppliers.filter((s) => s.status === 'Inactive').length,
    pendingVerification: suppliers.filter((s) => s.status === 'Pending Verification').length,
    preferredSuppliers: suppliers.filter((s) => Boolean(s.isPreferred)).length,
    newThisMonth: suppliers.filter((s) => (s.createdAt || '').startsWith(currentMonthKey)).length,
  }
}

function normalizeContactsPayload(payload) {
  const primaryContact = {
    id: payload.primaryContactId || nextId('CNT'),
    name: payload.primaryContactName.trim(),
    designation: (payload.designation || '').trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    isPrimary: true,
  }

  const additional = (Array.isArray(payload.contacts) ? payload.contacts : [])
    .filter((c) => c && (c.name?.trim() || c.email?.trim() || c.phone?.trim()))
    .map((c) => ({
      id: c.id || nextId('CNT'),
      name: c.name.trim(),
      designation: (c.designation || '').trim(),
      email: c.email.trim(),
      phone: c.phone.trim(),
      isPrimary: false,
    }))

  return [primaryContact, ...additional]
}

function composeAddressSummary(payload) {
  return [
    payload.streetAddress,
    payload.city,
    payload.state,
    payload.pinCode ? `- ${payload.pinCode}` : '',
    payload.country,
  ]
    .map((part) => (part || '').trim())
    .filter(Boolean)
    .join(', ')
    .replace(/,\s*-/g, ' -')
}

export function createSupplier(payload, actorName = 'Aarav Mehta') {
  const suppliers = readStoredSuppliers()
  const errors = validateSupplierForm(payload, suppliers, null)
  if (Object.keys(errors).length > 0) {
    const firstMsg =
      errors.code ||
      errors.name ||
      errors.email ||
      errors.phone ||
      errors.gstin ||
      errors.panNumber ||
      'Please fix the highlighted validation errors.'
    throw new Error(firstMsg)
  }

  const now = new Date().toISOString()
  const normalizedCode = payload.code.trim().toUpperCase()
  const composedAddress = composeAddressSummary(payload)
  const billingAddress = (payload.billingAddress || '').trim() || composedAddress
  const shippingAddress = payload.sameAsBilling
    ? billingAddress
    : (payload.shippingAddress || '').trim() || billingAddress

  const newSupplier = {
    id: nextId('SUP'),
    name: payload.name.trim(),
    code: normalizedCode,
    logoUrl: payload.logoUrl || '',
    supplierType: payload.supplierType || 'Manufacturer',
    description: (payload.description || '').trim(),
    website: (payload.website || '').trim(),
    registrationDate: payload.registrationDate || now.slice(0, 10),
    primaryContactName: payload.primaryContactName.trim(),
    designation: (payload.designation || '').trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    altPhone: (payload.altPhone || '').trim(),
    contacts: normalizeContactsPayload(payload),
    country: (payload.country || 'India').trim(),
    state: (payload.state || '').trim(),
    city: payload.city.trim(),
    pinCode: (payload.pinCode || '').trim(),
    streetAddress: (payload.streetAddress || '').trim(),
    billingAddress,
    shippingAddress,
    sameAsBilling: Boolean(payload.sameAsBilling),
    gstin: (payload.gstin || '').trim().toUpperCase(),
    panNumber: (payload.panNumber || '').trim().toUpperCase(),
    businessRegNumber: (payload.businessRegNumber || '').trim().toUpperCase(),
    taxRegistrationType: payload.taxRegistrationType || 'Regular GST',
    documents: Array.isArray(payload.documents) ? payload.documents : [],
    paymentTerms: payload.paymentTerms || 'Net 30',
    creditLimit: Number(payload.creditLimit) || 0,
    preferredPaymentMethod: payload.preferredPaymentMethod || 'Bank Transfer (NEFT/RTGS)',
    bankAccountHolder: (payload.bankAccountHolder || '').trim(),
    bankName: (payload.bankName || '').trim(),
    accountNumber: (payload.accountNumber || '').trim(),
    ifscCode: (payload.ifscCode || '').trim().toUpperCase(),
    status: payload.status || 'Active',
    isPreferred: Boolean(payload.isPreferred),
    notes: (payload.notes || '').trim(),
    tags: Array.isArray(payload.tags) ? payload.tags : [],
    suppliedProductIds: Array.isArray(payload.suppliedProductIds)
      ? payload.suppliedProductIds
      : [],
    createdAt: now,
    updatedAt: now,
    activities: [
      createActivity(
        'Supplier Created',
        `Onboarded ${payload.name.trim()} (${normalizedCode}).`,
        actorName,
      ),
    ],
  }

  writeStoredSuppliers([newSupplier, ...suppliers])
  return getSupplierById(newSupplier.id)
}

export function updateSupplier(supplierId, payload, actorName = 'Aarav Mehta') {
  const suppliers = readStoredSuppliers()
  const index = suppliers.findIndex((s) => s.id === supplierId)
  if (index === -1) {
    throw new Error('Supplier not found.')
  }

  const errors = validateSupplierForm(payload, suppliers, supplierId)
  if (Object.keys(errors).length > 0) {
    const firstMsg =
      errors.code ||
      errors.name ||
      errors.email ||
      errors.phone ||
      errors.gstin ||
      errors.panNumber ||
      'Please fix the highlighted validation errors.'
    throw new Error(firstMsg)
  }

  const existing = suppliers[index]
  const now = new Date().toISOString()
  const normalizedCode = payload.code.trim().toUpperCase()
  const composedAddress = composeAddressSummary(payload)
  const billingAddress = (payload.billingAddress || '').trim() || composedAddress
  const shippingAddress = payload.sameAsBilling
    ? billingAddress
    : (payload.shippingAddress || '').trim() || billingAddress

  const activitiesToAdd = []
  if (existing.status !== (payload.status || existing.status)) {
    activitiesToAdd.push(
      createActivity(
        'Status Changed',
        `Status updated from ${existing.status} to ${payload.status}.`,
        actorName,
      ),
    )
  }
  if (Boolean(existing.isPreferred) !== Boolean(payload.isPreferred)) {
    activitiesToAdd.push(
      createActivity(
        'Preferred Status Updated',
        payload.isPreferred ? 'Marked as Preferred Supplier.' : 'Removed from Preferred Suppliers.',
        actorName,
      ),
    )
  }
  if (
    existing.email !== payload.email.trim() ||
    existing.phone !== payload.phone.trim() ||
    existing.primaryContactName !== payload.primaryContactName.trim() ||
    (existing.contacts?.length || 1) - 1 !== (payload.contacts?.length || 0)
  ) {
    activitiesToAdd.push(
      createActivity(
        'Contact Information Updated',
        'Updated primary or additional contact persons.',
        actorName,
      ),
    )
  }
  if (existing.paymentTerms !== payload.paymentTerms) {
    activitiesToAdd.push(
      createActivity(
        'Payment Terms Updated',
        `Payment terms updated from ${existing.paymentTerms} to ${payload.paymentTerms}.`,
        actorName,
      ),
    )
  }
  if (activitiesToAdd.length === 0) {
    activitiesToAdd.push(
      createActivity('Supplier Updated', `Updated supplier profile for ${payload.name.trim()}.`, actorName),
    )
  }

  const updated = {
    ...existing,
    name: payload.name.trim(),
    code: normalizedCode,
    logoUrl: payload.logoUrl ?? existing.logoUrl,
    supplierType: payload.supplierType || existing.supplierType,
    description: (payload.description || '').trim(),
    website: (payload.website || '').trim(),
    registrationDate: payload.registrationDate || existing.registrationDate,
    primaryContactName: payload.primaryContactName.trim(),
    designation: (payload.designation || '').trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    altPhone: (payload.altPhone || '').trim(),
    contacts: normalizeContactsPayload(payload),
    country: (payload.country || 'India').trim(),
    state: (payload.state || '').trim(),
    city: payload.city.trim(),
    pinCode: (payload.pinCode || '').trim(),
    streetAddress: (payload.streetAddress || '').trim(),
    billingAddress,
    shippingAddress,
    sameAsBilling: Boolean(payload.sameAsBilling),
    gstin: (payload.gstin || '').trim().toUpperCase(),
    panNumber: (payload.panNumber || '').trim().toUpperCase(),
    businessRegNumber: (payload.businessRegNumber || '').trim().toUpperCase(),
    taxRegistrationType: payload.taxRegistrationType || 'Regular GST',
    documents: Array.isArray(payload.documents) ? payload.documents : existing.documents || [],
    paymentTerms: payload.paymentTerms || 'Net 30',
    creditLimit: Number(payload.creditLimit) || 0,
    preferredPaymentMethod: payload.preferredPaymentMethod || existing.preferredPaymentMethod,
    bankAccountHolder: (payload.bankAccountHolder || '').trim(),
    bankName: (payload.bankName || '').trim(),
    accountNumber: (payload.accountNumber || '').trim(),
    ifscCode: (payload.ifscCode || '').trim().toUpperCase(),
    status: payload.status || existing.status,
    isPreferred: Boolean(payload.isPreferred),
    notes: (payload.notes || '').trim(),
    tags: Array.isArray(payload.tags) ? payload.tags : existing.tags || [],
    suppliedProductIds: Array.isArray(payload.suppliedProductIds)
      ? payload.suppliedProductIds
      : existing.suppliedProductIds || [],
    updatedAt: now,
    activities: [...activitiesToAdd, ...(existing.activities || [])].slice(0, 20),
  }

  const next = [...suppliers]
  next[index] = updated
  writeStoredSuppliers(next)
  return getSupplierById(supplierId)
}

export function toggleSupplierStatus(supplierId, targetStatus = null, actorName = 'Aarav Mehta') {
  const suppliers = readStoredSuppliers()
  const index = suppliers.findIndex((s) => s.id === supplierId)
  if (index === -1) throw new Error('Supplier not found.')

  const existing = suppliers[index]
  const nextStatus =
    targetStatus || (existing.status === 'Active' ? 'Inactive' : 'Active')

  const updated = {
    ...existing,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
    activities: [
      createActivity(
        'Status Changed',
        `Supplier status changed from ${existing.status} to ${nextStatus}.`,
        actorName,
      ),
      ...(existing.activities || []),
    ].slice(0, 20),
  }

  const next = [...suppliers]
  next[index] = updated
  writeStoredSuppliers(next)
  return getSupplierById(supplierId)
}

export function togglePreferredSupplier(supplierId, actorName = 'Aarav Mehta') {
  const suppliers = readStoredSuppliers()
  const index = suppliers.findIndex((s) => s.id === supplierId)
  if (index === -1) throw new Error('Supplier not found.')

  const existing = suppliers[index]
  const nextPreferred = !existing.isPreferred

  const updated = {
    ...existing,
    isPreferred: nextPreferred,
    updatedAt: new Date().toISOString(),
    activities: [
      createActivity(
        'Preferred Status Updated',
        nextPreferred ? 'Marked as Preferred Supplier.' : 'Removed Preferred Supplier badge.',
        actorName,
      ),
      ...(existing.activities || []),
    ].slice(0, 20),
  }

  const next = [...suppliers]
  next[index] = updated
  writeStoredSuppliers(next)
  return getSupplierById(supplierId)
}

export function addSupplierContact(supplierId, contactPayload, actorName = 'Aarav Mehta') {
  const errors = validateContactPerson(contactPayload)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const suppliers = readStoredSuppliers()
  const index = suppliers.findIndex((s) => s.id === supplierId)
  if (index === -1) throw new Error('Supplier not found.')

  const existing = suppliers[index]
  const newContact = {
    id: nextId('CNT'),
    name: contactPayload.name.trim(),
    designation: (contactPayload.designation || '').trim(),
    email: contactPayload.email.trim(),
    phone: contactPayload.phone.trim(),
    isPrimary: false,
  }

  const updated = {
    ...existing,
    contacts: [...(existing.contacts || []), newContact],
    updatedAt: new Date().toISOString(),
    activities: [
      createActivity(
        'Contact Information Updated',
        `Added contact person ${newContact.name}.`,
        actorName,
      ),
      ...(existing.activities || []),
    ].slice(0, 20),
  }

  const next = [...suppliers]
  next[index] = updated
  writeStoredSuppliers(next)
  return getSupplierById(supplierId)
}

export function updateSupplierContact(supplierId, contactId, contactPayload, actorName = 'Aarav Mehta') {
  const errors = validateContactPerson(contactPayload)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const suppliers = readStoredSuppliers()
  const index = suppliers.findIndex((s) => s.id === supplierId)
  if (index === -1) throw new Error('Supplier not found.')

  const existing = suppliers[index]
  const contacts = Array.isArray(existing.contacts) ? [...existing.contacts] : []
  const cIndex = contacts.findIndex((c) => c.id === contactId)
  if (cIndex === -1) throw new Error('Contact person not found.')

  const prev = contacts[cIndex]
  const nextContact = {
    ...prev,
    name: contactPayload.name.trim(),
    designation: (contactPayload.designation || '').trim(),
    email: contactPayload.email.trim(),
    phone: contactPayload.phone.trim(),
  }
  contacts[cIndex] = nextContact

  const updated = {
    ...existing,
    ...(nextContact.isPrimary
      ? {
          primaryContactName: nextContact.name,
          designation: nextContact.designation,
          email: nextContact.email,
          phone: nextContact.phone,
        }
      : {}),
    contacts,
    updatedAt: new Date().toISOString(),
    activities: [
      createActivity(
        'Contact Information Updated',
        `Updated contact details for ${nextContact.name}.`,
        actorName,
      ),
      ...(existing.activities || []),
    ].slice(0, 20),
  }

  const next = [...suppliers]
  next[index] = updated
  writeStoredSuppliers(next)
  return getSupplierById(supplierId)
}

export function removeSupplierContact(supplierId, contactId, actorName = 'Aarav Mehta') {
  const suppliers = readStoredSuppliers()
  const index = suppliers.findIndex((s) => s.id === supplierId)
  if (index === -1) throw new Error('Supplier not found.')

  const existing = suppliers[index]
  const target = (existing.contacts || []).find((c) => c.id === contactId)
  if (!target) throw new Error('Contact person not found.')
  if (target.isPrimary) {
    throw new Error('Primary contact person cannot be removed. Edit primary details instead.')
  }

  const updated = {
    ...existing,
    contacts: (existing.contacts || []).filter((c) => c.id !== contactId),
    updatedAt: new Date().toISOString(),
    activities: [
      createActivity(
        'Contact Information Updated',
        `Removed contact person ${target.name}.`,
        actorName,
      ),
      ...(existing.activities || []),
    ].slice(0, 20),
  }

  const next = [...suppliers]
  next[index] = updated
  writeStoredSuppliers(next)
  return getSupplierById(supplierId)
}

export function deleteSupplier(
  supplierId,
  { reassignProductsToSupplierId = null, actorName = 'Aarav Mehta' } = {},
) {
  const suppliers = readStoredSuppliers()
  const target = suppliers.find((s) => s.id === supplierId)
  if (!target) throw new Error('Supplier not found.')

  const purchaseHistory = getPurchaseHistoryForSupplier(target)
  if (purchaseHistory.length > 0) {
    throw new Error(
      `Cannot delete "${target.name}" because ${purchaseHistory.length} purchase transaction(s) reference this supplier. Deactivate the supplier instead to preserve audit history.`,
    )
  }

  const linkedProducts = getProductsForSupplier(supplierId)
  if (linkedProducts.length > 0) {
    if (reassignProductsToSupplierId) {
      const replacement = suppliers.find(
        (s) => s.id === reassignProductsToSupplierId && s.status === 'Active',
      )
      if (!replacement) {
        throw new Error('Select a valid active replacement supplier.')
      }

      reassignProductsSupplier(supplierId, replacement.id, actorName)
      const movedIds = linkedProducts.map((product) => product.id)

      const repIdx = suppliers.findIndex((s) => s.id === replacement.id)
      if (repIdx !== -1) {
        suppliers[repIdx] = {
          ...suppliers[repIdx],
          suppliedProductIds: Array.from(
            new Set([...(suppliers[repIdx].suppliedProductIds || []), ...movedIds]),
          ),
          updatedAt: new Date().toISOString(),
          activities: [
            createActivity(
              'Supplier Updated',
              `Reassigned ${movedIds.length} product(s) from ${target.name}.`,
              actorName,
            ),
            ...(suppliers[repIdx].activities || []),
          ].slice(0, 20),
        }
      }
    } else {
      reassignProductsSupplier(supplierId, '', actorName)
    }
  }

  writeStoredSuppliers(suppliers.filter((s) => s.id !== supplierId))
  return { deletedName: target.name }
}

export function exportSuppliersToCsv(suppliers = []) {
  // Intentionally excludes sensitive banking credentials (account numbers, IFSC)
  const headers = [
    'Supplier Code',
    'Supplier Name',
    'Type',
    'Primary Contact',
    'Email',
    'Phone',
    'City',
    'State',
    'GSTIN',
    'PAN',
    'Payment Terms',
    'Products Supplied',
    'Preferred',
    'Status',
  ]

  const escapeCsv = (val) => {
    const str = String(val ?? '')
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`
    }
    return str
  }

  const rows = suppliers.map((sup) =>
    [
      sup.code,
      sup.name,
      sup.supplierType,
      sup.primaryContactName,
      sup.email,
      sup.phone,
      sup.city,
      sup.state,
      sup.gstin || '',
      sup.panNumber || '',
      sup.paymentTerms,
      sup.productCount ?? 0,
      sup.isPreferred ? 'Yes' : 'No',
      sup.status,
    ]
      .map(escapeCsv)
      .join(','),
  )

  const csvContent = [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stockflow-suppliers-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
