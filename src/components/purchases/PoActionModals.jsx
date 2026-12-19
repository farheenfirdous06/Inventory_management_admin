import { useState } from 'react'
import { Ban, CheckCircle2, XCircle } from 'lucide-react'
import { AlertBanner, Button, Checkbox, Modal } from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'

export function ApprovePoModal({ po, onClose, onConfirm }) {
  const [markAsOrdered, setMarkAsOrdered] = useState(true)
  const [note, setNote] = useState('')

  const handleConfirm = () => {
    onConfirm?.(po.id, { markAsOrdered, note })
    setNote('')
  }

  return (
    <Modal
      open={Boolean(po)}
      onClose={onClose}
      title="Approve Purchase Order"
      description={po ? `${po.poNumber} • ${po.supplierName}` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {markAsOrdered ? 'Approve & Issue Order' : 'Confirm Approval'}
          </Button>
        </>
      }
    >
      {po && (
        <div className="space-y-4 text-xs text-slate-600">
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-emerald-950 space-y-1">
            <p className="font-semibold">
              Approve {po.poNumber} for {formatCurrencyINR(po.grandTotal)}
            </p>
            <p>
              {po.totalItems} item(s), {po.totalQuantity} total unit(s) scheduled for{' '}
              <strong>{po.warehouse}</strong>.
            </p>
          </div>

          <Checkbox
            id="approve-and-order"
            checked={markAsOrdered}
            onChange={(e) => setMarkAsOrdered(e.target.checked)}
            label="Immediately issue PO to supplier (status → Ordered)"
          />

          <div className="space-y-1.5">
            <label
              htmlFor="approve-note"
              className="block text-[13px] font-medium text-slate-700"
            >
              Approval Note (Optional)
            </label>
            <textarea
              id="approve-note"
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Optional instructions for procurement or receiving team..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}
    </Modal>
  )
}

export function RejectPoModal({ po, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleConfirm = () => {
    if (!reason.trim() || reason.trim().length < 3) {
      setError('Please enter a clear rejection reason (at least 3 characters).')
      return
    }
    onConfirm?.(po.id, { reason: reason.trim() })
    setReason('')
    setError('')
  }

  return (
    <Modal
      open={Boolean(po)}
      onClose={onClose}
      title="Reject Purchase Order"
      description={po ? `${po.poNumber} • ${po.supplierName}` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm}>
            <XCircle className="h-3.5 w-3.5" />
            Reject Purchase Order
          </Button>
        </>
      }
    >
      {po && (
        <div className="space-y-4 text-xs text-slate-600">
          {error && <AlertBanner tone="error" message={error} />}
          <p>
            Provide a reason for rejecting <strong>{po.poNumber}</strong>. This
            reason is stored in the PO activity timeline.
          </p>
          <div className="space-y-1.5">
            <label
              htmlFor="reject-reason"
              className="block text-[13px] font-medium text-slate-700"
            >
              Rejection Reason *
            </label>
            <textarea
              id="reject-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError('')
              }}
              placeholder="e.g. Budget exceeds Q4 allocation or pricing revision required..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}
    </Modal>
  )
}

export function CancelPoModal({ po, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleConfirm = () => {
    if (!reason.trim() || reason.trim().length < 3) {
      setError('Please enter a cancellation reason.')
      return
    }
    try {
      onConfirm?.(po.id, { reason: reason.trim() })
      setReason('')
      setError('')
    } catch (err) {
      setError(err.message || 'Unable to cancel purchase order.')
    }
  }

  return (
    <Modal
      open={Boolean(po)}
      onClose={onClose}
      title="Cancel Purchase Order"
      description={po ? `${po.poNumber} • ${po.supplierName}` : ''}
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
      {po && (
        <div className="space-y-4 text-xs text-slate-600">
          {error && <AlertBanner tone="error" message={error} />}
          <p>
            Cancelling <strong>{po.poNumber}</strong> prevents any future goods
            receipt against this order while preserving the historical audit record.
          </p>
          <div className="space-y-1.5">
            <label
              htmlFor="cancel-reason"
              className="block text-[13px] font-medium text-slate-700"
            >
              Cancellation Reason *
            </label>
            <textarea
              id="cancel-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError('')
              }}
              placeholder="e.g. Supplier unable to meet delivery SLA..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </div>
      )}
    </Modal>
  )
}
