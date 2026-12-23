import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save } from 'lucide-react'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import {
  PURCHASE_RETURN_REASONS,
  RETURN_TYPES,
  SALES_RETURN_REASONS,
} from '@/data/mockReturns'
import { useAuth } from '@/hooks/useAuth'
import {
  createReturn,
  getReturnById,
  listReturnableSourceTransactions,
  updatePendingReturn,
} from '@/services/returnService'
import {
  calculateReturnLineAmount,
  validateReturnForm,
} from '@/utils/returnValidation'

function buildLineRows(sourceTxn, existingItems = []) {
  const existingMap = new Map(existingItems.map((i) => [i.productId, i]))
  return (sourceTxn?.items || []).map((item, idx) => {
    const prev = existingMap.get(item.productId)
    return {
      lineId: prev?.lineId || `RL-${idx + 1}`,
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      unit: item.unit,
      originalQty: item.originalQty,
      alreadyReturnedQty: item.alreadyReturnedQty,
      maxReturnableQty: item.maxReturnableQty,
      returnQty: prev ? String(prev.returnQty) : '0',
      unitPrice: item.unitPrice,
      discountPercent: item.discountPercent || 0,
      taxPercent: item.taxPercent || 0,
    }
  })
}

function buildInitialForm(editingReturn) {
  if (editingReturn) {
    const sources = listReturnableSourceTransactions(
      editingReturn.returnType,
      editingReturn.id,
    )
    const src = sources.find((s) => s.id === editingReturn.originalTxnId) || null
    return {
      returnType: editingReturn.returnType,
      originalTxnId: editingReturn.originalTxnId,
      returnDate: editingReturn.returnDate || new Date().toISOString().slice(0, 10),
      reason: editingReturn.reason || '',
      notes: editingReturn.notes || '',
      acceptIntoInventory: Boolean(editingReturn.acceptIntoInventory),
      items: buildLineRows(src, editingReturn.items),
    }
  }

  const defaultType = 'Sales Return'
  const sources = listReturnableSourceTransactions(defaultType)
  const firstSrc = sources[0] || null
  return {
    returnType: defaultType,
    originalTxnId: firstSrc?.id || '',
    returnDate: new Date().toISOString().slice(0, 10),
    reason: SALES_RETURN_REASONS[0],
    notes: '',
    acceptIntoInventory: true,
    items: buildLineRows(firstSrc),
  }
}

