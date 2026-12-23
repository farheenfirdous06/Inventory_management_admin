import {
  EXPENSE_PAYMENT_STATUSES,
  readStoredExpenseCategories,
  readStoredExpenses,
  writeStoredExpenseCategories,
  writeStoredExpenses,
} from '../data/mockExpenses.js'
import { roundGstCurrency } from '../utils/gstUtils.js'
import { validateExpenseForm } from '../utils/expenseValidation.js'

export function generateNextExpenseId() {
  const existing = readStoredExpenses()
  const maxNum = existing.reduce((max, item) => {
    const match = /(\d+)$/.exec(item.id)
    const num = match ? Number(match[1]) : 8000
    return Math.max(max, num)
  }, 8008)
  return `EXP-2026-${maxNum + 1}`
}

export function listExpenseCategories() {
  return readStoredExpenseCategories()
}

export function addExpenseCategory(categoryName) {
  const cleaned = (categoryName || '').trim()
  if (cleaned.length < 2) {
    throw new Error('Category name must be at least 2 characters.')
  }
  const existing = readStoredExpenseCategories()
  const match = existing.find((c) => c.toLowerCase() === cleaned.toLowerCase())
  if (match) return match

  const next = [...existing, cleaned]
  writeStoredExpenseCategories(next)
  return cleaned
}

export function listExpenses({
  search = '',
  category = 'All',
  paymentStatus = 'All',
  dateFrom = '',
  dateTo = '',
} = {}) {
  const all = readStoredExpenses()
  const q = search.trim().toLowerCase()

  return all
    .filter((exp) => {
      if (category !== 'All' && exp.category !== category) return false
      if (paymentStatus !== 'All' && exp.paymentStatus !== paymentStatus) return false
      if (dateFrom && (exp.expenseDate || '') < dateFrom) return false
      if (dateTo && (exp.expenseDate || '') > dateTo) return false
      if (q) {
        const hay = `${exp.id} ${exp.title}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })
    .sort(
      (a, b) =>
        (b.expenseDate || '').localeCompare(a.expenseDate || '') ||
        b.id.localeCompare(a.id),
    )
}

export function getExpenseStats(referenceDate = new Date()) {
  const all = readStoredExpenses()
  const currentMonthPrefix = referenceDate.toISOString().slice(0, 7)

  const totalExpenses = roundGstCurrency(
    all.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0),
  )
  const paidItems = all.filter((exp) => exp.paymentStatus === 'Paid')
  const pendingItems = all.filter((exp) => exp.paymentStatus === 'Pending')
  const monthItems = all.filter((exp) =>
    (exp.expenseDate || '').startsWith(currentMonthPrefix),
  )

  return {
    totalCount: all.length,
    totalExpenses,
    paidCount: paidItems.length,
    paidExpenses: roundGstCurrency(
      paidItems.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0),
    ),
    pendingCount: pendingItems.length,
    pendingExpenses: roundGstCurrency(
      pendingItems.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0),
    ),
    thisMonthCount: monthItems.length,
    thisMonthExpenses: roundGstCurrency(
      monthItems.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0),
    ),
    currentMonthPrefix,
  }
}

export function getExpenseById(expenseId) {
  return readStoredExpenses().find((exp) => exp.id === expenseId) || null
}

export function createExpense(payload) {
  const categories = readStoredExpenseCategories()
  const resolvedCategory = (payload.category || '').trim()

  const errors = validateExpenseForm(payload, categories)
  if (Object.keys(errors).length > 0) {
    const msg = Object.values(errors)[0]
    const err = new Error(msg)
    err.validationErrors = errors
    throw err
  }

  const now = new Date().toISOString()
  const newExpense = {
    id: generateNextExpenseId(),
    title: payload.title.trim(),
    category: resolvedCategory,
    amount: roundGstCurrency(payload.amount),
    expenseDate: payload.expenseDate,
    paymentMethod: payload.paymentMethod,
    paymentStatus: payload.paymentStatus || 'Pending',
    description: (payload.description || '').trim(),
    receipt: payload.receipt || null,
    createdAt: now,
    updatedAt: now,
  }

  const existing = readStoredExpenses()
  writeStoredExpenses([newExpense, ...existing])
  return newExpense
}

export function updateExpense(expenseId, payload) {
  const existing = readStoredExpenses()
  const idx = existing.findIndex((exp) => exp.id === expenseId)
  if (idx === -1) throw new Error('Expense record not found.')

  const categories = readStoredExpenseCategories()
  const errors = validateExpenseForm(payload, categories)
  if (Object.keys(errors).length > 0) {
    const msg = Object.values(errors)[0]
    const err = new Error(msg)
    err.validationErrors = errors
    throw err
  }

  const updated = {
    ...existing[idx],
    title: payload.title.trim(),
    category: payload.category.trim(),
    amount: roundGstCurrency(payload.amount),
    expenseDate: payload.expenseDate,
    paymentMethod: payload.paymentMethod,
    paymentStatus: payload.paymentStatus || existing[idx].paymentStatus,
    description: (payload.description ?? '').trim(),
    receipt: payload.receipt !== undefined ? payload.receipt : existing[idx].receipt,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredExpenses(next)
  return updated
}

export function updateExpenseStatus(expenseId, nextStatus) {
  if (!EXPENSE_PAYMENT_STATUSES.includes(nextStatus)) {
    throw new Error('Invalid expense payment status.')
  }
  const existing = readStoredExpenses()
  const idx = existing.findIndex((exp) => exp.id === expenseId)
  if (idx === -1) throw new Error('Expense record not found.')

  const updated = {
    ...existing[idx],
    paymentStatus: nextStatus,
    updatedAt: new Date().toISOString(),
  }

  const next = [...existing]
  next[idx] = updated
  writeStoredExpenses(next)
  return updated
}

export function deleteExpense(expenseId) {
  const existing = readStoredExpenses()
  const target = existing.find((exp) => exp.id === expenseId)
  if (!target) throw new Error('Expense record not found.')

  writeStoredExpenses(existing.filter((exp) => exp.id !== expenseId))
  return { deletedId: target.id, title: target.title }
}
