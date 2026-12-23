import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertBanner,
  Badge,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { PAYMENT_METHODS, PAYMENT_TYPES } from '@/data/mockPayments'
import { listPayableInvoices } from '@/services/paymentService'
import { getInvoicePaymentBadgeTone } from '@/utils/invoiceValidation'
import { getPaymentTypeTone } from '@/utils/paymentValidation'

function buildInitialPaymentForm(editingPayment, initialType = 'Customer Payment') {
  if (editingPayment) {
    return {
      paymentType: editingPayment.paymentType,
      invoiceId: editingPayment.invoiceId,
      paymentDate: editingPayment.paymentDate || new Date().toISOString().slice(0, 10),
      amount: String(editingPayment.amount ?? ''),
      paymentMethod: editingPayment.paymentMethod || PAYMENT_METHODS[0],
      referenceNumber: editingPayment.referenceNumber || '',
      notes: editingPayment.notes || '',
    }
  }

  const payable = listPayableInvoices(initialType)
  const firstInv = payable[0] || null
  return {
    paymentType: initialType,
    invoiceId: firstInv?.id || '',
    paymentDate: new Date().toISOString().slice(0, 10),
    amount: firstInv ? String(firstInv.outstandingAmount ?? '') : '',
    paymentMethod: PAYMENT_METHODS[0],
    referenceNumber: '',
    notes: '',
  }
}