export function ReturnFormPage() {
  const { returnId } = useParams()
  const isEditMode = Boolean(returnId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const editingReturn = useMemo(
    () => (isEditMode ? getReturnById(returnId) : null),
    [isEditMode, returnId],
  )

  const [formData, setFormData] = useState(() => buildInitialForm(editingReturn))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const sources = useMemo(
    () => listReturnableSourceTransactions(formData.returnType, editingReturn?.id || null),
    [formData.returnType, editingReturn?.id],
  )

  const selectedSource = useMemo(
    () => sources.find((s) => s.id === formData.originalTxnId) || null,
    [sources, formData.originalTxnId],
  )

  const reasonOptions =
    formData.returnType === 'Purchase Return'
      ? PURCHASE_RETURN_REASONS
      : SALES_RETURN_REASONS

  const computedItems = useMemo(
    () =>
      (formData.items || []).map((item) => ({
        ...item,
        lineTotal: calculateReturnLineAmount({
          returnQty: item.returnQty,
          unitPrice: item.unitPrice,
          discountPercent: item.discountPercent,
          taxPercent: item.taxPercent,
        }),
      })),
    [formData.items],
  )

  const totalReturnAmount = useMemo(
    () =>
      Math.round(
        computedItems.reduce((sum, i) => sum + (Number(i.lineTotal) || 0), 0) * 100,
      ) / 100,
    [computedItems],
  )

  if (isEditMode && !editingReturn) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Return record not found</p>
          <Link to={`${basePath}/returns`}>
            <Button variant="outline">Back to Returns</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  if (isEditMode && editingReturn.status !== 'Pending') {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            Return {editingReturn.id} is {editingReturn.status}
          </p>
          <p className="text-xs text-slate-500">
            Only Pending returns can be edited.
          </p>
          <Link to={`${basePath}/returns`}>
            <Button variant="outline">Back to Returns</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleTypeChange = (event) => {
    const nextType = event.target.value
    const nextSources = listReturnableSourceTransactions(nextType)
    const firstSrc = nextSources[0] || null
    const nextReasons =
      nextType === 'Purchase Return' ? PURCHASE_RETURN_REASONS : SALES_RETURN_REASONS

    setFormData((prev) => ({
      ...prev,
      returnType: nextType,
      originalTxnId: firstSrc?.id || '',
      reason: nextReasons[0],
      acceptIntoInventory: nextType === 'Sales Return',
      items: buildLineRows(firstSrc),
    }))
    setErrors({})
    setSubmitError('')
  }

  const handleSourceChange = (event) => {
    const nextTxnId = event.target.value
    const src = sources.find((s) => s.id === nextTxnId) || null
    setFormData((prev) => ({
      ...prev,
      originalTxnId: nextTxnId,
      items: buildLineRows(src),
    }))
    setErrors((prev) => ({ ...prev, originalTxnId: '', items: '', lineErrors: undefined }))
    setSubmitError('')
  }

  const handleQtyChange = (lineId, value) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.lineId === lineId ? { ...item, returnQty: value } : item,
      ),
    }))
    setErrors((prev) => ({ ...prev, items: '', lineErrors: undefined }))
    setSubmitError('')
  }

  const handleFieldChange = (field) => (event) => {
    const value =
      event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const maxMap = {}
    ;(selectedSource?.items || []).forEach((i) => {
      maxMap[i.productId] = i.maxReturnableQty
    })

    const validationErrors = validateReturnForm(formData, selectedSource, maxMap)
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError(
        validationErrors.items ||
          validationErrors.originalTxnId ||
          'Please fix the highlighted return fields.',
      )
      return
    }

    try {
      const saved = isEditMode
        ? updatePendingReturn(editingReturn.id, formData)
        : createReturn(formData)
      navigate(`${basePath}/returns`, {
        state: {
          notice: isEditMode
            ? `Updated pending return ${saved.id}.`
            : `Created ${saved.returnType} ${saved.id} (Pending approval).`,
        },
      })
    } catch (error) {
      if (error.validationErrors) setErrors(error.validationErrors)
      setSubmitError(error.message || 'Unable to save return.')
    }
  }

  const isSales = formData.returnType === 'Sales Return'

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {isEditMode ? `Editing ${editingReturn.id}` : 'New Return Request'}
          </Badge>
        }
        title={isEditMode ? `Edit Return ${editingReturn.id}` : 'Create Return'}
        description="Link a Sales Return to a Sales Invoice or a Purchase Return to a Purchase Order."
        actions={
          <Link to={`${basePath}/returns`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Returns
            </Button>
          </Link>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save return"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Return Transaction Details</CardTitle>
            <CardDescription>
              Select return category, original transaction, date, and return reason
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Select
                id="ret-type"
                label="Return Type"
                required
                disabled={isEditMode}
                value={formData.returnType}
                onChange={handleTypeChange}
                error={errors.returnType}
                options={RETURN_TYPES.map((t) => ({ value: t, label: t }))}
              />

              <Select
                id="ret-txn"
                label={isSales ? 'Original Sales Invoice' : 'Original Purchase Order'}
                required
                disabled={isEditMode}
                value={formData.originalTxnId}
                onChange={handleSourceChange}
                error={errors.originalTxnId}
                options={[
                  {
                    value: '',
                    label:
                      sources.length > 0
                        ? isSales
                          ? 'Select Sales Invoice...'
                          : 'Select Purchase Order...'
                        : 'No eligible transactions available',
                  },
                  ...sources.map((s) => ({
                    value: s.id,
                    label: `${s.txnNumber} — ${s.partyName}`,
                  })),
                ]}
              />

              <FormField
                id="ret-date"
                label="Return Date"
                type="date"
                required
                value={formData.returnDate}
                onChange={handleFieldChange('returnDate')}
                error={errors.returnDate}
              />

              <Select
                id="ret-reason"
                label="Return Reason"
                required
                value={formData.reason}
                onChange={handleFieldChange('reason')}
                error={errors.reason}
                options={reasonOptions.map((r) => ({ value: r, label: r }))}
              />
            </div>

            {selectedSource && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
                <span>
                  {isSales ? 'Customer' : 'Supplier'}:{' '}
                  <strong className="text-slate-900">{selectedSource.partyName}</strong> •
                  Transaction Date: <strong>{selectedSource.date}</strong>
                </span>
                <span>
                  Warehouse: <strong className="text-slate-900">{selectedSource.warehouse}</strong>
                </span>
              </div>
            )}

            {isSales && (
              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 p-3 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(formData.acceptIntoInventory)}
                  onChange={handleFieldChange('acceptIntoInventory')}
                  className="mt-0.5 h-4 w-4 accent-teal-600"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    Accept returned goods back into available stock upon completion
                  </p>
                  <p className="text-slate-500">
                    Available stock only increases after the return is approved, completed, and
                    accepted into inventory.
                  </p>
                </div>
              </label>
            )}

            <div className="space-y-1.5">
              <label htmlFor="ret-notes" className="block text-[13px] font-medium text-slate-700">
                Notes (Optional)
              </label>
              <textarea
                id="ret-notes"
                rows={2}
                value={formData.notes}
                onChange={handleFieldChange('notes')}
                placeholder="Inspection remarks or batch reference..."
                className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </CardContent>
        </Card>

        {/* Product Selection Table */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle className="text-base">Returned Products</CardTitle>
            <CardDescription>
              Enter return quantities (cannot exceed original transaction quantities)
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {errors.items && (
              <div className="px-5 pt-4">
                <AlertBanner tone="error" message={errors.items} />
              </div>
            )}

            {computedItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                Select a valid {isSales ? 'Sales Invoice' : 'Purchase Order'} to load products.
              </div>
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>Product</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell className="text-right">Orig Qty</TableHeaderCell>
                  <TableHeaderCell className="text-right">Returnable Max</TableHeaderCell>
                  <TableHeaderCell className="text-right">Return Qty</TableHeaderCell>
                  <TableHeaderCell className="text-right">Unit Price</TableHeaderCell>
                  <TableHeaderCell className="text-right">GST %</TableHeaderCell>
                  <TableHeaderCell className="text-right">Return Amount</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {computedItems.map((item) => {
                    const lineErr = errors.lineErrors?.[item.lineId]
                    return (
                      <TableRow key={item.lineId}>
                        <TableCell className="text-xs font-semibold text-slate-900">
                          {item.productName}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-slate-600">
                          {item.sku}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {item.originalQty} {item.unit}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs text-amber-700 font-semibold">
                          {item.maxReturnableQty}
                        </TableCell>
                        <TableCell className="text-right align-top">
                          <input
                            type="number"
                            min="0"
                            max={item.maxReturnableQty}
                            step="1"
                            value={item.returnQty}
                            onChange={(e) => handleQtyChange(item.lineId, e.target.value)}
                            aria-label={`Return quantity for ${item.productName}`}
                            className="h-8.5 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                          />
                          {lineErr && (
                            <p className="mt-0.5 text-[11px] text-rose-600">{lineErr}</p>
                          )}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {formatCurrencyINR(item.unitPrice)}
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs">
                          {item.taxPercent || 0}%
                        </TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold text-slate-950">
                          {formatCurrencyINR(item.lineTotal)}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link to={`${basePath}/returns`}>
              <Button type="button" variant="outline" size="sm">
                Cancel
              </Button>
            </Link>
            <Button type="submit" size="sm">
              <Save className="h-3.5 w-3.5" />
              {isEditMode ? 'Update Pending Return' : 'Save Return (Pending)'}
            </Button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-right">
            <span className="text-xs text-slate-500">Total Return Amount</span>
            <p className="font-mono text-lg font-bold text-teal-700">
              {formatCurrencyINR(totalReturnAmount)}
            </p>
          </div>
        </div>
      </form>
    </div>
  )
}
