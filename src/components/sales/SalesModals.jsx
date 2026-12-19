import { useState } from 'react'
import { Ban, CreditCard, RotateCcw } from 'lucide-react'
import {
  AlertBanner,
  Button,
  FormField,
  Modal,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { RETURN_CONDITIONS, SALES_PAYMENT_METHODS } from '@/data/mockSales'
import { roundCurrency } from '@/utils/purchaseValidation'
import {
  validateSalesPaymentEntry,
  validateSalesReturnForm,
} from '@/utils/salesValidation'

export function RecordSalesPaymentModal({ order, onClose, onConfirmPayment }) {
  const [formData, setFormData] = useState(() => ({
    type: (order?.amountPaid || 0) === 0 ? 'Advance' : 'Partial Payment',
    amount: order?.remainingBalance ? String(order.remainingBalance) : '',
    date: new Date().toISOString().slice(0, 10),
    method: order?.paymentMethod || SALES_PAYMENT_METHODS[0],
    referenceNumber: '',
    notes: '',
  }))
  const [errors, setErrors] = useState({})

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateSalesPaymentEntry(order, formData)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onConfirmPayment(order.id, formData)
    } catch (err) {
      setErrors({ form: err.message || 'Unable to record payment.' })
    }
  }

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title="Record Customer Payment"
      description={order ? `${order.orderNumber} • ${order.customerName}` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="sales-payment-form">
            <CreditCard className="h-3.5 w-3.5" />
            Save Payment
          </Button>
        </>
      }
    >
      {order && (
        <form id="sales-payment-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.form && <AlertBanner tone="error" message={errors.form} />}

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-center text-xs">
            <div>
              <p className="text-[10px] text-slate-500">Grand Total</p>
              <p className="font-mono font-semibold text-slate-900">
                {formatCurrencyINR(order.grandTotal)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Collected</p>
              <p className="font-mono font-semibold text-emerald-700">
                {formatCurrencyINR(order.amountPaid || 0)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Outstanding</p>
              <p className="font-mono font-semibold text-amber-700">
                {formatCurrencyINR(order.remainingBalance || 0)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="spay-type"
              label="Payment Type"
              value={formData.type}
              onChange={(e) => setFormData((p) => ({ ...p, type: e.target.value }))}
              options={[
                { value: 'Advance', label: 'Advance Payment' },
                { value: 'Partial Payment', label: 'Partial Payment' },
                { value: 'Full Payment', label: 'Full Payment' },
              ]}
            />
            <FormField
              id="spay-amount"
              label="Amount Received (₹)"
              type="number"
              min="1"
              step="0.01"
              required
              value={formData.amount}
              onChange={(e) => {
                setFormData((p) => ({ ...p, amount: e.target.value }))
                setErrors({})
              }}
              error={errors.amount}
              rightAction={
                <button
                  type="button"
                  onClick={() => {
                    setFormData((p) => ({
                      ...p,
                      amount: String(order.remainingBalance || 0),
                      type: 'Full Payment',
                    }))
                    setErrors({})
                  }}
                  className="text-[11px] font-semibold text-teal-700 cursor-pointer"
                >
                  Collect Full
                </button>
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="spay-date"
              label="Payment Date"
              type="date"
              required
              value={formData.date}
              onChange={(e) => setFormData((p) => ({ ...p, date: e.target.value }))}
              error={errors.date}
            />
            <Select
              id="spay-method"
              label="Payment Method"
              value={formData.method}
              onChange={(e) => setFormData((p) => ({ ...p, method: e.target.value }))}
              options={SALES_PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>

          <FormField
            id="spay-ref"
            label="Transaction / Reference Number"
            placeholder="e.g. UTR-88291042"
            value={formData.referenceNumber}
            onChange={(e) => setFormData((p) => ({ ...p, referenceNumber: e.target.value }))}
          />
        </form>
      )}
    </Modal>
  )
}

export function CancelSalesOrderModal({ order, onClose, onConfirmCancel }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleConfirm = () => {
    if (!reason.trim() || reason.trim().length < 3) {
      setError('Please provide a cancellation reason.')
      return
    }
    try {
      onConfirmCancel(order.id, reason.trim())
    } catch (err) {
      setError(err.message || 'Unable to cancel order.')
    }
  }

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title="Cancel Sales Order"
      description={order ? `${order.orderNumber} • ${order.customerName}` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Keep Order
          </Button>
          <Button variant="danger" onClick={handleConfirm}>
            <Ban className="h-3.5 w-3.5" />
            Confirm Cancellation
          </Button>
        </>
      }
    >
      {order && (
        <div className="space-y-4 text-xs text-slate-600">
          {error && <AlertBanner tone="error" message={error} />}
          <p>
            {order.stockState === 'reserved'
              ? 'Cancelling this order will immediately release all reserved stock back to available inventory.'
              : 'Cancelling this order will stop fulfillment and mark any linked invoice as Cancelled.'}
          </p>
          <div className="space-y-1.5">
            <label htmlFor="so-cancel-reason" className="block text-[13px] font-medium text-slate-700">
              Cancellation Reason *
            </label>
            <textarea
              id="so-cancel-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError('')
              }}
              placeholder="e.g. Customer changed delivery schedule..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900"
            />
          </div>
        </div>
      )}
    </Modal>
  )
}

