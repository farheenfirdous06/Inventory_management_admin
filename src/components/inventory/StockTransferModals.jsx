import { useMemo, useState } from 'react'
import { ArrowLeftRight, PackageCheck, Plus, Trash2 } from 'lucide-react'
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
import {
  generateNextTransferNumber,
  listInventoryBalances,
} from '@/services/inventoryService'
import { listProducts } from '@/services/productService'
import { listWarehouses } from '@/services/warehouseService'
import {
  validateStockTransferForm,
  validateTransferReceipt,
} from '@/utils/inventoryValidation'

export function TransferFormModal({
  open,
  transfer = null,
  presetProductId = '',
  presetSourceWarehouseId = '',
  onClose,
  onSaveTransfer,
}) {
  const isEdit = Boolean(transfer)
  const warehouses = useMemo(() => listWarehouses(), [])
  const activeWarehouses = warehouses.filter((w) => w.status === 'Active')
  const products = useMemo(() => listProducts(), [])
  const balances = useMemo(() => listInventoryBalances(), [])
  const balanceMap = useMemo(
    () => new Map(balances.map((b) => [`${b.productId}__${b.warehouseId}`, b])),
    [balances],
  )

  const defaultSrc = presetSourceWarehouseId || activeWarehouses[0]?.id || ''
  const defaultDst = activeWarehouses.find((w) => w.id !== defaultSrc)?.id || ''

  const [formData, setFormData] = useState(() =>
    transfer
      ? {
          transferNumber: transfer.transferNumber,
          transferDate: transfer.transferDate,
          sourceWarehouseId: transfer.sourceWarehouseId,
          destinationWarehouseId: transfer.destinationWarehouseId,
          reason: transfer.reason || '',
          referenceNumber: transfer.referenceNumber || '',
          notes: transfer.notes || '',
          items: (transfer.items || []).map((i) => ({ ...i })),
        }
      : {
          transferNumber: generateNextTransferNumber(),
          transferDate: new Date().toISOString().slice(0, 10),
          sourceWarehouseId: defaultSrc,
          destinationWarehouseId: defaultDst,
          reason: '',
          referenceNumber: '',
          notes: '',
          items: presetProductId
            ? [
                {
                  lineId: `TRL-PRESET-${presetProductId}`,
                  productId: presetProductId,
                  productName: products.find((p) => p.id === presetProductId)?.name || '',
                  sku: products.find((p) => p.id === presetProductId)?.sku || '',
                  unit: products.find((p) => p.id === presetProductId)?.unit || 'Piece',
                  transferQty: 1,
                },
              ]
            : [],
        },
  )
  const [selectedProdId, setSelectedProdId] = useState(products[0]?.id || '')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const handleAddLine = () => {
    const prod = products.find((p) => p.id === selectedProdId)
    if (!prod) return
    if (formData.items.some((i) => i.productId === prod.id)) return
    setFormData((prev) => ({
      ...prev,
      items: [
        ...prev.items,
        {
          lineId: `TRL-${Date.now()}-${prev.items.length + 1}`,
          productId: prod.id,
          productName: prod.name,
          sku: prod.sku,
          unit: prod.unit || 'Piece',
          transferQty: 1,
        },
      ],
    }))
    setErrors({})
  }

  const handleSave = (asDraft) => {
    const validation = validateStockTransferForm(formData, warehouses, balanceMap)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onSaveTransfer?.(formData, { asDraft, editingId: transfer?.id || null })
    } catch (err) {
      setSubmitError(err.message || 'Unable to save stock transfer.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${transfer.transferNumber}` : 'Create Stock Transfer'}
      description="Move inventory cleanly between active warehouses with approval and in-transit tracking"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={() => handleSave(true)}>
            Save Draft
          </Button>
          <Button onClick={() => handleSave(false)}>
            <ArrowLeftRight className="h-3.5 w-3.5" />
            {isEdit ? 'Submit Transfer' : 'Create Transfer'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {submitError && <AlertBanner tone="error" message={submitError} />}
        {errors.items && <AlertBanner tone="error" message={errors.items} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="trf-num"
            label="Transfer Number"
            disabled={isEdit}
            value={formData.transferNumber}
            onChange={(e) => setFormData((p) => ({ ...p, transferNumber: e.target.value }))}
          />
          <FormField
            id="trf-date"
            label="Transfer Date"
            type="date"
            required
            value={formData.transferDate}
            onChange={(e) => setFormData((p) => ({ ...p, transferDate: e.target.value }))}
            error={errors.transferDate}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="trf-src"
            label="Source Warehouse"
            required
            value={formData.sourceWarehouseId}
            onChange={(e) => {
              setFormData((p) => ({ ...p, sourceWarehouseId: e.target.value }))
              setErrors({})
            }}
            error={errors.sourceWarehouseId}
            options={activeWarehouses.map((w) => ({ value: w.id, label: w.name }))}
          />
          <Select
            id="trf-dst"
            label="Destination Warehouse"
            required
            value={formData.destinationWarehouseId}
            onChange={(e) => {
              setFormData((p) => ({ ...p, destinationWarehouseId: e.target.value }))
              setErrors({})
            }}
            error={errors.destinationWarehouseId}
            options={[
              { value: '', label: 'Select destination...' },
              ...warehouses.map((w) => ({
                value: w.id,
                label: `${w.name}${w.status === 'Inactive' ? ' [Inactive]' : ''}`,
              })),
            ]}
          />
        </div>

        <div className="flex flex-wrap items-end gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div className="flex-1 min-w-[200px]">
            <Select
              id="trf-add-prod"
              label="Select Product to Transfer"
              value={selectedProdId}
              onChange={(e) => setSelectedProdId(e.target.value)}
              options={products.map((p) => {
                const bal = balanceMap.get(`${p.id}__${formData.sourceWarehouseId}`)
                const avail = bal ? Math.max(0, (bal.sellableQty || 0) - (bal.reservedQty || 0)) : 0
                return {
                  value: p.id,
                  label: `${p.name} (${p.sku}) — Avail: ${avail}`,
                }
              })}
            />
          </div>
          <Button type="button" variant="outline" size="sm" onClick={handleAddLine}>
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </Button>
        </div>

        {formData.items.length > 0 && (
          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell className="text-right">Source Avail.</TableHeaderCell>
              <TableHeaderCell className="text-right">Transfer Qty</TableHeaderCell>
              <TableHeaderCell className="text-right">Remove</TableHeaderCell>
            </TableHead>
            <TableBody>
              {formData.items.map((item) => {
                const bal = balanceMap.get(`${item.productId}__${formData.sourceWarehouseId}`)
                const avail = bal ? Math.max(0, (bal.sellableQty || 0) - (bal.reservedQty || 0)) : 0
                const lineErr = errors.lineErrors?.[item.lineId]
                return (
                  <TableRow key={item.lineId}>
                    <TableCell>
                      <p className="text-xs font-semibold text-slate-900">{item.productName}</p>
                      <p className="font-mono text-[11px] text-slate-400">{item.sku}</p>
                      {lineErr && <p className="text-[11px] text-rose-600">{lineErr}</p>}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">{avail}</TableCell>
                    <TableCell className="text-right">
                      <input
                        type="number"
                        min="1"
                        max={avail || undefined}
                        value={item.transferQty}
                        onChange={(e) => {
                          const val = e.target.value
                          setFormData((p) => ({
                            ...p,
                            items: p.items.map((i) =>
                              i.lineId === item.lineId ? { ...i, transferQty: val } : i,
                            ),
                          }))
                          setErrors({})
                        }}
                        className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((p) => ({
                            ...p,
                            items: p.items.filter((i) => i.lineId !== item.lineId),
                          }))
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="trf-reason"
            label="Transfer Reason"
            required
            placeholder="Stock rebalancing, hub replenishment..."
            value={formData.reason}
            onChange={(e) => {
              setFormData((p) => ({ ...p, reason: e.target.value }))
              setErrors({})
            }}
            error={errors.reason}
          />
          <FormField
            id="trf-ref"
            label="Reference Number"
            placeholder="Optional"
            value={formData.referenceNumber}
            onChange={(e) => setFormData((p) => ({ ...p, referenceNumber: e.target.value }))}
          />
        </div>
      </div>
    </Modal>
  )
}

export function ReceiveTransferModal({ transfer, onClose, onConfirmReceive }) {
  const [lines, setLines] = useState(() =>
    (transfer?.items || []).map((item) => {
      const remaining = Math.max(
        0,
        (item.dispatchedQty || item.transferQty) -
          ((item.receivedQty || 0) + (item.damagedQty || 0)),
      )
      return {
        lineId: item.lineId,
        productName: item.productName,
        sku: item.sku,
        dispatched: item.dispatchedQty || item.transferQty,
        prevReceived: item.receivedQty || 0,
        remaining,
        acceptedQty: String(remaining),
        damagedQty: '0',
      }
    }),
  )
  const [receivingDate, setReceivingDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')
  const [errors, setErrors] = useState({})

  const handleSubmit = (event) => {
    event.preventDefault()
    const payload = {
      receivingDate,
      notes,
      lines: lines.map((l) => ({
        lineId: l.lineId,
        acceptedQty: Number(l.acceptedQty) || 0,
        damagedQty: Number(l.damagedQty) || 0,
      })),
    }
    const validation = validateTransferReceipt(transfer, payload.lines, receivingDate)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onConfirmReceive?.(transfer.id, payload)
    } catch (err) {
      setErrors({ form: err.message || 'Unable to receive transfer.' })
    }
  }

  return (
    <Modal
      open={Boolean(transfer)}
      onClose={onClose}
      title="Receive Stock Transfer"
      description={
        transfer
          ? `${transfer.transferNumber} • ${transfer.sourceWarehouseName} → ${transfer.destinationWarehouseName}`
          : ''
      }
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="receive-transfer-form">
            <PackageCheck className="h-3.5 w-3.5" />
            Confirm Destination Receipt
          </Button>
        </>
      }
    >
      {transfer && (
        <form id="receive-transfer-form" onSubmit={handleSubmit} noValidate className="space-y-4">
          {errors.form && <AlertBanner tone="error" message={errors.form} />}

          <FormField
            id="trcv-date"
            label="Receiving Date"
            type="date"
            required
            value={receivingDate}
            onChange={(e) => setReceivingDate(e.target.value)}
            error={errors.receivingDate}
          />

          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell className="text-right">Dispatched</TableHeaderCell>
              <TableHeaderCell className="text-right">Remaining</TableHeaderCell>
              <TableHeaderCell className="text-right">Accept Qty</TableHeaderCell>
              <TableHeaderCell className="text-right">Transit Damaged</TableHeaderCell>
            </TableHead>
            <TableBody>
              {lines.map((line) => (
                <TableRow key={line.lineId}>
                  <TableCell>
                    <p className="text-xs font-semibold">{line.productName}</p>
                    <p className="font-mono text-[11px] text-slate-400">{line.sku}</p>
                    {errors.lineErrors?.[line.lineId] && (
                      <p className="text-[11px] text-rose-600">{errors.lineErrors[line.lineId]}</p>
                    )}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{line.dispatched}</TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-teal-700">
                    {line.remaining}
                  </TableCell>
                  <TableCell className="text-right">
                    <input
                      type="number"
                      min="0"
                      max={line.remaining}
                      disabled={line.remaining === 0}
                      value={line.acceptedQty}
                      onChange={(e) => {
                        const val = e.target.value
                        setLines((p) =>
                          p.map((l) => (l.lineId === line.lineId ? { ...l, acceptedQty: val } : l)),
                        )
                        setErrors({})
                      }}
                      className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <input
                      type="number"
                      min="0"
                      max={line.remaining}
                      disabled={line.remaining === 0}
                      value={line.damagedQty}
                      onChange={(e) => {
                        const val = e.target.value
                        setLines((p) =>
                          p.map((l) => (l.lineId === line.lineId ? { ...l, damagedQty: val } : l)),
                        )
                        setErrors({})
                      }}
                      className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <FormField
            id="trcv-notes"
            label="Receiving Notes"
            placeholder="Condition remarks..."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </form>
      )}
    </Modal>
  )
}
