import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  Calculator,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileText,
  Package,
  Plus,
  Save,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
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
import { MOCK_WAREHOUSES } from '@/data/mockProducts'
import { PAYMENT_METHOD_OPTIONS, PAYMENT_TERMS_OPTIONS } from '@/data/mockSuppliers'
import { useAuth } from '@/hooks/useAuth'
import { getGstRateOptions, getGstSettings } from '@/services/gstService'
import { listProducts } from '@/services/productService'
import {
  createPurchaseOrder,
  generateNextPoNumber,
  getPurchaseOrderById,
  listPurchaseOrders,
  resolveDefaultGstMode,
  resolvePaymentStatus,
  updatePurchaseOrder,
} from '@/services/purchaseService'
import { listSelectableSuppliersForPurchase } from '@/services/supplierService'
import {
  calculatePurchaseOrderPricing,
  getPaymentStatusTone,
  validatePurchaseOrderForm,
} from '@/utils/purchaseValidation'

function buildInitialForm(editingPo, activeSuppliers) {
  if (editingPo) {
    return {
      supplierId: editingPo.supplierId || '',
      poNumber: editingPo.poNumber || '',
      orderDate: editingPo.orderDate || new Date().toISOString().slice(0, 10),
      expectedDeliveryDate: editingPo.expectedDeliveryDate || '',
      warehouse: editingPo.warehouse || MOCK_WAREHOUSES[0],
      referenceNumber: editingPo.referenceNumber || '',
      description: editingPo.description || '',
      internalNotes: editingPo.internalNotes || '',
      gstMode: editingPo.gstMode || 'CGST_SGST',
      items: (editingPo.items || []).map((item) => ({ ...item })),
      overallDiscount: String(editingPo.pricing?.overallDiscount ?? 0),
      shippingCharges: String(editingPo.pricing?.shippingCharges ?? 0),
      additionalCharges: String(editingPo.pricing?.additionalCharges ?? 0),
      paymentTerms: editingPo.paymentTerms || 'Net 30',
      paymentMethod: editingPo.paymentMethod || PAYMENT_METHOD_OPTIONS[0],
      advancePayment: String(editingPo.amountPaid ?? 0),
      paymentReference: '',
      termsAndConditions: editingPo.termsAndConditions || '',
      purchaseNotes: editingPo.purchaseNotes || '',
      documents: Array.isArray(editingPo.documents) ? editingPo.documents : [],
    }
  }

  const defaultSup = activeSuppliers[0] || null
  const today = new Date().toISOString().slice(0, 10)
  const defaultDelivery = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10)

  return {
    supplierId: defaultSup?.id || '',
    poNumber: generateNextPoNumber(),
    orderDate: today,
    expectedDeliveryDate: defaultDelivery,
    warehouse: MOCK_WAREHOUSES[0],
    referenceNumber: '',
    description: '',
    internalNotes: '',
    gstMode: resolveDefaultGstMode(defaultSup),
    items: [],
    overallDiscount: '0',
    shippingCharges: '0',
    additionalCharges: '0',
    paymentTerms: defaultSup?.paymentTerms || 'Net 30',
    paymentMethod: defaultSup?.preferredPaymentMethod || PAYMENT_METHOD_OPTIONS[0],
    advancePayment: '0',
    paymentReference: '',
    termsAndConditions: 'Standard inspection upon delivery; defective units subject to replacement.',
    purchaseNotes: '',
    documents: [],
  }
}

