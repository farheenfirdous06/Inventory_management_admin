import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import {
  ArrowLeft,
  CheckCircle2,
  FolderTree,
  GitBranch,
  ImagePlus,
  Info,
  Save,
  Settings2,
  Sparkles,
  Trash2,
} from 'lucide-react'
import { CategoryThumbnail } from '@/components/categories/CategoryThumbnail'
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
import { getDescendantIds, slugifyCategoryName } from '@/data/mockCategories'
import { useAuth } from '@/hooks/useAuth'
import {
  createCategory,
  getCategoryById,
  listCategories,
  updateCategory,
} from '@/services/categoryService'
import { validateCategoryForm } from '@/utils/categoryValidation'

function buildInitialForm(editingCategory, presetParentId) {
  if (editingCategory) {
    return {
      name: editingCategory.name || '',
      code: editingCategory.code || '',
      slug: editingCategory.slug || '',
      description: editingCategory.description || '',
      imageUrl: editingCategory.imageUrl || '',
      categoryType: editingCategory.parentId ? 'Subcategory' : 'Main Category',
      parentId: editingCategory.parentId || '',
      displayOrder: String(editingCategory.displayOrder ?? 1),
      status: editingCategory.status || 'Active',
      notes: editingCategory.notes || '',
    }
  }

  return {
    name: '',
    code: '',
    slug: '',
    description: '',
    imageUrl: '',
    categoryType: presetParentId ? 'Subcategory' : 'Main Category',
    parentId: presetParentId || '',
    displayOrder: '1',
    status: 'Active',
    notes: '',
  }
}