export function PaymentFormModal({
  open,
  payment,
  defaultType = 'Customer Payment',
  onClose,
  onSave,
}) {
  const isEdit = Boolean(payment)
  const [formData, setFormData] = useState(() =>
    buildInitialPaymentForm(payment, defaultType),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const payableInvoices = useMemo(
    () => listPayableInvoices(formData.paymentType, payment?.invoiceId || null),
    [formData.paymentType, payment?.invoiceId],
  )

  const selectedInvoice = useMemo(
    () => payableInvoices.find((inv) => inv.id === formData.invoiceId) || null,
    [payableInvoices, formData.invoiceId],
  )

  const maxAllowed = useMemo(() => {
    if (!selectedInvoice) return 0
    const priorCredit =
      isEdit && payment?.invoiceId === selectedInvoice.id
        ? Number(payment.amount) || 0
        : 0
    return Math.round(((Number(selectedInvoice.outstandingAmount) || 0) + priorCredit) * 100) / 100
  }, [selectedInvoice, isEdit, payment])

  const isCustomerPayment = formData.paymentType === 'Customer Payment'

  const handleTypeChange = (event) => {
    const nextType = event.target.value
    const nextList = listPayableInvoices(nextType)
    const firstInv = nextList[0] || null
    setFormData((prev) => ({
      ...prev,
      paymentType: nextType,
      invoiceId: firstInv?.id || '',
      amount: firstInv ? String(firstInv.outstandingAmount ?? '') : '',
    }))
    setErrors({})
    setSubmitError('')
  }

  const handleInvoiceChange = (event) => {
    const nextId = event.target.value
    const inv = payableInvoices.find((i) => i.id === nextId)
    setFormData((prev) => ({
      ...prev,
      invoiceId: nextId,
      amount: inv ? String(inv.outstandingAmount ?? '') : '',
    }))
    setErrors((prev) => ({ ...prev, invoiceId: '', amount: '' }))
    setSubmitError('')
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    try {
      onSave(formData, payment?.id || null)
    } catch (error) {
      if (error.validationErrors) {
        setErrors(error.validationErrors)
      }
      setSubmitError(error.message || 'Unable to save payment.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit Payment ${payment.id}` : 'Record Payment'}
      description={
        isCustomerPayment
          ? 'Record money received from a customer against a Sales Invoice.'
          : 'Record money paid to a supplier against a Purchase Invoice.'
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="payment-record-form">
            {isEdit ? 'Save Payment Changes' : 'Record Payment'}
          </Button>
        </>
      }
    >
      <form id="payment-record-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <AlertBanner
            tone="error"
            message={submitError}
            onDismiss={() => setSubmitError('')}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="pay-type"
            label="Payment Type"
            required
            disabled={isEdit}
            value={formData.paymentType}
            onChange={handleTypeChange}
            error={errors.paymentType}
            options={PAYMENT_TYPES.map((t) => ({
              value: t,
              label:
                t === 'Customer Payment'
                  ? 'Customer Payment (Money Received)'
                  : 'Supplier Payment (Money Paid)',
            }))}
          />

          <Select
            id="pay-invoice"
            label={isCustomerPayment ? 'Select Sales Invoice' : 'Select Purchase Invoice'}
            required
            disabled={isEdit}
            value={formData.invoiceId}
            onChange={handleInvoiceChange}
            error={errors.invoiceId}
            options={[
              {
                value: '',
                label:
                  payableInvoices.length > 0
                    ? 'Select an unpaid/partial invoice...'
                    : 'No open invoices with remaining balance',
              },
              ...payableInvoices.map((inv) => ({
                value: inv.id,
                label: `${inv.invoiceNumber} — ${inv.partyName} (Due: ₹${Number(
                  inv.outstandingAmount || 0,
                ).toLocaleString('en-IN')})`,
              })),
            ]}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="pay-party-name"
            label={isCustomerPayment ? 'Customer Name' : 'Supplier Name'}
            readOnly
            value={selectedInvoice?.partyName || '—'}
            className="bg-slate-100/80 text-slate-700"
          />

          <FormField
            id="pay-invoice-number"
            label="Invoice Number"
            readOnly
            value={selectedInvoice?.invoiceNumber || '—'}
            className="bg-slate-100/80 font-mono text-slate-700"
          />
        </div>

        {selectedInvoice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-slate-600">
              <span>
                Invoice Total:{' '}
                <strong className="font-mono text-slate-900">
                  {formatCurrencyINR(selectedInvoice.grandTotal)}
                </strong>
              </span>
              <span>
                Max Payable:{' '}
                <strong className="font-mono text-amber-700">
                  {formatCurrencyINR(maxAllowed)}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setFormData((prev) => ({ ...prev, amount: String(maxAllowed) }))
                setErrors((prev) => ({ ...prev, amount: '' }))
              }}
              className="font-semibold text-teal-700 hover:underline cursor-pointer"
            >
              Fill Full Balance
            </button>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="pay-date"
            label="Payment Date"
            type="date"
            required
            value={formData.paymentDate}
            onChange={handleFieldChange('paymentDate')}
            error={errors.paymentDate}
          />

          <FormField
            id="pay-amount"
            label={isCustomerPayment ? 'Amount Received (₹)' : 'Amount Paid (₹)'}
            type="number"
            min="0.01"
            step="0.01"
            placeholder="0.00"
            required
            value={formData.amount}
            onChange={handleFieldChange('amount')}
            error={errors.amount}
          />

          <Select
            id="pay-method"
            label="Payment Method"
            required
            value={formData.paymentMethod}
            onChange={handleFieldChange('paymentMethod')}
            error={errors.paymentMethod}
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />
        </div>

        <FormField
          id="pay-ref"
          label="Transaction / Reference Number (Optional)"
          placeholder="e.g. UPI-881204 / NEFT-2026-441"
          value={formData.referenceNumber}
          onChange={handleFieldChange('referenceNumber')}
          error={errors.referenceNumber}
        />

        <div className="space-y-1.5">
          <label htmlFor="pay-notes" className="block text-[13px] font-medium text-slate-700">
            Notes (Optional)
          </label>
          <textarea
            id="pay-notes"
            rows={2}
            value={formData.notes}
            onChange={handleFieldChange('notes')}
            placeholder="Settlement remarks..."
            className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/8"
          />
        </div>
      </form>
    </Modal>
  )
}

export function PaymentDetailModal({ open, payment, basePath = '/admin', onClose }) {
  if (!payment) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Payment ${payment.id}`}
      description="Payment transaction details and linked invoice balance"
      size="md"
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              {payment.paymentType === 'Customer Payment'
                ? 'Customer (Money Received)'
                : 'Supplier (Money Paid)'}
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-950">{payment.partyName}</p>
          </div>
          <Badge tone={getPaymentTypeTone(payment.paymentType)} dot>
            {payment.paymentType}
          </Badge>
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 p-3.5">
          <div>
            <span className="text-slate-400">Amount</span>
            <p className="mt-0.5 font-mono text-base font-bold text-slate-950">
              {formatCurrencyINR(payment.amount)}
            </p>
          </div>
          <div>
            <span className="text-slate-400">Payment Date</span>
            <p className="mt-0.5 font-medium text-slate-900">{payment.paymentDate}</p>
          </div>
          <div>
            <span className="text-slate-400">Payment Method</span>
            <p className="mt-0.5 font-medium text-slate-900">{payment.paymentMethod}</p>
          </div>
          <div>
            <span className="text-slate-400">Reference Number</span>
            <p className="mt-0.5 font-mono text-slate-800">
              {payment.referenceNumber || '—'}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Linked Invoice</span>
            <Link
              to={`${basePath}/invoices/${payment.invoiceId}`}
              onClick={onClose}
              className="font-mono font-semibold text-teal-700 hover:underline"
            >
              {payment.invoiceNumber}
            </Link>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Invoice Payment Status</span>
            <Badge tone={getInvoicePaymentBadgeTone(payment.invoicePaymentStatus)} dot>
              {payment.invoicePaymentStatus}
            </Badge>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Remaining Balance</span>
            <span className="font-mono font-semibold text-slate-950">
              {formatCurrencyINR(payment.invoiceRemainingBalance)}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500">Reconciliation</span>
            <span className="font-medium text-slate-800">
              {payment.isReconciled ? 'Reconciled (Locked)' : 'Pending Reconciliation (Editable)'}
            </span>
          </div>
        </div>

        {payment.notes && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Notes
            </p>
            <p className="mt-1 text-slate-700">{payment.notes}</p>
          </div>
        )}
      </div>
    </Modal>
  )
}

export function DeletePaymentModal({ open, payment, onClose, onConfirm }) {
  if (!payment) return null

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Delete Payment ${payment.id}?`}
      description="This reverses the payment amount back onto the linked invoice balance."
      size="sm"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={() => onConfirm(payment)}>
            Delete Payment
          </Button>
        </>
      }
    >
      <p className="text-xs leading-relaxed text-slate-600">
        Deleting payment <strong className="font-mono">{payment.id}</strong> (
        <strong className="font-mono">{formatCurrencyINR(payment.amount)}</strong>) for invoice{' '}
        <strong className="font-mono">{payment.invoiceNumber}</strong> will restore the remaining
        balance and update the invoice payment status automatically.
      </p>
    </Modal>
  )
}
