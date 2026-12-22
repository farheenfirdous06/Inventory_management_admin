import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calculator,
  CheckCircle2,
  CreditCard,
  FileText,
  Package,
  Plus,
  Save,
  Search,
  Send,
  ShoppingBag,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react'
import { ProductThumbnail } from '@/components/products/ProductThumbnail'
import { CustomerFormModal } from '@/components/sales/CustomerFormModal'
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
import {
  SALES_CHANNELS,
  SALES_PAYMENT_METHODS,
} from '@/data/mockSales'
import { PAYMENT_TERMS_OPTIONS } from '@/data/mockSuppliers'
import { useAuth } from '@/hooks/useAuth'
import { listSelectableCustomersForSales } from '@/services/customerService'
import { getGstRateOptions, getGstSettings } from '@/services/gstService'
import { listProducts } from '@/services/productService'
import {
  createSalesOrder,
  generateNextSoNumber,
  getSalesOrderById,
  listSalesOrders,
  resolveDefaultSalesGstMode,
  resolveSalesPaymentStatus,
  updateSalesOrder,
} from '@/services/salesService'
import { getPaymentStatusTone } from '@/utils/purchaseValidation'
import {
  calculateSalesOrderPricing,
  validateSalesOrderForm,
} from '@/utils/salesValidation'

function buildInitialForm(editingOrder, activeCustomers, actorName) {
  if (editingOrder) {
    return {
      customerId: editingOrder.customerId || '',
      billingAddress: editingOrder.customerSnapshot?.billingAddress || '',
      shippingAddress: editingOrder.customerSnapshot?.shippingAddress || '',
      orderNumber: editingOrder.orderNumber || '',
      orderDate: editingOrder.orderDate || new Date().toISOString().slice(0, 10),
      expectedDeliveryDate: editingOrder.expectedDeliveryDate || '',
      salesChannel: editingOrder.salesChannel || 'Direct',
      warehouse: editingOrder.warehouse || MOCK_WAREHOUSES[0],
      referenceNumber: editingOrder.referenceNumber || '',
      salesperson: editingOrder.salesperson || actorName || 'Rohan Verma',
      internalNotes: editingOrder.internalNotes || '',
      salesNotes: editingOrder.salesNotes || '',
      termsAndConditions: editingOrder.termsAndConditions || '',
      deliveryInstructions: editingOrder.deliveryInstructions || '',
      documents: Array.isArray(editingOrder.documents) ? editingOrder.documents : [],
      gstMode: editingOrder.gstMode || 'CGST_SGST',
      items: (editingOrder.items || []).map((i) => ({ ...i })),
      overallDiscount: String(editingOrder.pricing?.overallDiscount ?? 0),
      shippingCharges: String(editingOrder.pricing?.shippingCharges ?? 0),
      additionalCharges: String(editingOrder.pricing?.additionalCharges ?? 0),
      paymentTerms: editingOrder.paymentTerms || 'Net 30',
      paymentMethod: editingOrder.paymentMethod || SALES_PAYMENT_METHODS[0],
      advancePayment: String(editingOrder.amountPaid ?? 0),
      paymentReference: '',
    }
  }

  const defaultCus = activeCustomers[0] || null
  const today = new Date().toISOString().slice(0, 10)
  const delivery = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10)

  return {
    customerId: defaultCus?.id || '',
    billingAddress: defaultCus?.billingAddress || '',
    shippingAddress: defaultCus?.shippingAddress || '',
    orderNumber: generateNextSoNumber(),
    orderDate: today,
    expectedDeliveryDate: delivery,
    salesChannel: 'Direct',
    warehouse: MOCK_WAREHOUSES[0],
    referenceNumber: '',
    salesperson: actorName || 'Rohan Verma',
    internalNotes: '',
    salesNotes: '',
    termsAndConditions: 'Goods once dispatched can be returned within 7 days if unopened.',
    deliveryInstructions: '',
    documents: [],
    gstMode: resolveDefaultSalesGstMode(defaultCus),
    items: [],
    overallDiscount: '0',
    shippingCharges: '0',
    additionalCharges: '0',
    paymentTerms: 'Net 30',
    paymentMethod: SALES_PAYMENT_METHODS[0],
    advancePayment: '0',
    paymentReference: '',
  }
}

