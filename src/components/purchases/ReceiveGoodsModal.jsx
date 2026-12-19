import { useState } from 'react'
import { PackageCheck } from 'lucide-react'
import {
  AlertBanner,
  Button,
  FormField,
  Modal,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { validateGoodsReceipt } from '@/utils/purchaseValidation'

function buildInitialLines(po) {
  if (!po?.items) return []
  return po.items.map((item) => {
    const remaining = Math.max(0, item.orderedQty - (item.receivedQty || 0))
    return {
      lineId: item.lineId,
      productName: item.productName,
      sku: item.sku,
      unit: item.unit,
      orderedQty: item.orderedQty,
      previouslyReceived: item.receivedQty || 0,
      remaining,
      acceptedQty: remaining > 0 ? String(remaining) : '0',
      damagedQty: '0',
    }
  })
}

export function ReceiveGoodsModal({ po, onClose, onConfirmReceive }) {
  const [lines, setLines] = useState(() => buildInitialLines(po))
  const [receivingDate, setReceivingDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  )
  const [deliveryReference, setDeliveryReference] = useState('')
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  const handleLineChange = (lineId, field, value) => {
    setLines((prev) =>
      prev.map((l) => (l.lineId === lineId ? { ...l, [field]: value } : l)),
    )
    setErrors({})
  }

  const handleFillAllRemaining = () => {
    setLines((prev) =>
      prev.map((l) => ({
        ...l,
        acceptedQty: String(l.remaining),
        damagedQty: '0',
      })),
    )
    setErrors({})
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const payloadLines = lines.map((l) => ({
      lineId: l.lineId,
      acceptedQty: Number(l.acceptedQty) || 0,
      damagedQty: Number(l.damagedQty) || 0,
    }))
    const validation = validateGoodsReceipt(po, payloadLines, receivingDate)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onConfirmReceive(po.id, {
        receivingDate,
        deliveryReference,
        notes,
        lines: payloadLines,
      })
    } catch (err) {
      setErrors({ form: err.message || 'Unable to record goods receipt.' })
    }
  }

  return (
    <Modal
      open={Boolean(po)}
      onClose={onClose}
      title="Receive Purchase Goods"
      description={po ? `${po.poNumber} • ${po.supplierName} • ${po.warehouse}` : ''}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="receive-goods-form">
            <PackageCheck className="h-3.5 w-3.5" />
            Confirm Receipt & Update Stock
          </Button>
        </>
      }
    >
      {po && (
        <form
          id="receive-goods-form"
          onSubmit={handleSubmit}
          noValidate
          className="space-y-4"
        >
          {errors.form && <AlertBanner tone="error" message={errors.form} />}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="grn-date"
              label="Receiving Date"
              type="date"
              required
              value={receivingDate}
              onChange={(e) => {
                setReceivingDate(e.target.value)
                setErrors({})
              }}
              error={errors.receivingDate}
            />
            <FormField
              id="grn-ref"
              label="Delivery Reference / Challan / LR No."
              placeholder="e.g. LR-MUM-88412"
              value={deliveryReference}
              onChange={(e) => setDeliveryReference(e.target.value)}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Ordered Line Items
            </span>
            <button
              type="button"
              onClick={handleFillAllRemaining}
              className="text-xs font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
            >
              Fill All Remaining
            </button>
          </div>

          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell className="text-right">Ordered</TableHeaderCell>
              <TableHeaderCell className="text-right">Prev. Recv</TableHeaderCell>
              <TableHeaderCell className="text-right">Remaining</TableHeaderCell>
              <TableHeaderCell className="text-right">Receive Now</TableHeaderCell>
              <TableHeaderCell className="text-right">Damaged / Rej.</TableHeaderCell>
            </TableHead>
            <TableBody>
              {lines.map((line) => {
                const lineErr = errors.lineErrors?.[line.lineId]
                return (
                  <TableRow key={line.lineId}>
                    <TableCell className="min-w-[170px]">
                      <p className="text-xs font-semibold text-slate-900">
                        {line.productName}
                      </p>
                      <p className="font-mono text-[11px] text-slate-400">
                        {line.sku} • {line.unit}
                      </p>
                      {lineErr && (
                        <p className="mt-1 text-[11px] font-medium text-rose-600">
                          {lineErr}
                        </p>
                      )}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {line.orderedQty}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums text-slate-500">
                      {line.previouslyReceived}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-teal-700">
                      {line.remaining}
                    </TableCell>
                    <TableCell className="text-right">
                      <input
                        type="number"
                        min="0"
                        max={line.remaining}
                        disabled={line.remaining === 0}
                        value={line.acceptedQty}
                        onChange={(e) =>
                          handleLineChange(line.lineId, 'acceptedQty', e.target.value)
                        }
                        aria-label={`Receive quantity for ${line.productName}`}
                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <input
                        type="number"
                        min="0"
                        max={line.remaining}
                        disabled={line.remaining === 0}
                        value={line.damagedQty}
                        onChange={(e) =>
                          handleLineChange(line.lineId, 'damagedQty', e.target.value)
                        }
                        aria-label={`Damaged quantity for ${line.productName}`}
                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900 focus:border-slate-900 focus:outline-none disabled:bg-slate-100"
                      />
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>

          <div className="space-y-1.5">
            <label
              htmlFor="grn-notes"
              className="block text-[13px] font-medium text-slate-700"
            >
              Receiving Inspection Notes
            </label>
            <textarea
              id="grn-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Dock bay, packaging condition, or discrepancy remarks..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
            />
          </div>
        </form>
      )}
    </Modal>
  )
}