export function PurchaseFormPage() {
  const { poId } = useParams()
  const isEditMode = Boolean(poId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const allOrders = useMemo(() => listPurchaseOrders(), [])
  const activeSuppliers = useMemo(() => listSelectableSuppliersForPurchase(), [])
  const allProducts = useMemo(() => listProducts(), [])

  const editingPo = useMemo(
    () => (isEditMode ? getPurchaseOrderById(poId) : null),
    [isEditMode, poId],
  )

  const [formData, setFormData] = useState(() =>
    buildInitialForm(editingPo, activeSuppliers),
  )
  const [productSearch, setProductSearch] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const selectedSupplier = useMemo(
    () => activeSuppliers.find((s) => s.id === formData.supplierId) || null,
    [activeSuppliers, formData.supplierId],
  )

  const productSearchResults = useMemo(() => {
    const q = productSearch.trim().toLowerCase()
    const pool = allProducts.filter((p) => p.status === 'Active')
    const matched = !q
      ? pool.slice(0, 8)
      : pool.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.sku.toLowerCase().includes(q) ||
            (p.category || '').toLowerCase().includes(q),
        )
    return matched.slice(0, 10)
  }, [allProducts, productSearch])

  const liveSummary = useMemo(
    () =>
      calculatePurchaseOrderPricing({
        items: formData.items,
        overallDiscount: formData.overallDiscount,
        shippingCharges: formData.shippingCharges,
        additionalCharges: formData.additionalCharges,
        gstMode: formData.gstMode,
      }),
    [
      formData.items,
      formData.overallDiscount,
      formData.shippingCharges,
      formData.additionalCharges,
      formData.gstMode,
    ],
  )

  if (isEditMode && !editingPo) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Purchase Order not found</h1>
          <Link to={`${basePath}/orders`}>
            <Button variant="outline">Back to Purchase Orders</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  if (isEditMode && !['Draft', 'Pending Approval', 'Approved'].includes(editingPo.status)) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">
            {editingPo.poNumber} cannot be edited in {editingPo.status} status
          </h1>
          <Link to={`${basePath}/orders/${editingPo.id}`}>
            <Button variant="outline">Back to PO Details</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
    if (submitError) setSubmitError('')
  }

  const handleSupplierChange = (event) => {
    const supplierId = event.target.value
    const sup = activeSuppliers.find((s) => s.id === supplierId)
    setFormData((prev) => ({
      ...prev,
      supplierId,
      gstMode: resolveDefaultGstMode(sup),
      paymentTerms: sup?.paymentTerms || prev.paymentTerms,
      paymentMethod: sup?.preferredPaymentMethod || prev.paymentMethod,
    }))
    if (errors.supplierId) setErrors((prev) => ({ ...prev, supplierId: '' }))
  }

  const handleAddProduct = (product) => {
    setFormData((prev) => {
      const existingIdx = prev.items.findIndex((i) => i.productId === product.id)
      if (existingIdx !== -1) {
        const nextItems = [...prev.items]
        nextItems[existingIdx] = {
          ...nextItems[existingIdx],
          orderedQty: Number(nextItems[existingIdx].orderedQty || 0) + 1,
        }
        return { ...prev, items: nextItems }
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            lineId: `LIN-${Date.now()}-${prev.items.length + 1}`,
            productId: product.id,
            productName: product.name,
            sku: product.sku,
            categoryName: product.category || 'Uncategorized',
            unit: product.unit || 'Piece',
            purchasePrice: Number(product.purchasePrice) || 0,
            availableStock: Number(product.currentStock) || 0,
            orderedQty: 1,
            taxPercent: Number(product.taxPercent) || 18,
            discountPercent: 0,
          },
        ],
      }
    })
    setErrors((prev) => ({ ...prev, items: '' }))
  }

  const handleLineChange = (lineId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.lineId === lineId ? { ...item, [field]: value } : item,
      ),
    }))
    if (errors.lineErrors?.[lineId]?.[field]) {
      setErrors((prev) => ({
        ...prev,
        lineErrors: {
          ...prev.lineErrors,
          [lineId]: { ...prev.lineErrors[lineId], [field]: '' },
        },
      }))
    }
  }

  const handleRemoveLine = (lineId) => {
    setFormData((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.lineId !== lineId),
    }))
  }

  const handleDocUpload = (event) => {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return
    const docs = files.map((file) => ({
      id: `PDOC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
    }))
    setFormData((prev) => ({ ...prev, documents: [...prev.documents, ...docs] }))
    event.target.value = ''
  }

  const handleSave = (asDraft) => {
    const validation = validatePurchaseOrderForm(
      formData,
      allOrders,
      editingPo?.id || null,
      activeSuppliers,
    )
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      setSubmitError('Please fix the highlighted validation errors before saving.')
      return
    }

    try {
      if (isEditMode) {
        const updated = updatePurchaseOrder(editingPo.id, formData, {
          submitForApproval: !asDraft,
          actorName: user?.fullName,
        })
        navigate(`${basePath}/orders/${updated.id}`, {
          replace: true,
          state: { notice: `Updated ${updated.poNumber}.` },
        })
      } else {
        const created = createPurchaseOrder(formData, {
          asDraft,
          actorName: user?.fullName,
        })
        navigate(`${basePath}/orders/${created.id}`, {
          replace: true,
          state: {
            notice: asDraft
              ? `Saved draft ${created.poNumber}.`
              : `Created ${created.poNumber} and submitted for approval.`,
          },
        })
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to save purchase order.')
    }
  }

  const advanceVal = Number(formData.advancePayment || 0)
  const previewRemaining = Math.max(0, liveSummary.pricing.grandTotal - advanceVal)
  const previewPayStatus = resolvePaymentStatus(advanceVal, liveSummary.pricing.grandTotal)

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {isEditMode ? `Editing ${editingPo.poNumber}` : 'New Purchase Order'}
          </Badge>
        }
        title={isEditMode ? `Edit ${editingPo.poNumber}` : 'Create Purchase Order'}
        description="Enter supplier, items, tax, and payment details."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`${basePath}/orders`)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Purchase Orders
          </Button>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save purchase order"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-6">
          {/* A. Supplier Selection */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">A. Supplier Selection</CardTitle>
              </div>
              <CardDescription>
                Only Active suppliers are selectable for new Purchase Orders
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                id="po-supplier"
                label="Select Active Supplier"
                required
                value={formData.supplierId}
                onChange={handleSupplierChange}
                error={errors.supplierId}
                options={[
                  { value: '', label: 'Select supplier...' },
                  ...activeSuppliers.map((sup) => ({
                    value: sup.id,
                    label: `${sup.name} (${sup.code}) — ${sup.city}`,
                  })),
                ]}
              />

              {selectedSupplier && (
                <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-400">Contact Person</p>
                    <p className="font-semibold text-slate-900">
                      {selectedSupplier.primaryContactName}
                    </p>
                    <p className="text-slate-500">{selectedSupplier.email}</p>
                    <p className="font-mono text-slate-600">{selectedSupplier.phone}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">GSTIN & Terms</p>
                    <p className="font-mono font-semibold text-slate-900">
                      {selectedSupplier.gstin || 'Unregistered'}
                    </p>
                    <p className="text-slate-600">
                      Payment Terms: <strong>{selectedSupplier.paymentTerms}</strong>
                    </p>
                    <p className="text-slate-500">
                      State: {selectedSupplier.state || '—'} (
                      {selectedSupplier.state?.toLowerCase() ===
                      (getGstSettings().state || '').toLowerCase()
                        ? 'Intra-state CGST+SGST'
                        : 'Inter-state IGST'}
                      )
                    </p>
                  </div>
                  <div className="sm:col-span-2 lg:col-span-1">
                    <p className="text-[11px] text-slate-400">Billing & Shipping</p>
                    <p className="line-clamp-2 text-slate-700">
                      <strong>Bill:</strong> {selectedSupplier.billingAddress || selectedSupplier.locationLabel}
                    </p>
                    <p className="mt-1 line-clamp-2 text-slate-600">
                      <strong>Ship:</strong> {selectedSupplier.shippingAddress || selectedSupplier.locationLabel}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* B. Purchase Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ClipboardList className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">B. Purchase Information</CardTitle>
              </div>
              <CardDescription>
                Unique PO identifier, delivery timeline, and receiving warehouse
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  id="po-number"
                  label="PO Number"
                  required
                  value={formData.poNumber}
                  onChange={handleFieldChange('poNumber')}
                  error={errors.poNumber}
                  disabled={isEditMode}
                />
                <FormField
                  id="po-date"
                  label="Order Date"
                  type="date"
                  required
                  value={formData.orderDate}
                  onChange={handleFieldChange('orderDate')}
                  error={errors.orderDate}
                />
                <FormField
                  id="po-delivery-date"
                  label="Expected Delivery"
                  type="date"
                  required
                  value={formData.expectedDeliveryDate}
                  onChange={handleFieldChange('expectedDeliveryDate')}
                  error={errors.expectedDeliveryDate}
                />
                <Select
                  id="po-warehouse"
                  label="Delivery Warehouse"
                  required
                  value={formData.warehouse}
                  onChange={handleFieldChange('warehouse')}
                  error={errors.warehouse}
                  options={MOCK_WAREHOUSES.map((w) => ({ value: w, label: w }))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="po-ref"
                  label="Reference Number"
                  placeholder="e.g. RFQ-2026-109"
                  value={formData.referenceNumber}
                  onChange={handleFieldChange('referenceNumber')}
                />
                <FormField
                  id="po-desc"
                  label="Purchase Description"
                  placeholder="Brief purpose of this purchase order..."
                  value={formData.description}
                  onChange={handleFieldChange('description')}
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="po-internal-notes"
                  className="block text-[13px] font-medium text-slate-700"
                >
                  Internal Notes
                </label>
                <textarea
                  id="po-internal-notes"
                  rows={2}
                  value={formData.internalNotes}
                  onChange={handleFieldChange('internalNotes')}
                  placeholder="Internal procurement notes (not shared externally)..."
                  className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>
            </CardContent>
          </Card>

          {/* C. Product Selection */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">C. Product Selection & Line Items</CardTitle>
              </div>
              <CardDescription>
                Search products from Product Management by name or SKU and set order quantities
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {errors.items && <AlertBanner tone="error" message={errors.items} />}

              {/* Search & Quick Add Picker */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search catalog products by name or SKU to add..."
                    className="h-9 w-full rounded-[10px] border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
                  />
                </div>

                <div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
                  {productSearchResults.map((prod) => (
                    <button
                      key={prod.id}
                      type="button"
                      onClick={() => handleAddProduct(prod)}
                      className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-teal-300 hover:bg-teal-50/40 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900">{prod.name}</p>
                        <p className="text-[11px] text-slate-500">
                          <span className="font-mono">{prod.sku}</span> • {prod.category} • Stock:{' '}
                          <strong>{prod.currentStock}</strong> {prod.unit}
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-teal-700">
                        <Plus className="h-3.5 w-3.5" />
                        {formatCurrencyINR(prod.purchasePrice)}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Line Items Table */}
              {liveSummary.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No products added yet. Click any product above to add it to this Purchase Order.
                </div>
              ) : (
                <Table>
                  <TableHead>
                    <TableHeaderCell>Product</TableHeaderCell>
                    <TableHeaderCell className="text-right">Price (₹)</TableHeaderCell>
                    <TableHeaderCell className="text-right">Qty</TableHeaderCell>
                    <TableHeaderCell className="text-right">Disc %</TableHeaderCell>
                    <TableHeaderCell className="text-right">Tax %</TableHeaderCell>
                    <TableHeaderCell className="text-right">Line Total</TableHeaderCell>
                    <TableHeaderCell className="text-right">Remove</TableHeaderCell>
                  </TableHead>
                  <TableBody>
                    {liveSummary.items.map((item) => {
                      const lErr = errors.lineErrors?.[item.lineId] || {}
                      return (
                        <TableRow key={item.lineId}>
                          <TableCell className="min-w-[180px]">
                            <p className="text-xs font-semibold text-slate-900">
                              {item.productName}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              <span className="font-mono">{item.sku}</span> • {item.categoryName} •{' '}
                              {item.unit}
                              {item.availableStock !== undefined
                                ? ` • In Stock: ${item.availableStock}`
                                : ''}
                            </p>
                            {(lErr.orderedQty || lErr.purchasePrice) && (
                              <p className="mt-1 text-[11px] font-medium text-rose-600">
                                {lErr.orderedQty || lErr.purchasePrice}
                              </p>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.purchasePrice}
                              onChange={(e) =>
                                handleLineChange(item.lineId, 'purchasePrice', e.target.value)
                              }
                              aria-label={`Purchase price for ${item.productName}`}
                              className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <input
                              type="number"
                              min="1"
                              step="1"
                              value={item.orderedQty}
                              onChange={(e) =>
                                handleLineChange(item.lineId, 'orderedQty', e.target.value)
                              }
                              aria-label={`Order quantity for ${item.productName}`}
                              className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={item.discountPercent}
                              onChange={(e) =>
                                handleLineChange(item.lineId, 'discountPercent', e.target.value)
                              }
                              aria-label={`Discount percent for ${item.productName}`}
                              className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <select
                              value={String(item.taxPercent ?? 0)}
                              onChange={(e) =>
                                handleLineChange(item.lineId, 'taxPercent', e.target.value)
                              }
                              aria-label={`Tax percent for ${item.productName}`}
                              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs text-slate-900"
                            >
                              {getGstRateOptions(item.taxPercent).map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.value}%
                                </option>
                              ))}
                            </select>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-950 whitespace-nowrap">
                            {formatCurrencyINR(item.lineTotal)}
                          </TableCell>
                          <TableCell className="text-right">
                            <button
                              type="button"
                              onClick={() => handleRemoveLine(item.lineId)}
                              aria-label={`Remove ${item.productName}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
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
            </CardContent>
          </Card>

          {/* F. Additional Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileText className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">F. Additional Information</CardTitle>
              </div>
              <CardDescription>
                Terms & conditions, supporting quotes/documents, and delivery notes
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label
                    htmlFor="po-terms-cond"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Terms & Conditions
                  </label>
                  <textarea
                    id="po-terms-cond"
                    rows={3}
                    value={formData.termsAndConditions}
                    onChange={handleFieldChange('termsAndConditions')}
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="space-y-1.5">
                  <label
                    htmlFor="po-notes"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Purchase / Vendor Notes
                  </label>
                  <textarea
                    id="po-notes"
                    rows={3}
                    value={formData.purchaseNotes}
                    onChange={handleFieldChange('purchaseNotes')}
                    placeholder="Dock schedule, packaging instructions, or QA requirements..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-slate-700">
                    Supporting Documents (Frontend Preview)
                  </span>
                  <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                    <Upload className="h-3.5 w-3.5 text-teal-700" />
                    <span>Attach Quote / File</span>
                    <input
                      type="file"
                      multiple
                      onChange={handleDocUpload}
                      className="sr-only"
                    />
                  </label>
                </div>
                {formData.documents.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {formData.documents.map((doc) => (
                      <span
                        key={doc.id}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700"
                      >
                        <FileText className="h-3.5 w-3.5 text-teal-700" />
                        <span>{doc.name}</span>
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({
                              ...prev,
                              documents: prev.documents.filter((d) => d.id !== doc.id),
                            }))
                          }
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Pricing/Tax Summary & Payment Information */}
        <div className="space-y-6">
          {/* D. Pricing & Tax Calculation */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">D. Pricing & GST Calculation</CardTitle>
              </div>
              <CardDescription>
                Automatic line totals, discounts, shipping, and CGST+SGST / IGST
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <Select
                id="po-gst-mode"
                label="GST Transaction Type"
                value={formData.gstMode}
                onChange={handleFieldChange('gstMode')}
                options={[
                  { value: 'CGST_SGST', label: 'Intra-State (CGST + SGST)' },
                  { value: 'IGST', label: 'Inter-State (IGST)' },
                ]}
              />

              <div className="grid gap-3 sm:grid-cols-3 xl:grid-cols-1">
                <FormField
                  id="po-overall-disc"
                  label="Overall Discount (₹)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.overallDiscount}
                  onChange={handleFieldChange('overallDiscount')}
                  error={errors.overallDiscount}
                />
                <FormField
                  id="po-shipping"
                  label="Shipping Charges (₹)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.shippingCharges}
                  onChange={handleFieldChange('shippingCharges')}
                  error={errors.shippingCharges}
                />
                <FormField
                  id="po-additional"
                  label="Additional Charges (₹)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.additionalCharges}
                  onChange={handleFieldChange('additionalCharges')}
                  error={errors.additionalCharges}
                />
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-mono font-medium text-slate-900">
                    {formatCurrencyINR(liveSummary.pricing.subtotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Item Discounts</span>
                  <span className="font-mono text-rose-600">
                    -{formatCurrencyINR(liveSummary.pricing.itemDiscountTotal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Overall Discount</span>
                  <span className="font-mono text-rose-600">
                    -{formatCurrencyINR(liveSummary.pricing.overallDiscount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="text-slate-600 font-medium">Taxable Amount</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCurrencyINR(liveSummary.pricing.taxableAmount)}
                  </span>
                </div>
                {formData.gstMode === 'CGST_SGST' ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">CGST</span>
                      <span className="font-mono text-slate-800">
                        {formatCurrencyINR(liveSummary.pricing.cgstAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">SGST</span>
                      <span className="font-mono text-slate-800">
                        {formatCurrencyINR(liveSummary.pricing.sgstAmount)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-slate-500">IGST</span>
                    <span className="font-mono text-slate-800">
                      {formatCurrencyINR(liveSummary.pricing.igstAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Shipping & Additional</span>
                  <span className="font-mono text-slate-800">
                    {formatCurrencyINR(
                      liveSummary.pricing.shippingCharges +
                        liveSummary.pricing.additionalCharges,
                    )}
                  </span>
                </div>
                <div className="flex justify-between border-t border-slate-300 pt-2.5 text-sm">
                  <span className="font-bold text-slate-950">Grand Total</span>
                  <span className="font-mono font-bold text-teal-700">
                    {formatCurrencyINR(liveSummary.pricing.grandTotal)}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* E. Payment Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">E. Payment Information</CardTitle>
              </div>
              <CardDescription>
                Terms, preferred method, and optional advance payment
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <Select
                id="po-pay-terms"
                label="Payment Terms"
                value={formData.paymentTerms}
                onChange={handleFieldChange('paymentTerms')}
                options={PAYMENT_TERMS_OPTIONS.map((t) => ({ value: t, label: t }))}
              />
              <Select
                id="po-pay-method"
                label="Payment Method"
                value={formData.paymentMethod}
                onChange={handleFieldChange('paymentMethod')}
                options={PAYMENT_METHOD_OPTIONS.map((m) => ({ value: m, label: m }))}
              />

              {!isEditMode && (
                <>
                  <FormField
                    id="po-advance"
                    label="Advance Payment (₹)"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.advancePayment}
                    onChange={handleFieldChange('advancePayment')}
                    error={errors.advancePayment}
                  />
                  {advanceVal > 0 && (
                    <FormField
                      id="po-pay-ref"
                      label="Advance Reference / UTR"
                      placeholder="e.g. UTR-441209"
                      value={formData.paymentReference}
                      onChange={handleFieldChange('paymentReference')}
                    />
                  )}
                </>
              )}

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount Paid</span>
                  <span className="font-mono font-semibold text-emerald-700">
                    {formatCurrencyINR(advanceVal)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Remaining Balance</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCurrencyINR(previewRemaining)}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-1">
                  <span className="text-slate-500">Payment Status</span>
                  <Badge tone={getPaymentStatusTone(previewPayStatus)} dot>
                    {previewPayStatus}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <span className="inline-flex items-center gap-2 text-xs text-slate-500">
          <CheckCircle2 className="h-4 w-4 text-teal-700" />
          Only active suppliers are eligible; GST & grand total are rounded automatically.
        </span>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() =>
              navigate(
                isEditMode
                  ? `${basePath}/orders/${editingPo.id}`
                  : `${basePath}/orders`,
              )
            }
          >
            Cancel
          </Button>
          {(!isEditMode || editingPo?.status === 'Draft') && (
            <Button
              type="button"
              variant="secondary"
              onClick={() => handleSave(true)}
            >
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
          )}
          <Button type="button" onClick={() => handleSave(false)}>
            <Send className="h-4 w-4" />
            {isEditMode ? 'Save Purchase Order' : 'Create Purchase Order'}
          </Button>
        </div>
      </div>
    </div>
  )
}
