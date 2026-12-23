import { useState } from 'react'
import { Button, FormField, Modal } from '@/components/ui'

export function CancelInvoiceModal({ open, invoice, onClose, onConfirm }) {
  const [reason, setReason] = useState('')

  if (!invoice) return null

  const handleSubmit = (event) => {
    event.preventDefault()
    onConfirm(invoice, reason)
    setReason('')
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        setReason('')
        onClose()
      }}
      title={`Cancel Invoice ${invoice.invoiceNumber}?`}
      description="Cancelled invoices become read-only and cannot be edited or finalized."
      size="sm"
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setReason('')
              onClose()
            }}
          >
            Keep Invoice
          </Button>
          <Button variant="danger" size="sm" type="submit" form="cancel-invoice-form">
            Confirm Cancellation
          </Button>
        </>
      }
    >
      <form id="cancel-invoice-form" onSubmit={handleSubmit} className="space-y-3">
        <p className="text-xs text-slate-600">
          Party: <strong className="text-slate-900">{invoice.partyName}</strong>
        </p>
        <FormField
          id="cancel-inv-reason"
          label="Cancellation Reason (Optional)"
          placeholder="e.g. Duplicate billing or revised order quantities"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </form>
    </Modal>
  )
}
