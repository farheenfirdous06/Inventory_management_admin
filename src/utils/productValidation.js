export function validateProductForm(
  formData,
  existingProducts = [],
  editingId = null,
  categories = [],
) {
  const errors = {}
  const editingProduct = editingId
    ? existingProducts.find((item) => item.id === editingId) || null
    : null

  if (!formData.name || formData.name.trim().length < 2) {
    errors.name = 'Product name must be at least 2 characters.'
  }

  const normalizedSku = (formData.sku || '').trim().toUpperCase()
  if (!normalizedSku) {
    errors.sku = 'SKU is required.'
  } else if (!/^[A-Z0-9-]+$/.test(normalizedSku)) {
    errors.sku = 'SKU may contain only letters, numbers, and hyphens.'
  } else if (
    existingProducts.some(
      (item) => item.id !== editingId && item.sku.toUpperCase() === normalizedSku,
    )
  ) {
    errors.sku = `SKU "${normalizedSku}" is already assigned to another product.`
  }

  const normalizedBarcode = (formData.barcode || '').trim()
  if (!normalizedBarcode) {
    errors.barcode = 'Barcode is required.'
  } else if (!/^[A-Za-z0-9]{6,20}$/.test(normalizedBarcode)) {
    errors.barcode = 'Barcode must be 6 to 20 alphanumeric digits.'
  } else if (
    existingProducts.some(
      (item) => item.id !== editingId && item.barcode === normalizedBarcode,
    )
  ) {
    errors.barcode = `Barcode "${normalizedBarcode}" is already assigned to another product.`
  }

  if (!formData.brandId) {
    errors.brandId = 'Please select a brand.'
  }

  if (!formData.categoryId) {
    errors.categoryId = 'Please select a category.'
  } else if (categories.length > 0) {
    const chosenCategory = categories.find((cat) => cat.id === formData.categoryId)
    if (!chosenCategory) {
      errors.categoryId = 'Selected category no longer exists.'
    } else if (
      chosenCategory.status === 'Inactive' &&
      (!editingProduct || editingProduct.categoryId !== formData.categoryId)
    ) {
      errors.categoryId =
        'Inactive categories cannot be assigned to new or updated products.'
    }
  }

  if (formData.subcategoryId && categories.length > 0) {
    const chosenSubcategory = categories.find((cat) => cat.id === formData.subcategoryId)
    if (!chosenSubcategory) {
      errors.subcategoryId = 'Selected subcategory no longer exists.'
    } else if (
      chosenSubcategory.status === 'Inactive' &&
      (!editingProduct || editingProduct.subcategoryId !== formData.subcategoryId)
    ) {
      errors.subcategoryId = 'Inactive subcategories cannot be assigned to products.'
    }
  }

  const purchasePrice = Number(formData.purchasePrice)
  if (formData.purchasePrice === '' || !Number.isFinite(purchasePrice) || purchasePrice < 0) {
    errors.purchasePrice = 'Enter a valid non-negative purchase price.'
  }

  const sellingPrice = Number(formData.sellingPrice)
  if (formData.sellingPrice === '' || !Number.isFinite(sellingPrice) || sellingPrice < 0) {
    errors.sellingPrice = 'Enter a valid non-negative selling price.'
  }

  const taxPercent = Number(formData.taxPercent)
  if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
    errors.taxPercent = 'Tax percentage must be between 0 and 100.'
  }

  const discountPercent = Number(formData.discountPercent || 0)
  if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
    errors.discountPercent = 'Discount must be between 0% and 100%.'
  }

  if (!formData.unit) {
    errors.unit = 'Select a unit of measurement.'
  }

  const openingStock = Number(formData.openingStock)
  if (formData.openingStock === '' || !Number.isFinite(openingStock) || openingStock < 0) {
    errors.openingStock = 'Opening stock must be 0 or greater.'
  }

  const minStock = Number(formData.minStockLevel)
  const maxStock = Number(formData.maxStockLevel)
  const reorder = Number(formData.reorderLevel)

  if (formData.minStockLevel === '' || !Number.isFinite(minStock) || minStock < 0) {
    errors.minStockLevel = 'Minimum stock must be 0 or greater.'
  }
  if (formData.maxStockLevel === '' || !Number.isFinite(maxStock) || maxStock <= 0) {
    errors.maxStockLevel = 'Maximum stock must be greater than 0.'
  } else if (Number.isFinite(minStock) && maxStock < minStock) {
    errors.maxStockLevel = 'Maximum stock must be greater than or equal to minimum stock.'
  }
  if (formData.reorderLevel === '' || !Number.isFinite(reorder) || reorder < 0) {
    errors.reorderLevel = 'Reorder level must be 0 or greater.'
  }

  if (!formData.warehouse) {
    errors.warehouse = 'Please assign a warehouse location.'
  }

  return errors
}