export function SalesFormPage() {
  const { orderId } = useParams()
  const isEditMode = Boolean(orderId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const allOrders = useMemo(() => listSalesOrders(), [])
  const [activeCustomers, setActiveCustomers] = useState(() =>
    listSelectableCustomersForSales(),
  )
  const allProducts = useMemo(() => listProducts(), [])

  const editingOrder = useMemo(
    () => (isEditMode ? getSalesOrderById(orderId) : null),
    [isEditMode, orderId],
  )

  const [formData, setFormData] = useState(() =>
    buildInitialForm(editingOrder, activeCustomers, user?.fullName),
  )
  const [productSearch, setProductSearch] = useState('')
  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const selectedCustomer = useMemo(
    () => activeCustomers.find((c) => c.id === formData.customerId) || null,
    [activeCustomers, formData.customerId],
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
      calculateSalesOrderPricing({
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

  if (isEditMode && !editingOrder) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Sales Order not found</h1>
          <Link to={`${basePath}/sales`}>
            <Button variant="outline">Back to Sales Orders</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  if (isEditMode && !['Draft', 'Pending Confirmation'].includes(editingOrder.status)) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">
            {editingOrder.orderNumber} cannot be edited in {editingOrder.status} status
          </h1>
          <Link to={`${basePath}/sales/${editingOrder.id}`}>
            <Button variant="outline">Back to Order Details</Button>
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

  const handleCustomerChange = (customerId) => {
    const cus = activeCustomers.find((c) => c.id === customerId)
    setFormData((prev) => ({
      ...prev,
      customerId,
      billingAddress: cus?.billingAddress || '',
      shippingAddress: cus?.shippingAddress || cus?.billingAddress || '',
      gstMode: resolveDefaultSalesGstMode(cus),
    }))
    if (errors.customerId) setErrors((prev) => ({ ...prev, customerId: '' }))
  }

  const handleAddProduct = (product) => {
    const available = product.availableStock ?? product.currentStock ?? 0
    if (available <= 0) {
      setSubmitError(`${product.name} (${product.sku}) has 0 available stock and cannot be added.`)
      return
    }
    setSubmitError('')

    setFormData((prev) => {
      const existingIdx = prev.items.findIndex((i) => i.productId === product.id)
      if (existingIdx !== -1) {
        const curQty = Number(prev.items[existingIdx].orderedQty || 0)
        if (curQty + 1 > available) {
          setSubmitError(`Cannot exceed available stock (${available}) for ${product.name}.`)
          return prev
        }
        const nextItems = [...prev.items]
        nextItems[existingIdx] = { ...nextItems[existingIdx], orderedQty: curQty + 1 }
        return { ...prev, items: nextItems }
      }
      return {
        ...prev,
        items: [
          ...prev.items,
          {
            lineId: `SOL-${Date.now()}-${prev.items.length + 1}`,
            productId: product.id,
            productName: product.name,
            imageUrl: product.imageUrl || '',
            sku: product.sku,
            categoryName: product.category || 'Uncategorized',
            unit: product.unit || 'Piece',
            availableStock: available,
            sellingPrice: Number(product.sellingPrice) || 0,
            orderedQty: 1,
            discountPercent: Number(product.discountPercent) || 0,
            taxPercent: Number(product.taxPercent) || 18,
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

  const handleSave = (asDraft) => {
    const validation = validateSalesOrderForm(
      formData,
      allOrders,
      editingOrder?.id || null,
      activeCustomers,
      allProducts,
    )
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      setSubmitError('Please fix the highlighted validation errors before saving.')
      return
    }

    try {
      if (isEditMode) {
        const updated = updateSalesOrder(editingOrder.id, formData, {
          submitForConfirmation: !asDraft,
          actorName: user?.fullName,
        })
        navigate(`${basePath}/sales/${updated.id}`, {
          replace: true,
          state: { notice: `Updated ${updated.orderNumber}.` },
        })
      } else {
        const created = createSalesOrder(formData, {
          asDraft,
          actorName: user?.fullName,
        })
        navigate(`${basePath}/sales/${created.id}`, {
          replace: true,
          state: {
            notice: asDraft
              ? `Saved draft ${created.orderNumber}.`
              : `Created ${created.orderNumber} (Pending Confirmation).`,
          },
        })
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to save sales order.')
    }
  }

  const advanceVal = Number(formData.advancePayment || 0)
  const previewRemaining = Math.max(0, liveSummary.pricing.grandTotal - advanceVal)
  const previewPayStatus = resolveSalesPaymentStatus(advanceVal, liveSummary.pricing.grandTotal)

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {isEditMode ? `Editing ${editingOrder.orderNumber}` : 'New Sales Order'}
          </Badge>
        }
        title={isEditMode ? `Edit ${editingOrder.orderNumber}` : 'Create Sales Order'}
        description="Enter customer, items, tax, and payment details."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate(`${basePath}/sales`)}>
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sales Orders
          </Button>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save sales order"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2 space-y-6">
          {/* A. Customer Selection */}
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-teal-700" />
                    <CardTitle className="text-base">A. Customer Selection</CardTitle>
                  </div>
                  <CardDescription>
                    Choose an active customer or add a new customer directly
                  </CardDescription>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setCustomerModalOpen(true)}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Add New Customer
                </Button>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <Select
                id="so-customer"
                label="Customer"
                required
                value={formData.customerId}
                onChange={(e) => handleCustomerChange(e.target.value)}
                error={errors.customerId}
                options={[
                  { value: '', label: 'Select customer...' },
                  ...activeCustomers.map((c) => ({
                    value: c.id,
                    label: `${c.name} (${c.code}) — ${c.city}`,
                  })),
                ]}
              />

              {selectedCustomer && (
                <div className="grid gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-3 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-400">Contact Details</p>
                    <p className="font-semibold text-slate-900">{selectedCustomer.name}</p>
                    <p className="text-slate-500">{selectedCustomer.email}</p>
                    <p className="font-mono text-slate-600">{selectedCustomer.phone}</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Tax & Location</p>
                    <p className="font-mono font-semibold text-slate-900">
                      {selectedCustomer.gstin || 'Individual / Unregistered'}
                    </p>
                    <p className="text-slate-500">
                      {selectedCustomer.locationLabel} (
                      {selectedCustomer.state?.toLowerCase() ===
                      (getGstSettings().state || '').toLowerCase()
                        ? 'Intra-state CGST+SGST'
                        : 'Inter-state IGST'}
                      )
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-400">Account Standing</p>
                    <p className="font-mono font-semibold text-amber-700">
                      Outstanding: {formatCurrencyINR(selectedCustomer.outstandingBalance || 0)}
                    </p>
                    <p className="text-slate-500">{selectedCustomer.orderCount} prior order(s)</p>
                  </div>
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="so-billing-addr" className="block text-[13px] font-medium text-slate-700">
                    Order Billing Address
                  </label>
                  <textarea
                    id="so-billing-addr"
                    rows={2}
                    value={formData.billingAddress}
                    onChange={handleFieldChange('billingAddress')}
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs text-slate-900"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="so-shipping-addr" className="block text-[13px] font-medium text-slate-700">
                    Order Shipping Address
                  </label>
                  <textarea
                    id="so-shipping-addr"
                    rows={2}
                    value={formData.shippingAddress}
                    onChange={handleFieldChange('shippingAddress')}
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs text-slate-900"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* B. Sales Information */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">B. Sales Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <FormField
                  id="so-number"
                  label="Sales Order #"
                  required
                  disabled={isEditMode}
                  value={formData.orderNumber}
                  onChange={handleFieldChange('orderNumber')}
                  error={errors.orderNumber}
                />
                <FormField
                  id="so-date"
                  label="Order Date"
                  type="date"
                  required
                  value={formData.orderDate}
                  onChange={handleFieldChange('orderDate')}
                  error={errors.orderDate}
                />
                <FormField
                  id="so-del-date"
                  label="Expected Delivery"
                  type="date"
                  required
                  value={formData.expectedDeliveryDate}
                  onChange={handleFieldChange('expectedDeliveryDate')}
                  error={errors.expectedDeliveryDate}
                />
                <Select
                  id="so-channel"
                  label="Sales Channel"
                  value={formData.salesChannel}
                  onChange={handleFieldChange('salesChannel')}
                  options={SALES_CHANNELS.map((c) => ({ value: c, label: c }))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <Select
                  id="so-warehouse"
                  label="Dispatch Warehouse"
                  required
                  value={formData.warehouse}
                  onChange={handleFieldChange('warehouse')}
                  error={errors.warehouse}
                  options={MOCK_WAREHOUSES.map((w) => ({ value: w, label: w }))}
                />
                <FormField
                  id="so-ref"
                  label="Reference Number"
                  placeholder="Customer PO / RFQ #"
                  value={formData.referenceNumber}
                  onChange={handleFieldChange('referenceNumber')}
                />
                <FormField
                  id="so-salesperson"
                  label="Salesperson"
                  value={formData.salesperson}
                  onChange={handleFieldChange('salesperson')}
                />
              </div>

              <FormField
                id="so-internal-notes"
                label="Internal Notes"
                placeholder="Internal coordination remarks..."
                value={formData.internalNotes}
                onChange={handleFieldChange('internalNotes')}
              />
            </CardContent>
          </Card>

          {/* C. Product Selection */}
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Package className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">C. Product Selection (Stock Validated)</CardTitle>
              </div>
              <CardDescription>
                Add products from Product Management; overselling above available stock is prevented
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {errors.items && <AlertBanner tone="error" message={errors.items} />}

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Search catalog products by name or SKU..."
                    className="h-9 w-full rounded-[10px] border border-slate-200 bg-white pl-9 pr-3 text-xs"
                  />
                </div>

                <div className="grid max-h-52 gap-2 overflow-y-auto sm:grid-cols-2">
                  {productSearchResults.map((prod) => {
                    const avail = prod.availableStock ?? prod.currentStock ?? 0
                    return (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => handleAddProduct(prod)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-left text-xs transition-colors hover:border-teal-300 hover:bg-teal-50/40 cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ProductThumbnail product={prod} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900">{prod.name}</p>
                            <p className="text-[11px] text-slate-500">
                              <span className="font-mono">{prod.sku}</span> • Avail:{' '}
                              <strong className={avail <= 0 ? 'text-rose-600' : 'text-emerald-700'}>
                                {avail} {prod.unit}
                              </strong>
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex shrink-0 items-center gap-1 font-mono font-semibold text-teal-700">
                          <Plus className="h-3.5 w-3.5" />
                          {formatCurrencyINR(prod.sellingPrice)}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {liveSummary.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                  No products added yet. Select an in-stock product above.
                </div>
              ) : (
                <Table>
                  <TableHead>
                    <TableHeaderCell>Product</TableHeaderCell>
                    <TableHeaderCell className="text-right">Avail.</TableHeaderCell>
                    <TableHeaderCell className="text-right">Price (₹)</TableHeaderCell>
                    <TableHeaderCell className="text-right">Qty</TableHeaderCell>
                    <TableHeaderCell className="text-right">Disc %</TableHeaderCell>
                    <TableHeaderCell className="text-right">GST %</TableHeaderCell>
                    <TableHeaderCell className="text-right">Line Total</TableHeaderCell>
                    <TableHeaderCell className="text-right">Del</TableHeaderCell>
                  </TableHead>
                  <TableBody>
                    {liveSummary.items.map((item) => {
                      const prod = allProducts.find((p) => p.id === item.productId)
                      const avail = prod ? prod.availableStock ?? prod.currentStock : item.availableStock ?? 0
                      const lErr = errors.lineErrors?.[item.lineId] || {}
                      return (
                        <TableRow key={item.lineId}>
                          <TableCell className="min-w-[170px]">
                            <div className="flex items-center gap-2.5">
                              <ProductThumbnail product={prod || item} size="sm" />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-slate-900">
                                  {item.productName}
                                </p>
                                <p className="text-[11px] text-slate-400">
                                  <span className="font-mono">{item.sku}</span> • {item.categoryName}
                                </p>
                                {(lErr.orderedQty || lErr.sellingPrice) && (
                                  <p className="text-[11px] font-medium text-rose-600">
                                    {lErr.orderedQty || lErr.sellingPrice}
                                  </p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs text-slate-600 whitespace-nowrap">
                            {avail} {item.unit}
                          </TableCell>
                          <TableCell className="text-right">
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.sellingPrice}
                              onChange={(e) => handleLineChange(item.lineId, 'sellingPrice', e.target.value)}
                              className="h-8 w-24 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <input
                              type="number"
                              min="1"
                              max={avail || undefined}
                              step="1"
                              value={item.orderedQty}
                              onChange={(e) => handleLineChange(item.lineId, 'orderedQty', e.target.value)}
                              className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="0.5"
                              value={item.discountPercent}
                              onChange={(e) => handleLineChange(item.lineId, 'discountPercent', e.target.value)}
                              className="h-8 w-16 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <select
                              value={String(item.taxPercent ?? 0)}
                              onChange={(e) => handleLineChange(item.lineId, 'taxPercent', e.target.value)}
                              aria-label={`Tax percent for ${item.productName}`}
                              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-right font-mono text-xs"
                            >
                              {getGstRateOptions(item.taxPercent).map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.value}%
                                </option>
                              ))}
                            </select>
                          </TableCell>
                          <TableCell className="text-right font-mono text-xs font-semibold text-slate-950 whitespace-nowrap">
                            {formatCurrencyINR(item.lineTotal)}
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
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <label htmlFor="so-notes" className="block text-[13px] font-medium text-slate-700">
                    Sales Notes
                  </label>
                  <textarea
                    id="so-notes"
                    rows={2}
                    value={formData.salesNotes}
                    onChange={handleFieldChange('salesNotes')}
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="so-terms" className="block text-[13px] font-medium text-slate-700">
                    Terms & Conditions
                  </label>
                  <textarea
                    id="so-terms"
                    rows={2}
                    value={formData.termsAndConditions}
                    onChange={handleFieldChange('termsAndConditions')}
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="so-del-instr" className="block text-[13px] font-medium text-slate-700">
                    Delivery Instructions
                  </label>
                  <textarea
                    id="so-del-instr"
                    rows={2}
                    value={formData.deliveryInstructions}
                    onChange={handleFieldChange('deliveryInstructions')}
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer">
                  <Upload className="h-3.5 w-3.5 text-teal-700" />
                  <span>Attach Supporting Document</span>
                  <input
                    type="file"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || [])
                      setFormData((p) => ({
                        ...p,
                        documents: [
                          ...p.documents,
                          ...files.map((f) => ({ id: `SDOC-${Date.now()}-${f.name}`, name: f.name })),
                        ],
                      }))
                      e.target.value = ''
                    }}
                    className="sr-only"
                  />
                </label>

                <div className="flex flex-wrap gap-2">
                  {formData.documents.map((doc) => (
                    <span
                      key={doc.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs"
                    >
                      {doc.name}
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((p) => ({
                            ...p,
                            documents: p.documents.filter((d) => d.id !== doc.id),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Pricing & Payment */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <Calculator className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">D. Pricing & GST Calculation</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <Select
                id="so-gst-mode"
                label="GST Transaction Type"
                value={formData.gstMode}
                onChange={handleFieldChange('gstMode')}
                options={[
                  { value: 'CGST_SGST', label: 'Intra-State (CGST + SGST)' },
                  { value: 'IGST', label: 'Inter-State (IGST)' },
                ]}
              />

              <FormField
                id="so-overall-disc"
                label="Overall Discount (₹)"
                type="number"
                min="0"
                step="0.01"
                value={formData.overallDiscount}
                onChange={handleFieldChange('overallDiscount')}
                error={errors.overallDiscount}
              />
              <FormField
                id="so-shipping"
                label="Shipping Charges (₹)"
                type="number"
                min="0"
                step="0.01"
                value={formData.shippingCharges}
                onChange={handleFieldChange('shippingCharges')}
                error={errors.shippingCharges}
              />
              <FormField
                id="so-additional"
                label="Additional Charges (₹)"
                type="number"
                min="0"
                step="0.01"
                value={formData.additionalCharges}
                onChange={handleFieldChange('additionalCharges')}
                error={errors.additionalCharges}
              />

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/80 p-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">Subtotal</span>
                  <span className="font-mono font-medium">{formatCurrencyINR(liveSummary.pricing.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Item Discounts</span>
                  <span className="font-mono text-rose-600">-{formatCurrencyINR(liveSummary.pricing.itemDiscountTotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Overall Discount</span>
                  <span className="font-mono text-rose-600">-{formatCurrencyINR(liveSummary.pricing.overallDiscount)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-200 pt-2">
                  <span className="font-medium text-slate-700">Taxable Amount</span>
                  <span className="font-mono font-semibold">{formatCurrencyINR(liveSummary.pricing.taxableAmount)}</span>
                </div>
                {formData.gstMode === 'CGST_SGST' ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">CGST</span>
                      <span className="font-mono">{formatCurrencyINR(liveSummary.pricing.cgstAmount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">SGST</span>
                      <span className="font-mono">{formatCurrencyINR(liveSummary.pricing.sgstAmount)}</span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-slate-500">IGST</span>
                    <span className="font-mono">{formatCurrencyINR(liveSummary.pricing.igstAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Shipping & Additional</span>
                  <span className="font-mono">
                    {formatCurrencyINR(liveSummary.pricing.shippingCharges + liveSummary.pricing.additionalCharges)}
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

          <Card>
            <CardHeader>
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">E. Payment Information</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 text-xs">
              <Select
                id="so-pay-terms"
                label="Payment Terms"
                value={formData.paymentTerms}
                onChange={handleFieldChange('paymentTerms')}
                options={PAYMENT_TERMS_OPTIONS.map((t) => ({ value: t, label: t }))}
              />
              <Select
                id="so-pay-method"
                label="Payment Method"
                value={formData.paymentMethod}
                onChange={handleFieldChange('paymentMethod')}
                options={SALES_PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
              />
              {!isEditMode && (
                <FormField
                  id="so-advance"
                  label="Advance Payment (₹)"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.advancePayment}
                  onChange={handleFieldChange('advancePayment')}
                  error={errors.advancePayment}
                />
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
          Stock availability is validated against sellable inventory to prevent overselling.
        </span>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            onClick={() =>
              navigate(isEditMode ? `${basePath}/sales/${editingOrder.id}` : `${basePath}/sales`)
            }
          >
            Cancel
          </Button>
          {(!isEditMode || editingOrder?.status === 'Draft') && (
            <Button type="button" variant="secondary" onClick={() => handleSave(true)}>
              <Save className="h-4 w-4" />
              Save as Draft
            </Button>
          )}
          <Button type="button" onClick={() => handleSave(false)}>
            <Send className="h-4 w-4" />
            {isEditMode ? 'Save Sales Order' : 'Create Sales Order'}
          </Button>
        </div>
      </div>

      <CustomerFormModal
        key={`inline-cus-${customerModalOpen}`}
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSaved={(newCus) => {
          const updatedList = listSelectableCustomersForSales()
          setActiveCustomers(updatedList)
          setFormData((prev) => ({
            ...prev,
            customerId: newCus.id,
            billingAddress: newCus.billingAddress || '',
            shippingAddress: newCus.shippingAddress || newCus.billingAddress || '',
            gstMode: resolveDefaultSalesGstMode(newCus),
          }))
          setCustomerModalOpen(false)
        }}
      />
    </div>
  )
}
