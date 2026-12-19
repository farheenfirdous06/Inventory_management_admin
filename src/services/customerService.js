import {
  readStoredCustomers,
  writeStoredCustomers,
} from '../data/mockCustomers.js'
import {
  readStoredInvoices,
  readStoredSalesOrders,
} from '../data/mockSales.js'
import { validateCustomerForm } from '../utils/salesValidation.js'

let customerCounter = 0
function nextCustomerId() {
  customerCounter += 1
  return `CUS-${Date.now().toString().slice(-4)}-${customerCounter}`
}

function enrichCustomer(customer, allOrders, allInvoices) {
  const customerOrders = allOrders.filter((o) => o.customerId === customer.id)
  const customerInvoices = allInvoices.filter((inv) => inv.customerId === customer.id)

  const activeOrders = customerOrders.filter((o) => o.status !== 'Cancelled')
  const totalPurchases = Math.round(
    activeOrders.reduce((sum, o) => sum + (o.pricing?.grandTotal || 0), 0) * 100,
  ) / 100
  const totalPaid = Math.round(
    activeOrders.reduce((sum, o) => sum + (o.amountPaid || 0), 0) * 100,
  ) / 100
  const outstandingBalance = Math.round(
    activeOrders.reduce((sum, o) => sum + (o.remainingBalance || 0), 0) * 100,
  ) / 100

  return {
    ...customer,
    locationLabel: [customer.city, customer.state].filter(Boolean).join(', ') || customer.country || '—',
    orderCount: customerOrders.length,
    invoiceCount: customerInvoices.length,
    totalPurchases,
    totalPaid,
    outstandingBalance,
    lastOrderDate: customerOrders[0]?.orderDate || null,
  }
}

export function listCustomers() {
  const raw = readStoredCustomers()
  const orders = readStoredSalesOrders()
  const invoices = readStoredInvoices()
  return raw.map((c) => enrichCustomer(c, orders, invoices))
}

export function listSelectableCustomersForSales() {
  return listCustomers().filter((c) => c.status === 'Active')
}

export function getCustomerById(customerId) {
  return listCustomers().find((c) => c.id === customerId) || null
}

export function getCustomerOrders(customerId) {
  return readStoredSalesOrders()
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => (b.orderDate || '').localeCompare(a.orderDate || ''))
}

export function getCustomerInvoices(customerId) {
  return readStoredInvoices()
    .filter((inv) => inv.customerId === customerId)
    .sort((a, b) => (b.invoiceDate || '').localeCompare(a.invoiceDate || ''))
}

export function generateNextCustomerCode(name = 'CUS') {
  const prefix = (name || 'CUS')
    .replace(/[^A-Za-z]/g, '')
    .slice(0, 3)
    .toUpperCase()
    .padEnd(3, 'X')
  const digits = Math.floor(100 + Math.random() * 900)
  return `CUS-${prefix}-${digits}`
}

export function createCustomer(payload) {
  const existing = readStoredCustomers()
  const errors = validateCustomerForm(payload, existing, null)
  if (Object.keys(errors).length > 0) {
    const first = Object.values(errors)[0]
    throw new Error(first)
  }

  const now = new Date().toISOString()
  const normalizedCode = payload.code.trim().toUpperCase()
  const composed = [
    payload.city,
    payload.state,
    payload.pinCode ? `- ${payload.pinCode}` : '',
    payload.country || 'India',
  ]
    .map((p) => (p || '').trim())
    .filter(Boolean)
    .join(', ')
    .replace(/,\s*-/g, ' -')

  const billingAddress = (payload.billingAddress || '').trim() || composed
  const shippingAddress = payload.sameAsBilling
    ? billingAddress
    : (payload.shippingAddress || '').trim() || billingAddress

  const newCustomer = {
    id: nextCustomerId(),
    name: payload.name.trim(),
    code: normalizedCode,
    customerType: payload.customerType || 'Business',
    companyName: (payload.companyName || '').trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    altPhone: (payload.altPhone || '').trim(),
    gstin: (payload.gstin || '').trim().toUpperCase(),
    country: (payload.country || 'India').trim(),
    state: (payload.state || '').trim(),
    city: payload.city.trim(),
    pinCode: (payload.pinCode || '').trim(),
    billingAddress,
    shippingAddress,
    sameAsBilling: Boolean(payload.sameAsBilling),
    notes: (payload.notes || '').trim(),
    status: payload.status || 'Active',
    createdAt: now,
    updatedAt: now,
  }

  writeStoredCustomers([newCustomer, ...existing])
  return getCustomerById(newCustomer.id)
}

export function updateCustomer(customerId, payload) {
  const existing = readStoredCustomers()
  const index = existing.findIndex((c) => c.id === customerId)
  if (index === -1) throw new Error('Customer not found.')

  const errors = validateCustomerForm(payload, existing, customerId)
  if (Object.keys(errors).length > 0) {
    throw new Error(Object.values(errors)[0])
  }

  const target = existing[index]
  const billingAddress = (payload.billingAddress || '').trim() || target.billingAddress
  const shippingAddress = payload.sameAsBilling
    ? billingAddress
    : (payload.shippingAddress || '').trim() || billingAddress

  const updated = {
    ...target,
    name: payload.name.trim(),
    code: payload.code.trim().toUpperCase(),
    customerType: payload.customerType || target.customerType,
    companyName: (payload.companyName || '').trim(),
    email: payload.email.trim(),
    phone: payload.phone.trim(),
    altPhone: (payload.altPhone || '').trim(),
    gstin: (payload.gstin || '').trim().toUpperCase(),
    country: (payload.country || 'India').trim(),
    state: (payload.state || '').trim(),
    city: payload.city.trim(),
    pinCode: (payload.pinCode || '').trim(),
    billingAddress,
    shippingAddress,
    sameAsBilling: Boolean(payload.sameAsBilling),
    notes: (payload.notes || '').trim(),
    status: payload.status || target.status,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[index] = updated
  writeStoredCustomers(next)
  return getCustomerById(customerId)
}

export function toggleCustomerStatus(customerId) {
  const existing = readStoredCustomers()
  const index = existing.findIndex((c) => c.id === customerId)
  if (index === -1) throw new Error('Customer not found.')

  const nextStatus = existing[index].status === 'Active' ? 'Inactive' : 'Active'
  const next = [...existing]
  next[index] = {
    ...existing[index],
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  }
  writeStoredCustomers(next)
  return getCustomerById(customerId)
}

export function deleteCustomer(customerId) {
  const existing = readStoredCustomers()
  const target = existing.find((c) => c.id === customerId)
  if (!target) throw new Error('Customer not found.')

  const orders = readStoredSalesOrders().filter((o) => o.customerId === customerId)
  const invoices = readStoredInvoices().filter((inv) => inv.customerId === customerId)
  if (orders.length > 0 || invoices.length > 0) {
    throw new Error(
      `Cannot delete "${target.name}" because ${orders.length} sales order(s) / ${invoices.length} invoice(s) exist. Deactivate the customer instead to preserve historical records.`,
    )
  }

  writeStoredCustomers(existing.filter((c) => c.id !== customerId))
  return { deletedName: target.name }
}
