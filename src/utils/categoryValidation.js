import { getDescendantIds } from '../data/mockCategories.js'

export function validateCategoryForm(formData, existingCategories = [], editingId = null) {
  const errors = {}

  const trimmedName = (formData.name || '').trim()
  if (!trimmedName || trimmedName.length < 2) {
    errors.name = 'Category name must be at least 2 characters.'
  }

  const normalizedCode = (formData.code || '').trim().toUpperCase()
  if (!normalizedCode) {
    errors.code = 'Category code is required.'
  } else if (!/^[A-Z0-9-]+$/.test(normalizedCode)) {
    errors.code = 'Category code may contain only letters, numbers, and hyphens.'
  } else if (
    existingCategories.some(
      (cat) => cat.id !== editingId && cat.code.toUpperCase() === normalizedCode,
    )
  ) {
    errors.code = `Category code "${normalizedCode}" is already in use.`
  }

  const categoryType = formData.categoryType || (formData.parentId ? 'Subcategory' : 'Main Category')
  const parentId = categoryType === 'Main Category' ? null : formData.parentId || null

  if (categoryType === 'Subcategory' && !parentId) {
    errors.parentId = 'Please select a parent category for this subcategory.'
  }

  if (parentId) {
    if (editingId && parentId === editingId) {
      errors.parentId = 'A category cannot be its own parent.'
    } else if (editingId) {
      const descendants = getDescendantIds(editingId, existingCategories)
      if (descendants.includes(parentId)) {
        errors.parentId = 'Circular hierarchy detected: cannot assign a descendant as parent.'
      }
    }
  }

  const displayOrder = Number(formData.displayOrder)
  if (
    formData.displayOrder === '' ||
    !Number.isFinite(displayOrder) ||
    displayOrder < 0
  ) {
    errors.displayOrder = 'Display order must be 0 or a positive number.'
  }

  if (formData.slug && !/^[a-z0-9-]+$/.test(formData.slug.trim())) {
    errors.slug = 'Slug may contain only lowercase letters, numbers, and hyphens.'
  }

  return errors
}
