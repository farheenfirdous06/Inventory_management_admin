import { useMemo, useState } from 'react'
import { CheckCircle2, SlidersHorizontal } from 'lucide-react'
import {
  AlertBanner,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { ADJUSTMENT_TYPES } from '@/data/mockInventory'
import {
  generateNextAdjustmentNumber,
  getInventorySettings,
  listInventoryBalances,
} from '@/services/inventoryService'
import { listProducts } from '@/services/productService'
import { listWarehouses } from '@/services/warehouseService'
import { validateStockAdjustmentForm } from '@/utils/inventoryValidation'

export function StockAdjustmentModal({
  open,
  presetProductId = '',
  presetWarehouseId = '',
  onClose,
  onConfirmAdjustment,
}) {
  const products = useMemo(() => listProducts(), [])
  const warehouses = useMemo(() => listWarehouses(), [])
  const balances = useMemo(() => listInventoryBalances(), [])
  const settings = useMemo(() => getInventorySettings(), [])

  const [formData, setFormData] = useState(() => ({
    adjustmentNumber: generateNextAdjustmentNumber(),
    adjustmentDate: new Date().toISOString().slice(0, 10),
    productId: presetProductId || products[0]?.id || '',
    warehouseId: presetWarehouseId || settings.defaultWarehouseId || warehouses[0]?.id || '',
    adjustmentType: 'Increase Stock',
    adjustmentQty: '1',
    newStockQty: '',
    reason: settings.defaultAdjustmentReason || '',
    referenceNumber: '',
    documents: [],
    notes: '',
  }))
  const [confirmStep, setConfirmStep] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const selectedProduct = products.find((p) => p.id === formData.productId)
  const currentBalance = balances.find(
    (b) => b.productId === formData.productId && b.warehouseId === formData.warehouseId,
  )
  const currentSellable = Number(currentBalance?.sellableQty) || 0
  const currentReserved = Number(currentBalance?.reservedQty) || 0
  const available = Math.max(0, currentSellable - currentReserved)

  const qtyNum = Number(formData.adjustmentQty) || 0
  const previewNewSellable = useMemo(() => {
    if (['Increase Stock', 'Opening Stock'].includes(formData.adjustmentType)) {
      return currentSellable + qtyNum
    }
    if (['Decrease Stock', 'Damaged Stock', 'Lost Stock', 'Expired Stock'].includes(formData.adjustmentType)) {
      return currentSellable - qtyNum
    }
    if (formData.adjustmentType === 'Correction') {
      return formData.newStockQty !== '' ? Number(formData.newStockQty) : currentSellable + qtyNum
    }
    return currentSellable
  }, [formData.adjustmentType, formData.newStockQty, currentSellable, qtyNum])

  const handleValidateAndPreview = (event) => {
    event.preventDefault()
    const payload = {
      ...formData,
      adjustmentQty:
        formData.adjustmentType === 'Correction' && formData.newStockQty !== ''
          ? Math.abs(Number(formData.newStockQty) - currentSellable) || 1
          : formData.adjustmentQty,
    }
    const validation = validateStockAdjustmentForm(payload, currentSellable, currentReserved)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    if (!confirmStep) {
      setConfirmStep(true)
      return
    }
    try {
      onConfirmAdjustment?.(payload)
    } catch (err) {
      setSubmitError(err.message || 'Unable to apply stock adjustment.')
      setConfirmStep(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="New Stock Adjustment"
      description="Reconcile physical counts, damaged, lost, or expired stock with immutable ledger tracking"
      size="lg"
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => (confirmStep ? setConfirmStep(false) : onClose())}
          >
            {confirmStep ? 'Back to Edit' : 'Cancel'}
          </Button>
          <Button type="submit" form="stock-adjustment-form">
            {confirmStep ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirm & Apply Adjustment
              </>
            ) : (
              <>
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Review Adjustment
              </>
            )}
          </Button>
        </>
      }
    >
      <form
        id="stock-adjustment-form"
        onSubmit={handleValidateAndPreview}
        noValidate
        className="space-y-4"
      >
        {submitError && <AlertBanner tone="error" message={submitError} />}

        {confirmStep ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-2 text-xs text-amber-950">
            <p className="font-semibold text-sm">Confirm Stock Adjustment ({formData.adjustmentNumber})</p>
            <p>
              <strong>Product:</strong> {selectedProduct?.name} ({selectedProduct?.sku})
            </p>
            <p>
              <strong>Warehouse:</strong>{' '}
              {warehouses.find((w) => w.id === formData.warehouseId)?.name}
            </p>
            <p>
              <strong>Type:</strong> {formData.adjustmentType} •{' '}
              <strong>Sellable Stock:</strong> {currentSellable} → <strong>{previewNewSellable}</strong>
            </p>
            <p>
              <strong>Reason:</strong> {formData.reason}
            </p>
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="adj-num"
                label="Adjustment Number"
                required
                value={formData.adjustmentNumber}
                onChange={(e) => setFormData((p) => ({ ...p, adjustmentNumber: e.target.value }))}
              />
              <FormField
                id="adj-date"
                label="Adjustment Date"
                type="date"
                required
                value={formData.adjustmentDate}
                onChange={(e) => setFormData((p) => ({ ...p, adjustmentDate: e.target.value }))}
                error={errors.adjustmentDate}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                id="adj-product"
                label="Product (SKU)"
                required
                value={formData.productId}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, productId: e.target.value }))
                  setErrors({})
                }}
                error={errors.productId}
                options={products.map((p) => ({
                  value: p.id,
                  label: `${p.name} (${p.sku})`,
                }))}
              />
              <Select
                id="adj-warehouse"
                label="Warehouse"
                required
                value={formData.warehouseId}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, warehouseId: e.target.value }))
                  setErrors({})
                }}
                error={errors.warehouseId}
                options={warehouses.map((w) => ({
                  value: w.id,
                  label: `${w.name}${w.status === 'Inactive' ? ' [Inactive]' : ''}`,
                }))}
              />
            </div>

            <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-center text-xs">
              <div>
                <p className="text-[10px] text-slate-500">Current Sellable</p>
                <p className="font-mono text-sm font-bold text-slate-900">{currentSellable}</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">Reserved / Available</p>
                <p className="font-mono text-sm font-semibold text-slate-700">
                  {currentReserved} / {available}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-500">New Sellable Preview</p>
                <p
                  className={`font-mono text-sm font-bold ${
                    previewNewSellable < 0 ? 'text-rose-600' : 'text-teal-700'
                  }`}
                >
                  {previewNewSellable}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Select
                id="adj-type"
                label="Adjustment Type"
                value={formData.adjustmentType}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, adjustmentType: e.target.value }))
                  setErrors({})
                }}
                options={ADJUSTMENT_TYPES.map((t) => ({ value: t, label: t }))}
              />

              {formData.adjustmentType === 'Correction' ? (
                <FormField
                  id="adj-new-qty"
                  label="Target Physical Sellable Qty"
                  type="number"
                  min={currentReserved}
                  required
                  value={formData.newStockQty}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, newStockQty: e.target.value }))
                    setErrors({})
                  }}
                  error={errors.adjustmentQty}
                />
              ) : (
                <FormField
                  id="adj-qty"
                  label="Adjustment Quantity"
                  type="number"
                  min="1"
                  required
                  value={formData.adjustmentQty}
                  onChange={(e) => {
                    setFormData((p) => ({ ...p, adjustmentQty: e.target.value }))
                    setErrors({})
                  }}
                  error={errors.adjustmentQty}
                />
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                id="adj-reason"
                label="Adjustment Reason"
                required
                placeholder="Cycle count discrepancy, damage..."
                value={formData.reason}
                onChange={(e) => {
                  setFormData((p) => ({ ...p, reason: e.target.value }))
                  setErrors({})
                }}
                error={errors.reason}
              />
              <FormField
                id="adj-ref"
                label="Reference Number"
                placeholder="e.g. CC-2026-041"
                value={formData.referenceNumber}
                onChange={(e) => setFormData((p) => ({ ...p, referenceNumber: e.target.value }))}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="adj-notes" className="block text-[13px] font-medium text-slate-700">
                Notes
              </label>
              <textarea
                id="adj-notes"
                rows={2}
                value={formData.notes}
                onChange={(e) => setFormData((p) => ({ ...p, notes: e.target.value }))}
                placeholder="Inspection remarks..."
                className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs"
              />
            </div>
          </>
        )}
      </form>
    </Modal>
  )
}
