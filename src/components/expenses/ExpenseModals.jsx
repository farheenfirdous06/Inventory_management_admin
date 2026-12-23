import { useState } from 'react'
import { CheckCircle2, FileText, Paperclip, Plus, Trash2, Upload } from 'lucide-react'
import {
  AlertBanner,
  Badge,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { EXPENSE_PAYMENT_STATUSES } from '@/data/mockExpenses'
import { PAYMENT_METHODS } from '@/data/mockPayments'
import { addExpenseCategory, listExpenseCategories } from '@/services/expenseService'
import { getExpenseStatusTone } from '@/utils/expenseValidation'

function buildInitialExpenseForm(expense, categories) {
  if (expense) {
    return {
      title: expense.title || '',
      category: expense.category || categories[0] || '',
      amount: String(expense.amount ?? ''),
      expenseDate: expense.expenseDate || new Date().toISOString().slice(0, 10),
      paymentMethod: expense.paymentMethod || PAYMENT_METHODS[0],
      paymentStatus: expense.paymentStatus || 'Pending',
      description: expense.description || '',
      receipt: expense.receipt || null,
    }
  }

  return {
    title: '',
    category: categories[0] || '',
    amount: '',
    expenseDate: new Date().toISOString().slice(0, 10),
    paymentMethod: PAYMENT_METHODS[0],
    paymentStatus: 'Pending',
    description: '',
    receipt: null,
  }
}

export function ExpenseFormModal({ open, expense, onClose, onSave }) {
  const isEdit = Boolean(expense)
  const [categories, setCategories] = useState(() => listExpenseCategories())
  const [formData, setFormData] = useState(() =>
    buildInitialExpenseForm(expense, listExpenseCategories()),
  )
  const [addingCategory, setAddingCategory] = useState(false)
  const [customCategoryName, setCustomCategoryName] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
  }

  const handleAddCustomCategory = () => {
    try {
      const added = addExpenseCategory(customCategoryName)
      const updatedList = listExpenseCategories()
      setCategories(updatedList)
      setFormData((prev) => ({ ...prev, category: added }))
      setErrors((prev) => ({ ...prev, category: '' }))
      setCustomCategoryName('')
      setAddingCategory(false)
    } catch (error) {
      setSubmitError(error.message || 'Unable to add category.')
    }
  }

  const handleReceiptChange = (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const sizeLabel = `${Math.max(1, Math.round(file.size / 1024))} KB`
    if (file.type.startsWith('image/') && typeof FileReader !== 'undefined') {
      const reader = new FileReader()
      reader.onload = () => {
        setFormData((prev) => ({
          ...prev,
          receipt: {
            name: file.name,
            sizeLabel,
            mimeType: file.type,
            previewUrl: typeof reader.result === 'string' ? reader.result : '',
          },
        }))
      }
      reader.readAsDataURL(file)
    } else {
      setFormData((prev) => ({
        ...prev,
        receipt: {
          name: file.name,
          sizeLabel,
          mimeType: file.type || 'application/octet-stream',
          previewUrl: '',
        },
      }))
    }
    event.target.value = ''
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    try {
      onSave(formData, expense?.id || null)
    } catch (error) {
      if (error.validationErrors) {
        setErrors(error.validationErrors)
      }
      setSubmitError(error.message || 'Unable to save expense.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Expense ${expense.id}` : 'Add Expense'}
      description={
        isEdit
          ? 'Update expense details, category, payment status, or receipt attachment.'
          : 'Record an operational business expense.'
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="expense-form">
            {isEdit ? 'Save Changes' : 'Save Expense'}
          </Button>
        </>
      }
    >
      <form id="expense-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <AlertBanner
            tone="error"
            message={submitError}
            onDismiss={() => setSubmitError('')}
          />
        )}

        <FormField
          id="exp-title"
          label="Expense Title"
          placeholder="e.g. Warehouse Monthly Rent"
          required
          value={formData.title}
          onChange={handleFieldChange('title')}
          error={errors.title}
        />

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Select
              id="exp-category"
              label="Category"
              required
              value={formData.category}
              onChange={handleFieldChange('category')}
              error={errors.category}
              options={categories.map((c) => ({ value: c, label: c }))}
            />
            {!addingCategory ? (
              <button
                type="button"
                onClick={() => setAddingCategory(true)}
                className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:underline cursor-pointer"
              >
                <Plus className="h-3 w-3" />
                Add new category
              </button>
            ) : (
              <div className="mt-2 flex items-center gap-1.5">
                <input
                  type="text"
                  value={customCategoryName}
                  onChange={(e) => setCustomCategoryName(e.target.value)}
                  placeholder="New category name..."
                  className="h-8 flex-1 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-900"
                />
                <Button type="button" size="xs" onClick={handleAddCustomCategory}>
                  Add
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  onClick={() => {
                    setAddingCategory(false)
                    setCustomCategoryName('')
                  }}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>

          <FormField
            id="exp-amount"
            label="Amount (₹)"
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            required
            value={formData.amount}
            onChange={handleFieldChange('amount')}
            error={errors.amount}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="exp-date"
            label="Expense Date"
            type="date"
            required
            value={formData.expenseDate}
            onChange={handleFieldChange('expenseDate')}
            error={errors.expenseDate}
          />

          <Select
            id="exp-method"
            label="Payment Method"
            required
            value={formData.paymentMethod}
            onChange={handleFieldChange('paymentMethod')}
            error={errors.paymentMethod}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />

          <Select
            id="exp-status"
            label="Payment Status"
            required
            value={formData.paymentStatus}
            onChange={handleFieldChange('paymentStatus')}
            error={errors.paymentStatus}
            options={EXPENSE_PAYMENT_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="exp-desc" className="block text-[13px] font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="exp-desc"
            rows={2}
            value={formData.description}
            onChange={handleFieldChange('description')}
            placeholder="Notes about this expense..."
            className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/8"
          />
        </div>

        {/* Optional Receipt Attachment */}
        <div className="space-y-2">
          <label className="block text-[13px] font-medium text-slate-700">
            Receipt Attachment (Optional)
          </label>
          <div className="flex flex-wrap items-center gap-3">
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              <Upload className="h-3.5 w-3.5 text-slate-500" />
              <span>{formData.receipt ? 'Replace Receipt' : 'Upload Receipt'}</span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleReceiptChange}
                className="sr-only"
              />
            </label>

            {formData.receipt && (
              <div className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700">
                <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium">{formData.receipt.name}</span>
                <span className="text-slate-400">({formData.receipt.sizeLabel})</span>
                <button
                  type="button"
                  onClick={() => setFormData((prev) => ({ ...prev, receipt: null }))}
                  aria-label="Remove receipt"
                  className="text-slate-400 hover:text-rose-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          {formData.receipt?.previewUrl && (
            <img
              src={formData.receipt.previewUrl}
              alt="Receipt preview"
              className="max-h-36 rounded-lg border border-slate-200 object-contain"
            />
          )}
        </div>
      </form>
    </Modal>
  )
}

export function ExpenseDetailModal({
  open,
  expense,
  canUpdateStatus,
  onStatusChange,
  onClose,
}) {
  if (!expense) return null

  const nextStatus = expense.paymentStatus === 'Paid' ? 'Pending' : 'Paid'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={expense.title}
      description={`Expense ID: ${expense.id}`}
      size="md"
      footer={
        <>
          {canUpdateStatus && (
            <Button
              variant={expense.paymentStatus === 'Paid' ? 'outline' : 'primary'}
              size="sm"
              onClick={() => onStatusChange(expense, nextStatus)}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {expense.paymentStatus === 'Paid' ? 'Mark as Pending' : 'Mark as Paid'}
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Category
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-950">{expense.category}</p>
          </div>
          <Badge tone={getExpenseStatusTone(expense.paymentStatus)} dot>
            {expense.paymentStatus}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3.5">
          <div>
            <span className="text-slate-400">Amount</span>
            <p className="mt-0.5 font-mono text-base font-bold text-slate-950">
              {formatCurrencyINR(expense.amount)}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Expense Date</span>
            <p className="mt-0.5 font-medium text-slate-900">{expense.expenseDate}</p>
          </div>
          <div>
            <span className="text-slate-400">Payment Method</span>
            <p className="mt-0.5 font-medium text-slate-900">{expense.paymentMethod}</p>
          </div>
          <div>
            <span className="text-slate-400">Payment Status</span>
            <p className="mt-0.5 font-medium text-slate-900">{expense.paymentStatus}</p>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Description
          </p>
          <p className="mt-1 leading-relaxed text-slate-700">
            {expense.description || 'No description provided.'}
          </p>
        </div>

        {expense.receipt && (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <div className="flex items-center gap-2 text-slate-700">
              <FileText className="h-4 w-4 text-teal-600" />
              <span className="font-semibold">{expense.receipt.name}</span>
              <span className="text-slate-400">({expense.receipt.sizeLabel})</span>
            </div>
            {expense.receipt.previewUrl && (
              <img
                src={expense.receipt.previewUrl}
                alt="Expense receipt"
                className="max-h-44 rounded-lg border border-slate-200 object-contain"
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  )
}

export function DeleteExpenseModal({ open, expense, onClose, onConfirm }) {
  if (!expense) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Delete Expense ${expense.id}?`}
      description="This permanently removes the expense record from the ledger."
      size="sm"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={() => onConfirm(expense)}>
            Delete Expense
          </Button>
        </>
      }
    >
      <p className="text-xs leading-relaxed text-slate-600">
        Are you sure you want to delete <strong className="text-slate-900">{expense.title}</strong> (
        <strong className="font-mono">{formatCurrencyINR(expense.amount)}</strong>)?
      </p>
    </Modal>
  )
}
