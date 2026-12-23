import { EXPENSE_PAYMENT_STATUSES } from '../data/mockExpenses.js'
import { PAYMENT_METHODS } from '../data/mockPayments.js'
import { roundGstCurrency } from './gstUtils.js'

export function getExpenseStatusTone(status) {
  return status === 'Paid' ? 'success' : 'warning'
}

export function validateExpenseForm(formData, availableCategories = []) {
  const errors = {}

  const title = (formData.title || '').trim()
  if (!title || title.length < 2) {
    errors.title = 'Expense title must be at least 2 characters.'
  }

  const category = (formData.category || '').trim()
  if (!category) {
    errors.category = 'Please select an expense category.'
  } else if (
    availableCategories.length > 0 &&
    !availableCategories.some((c) => c.toLowerCase() === category.toLowerCase())
  ) {
    errors.category = 'Select a valid expense category.'
  }

  const amount = roundGstCurrency(formData.amount)
  if (!Number.isFinite(amount) || amount <= 0) {
    errors.amount = 'Amount must be greater than zero.'
  }

  if (!formData.expenseDate) {
    errors.expenseDate = 'Expense date is required.'
  }

  if (!formData.paymentMethod || !PAYMENT_METHODS.includes(formData.paymentMethod)) {
    errors.paymentMethod = 'Select a valid payment method.'
  }

  if (
    formData.paymentStatus &&
    !EXPENSE_PAYMENT_STATUSES.includes(formData.paymentStatus)
  ) {
    errors.paymentStatus = 'Select a valid payment status.'
  }

  return errors
}
