import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, CheckCircle2, Plus, Save, Trash2 } from 'lucide-react'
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
import { useAuth } from '@/hooks/useAuth'
import { listCustomers, listSelectableCustomersForSales } from '@/services/customerService'
import { getGstRateOptions, getGstSettings } from '@/services/gstService'
import {
  createSalesInvoice,
  generateNextInvoiceCode,
  getInvoiceRecordById,
  listAllInvoices,
  resolvePartyGstMode,
  updateSalesInvoice,
} from '@/services/invoiceService'
import { listProducts } from '@/services/productService'
import {
  calculateSalesInvoicePricing,
  validateSalesInvoiceForm,
} from '@/utils/invoiceValidation'

function buildEmptyRow(products) {
  const first = products.find((p) => p.status === 'Active' && p.availableStock > 0) || products[0]
  return {
    lineId: `SIL-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
    productId: first?.id || '',
    quantity: 1,
    unitPrice: Number(first?.sellingPrice) || 0,
    discountPercent: 0,
    taxPercent: Number(first?.taxPercent ?? 18),
  }
}

function buildInitialForm(editingInv, customers, products) {
  if (editingInv) {
    return {
      invoiceNumber: editingInv.invoiceNumber || '',
      invoiceDate: editingInv.invoiceDate || new Date().toISOString().slice(0, 10),
      dueDate: editingInv.dueDate || '',
      customerId: editingInv.customerId || '',
      items: (editingInv.items || []).map((item) => ({
        lineId: item.lineId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        discountPercent: item.discountPercent || 0,
        taxPercent: item.taxPercent ?? 18,
      })),
    }
  }

  const today = new Date().toISOString().slice(0, 10)
  const due = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10)
  const defaultCus = customers[0] || null

  return {
    invoiceNumber: generateNextInvoiceCode('sales'),
    invoiceDate: today,
    dueDate: due,
    customerId: defaultCus?.id || '',
    items: products.length > 0 ? [buildEmptyRow(products)] : [],
  }
}

export function SalesInvoiceFormPage() {
  const { invoiceId } = useParams()
  const isEditMode = Boolean(invoiceId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const editingInvoice = useMemo(
    () => (isEditMode ? getInvoiceRecordById(invoiceId) : null),
    [isEditMode, invoiceId],
  )
  const products = useMemo(() => listProducts(), [])
  const productsMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products])
  const customers = useMemo(
    () => (isEditMode ? listCustomers() : listSelectableCustomersForSales()),
    [isEditMode],
  )
  const gstSettings = useMemo(() => getGstSettings(), [])

  const [formData, setFormData] = useState(() =>
    buildInitialForm(editingInvoice, customers, products),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === formData.customerId) || null,
    [customers, formData.customerId],
  )

  const gstMode = useMemo(
    () => resolvePartyGstMode(selectedCustomer),
    [selectedCustomer],
  )

  const liveSummary = useMemo(
    () =>
      calculateSalesInvoicePricing({
        items: formData.items,
        gstMode,
        gstSettings,
      }),
    [formData.items, gstMode, gstSettings],
  )

  if (isEditMode && !editingInvoice) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Sales invoice not found</p>
          <Link to={`${basePath}/invoices`}>
            <Button variant="outline">Back to Invoices</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  if (isEditMode && editingInvoice.invoiceStatus !== 'Draft') {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            Invoice {editingInvoice.invoiceNumber} is {editingInvoice.invoiceStatus}
          </p>
          <p className="text-xs text-slate-500">
            Finalized or cancelled invoices are locked and cannot be edited.
          </p>
          <Link to={`${basePath}/invoices/${editingInvoice.id}`}>
            <Button variant="outline">View Invoice</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
  }

  const handleProductChange = (lineId, productId) => {
    const product = productsMap.get(productId)
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.lineId === lineId
          ? {
              ...item,
              productId,
              unitPrice: Number(product?.sellingPrice) || 0,
              taxPercent: Number(product?.taxPercent ?? 18),
            }
          : item,
      ),
    }))
    setErrors((prev) => ({ ...prev, items: '', lineErrors: undefined }))
  }

  const handleLineChange = (lineId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.lineId === lineId ? { ...item, [field]: value } : item,
      ),
    }))
    setErrors((prev) => ({ ...prev, items: '', lineErrors: undefined }))
  }

  const handleAddRow = () => {
    setFormData((prev) => ({
      ...prev,
      items: [...prev.items, buildEmptyRow(products)],
    }))
    setErrors((prev) => ({ ...prev, items: '' }))
  }

  const handleRemoveRow = (lineId) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((item) => item.lineId !== lineId),
    }))
  }

  const handleSubmit = (finalize) => {
    const validationErrors = validateSalesInvoiceForm(
      formData,
      listAllInvoices(),
      isEditMode ? editingInvoice.id : null,
      customers,
      products,
    )
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError(
        validationErrors.items ||
          validationErrors.customerId ||
          'Please fix the highlighted invoice fields.',
      )
      return
    }

    try {
      const saved = isEditMode
        ? updateSalesInvoice(editingInvoice.id, formData, { finalize })
        : createSalesInvoice(formData, { finalize })
      navigate(`${basePath}/invoices/${saved.id}`, {
        state: {
          notice: finalize
            ? `Sales invoice ${saved.invoiceNumber} finalized.`
            : `Sales invoice ${saved.invoiceNumber} saved as Draft.`,
        },
      })
    } catch (error) {
      if (error.validationErrors) setErrors(error.validationErrors)
      setSubmitError(error.message || 'Unable to save sales invoice.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {isEditMode ? `Editing Draft ${editingInvoice.invoiceNumber}` : 'Sales Billing'}
          </Badge>
        }
        title={isEditMode ? `Edit Sales Invoice` : 'Create Sales Invoice'}
        description="Bill a customer with automatic GST calculation and stock availability checks."
        actions={
          <Link to={`${basePath}/invoices`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Invoices
            </Button>
          </Link>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save sales invoice"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      {/* Invoice Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Invoice Information</CardTitle>
          <CardDescription>
            Invoice numbering, dates, and customer GST state detection
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormField
              id="si-number"
              label="Invoice Number"
              required
              value={formData.invoiceNumber}
              onChange={handleFieldChange('invoiceNumber')}
              error={errors.invoiceNumber}
            />

            <Select
              id="si-customer"
              label="Customer"
              required
              value={formData.customerId}
              onChange={handleFieldChange('customerId')}
              error={errors.customerId}
              options={[
                { value: '', label: 'Select customer...' },
                ...customers.map((c) => ({
                  value: c.id,
                  label: `${c.name} (${c.state || 'India'})`,
                })),
              ]}
            />

            <FormField
              id="si-date"
              label="Invoice Date"
              type="date"
              required
              value={formData.invoiceDate}
              onChange={handleFieldChange('invoiceDate')}
              error={errors.invoiceDate}
            />

            <FormField
              id="si-due-date"
              label="Due Date"
              type="date"
              required
              value={formData.dueDate}
              onChange={handleFieldChange('dueDate')}
              error={errors.dueDate}
            />
          </div>

          {selectedCustomer && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs">
              <div className="text-slate-600">
                <strong className="text-slate-900">{selectedCustomer.name}</strong> • GSTIN:{' '}
                <span className="font-mono">{selectedCustomer.gstin || 'Unregistered'}</span> •
                State: <strong>{selectedCustomer.state || '—'}</strong>
              </div>
              <Badge tone={gstMode === 'CGST_SGST' ? 'success' : 'brand'} dot>
                {gstMode === 'CGST_SGST'
                  ? `Intra-state (CGST + SGST) • ${gstSettings.state}`
                  : `Inter-state (IGST) • ${gstSettings.state} → ${selectedCustomer.state}`}
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Product Details */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base">Product Details</CardTitle>
              <CardDescription>
                Available stock is validated against Product Management inventory
              </CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm" onClick={handleAddRow}>
              <Plus className="h-3.5 w-3.5" />
              Add Product Row
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {errors.items && (
            <div className="px-5 pt-4">
              <AlertBanner tone="error" message={errors.items} />
            </div>
          )}

          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell className="text-right">Qty</TableHeaderCell>
              <TableHeaderCell className="text-right">Unit Price (₹)</TableHeaderCell>
              <TableHeaderCell className="text-right">Discount (%)</TableHeaderCell>
              <TableHeaderCell className="text-right">GST Rate</TableHeaderCell>
              <TableHeaderCell className="text-right">Taxable Amount</TableHeaderCell>
              <TableHeaderCell className="text-right">Total Amount</TableHeaderCell>
              <TableHeaderCell className="text-right">Remove</TableHeaderCell>
            </TableHead>
            <TableBody>
              {liveSummary.items.map((item) => {
                const product = productsMap.get(item.productId)
                const lineErr = errors.lineErrors?.[item.lineId] || {}
                return (
                  <TableRow key={item.lineId}>
                    <TableCell className="min-w-[220px]">
                      <select
                        value={item.productId}
                        onChange={(e) => handleProductChange(item.lineId, e.target.value)}
                        aria-label="Select product"
                        className="h-8.5 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-900"
                      >
                        {products.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.sku}) — Avail: {p.availableStock}
                          </option>
                        ))}
                      </select>
                      {product && (
                        <p className="mt-1 text-[11px] text-slate-500">
                          Available Stock: <strong>{product.availableStock}</strong> {product.unit}
                        </p>
                      )}
                      {lineErr.productId && (
                        <p className="mt-0.5 text-[11px] text-rose-600">{lineErr.productId}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-right align-top">
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={(e) => handleLineChange(item.lineId, 'quantity', e.target.value)}
                        className="h-8.5 w-20 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                      />
                      {lineErr.quantity && (
                        <p className="mt-0.5 text-[11px] text-rose-600">{lineErr.quantity}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-right align-top">
                      <input
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={item.unitPrice}
                        onChange={(e) =>
                          handleLineChange(item.lineId, 'unitPrice', e.target.value)
                        }
                        className="h-8.5 w-24 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                      />
                      {lineErr.unitPrice && (
                        <p className="mt-0.5 text-[11px] text-rose-600">{lineErr.unitPrice}</p>
                      )}
                    </TableCell>
                    <TableCell className="text-right align-top">
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.5"
                        value={item.discountPercent}
                        onChange={(e) =>
                          handleLineChange(item.lineId, 'discountPercent', e.target.value)
                        }
                        className="h-8.5 w-16 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                      />
                    </TableCell>
                    <TableCell className="text-right align-top">
                      <select
                        value={String(item.taxPercent ?? 0)}
                        onChange={(e) =>
                          handleLineChange(item.lineId, 'taxPercent', e.target.value)
                        }
                        aria-label="Select GST rate"
                        className="h-8.5 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                      >
                        {getGstRateOptions(item.taxPercent).map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.value}%
                          </option>
                        ))}
                      </select>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-700 whitespace-nowrap">
                      {formatCurrencyINR(item.taxableAmount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                      {formatCurrencyINR(item.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right">
                      <button
                        type="button"
                        onClick={() => handleRemoveRow(item.lineId)}
                        disabled={liveSummary.items.length <= 1}
                        aria-label="Remove product row"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Invoice Summary & Actions */}
      <div className="flex flex-col-reverse gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <Link to={`${basePath}/invoices`}>
            <Button type="button" variant="outline" size="sm">
              Cancel
            </Button>
          </Link>
          <Button type="button" variant="outline" size="sm" onClick={() => handleSubmit(false)}>
            <Save className="h-3.5 w-3.5" />
            Save as Draft
          </Button>
          <Button type="button" size="sm" onClick={() => handleSubmit(true)}>
            <CheckCircle2 className="h-3.5 w-3.5" />
            {isEditMode ? 'Update & Finalize' : 'Create & Finalize Invoice'}
          </Button>
        </div>

        <Card className="w-full lg:max-w-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm">Invoice Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-mono font-medium">
                {formatCurrencyINR(liveSummary.pricing.subtotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Total Discount</span>
              <span className="font-mono text-rose-600">
                -{formatCurrencyINR(liveSummary.pricing.totalDiscount)}
              </span>
            </div>
            {gstMode === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">CGST</span>
                  <span className="font-mono">
                    {formatCurrencyINR(liveSummary.pricing.cgstAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SGST</span>
                  <span className="font-mono">
                    {formatCurrencyINR(liveSummary.pricing.sgstAmount)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-slate-500">IGST</span>
                <span className="font-mono">
                  {formatCurrencyINR(liveSummary.pricing.igstAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-950">
              <span>Grand Total</span>
              <span className="font-mono text-teal-700">
                {formatCurrencyINR(liveSummary.pricing.grandTotal)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
