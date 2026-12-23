import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, PackageCheck, XCircle } from 'lucide-react'
import {
  Badge,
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
import { RETURN_SETTLEMENT_MODES } from '@/data/mockReturns'
import {
  getErpReturnStatusTone,
  getReturnTypeBadgeTone,
} from '@/utils/returnValidation'

export function ReturnDetailModal({ open, record, basePath = '/admin', onClose }) {
  if (!record) return null
  const isSales = record.returnType === 'Sales Return'
  const origLink = isSales
    ? `${basePath}/invoices/${record.originalTxnId}`
    : `${basePath}/orders/${record.originalTxnId}`

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Return ${record.id}`}
      description={`${record.returnType} • Linked to ${record.originalTxnNumber}`}
      size="lg"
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
              {isSales ? 'Customer' : 'Supplier'}
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-950">{record.partyName}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={getReturnTypeBadgeTone(record.returnType)}>
              {record.returnType}
            </Badge>
            <Badge tone={getErpReturnStatusTone(record.status)} dot>
              {record.status}
            </Badge>
          </div>
        </div>

        <div className="grid gap-3 rounded-xl border border-slate-200 p-3.5 sm:grid-cols-3">
          <div>
            <span className="text-slate-400">Original Transaction</span>
            <p className="mt-0.5">
              <Link
                to={origLink}
                onClick={onClose}
                className="font-mono font-semibold text-teal-700 hover:underline"
              >
                {record.originalTxnNumber}
              </Link>
            </p>
          </div>
          <div>
            <span className="text-slate-400">Return Date</span>
            <p className="mt-0.5 font-medium text-slate-900">{record.returnDate}</p>
          </div>
          <div>
            <span className="text-slate-400">Return Reason</span>
            <p className="mt-0.5 font-medium text-slate-900">{record.reason}</p>
          </div>
        </div>

        <Table>
          <TableHead>
            <TableHeaderCell>Product</TableHeaderCell>
            <TableHeaderCell>SKU</TableHeaderCell>
            <TableHeaderCell className="text-right">Orig Qty</TableHeaderCell>
            <TableHeaderCell className="text-right">Return Qty</TableHeaderCell>
            <TableHeaderCell className="text-right">GST %</TableHeaderCell>
            <TableHeaderCell className="text-right">Amount</TableHeaderCell>
          </TableHead>
          <TableBody>
            {(record.items || []).map((item) => (
              <TableRow key={item.lineId}>
                <TableCell className="font-semibold text-slate-900">{item.productName}</TableCell>
                <TableCell className="font-mono text-slate-600">{item.sku}</TableCell>
                <TableCell className="text-right font-mono">{item.originalQty}</TableCell>
                <TableCell className="text-right font-mono font-semibold">
                  {item.returnQty} {item.unit}
                </TableCell>
                <TableCell className="text-right font-mono">{item.taxPercent || 0}%</TableCell>
                <TableCell className="text-right font-mono font-semibold text-slate-950">
                  {formatCurrencyINR(item.lineTotal)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        <div className="grid gap-3 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Inventory & Payment Sync
            </p>
            <p className="text-slate-700">
              Stock Updated:{' '}
              <strong>
                {record.stockUpdated
                  ? isSales
                    ? record.acceptIntoInventory
                      ? 'Yes (+ Available Stock)'
                      : 'Yes (Damaged Quarantine)'
                    : 'Yes (- Available Stock)'
                  : 'Pending Completion'}
              </strong>
            </p>
            {record.paymentAdjustment && (
              <p className="text-slate-700">
                Payment Adjustment:{' '}
                <strong className="font-mono text-teal-700">
                  {record.paymentAdjustment.paymentId}
                </strong>{' '}
                ({record.paymentAdjustment.mode})
              </p>
            )}
            {record.rejectionReason && (
              <p className="text-rose-700">
                Rejection Reason: <strong>{record.rejectionReason}</strong>
              </p>
            )}
          </div>

          <div className="flex flex-col justify-center sm:items-end">
            <span className="text-slate-500">Total Return Amount</span>
            <span className="mt-0.5 font-mono text-lg font-bold text-teal-700">
              {formatCurrencyINR(record.totalAmount)}
            </span>
          </div>
        </div>

        {record.notes && (
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Notes
            </p>
            <p className="mt-1 text-slate-700">{record.notes}</p>
          </div>
        )}
      </div>
    </Modal>
  )
}

export function ApproveRejectReturnModal({ open, record, mode, onClose, onConfirm }) {
  const [reason, setReason] = useState('')
  if (!record) return null

  const isApprove = mode === 'approve'

  const handleSubmit = (event) => {
    event.preventDefault()
    onConfirm(record, reason)
    setReason('')
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        setReason('')
        onClose()
      }}
      title={isApprove ? `Approve ${record.id}?` : `Reject ${record.id}?`}
      description={
        isApprove
          ? 'Approving allows the return to proceed to completion and inventory stock update.'
          : 'Rejected returns cannot be completed or update inventory stock.'
      }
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
            Cancel
          </Button>
          <Button
            variant={isApprove ? 'primary' : 'danger'}
            size="sm"
            type="submit"
            form="return-decision-form"
          >
            {isApprove ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm Approve
              </>
            ) : (
              <>
                <XCircle className="h-3.5 w-3.5" />
                Confirm Reject
              </>
            )}
          </Button>
        </>
      }
    >
      <form id="return-decision-form" onSubmit={handleSubmit} className="space-y-3 text-xs">
        <p className="text-slate-600">
          {record.returnType} for <strong className="text-slate-900">{record.partyName}</strong> —{' '}
          <strong className="font-mono">{formatCurrencyINR(record.totalAmount)}</strong>
        </p>
        {!isApprove && (
          <FormField
            id="ret-reject-reason"
            label="Rejection Reason"
            placeholder="e.g. Outside return policy window"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        )}
      </form>
    </Modal>
  )
}

export function CompleteReturnModal({ open, record, onClose, onConfirm }) {
  const [acceptIntoInventory, setAcceptIntoInventory] = useState(
    () => Boolean(record?.acceptIntoInventory ?? true),
  )
  const [settlementMode, setSettlementMode] = useState(RETURN_SETTLEMENT_MODES[0])

  if (!record) return null
  const isSales = record.returnType === 'Sales Return'

  const handleSubmit = (event) => {
    event.preventDefault()
    onConfirm(record, { acceptIntoInventory, settlementMode })
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Complete ${record.id}`}
      description="Finalize return, apply inventory stock changes, and track payment adjustment."
      size="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="complete-return-form">
            <PackageCheck className="h-3.5 w-3.5" />
            Complete Return
          </Button>
        </>
      }
    >
      <form id="complete-return-form" onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-1">
          <p className="font-semibold text-slate-900">
            {record.returnType} • {record.partyName}
          </p>
          <p className="text-slate-600">
            Return Value:{' '}
            <strong className="font-mono text-teal-700">
              {formatCurrencyINR(record.totalAmount)}
            </strong>
          </p>
        </div>

        {isSales ? (
          <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={acceptIntoInventory}
              onChange={(e) => setAcceptIntoInventory(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-teal-600"
            />
            <div>
              <p className="font-semibold text-slate-900">
                Accept returned goods back into available stock
              </p>
              <p className="text-slate-500">
                Checked: increases sellable available stock. Unchecked: logs goods as damaged without
                increasing sellable inventory.
              </p>
            </div>
          </label>
        ) : (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-amber-900">
            Completing this Purchase Return will deduct the returned quantities from available
            inventory stock and record a Purchase Return movement.
          </div>
        )}

        <Select
          id="ret-settlement-mode"
          label="Refund / Payment Adjustment Tracking"
          value={settlementMode}
          onChange={(e) => setSettlementMode(e.target.value)}
          options={RETURN_SETTLEMENT_MODES.map((m) => ({ value: m, label: m }))}
        />
      </form>
    </Modal>
  )
}

export function DeleteReturnModal({ open, record, onClose, onConfirm }) {
  if (!record) return null
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Delete Pending Return ${record.id}?`}
      description="Only Pending returns can be removed."
      size="sm"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="danger" size="sm" onClick={() => onConfirm(record)}>
            Delete Return
          </Button>
        </>
      }
    >
      <p className="text-xs leading-relaxed text-slate-600">
        Are you sure you want to delete pending return <strong className="font-mono">{record.id}</strong>{' '}
        for <strong className="text-slate-900">{record.partyName}</strong>?
      </p>
    </Modal>
  )
}