export function SalesReturnModal({ order, onClose, onConfirmReturn }) {
  const [lines, setLines] = useState(() =>
    (order?.items || []).map((item) => ({
      lineId: item.lineId,
      productName: item.productName,
      sku: item.sku,
      orderedQty: item.orderedQty,
      previouslyReturned: item.returnedQty || 0,
      eligible: Math.max(0, (item.orderedQty || 0) - (item.returnedQty || 0)),
      sellingPrice: item.sellingPrice,
      discountPercent: item.discountPercent || 0,
      taxPercent: item.taxPercent || 0,
      returnQty: '0',
      condition: 'Good',
    })),
  )
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [reason, setReason] = useState('')
  const [refundMethod, setRefundMethod] = useState('Bank Transfer')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  const estimatedRefund = roundCurrency(
    lines.reduce((sum, l) => {
      const qty = Number(l.returnQty) || 0
      if (qty <= 0) return sum
      const unitNet =
        l.sellingPrice * (1 - l.discountPercent / 100) * (1 + l.taxPercent / 100)
      return sum + unitNet * qty
    }, 0),
  )

  const handleSubmit = (event) => {
    event.preventDefault()
    const payload = {
      returnDate,
      reason,
      refundMethod,
      notes,
      condition: lines.find((l) => Number(l.returnQty) > 0)?.condition || 'Good',
      refundAmount: estimatedRefund,
      lines: lines.map((l) => ({
        lineId: l.lineId,
        returnQty: Number(l.returnQty) || 0,
        condition: l.condition,
      })),
    }
    const validation = validateSalesReturnForm(order, payload.lines, payload)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onConfirmReturn(order.id, payload)
    } catch (err) {
      setErrors({ form: err.message || 'Unable to process sales return.' })
    }
  }

  return (
    <Modal
      open={Boolean(order)}
      onClose={onClose}
      title="Process Sales Return & Refund"
      description={order ? `${order.orderNumber} • ${order.customerName}` : ''}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="sales-return-form">
            <RotateCcw className="h-3.5 w-3.5" />
            Confirm Return ({formatCurrencyINR(estimatedRefund)})
          </Button>
        </>
      }
    >
      {order && (
        <form id="sales-return-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.form && <AlertBanner tone="error" message={errors.form} />}

          <div className="grid gap-4 sm:grid-cols-3">
            <FormField
              id="ret-date"
              label="Return Date"
              type="date"
              required
              value={returnDate}
              onChange={(e) => setReturnDate(e.target.value)}
              error={errors.returnDate}
            />
            <Select
              id="ret-method"
              label="Refund Method"
              value={refundMethod}
              onChange={(e) => setRefundMethod(e.target.value)}
              options={SALES_PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
            <FormField
              id="ret-reason"
              label="Return Reason"
              required
              placeholder="e.g. Damaged transit / Surplus"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setErrors({})
              }}
              error={errors.reason}
            />
          </div>

          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell className="text-right">Delivered</TableHeaderCell>
              <TableHeaderCell className="text-right">Prev. Ret.</TableHeaderCell>
              <TableHeaderCell className="text-right">Eligible</TableHeaderCell>
              <TableHeaderCell className="text-right">Return Qty</TableHeaderCell>
              <TableHeaderCell>Condition</TableHeaderCell>
            </TableHead>
            <TableBody>
              {lines.map((line) => (
                <TableRow key={line.lineId}>
                  <TableCell className="min-w-[160px]">
                    <p className="text-xs font-semibold text-slate-900">{line.productName}</p>
                    <p className="font-mono text-[11px] text-slate-400">{line.sku}</p>
                    {errors.lineErrors?.[line.lineId] && (
                      <p className="text-[11px] text-rose-600">{errors.lineErrors[line.lineId]}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{line.orderedQty}</TableCell>
                  <TableCell className="text-right font-mono text-xs text-slate-500">
                    {line.previouslyReturned}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-teal-700">
                    {line.eligible}
                  </TableCell>
                  <TableCell className="text-right">
                    <input
                      type="number"
                      min="0"
                      max={line.eligible}
                      disabled={line.eligible === 0}
                      value={line.returnQty}
                      onChange={(e) => {
                        const val = e.target.value
                        setLines((prev) =>
                          prev.map((l) => (l.lineId === line.lineId ? { ...l, returnQty: val } : l)),
                        )
                        setErrors({})
                      }}
                      className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                    />
                  </TableCell>
                  <TableCell>
                    <select
                      value={line.condition}
                      onChange={(e) => {
                        const val = e.target.value
                        setLines((prev) =>
                          prev.map((l) => (l.lineId === line.lineId ? { ...l, condition: val } : l)),
                        )
                      }}
                      className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-xs"
                    >
                      {RETURN_CONDITIONS.map((cond) => (
                        <option key={cond} value={cond}>
                          {cond}
                        </option>
                      ))}
                    </select>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <p className="text-[11px] text-slate-500">
            Note: Only items marked <strong>Good</strong> condition are added back to sellable stock. Damaged or Defective items are logged separately without inflating sellable inventory.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="ret-notes" className="block text-[13px] font-medium text-slate-700">
              Inspection / Refund Notes
            </label>
            <textarea
              id="ret-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Packaging inspection remarks..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs text-slate-900"
            />
          </div>
        </form>
      )}
    </Modal>
  )
}
