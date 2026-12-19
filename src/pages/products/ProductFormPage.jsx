import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Barcode,
  Boxes,
  CheckCircle2,
  ImagePlus,
  IndianRupee,
  Info,
  Plus,
  Save,
  Sparkles,
  Tag,
  Trash2,
  X,
} from 'lucide-react'
import { ProductThumbnail } from '@/components/products/ProductThumbnail'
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
} from '@/components/ui'
import { buildCategoryTree } from '@/data/mockCategories'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import {
  MOCK_BRANDS,
  MOCK_WAREHOUSES,
  PRODUCT_TYPE_OPTIONS,
  TAX_OPTIONS,
  UNIT_OPTIONS,
} from '@/data/mockProducts'
import { useAuth } from '@/hooks/useAuth'
import { listCategories } from '@/services/categoryService'
import {
  calculatePricingMetrics,
  createProduct,
  getProductById,
  listProducts,
  updateProduct,
} from '@/services/productService'
import { validateProductForm } from '@/utils/productValidation'

function getOrderedDescendants(rootId, categories) {
  const tree = buildCategoryTree(categories)
  const rootNode = tree.find((node) => node.id === rootId)
  if (!rootNode) return []
  const result = []
  const visit = (nodes) => {
    nodes.forEach((node) => {
      result.push(node)
      if (node.children?.length) {
        visit(node.children)
      }
    })
  }
  visit(rootNode.children || [])
  return result
}

function buildInitialForm(existingProduct, allCategories = []) {
  const rootCategories = allCategories
    .filter((c) => !c.parentId)
    .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999))
  const defaultMain =
    rootCategories.find((c) => c.status === 'Active') || rootCategories[0] || null
  const defaultDescendants = defaultMain
    ? getOrderedDescendants(defaultMain.id, allCategories)
    : []
  const defaultSub =
    defaultDescendants.find((c) => c.status === 'Active') || null

  if (existingProduct) {
    const resolvedSub =
      (existingProduct.subcategoryId &&
        allCategories.find((c) => c.id === existingProduct.subcategoryId)) ||
      allCategories.find(
        (c) =>
          c.parentId &&
          existingProduct.subcategory &&
          c.name.toLowerCase() === existingProduct.subcategory.toLowerCase(),
      ) ||
      null

    return {
      name: existingProduct.name || '',
      sku: existingProduct.sku || '',
      barcode: existingProduct.barcode || '',
      description: existingProduct.description || '',
      imageUrl: existingProduct.imageUrl || '',
      brandId: existingProduct.brandId || MOCK_BRANDS[0].id,
      categoryId: existingProduct.categoryId || defaultMain?.id || '',
      subcategoryId: resolvedSub?.id || existingProduct.subcategoryId || '',
      subcategory: resolvedSub?.name || existingProduct.subcategory || '',
      purchasePrice: String(existingProduct.purchasePrice ?? ''),
      sellingPrice: String(existingProduct.sellingPrice ?? ''),
      taxPercent: String(existingProduct.taxPercent ?? 18),
      discountPercent: String(existingProduct.discountPercent ?? 0),
      unit: existingProduct.unit || 'Piece',
      openingStock: String(existingProduct.openingStock ?? 0),
      currentStock: String(existingProduct.currentStock ?? 0),
      minStockLevel: String(existingProduct.minStockLevel ?? 10),
      maxStockLevel: String(existingProduct.maxStockLevel ?? 200),
      reorderLevel: String(existingProduct.reorderLevel ?? 25),
      warehouse: existingProduct.warehouse || MOCK_WAREHOUSES[0],
      status: existingProduct.status || 'Active',
      productType: existingProduct.productType || 'Physical Stock',
      tags: Array.isArray(existingProduct.tags) ? existingProduct.tags : [],
      notes: existingProduct.notes || '',
    }
  }

  return {
    name: '',
    sku: '',
    barcode: '',
    description: '',
    imageUrl: '',
    brandId: MOCK_BRANDS[0].id,
    categoryId: defaultMain?.id || '',
    subcategoryId: defaultSub?.id || '',
    subcategory: defaultSub?.name || '',
    purchasePrice: '',
    sellingPrice: '',
    taxPercent: '18',
    discountPercent: '0',
    unit: 'Piece',
    openingStock: '0',
    currentStock: '0',
    minStockLevel: '10',
    maxStockLevel: '200',
    reorderLevel: '25',
    warehouse: MOCK_WAREHOUSES[0],
    status: 'Active',
    productType: 'Physical Stock',
    tags: [],
    notes: '',
  }
}