export function CategoryFormPage() {
  const { categoryId } = useParams()
  const [searchParams] = useSearchParams()
  const presetParentId = searchParams.get('parentId') || ''
  const isEditMode = Boolean(categoryId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const allCategories = useMemo(() => listCategories(), [])
  const editingCategory = useMemo(
    () => (isEditMode ? getCategoryById(categoryId) : null),
    [isEditMode, categoryId],
  )

  const [formData, setFormData] = useState(() =>
    buildInitialForm(editingCategory, presetParentId),
  )
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  const validParentOptions = useMemo(() => {
    const blockedIds = new Set(
      isEditMode && editingCategory
        ? [editingCategory.id, ...getDescendantIds(editingCategory.id, allCategories)]
        : [],
    )
    return allCategories
      .filter((c) => !blockedIds.has(c.id))
      .sort((a, b) => a.depth - b.depth || a.name.localeCompare(b.name))
      .map((c) => ({
        value: c.id,
        label: `${'— '.repeat(c.depth)}${c.name} (${c.code})${c.status === 'Inactive' ? ' [Inactive]' : ''}`,
      }))
  }, [allCategories, isEditMode, editingCategory])

  if (isEditMode && !editingCategory) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Category not found</h1>
          <p className="text-sm text-slate-500">
            The requested category ({categoryId}) does not exist.
          </p>
          <Link to={`${basePath}/categories`}>
            <Button variant="outline">Back to Categories</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'categoryType' && value === 'Main Category') {
        next.parentId = ''
      }
      if (field === 'name' && !isEditMode && !prev.slug) {
        next.slug = slugifyCategoryName(value)
      }
      return next
    })
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleGenerateCode = () => {
    const prefix = (formData.name || 'CT')
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 2)
      .toUpperCase()
      .padEnd(2, 'X')
    const digits = Math.floor(100 + Math.random() * 900)
    setFormData((prev) => ({ ...prev, code: `${prefix}-${digits}` }))
    setErrors((prev) => ({ ...prev, code: '' }))
  }

  const handleAutoSlug = () => {
    setFormData((prev) => ({ ...prev, slug: slugifyCategoryName(prev.name) }))
    setErrors((prev) => ({ ...prev, slug: '' }))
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

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateCategoryForm(
      formData,
      allCategories,
      isEditMode ? editingCategory.id : null,
    )
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError('Please fix the highlighted fields before saving.')
      return
    }

    setIsSaving(true)
    setSubmitError('')
    try {
      await new Promise((resolve) => setTimeout(resolve, 200))
      if (isEditMode) {
        const updated = updateCategory(editingCategory.id, formData)
        navigate(`${basePath}/categories/${updated.id}`, {
          state: { notice: `Updated category "${updated.name}".` },
        })
      } else {
        const created = createCategory(formData)
        navigate(`${basePath}/categories`, {
          state: {
            notice: `Created ${created.parentId ? 'subcategory' : 'category'} "${created.name}" (${created.code}).`,
          },
        })
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to save category.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            {isEditMode
              ? `Editing ${editingCategory.code}`
              : formData.categoryType === 'Subcategory'
                ? 'New Subcategory'
                : 'New Main Category'}
          </Badge>
        }
        title={isEditMode ? `Edit ${editingCategory.name}` : 'Add Category'}
        description="Enter category details and parent group."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`${basePath}/categories`)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Categories
          </Button>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save category"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Left 2 Columns */}
          <div className="xl:col-span-2 space-y-6">
            {/* A. Basic Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">A. Basic Information</CardTitle>
                </div>
                <CardDescription>
                  Category name, unique identifier code, and description
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="cat-name"
                    label="Category Name"
                    icon={FolderTree}
                    placeholder="e.g. Barcode Scanners"
                    required
                    value={formData.name}
                    onChange={handleFieldChange('name')}
                    error={errors.name}
                  />

                  <FormField
                    id="cat-code"
                    label="Category Code (Unique)"
                    placeholder="EL-105"
                    required
                    value={formData.code}
                    onChange={handleFieldChange('code')}
                    error={errors.code}
                    rightAction={
                      <button
                        type="button"
                        onClick={handleGenerateCode}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Auto-generate
                      </button>
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cat-desc"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Description
                  </label>
                  <textarea
                    id="cat-desc"
                    rows={3}
                    value={formData.description}
                    onChange={handleFieldChange('description')}
                    placeholder="Describe products grouped under this category..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/8"
                  />
                </div>
              </CardContent>
            </Card>

            {/* B. Hierarchy Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <GitBranch className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">B. Hierarchy Information</CardTitle>
                </div>
                <CardDescription>
                  Choose Main Category or nest under any parent category (circular links blocked)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <Select
                    id="cat-type"
                    label="Category Type"
                    value={formData.categoryType}
                    onChange={handleFieldChange('categoryType')}
                    options={[
                      { value: 'Main Category', label: 'Main Category (Root)' },
                      { value: 'Subcategory', label: 'Subcategory (Nested)' },
                    ]}
                  />

                  {formData.categoryType === 'Subcategory' && (
                    <Select
                      id="cat-parent"
                      label="Parent Category"
                      required
                      value={formData.parentId}
                      onChange={handleFieldChange('parentId')}
                      error={errors.parentId}
                      options={[
                        { value: '', label: 'Select parent category...' },
                        ...validParentOptions,
                      ]}
                      helperText="Supports nested subcategories; self and child branches are excluded."
                    />
                  )}
                </div>
              </CardContent>
            </Card>

            {/* C. Additional Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">C. Additional Information</CardTitle>
                </div>
                <CardDescription>
                  Display sorting order, lifecycle status, SEO slug, and internal notes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    id="cat-order"
                    label="Display Order"
                    type="number"
                    min="0"
                    required
                    value={formData.displayOrder}
                    onChange={handleFieldChange('displayOrder')}
                    error={errors.displayOrder}
                  />

                  <Select
                    id="cat-status"
                    label="Category Status"
                    value={formData.status}
                    onChange={handleFieldChange('status')}
                    options={[
                      { value: 'Active', label: 'Active' },
                      { value: 'Inactive', label: 'Inactive' },
                    ]}
                  />

                  <FormField
                    id="cat-slug"
                    label="SEO-Friendly Slug"
                    placeholder="barcode-scanners"
                    value={formData.slug}
                    onChange={handleFieldChange('slug')}
                    error={errors.slug}
                    rightAction={
                      <button
                        type="button"
                        onClick={handleAutoSlug}
                        className="text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        Auto-slug
                      </button>
                    }
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="cat-notes"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Notes
                  </label>
                  <textarea
                    id="cat-notes"
                    rows={2}
                    value={formData.notes}
                    onChange={handleFieldChange('notes')}
                    placeholder="Operational rules or warehouse storage notes..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Image Upload Preview */}
          <div>
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ImagePlus className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">Category Image</CardTitle>
                </div>
                <CardDescription>Upload an image or paste an icon URL</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <CategoryThumbnail
                  category={{
                    name: formData.name || 'Category Preview',
                    imageUrl: formData.imageUrl,
                    parentId: formData.categoryType === 'Subcategory' ? formData.parentId || 'sub' : null,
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
                  id="cat-image-url"
                  label="Or Image URL"
                  placeholder="https://example.com/category.png"
                  value={formData.imageUrl.startsWith('data:') ? '' : formData.imageUrl}
                  onChange={handleFieldChange('imageUrl')}
                />
              </CardContent>
            </Card>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <span className="inline-flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-teal-700" />
            Category code uniqueness and circular-hierarchy protection are enforced on save.
          </span>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() =>
                navigate(
                  isEditMode
                    ? `${basePath}/categories/${editingCategory.id}`
                    : `${basePath}/categories`,
                )
              }
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSaving}>
              <Save className="h-4 w-4" />
              {isEditMode ? 'Update Category' : 'Save Category'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
