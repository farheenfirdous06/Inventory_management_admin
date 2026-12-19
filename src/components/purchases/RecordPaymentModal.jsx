import { useState } from 'react'
import { CreditCard } from 'lucide-react'
import { AlertBanner, Button, FormField, Modal, Select } from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { PAYMENT_METHOD_OPTIONS } from '@/data/mockSuppliers'
import { validatePaymentEntry } from '@/utils/purchaseValidation'

export function RecordPaymentModal({ po, onClose, onConfirmPayment }) {
  const [formData, setFormData] = useState(() => ({
    type:
      (po?.amountPaid || 0) === 0
        ? 'Advance'
        : 'Partial Payment',
    amount: po?.remainingBalance ? String(po.remainingBalance) : '',
    date: new Date().toISOString().slice(0, 10),
    method: po?.paymentMethod || PAYMENT_METHOD_OPTIONS[0],
    referenceNumber: '',
    notes: '',
  }))
  const [errors, setErrors] = useState({})

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validatePaymentEntry(po, formData)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onConfirmPayment(po.id, formData)
    } catch (err) {
      setErrors({ form: err.message || 'Unable to record payment.' })
    }
  }

  return (
    <Modal
      open={Boolean(po)}
      onClose={onClose}
      title="Record Purchase Payment"
      description={po ? `${po.poNumber} • ${po.supplierName}` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="record-payment-form">
            <CreditCard className="h-3.5 w-3.5" />
            Save Payment
          </Button>
        </>
      }
    >
      {po && (
        <form
          id="record-payment-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {errors.form && <AlertBanner tone="error" message={errors.form} />}

          <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-center text-xs">
            <div>
              <p className="text-[10px] text-slate-500">Grand Total</p>
              <p className="font-mono font-semibold text-slate-900">
                {formatCurrencyINR(po.grandTotal)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Paid So Far</p>
              <p className="font-mono font-semibold text-emerald-700">
                {formatCurrencyINR(po.amountPaid || 0)}
              </p>
            </div>
            <div>
              <p className="text-[10px] text-slate-500">Remaining</p>
              <p className="font-mono font-semibold text-amber-700">
                {formatCurrencyINR(po.remainingBalance || 0)}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Select
              id="pay-type"
              label="Payment Type"
              value={formData.type}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, type: e.target.value }))
              }
              options={[
                { value: 'Advance', label: 'Advance Payment' },
                { value: 'Partial Payment', label: 'Partial Payment' },
                { value: 'Final Payment', label: 'Final Payment' },
              ]}
            />

            <FormField
              id="pay-amount"
              label="Payment Amount (₹)"
              type="number"
              min="1"
              step="0.01"
              required
              value={formData.amount}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, amount: e.target.value }))
                setErrors({})
              }}
              error={errors.amount}
              rightAction={
                <button
                  type="button"
                  onClick={() => {
                    setFormData((prev) => ({
                      ...prev,
                      amount: String(po.remainingBalance || 0),
                      type: 'Final Payment',
                    }))
                    setErrors({})
                  }}
                  className="text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                >
                  Pay Full Balance
                </button>
              }
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="pay-date"
              label="Payment Date"
              type="date"
              required
              value={formData.date}
              onChange={(e) => {
                setFormData((prev) => ({ ...prev, date: e.target.value }))
                setErrors({})
              }}
              error={errors.date}
            />

            <Select
              id="pay-method"
              label="Payment Method"
              required
              value={formData.method}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, method: e.target.value }))
              }
              error={errors.method}
              options={PAYMENT_METHOD_OPTIONS.map((m) => ({ value: m, label: m }))}
            />
          </div>

          <FormField
            id="pay-ref"
            label="Transaction / UTR / Cheque Reference"
            placeholder="e.g. UTR-88291042"
            value={formData.referenceNumber}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, referenceNumber: e.target.value }))
            }
          />

          <div className="space-y-1.5">
            <label
              htmlFor="pay-notes"
              className="block text-[13px] font-medium text-slate-700"
            >
              Notes
            </label>
            <textarea
              id="pay-notes"
              rows={2}
              value={formData.notes}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, notes: e.target.value }))
              }
              placeholder="Settlement remarks or invoice reference..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </form>
      )}
    </Modal>
  )
}