export function ProductFormPage() {
  const { productId } = useParams()
  const isEditMode = Boolean(productId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const allCategories = useMemo(() => listCategories(), [])
  const existingProducts = useMemo(() => listProducts(), [])
  const editingProduct = useMemo(
    () => (isEditMode ? getProductById(productId) : null),
    [isEditMode, productId],
  )

  const [formData, setFormData] = useState(() =>
    buildInitialForm(editingProduct, allCategories),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [tagInput, setTagInput] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const categoryOptions = useMemo(() => {
    const roots = allCategories
      .filter((c) => !c.parentId)
      .sort((a, b) => (a.displayOrder ?? 999) - (b.displayOrder ?? 999) || a.name.localeCompare(b.name))
    return roots
      .filter(
        (c) =>
          c.status === 'Active' ||
          (isEditMode && editingProduct?.categoryId === c.id),
      )
      .map((c) => ({
        value: c.id,
        label: c.status === 'Inactive' ? `${c.name} (Inactive)` : c.name,
      }))
  }, [allCategories, isEditMode, editingProduct])

  const subcategoryOptions = useMemo(() => {
    if (!formData.categoryId) return [{ value: '', label: '— Direct in Main Category —' }]
    const descendants = getOrderedDescendants(formData.categoryId, allCategories)
    const allowed = descendants.filter(
      (sub) =>
        sub.status === 'Active' ||
        (isEditMode && editingProduct?.subcategoryId === sub.id),
    )
    return [
      { value: '', label: '— Direct in Main Category —' },
      ...allowed.map((sub) => {
        const prefix = sub.depth > 1 ? `${'— '.repeat(sub.depth - 1)}` : ''
        const suffix = sub.status === 'Inactive' ? ' (Inactive)' : ''
        return {
          value: sub.id,
          label: `${prefix}${sub.name}${suffix}`,
        }
      }),
    ]
  }, [allCategories, formData.categoryId, isEditMode, editingProduct])

  const selectedCategory = useMemo(
    () => allCategories.find((c) => c.id === formData.categoryId) || allCategories[0] || null,
    [allCategories, formData.categoryId],
  )

  const pricing = useMemo(
    () =>
      calculatePricingMetrics({
        purchasePrice: formData.purchasePrice,
        sellingPrice: formData.sellingPrice,
        discountPercent: formData.discountPercent,
        taxPercent: formData.taxPercent,
      }),
    [
      formData.purchasePrice,
      formData.sellingPrice,
      formData.discountPercent,
      formData.taxPercent,
    ],
  )

  if (isEditMode && !editingProduct) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Product not found</h1>
          <p className="text-sm text-slate-500">
            The requested product ID ({productId}) does not exist in the catalog.
          </p>
          <Link to={`${basePath}/inventory`}>
            <Button variant="outline">Back to Products</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'categoryId') {
        const descendants = getOrderedDescendants(value, allCategories)
        const firstActiveSub = descendants.find((sub) => sub.status === 'Active')
        next.subcategoryId = firstActiveSub?.id || ''
        next.subcategory = firstActiveSub?.name || ''
      }
      if (field === 'subcategoryId') {
        const chosenSub = allCategories.find((c) => c.id === value)
        next.subcategory = chosenSub?.name || ''
      }
      if (!isEditMode && field === 'openingStock') {
        next.currentStock = value
      }
      return next
    })
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleGenerateSku = () => {
    const catCode = (selectedCategory?.code || selectedCategory?.id || 'GEN')
      .replace(/^CAT-/, '')
      .split('-')[0]
      .slice(0, 4)
      .toUpperCase()
    const randomDigits = Math.floor(1000 + Math.random() * 9000)
    setFormData((prev) => ({ ...prev, sku: `SKU-${catCode}-${randomDigits}` }))
    setErrors((prev) => ({ ...prev, sku: '' }))
  }

  const handleGenerateBarcode = () => {
    const randomNine = Math.floor(100000000 + Math.random() * 900000000)
    setFormData((prev) => ({ ...prev, barcode: `8904${randomNine}` }))
    setErrors((prev) => ({ ...prev, barcode: '' }))
  }

  const handleImageFile = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setSubmitError('Please select a valid image file (PNG, JPG, WebP).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFormData((prev) => ({ ...prev, imageUrl: reader.result }))
      }
    }
    reader.readAsDataURL(file)
  }

  const handleAddTag = () => {
    const cleaned = tagInput.trim().toLowerCase()
    if (!cleaned) return
    if (!formData.tags.includes(cleaned)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, cleaned] }))
    }
    setTagInput('')
  }

  const handleRemoveTag = (tagToRemove) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((tag) => tag !== tagToRemove),
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateProductForm(
      formData,
      existingProducts,
      isEditMode ? editingProduct.id : null,
      allCategories,
    )
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError('Please fix the highlighted validation errors before saving.')
      return
    }

    setIsSaving(true)
    setSubmitError('')
    try {
      await new Promise((resolve) => setTimeout(resolve, 250))
      if (isEditMode) {
        const updated = updateProduct(editingProduct.id, formData, user?.fullName)
        navigate(`${basePath}/inventory/${updated.id}`, {
          state: { notice: `Updated "${updated.name}" successfully.` },
        })
      } else {
        const created = createProduct(formData, user?.fullName)
        navigate(`${basePath}/inventory`, {
          state: { notice: `Added "${created.name}" (${created.sku}) to catalog.` },
        })
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to save product.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {isEditMode ? `Editing ${editingProduct.sku}` : 'New Catalog Entry'}
          </Badge>
        }
        title={isEditMode ? `Edit ${editingProduct.name}` : 'Add New Product'}
        description="Enter product details, pricing, and stock levels."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`${basePath}/inventory`)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Products
          </Button>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save product"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Left 2 Columns: Main Sections */}
          <div className="xl:col-span-2 space-y-6">
            {/* Section A: Basic Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">A. Basic Information</CardTitle>
                </div>
                <CardDescription>
                  Core product identity, unique codes, and categorization
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <FormField
                  id="prod-name"
                  label="Product Name"
                  placeholder="e.g. Industrial Barcode Scanner Pro"
                  required
                  value={formData.name}
                  onChange={handleFieldChange('name')}
                  error={errors.name}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="prod-sku"
                    label="SKU (Unique)"
                    placeholder="SKU-EL-1042"
                    required
                    value={formData.sku}
                    onChange={handleFieldChange('sku')}
                    error={errors.sku}
                    rightAction={
                      <button
                        type="button"
                        onClick={handleGenerateSku}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Auto-generate
                      </button>
                    }
                  />

                  <FormField
                    id="prod-barcode"
                    label="Barcode (Unique)"
                    icon={Barcode}
                    placeholder="8904123401014"
                    required
                    value={formData.barcode}
                    onChange={handleFieldChange('barcode')}
                    error={errors.barcode}
                    rightAction={
                      <button
                        type="button"
                        onClick={handleGenerateBarcode}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Generate EAN
                      </button>
                    }
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    id="prod-brand"
                    label="Brand"
                    required
                    value={formData.brandId}
                    onChange={handleFieldChange('brandId')}
                    error={errors.brandId}
                    options={MOCK_BRANDS.map((b) => ({ value: b.id, label: b.name }))}
                  />

                  <Select
                    id="prod-category"
                    label="Category"
                    required
                    value={formData.categoryId}
                    onChange={handleFieldChange('categoryId')}
                    error={errors.categoryId}
                    options={categoryOptions}
                  />

                  <Select
                    id="prod-subcategory"
                    label="Subcategory"
                    value={formData.subcategoryId}
                    onChange={handleFieldChange('subcategoryId')}
                    error={errors.subcategoryId}
                    options={subcategoryOptions}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-desc"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Product Description
                  </label>
                  <textarea
                    id="prod-desc"
                    rows={3}
                    value={formData.description}
                    onChange={handleFieldChange('description')}
                    placeholder="Describe technical specifications, dimensions, and warehouse handling notes..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/8"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Section B: Pricing Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <IndianRupee className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">B. Pricing Information</CardTitle>
                </div>
                <CardDescription>
                  Cost basis, selling rate, GST, and live margin calculation
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <FormField
                    id="prod-purchase-price"
                    label="Purchase Price (₹)"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    required
                    value={formData.purchasePrice}
                    onChange={handleFieldChange('purchasePrice')}
                    error={errors.purchasePrice}
                  />

                  <FormField
                    id="prod-selling-price"
                    label="Selling Price (₹)"
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="0.00"
                    required
                    value={formData.sellingPrice}
                    onChange={handleFieldChange('sellingPrice')}
                    error={errors.sellingPrice}
                  />

                  <Select
                    id="prod-tax"
                    label="Tax / GST (%)"
                    value={formData.taxPercent}
                    onChange={handleFieldChange('taxPercent')}
                    error={errors.taxPercent}
                    options={TAX_OPTIONS.map((t) => ({
                      value: String(t),
                      label: `${t}% GST`,
                    }))}
                  />

                  <FormField
                    id="prod-discount"
                    label="Discount (%)"
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    placeholder="0"
                    value={formData.discountPercent}
                    onChange={handleFieldChange('discountPercent')}
                    error={errors.discountPercent}
                  />
                </div>

                {/* Live Calculated Profit Margin Summary */}
                <div className="grid gap-3 rounded-xl border border-teal-200/80 bg-teal-50/50 p-4 sm:grid-cols-4 text-xs">
                  <div>
                    <span className="text-slate-500">Net Selling Price</span>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-950">
                      {formatCurrencyINR(pricing.netSellingPrice)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Incl. GST ({formData.taxPercent}%)</span>
                    <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-slate-950">
                      {formatCurrencyINR(pricing.priceWithTax)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Profit / Unit</span>
                    <p
                      className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                        pricing.profitPerUnit >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {formatCurrencyINR(pricing.profitPerUnit)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Profit Margin</span>
                    <p
                      className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                        pricing.marginPercent >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      {pricing.marginPercent}%
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Section C: Inventory Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Boxes className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">C. Inventory Information</CardTitle>
                </div>
                <CardDescription>
                  Unit of measurement, stock levels, reorder alerts, and primary hub
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    id="prod-unit"
                    label="Unit of Measurement"
                    required
                    value={formData.unit}
                    onChange={handleFieldChange('unit')}
                    error={errors.unit}
                    options={UNIT_OPTIONS}
                  />

                  <FormField
                    id="prod-opening-stock"
                    label={isEditMode ? 'Opening Stock' : 'Opening Stock'}
                    type="number"
                    min="0"
                    required
                    value={formData.openingStock}
                    onChange={handleFieldChange('openingStock')}
                    error={errors.openingStock}
                  />

                  {isEditMode ? (
                    <FormField
                      id="prod-current-stock"
                      label="Current Stock"
                      type="number"
                      min="0"
                      required
                      value={formData.currentStock}
                      onChange={handleFieldChange('currentStock')}
                    />
                  ) : (
                    <Select
                      id="prod-warehouse"
                      label="Warehouse / Location"
                      required
                      value={formData.warehouse}
                      onChange={handleFieldChange('warehouse')}
                      error={errors.warehouse}
                      options={MOCK_WAREHOUSES}
                    />
                  )}
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    id="prod-min-stock"
                    label="Minimum Stock Level"
                    type="number"
                    min="0"
                    required
                    value={formData.minStockLevel}
                    onChange={handleFieldChange('minStockLevel')}
                    error={errors.minStockLevel}
                  />

                  <FormField
                    id="prod-reorder-level"
                    label="Reorder Level"
                    type="number"
                    min="0"
                    required
                    value={formData.reorderLevel}
                    onChange={handleFieldChange('reorderLevel')}
                    error={errors.reorderLevel}
                  />

                  <FormField
                    id="prod-max-stock"
                    label="Maximum Stock Level"
                    type="number"
                    min="1"
                    required
                    value={formData.maxStockLevel}
                    onChange={handleFieldChange('maxStockLevel')}
                    error={errors.maxStockLevel}
                  />
                </div>

                {isEditMode && (
                  <Select
                    id="prod-warehouse-edit"
                    label="Warehouse / Location"
                    required
                    value={formData.warehouse}
                    onChange={handleFieldChange('warehouse')}
                    error={errors.warehouse}
                    options={MOCK_WAREHOUSES}
                  />
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Image Upload + Additional Info */}
          <div className="space-y-6">
            {/* Image Upload with Preview */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ImagePlus className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">Product Image</CardTitle>
                </div>
                <CardDescription>Upload a photo or paste an image URL</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <ProductThumbnail
                  product={{
                    name: formData.name || 'Product Preview',
                    imageUrl: formData.imageUrl,
                    categoryId: formData.categoryId,
                  }}
                  size="lg"
                />

                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5 text-teal-700" />
                    <span>Upload Image</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="sr-only"
                    />
                  </label>

                  {formData.imageUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setFormData((prev) => ({ ...prev, imageUrl: '' }))}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                      Remove
                    </Button>
                  )}
                </div>

                <FormField
                  id="prod-image-url"
                  label="Or Image URL"
                  placeholder="https://example.com/product.jpg"
                  value={formData.imageUrl.startsWith('data:') ? '' : formData.imageUrl}
                  onChange={handleFieldChange('imageUrl')}
                />
              </CardContent>
            </Card>

            {/* Section D: Additional Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">D. Additional Details</CardTitle>
                </div>
                <CardDescription>Lifecycle status, type, tags, and notes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select
                  id="prod-status"
                  label="Product Status"
                  value={formData.status}
                  onChange={handleFieldChange('status')}
                  options={[
                    { value: 'Active', label: 'Active' },
                    { value: 'Inactive', label: 'Inactive' },
                  ]}
                />

                <Select
                  id="prod-type"
                  label="Product Type"
                  value={formData.productType}
                  onChange={handleFieldChange('productType')}
                  options={PRODUCT_TYPE_OPTIONS}
                />

                {/* Tags input */}
                <div className="space-y-2">
                  <label
                    htmlFor="prod-tag-input"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Tags
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="prod-tag-input"
                      type="text"
                      value={tagInput}
                      onChange={(e) => setTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault()
                          handleAddTag()
                        }
                      }}
                      placeholder="Add tag & press Enter"
                      className="h-10 flex-1 rounded-[10px] border border-slate-200 bg-slate-50/70 px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                    />
                    <Button variant="outline" size="md" onClick={handleAddTag}>
                      <Plus className="h-3.5 w-3.5" />
                      Add
                    </Button>
                  </div>

                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {formData.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700"
                        >
                          #{tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            aria-label={`Remove tag ${tag}`}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="prod-notes"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Internal Notes
                  </label>
                  <textarea
                    id="prod-notes"
                    rows={3}
                    value={formData.notes}
                    onChange={handleFieldChange('notes')}
                    placeholder="Supplier warranty notes, storage warnings..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sticky/Bottom Form Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <span className="inline-flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-teal-700" />
            SKU and Barcode uniqueness are validated automatically on save.
          </span>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() =>
                navigate(
                  isEditMode
                    ? `${basePath}/inventory/${editingProduct.id}`
                    : `${basePath}/inventory`,
                )
              }
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSaving}>
              <Save className="h-4 w-4" />
              {isEditMode ? 'Update Product' : 'Save Product'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
