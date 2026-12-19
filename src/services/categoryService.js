import {
  buildCategoryTree,
  getCategoryDepth,
  getCategoryTrail,
  getDescendantIds,
  readStoredCategories,
  slugifyCategoryName,
  writeStoredCategories,
} from '../data/mockCategories.js'
import {
  listProducts,
  reassignProductsCategory,
  syncProductsOnCategoryMove,
} from './productService.js'

function isProductDirectInCategory(product, category) {
  if (product.subcategoryId) {
    return product.subcategoryId === category.id
  }
  return product.categoryId === category.id
}

function enrichCategories(rawCategories, products) {
  const byId = new Map(rawCategories.map((c) => [c.id, c]))

  const directProductsMap = new Map()
  rawCategories.forEach((cat) => {
    const count = products.filter((p) => isProductDirectInCategory(p, cat)).length
    directProductsMap.set(cat.id, count)
  })

  return rawCategories.map((cat) => {
    const descendants = getDescendantIds(cat.id, rawCategories)
    const directChildren = rawCategories.filter((c) => c.parentId === cat.id)
    const directProductCount = directProductsMap.get(cat.id) || 0
    const descendantProductCount = descendants.reduce(
      (sum, descId) => sum + (directProductsMap.get(descId) || 0),
      0,
    )
    const productCount = directProductCount + descendantProductCount
    const parent = cat.parentId ? byId.get(cat.parentId) : null

    return {
      ...cat,
      parentName: parent?.name || null,
      depth: getCategoryDepth(cat.id, rawCategories),
      childCount: directChildren.length,
      descendantCount: descendants.length,
      directProductCount,
      productCount,
      trail: getCategoryTrail(cat.id, rawCategories),
    }
  })
}

export function listCategories() {
  const raw = readStoredCategories()
  const products = listProducts()
  return enrichCategories(raw, products)
}

export function getCategoryById(categoryId) {
  return listCategories().find((c) => c.id === categoryId) || null
}

export function getCategoryOverviewStats() {
  const enriched = listCategories()
  return {
    totalCategories: enriched.length,
    mainCategoriesCount: enriched.filter((c) => !c.parentId).length,
    activeCategories: enriched.filter((c) => c.status === 'Active').length,
    inactiveCategories: enriched.filter((c) => c.status === 'Inactive').length,
    totalSubcategories: enriched.filter((c) => Boolean(c.parentId)).length,
    categoriesWithProducts: enriched.filter((c) => c.productCount > 0).length,
    categoriesWithoutProducts: enriched.filter((c) => c.productCount === 0).length,
  }
}

export function getCategoryTreeWithMetrics() {
  const enriched = listCategories()
  return buildCategoryTree(enriched)
}

export function getProductsForCategory(categoryId) {
  const raw = readStoredCategories()
  const descendants = getDescendantIds(categoryId, raw)
  const relevantIds = new Set([categoryId, ...descendants])
  return listProducts().filter(
    (p) =>
      (p.subcategoryId && relevantIds.has(p.subcategoryId)) ||
      (!p.subcategoryId && relevantIds.has(p.categoryId)) ||
      relevantIds.has(p.categoryId),
  )
}

export function createCategory(payload) {
  const raw = readStoredCategories()
  const normalizedCode = payload.code.trim().toUpperCase()
  const trimmedName = payload.name.trim()

  if (raw.some((c) => c.code.toUpperCase() === normalizedCode)) {
    throw new Error(`Category code "${normalizedCode}" already exists.`)
  }

  const parentId =
    payload.categoryType === 'Main Category' ? null : payload.parentId || null
  if (parentId && !raw.some((c) => c.id === parentId)) {
    throw new Error('Selected parent category was not found.')
  }

  const maxSuffix = raw.reduce((max, c) => {
    const match = /(\d+)$/.exec(c.id)
    return Math.max(max, match ? Number(match[0]) : 100)
  }, 200)

  const now = new Date().toISOString()
  const newCategory = {
    id: `CAT-${maxSuffix + 1}`,
    name: trimmedName,
    code: normalizedCode,
    slug: payload.slug?.trim() || slugifyCategoryName(trimmedName),
    description: payload.description?.trim() || '',
    imageUrl: payload.imageUrl || '',
    parentId,
    displayOrder: Math.max(0, Number(payload.displayOrder) || 1),
    status: payload.status || 'Active',
    notes: payload.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  }

  writeStoredCategories([...raw, newCategory])
  return getCategoryById(newCategory.id)
}

export function updateCategory(categoryId, payload) {
  const raw = readStoredCategories()
  const target = raw.find((c) => c.id === categoryId)
  if (!target) {
    throw new Error('Category not found.')
  }

  const normalizedCode = payload.code.trim().toUpperCase()
  if (raw.some((c) => c.id !== categoryId && c.code.toUpperCase() === normalizedCode)) {
    throw new Error(`Another category already uses code "${normalizedCode}".`)
  }

  const nextParentId =
    payload.categoryType === 'Main Category' ? null : payload.parentId || null

  if (nextParentId === categoryId) {
    throw new Error('A category cannot be its own parent.')
  }
  if (nextParentId) {
    const descendants = getDescendantIds(categoryId, raw)
    if (descendants.includes(nextParentId)) {
      throw new Error('Circular hierarchy is not allowed.')
    }
  }

  const parentChanged = target.parentId !== nextParentId
  const now = new Date().toISOString()
  const updatedRecord = {
    ...target,
    name: payload.name.trim(),
    code: normalizedCode,
    slug: payload.slug?.trim() || slugifyCategoryName(payload.name),
    description: payload.description?.trim() || '',
    imageUrl: payload.imageUrl ?? target.imageUrl,
    parentId: nextParentId,
    displayOrder: Math.max(0, Number(payload.displayOrder) || 1),
    status: payload.status || target.status,
    notes: payload.notes?.trim() || '',
    updatedAt: now,
  }

  writeStoredCategories(raw.map((c) => (c.id === categoryId ? updatedRecord : c)))

  if (parentChanged) {
    syncProductsOnCategoryMove(categoryId)
  }

  return getCategoryById(categoryId)
}

export function moveCategory(categoryId, newParentId) {
  const raw = readStoredCategories()
  const target = raw.find((c) => c.id === categoryId)
  if (!target) {
    throw new Error('Category not found.')
  }

  const resolvedParentId = newParentId || null
  if (resolvedParentId === categoryId) {
    throw new Error('A category cannot be moved under itself.')
  }
  if (resolvedParentId) {
    const descendants = getDescendantIds(categoryId, raw)
    if (descendants.includes(resolvedParentId)) {
      throw new Error('Cannot move a category under one of its own subcategories.')
    }
  }

  const now = new Date().toISOString()
  writeStoredCategories(
    raw.map((c) =>
      c.id === categoryId ? { ...c, parentId: resolvedParentId, updatedAt: now } : c,
    ),
  )
  syncProductsOnCategoryMove(categoryId)
  return getCategoryById(categoryId)
}

export function toggleCategoryStatus(categoryId) {
  const raw = readStoredCategories()
  const target = raw.find((c) => c.id === categoryId)
  if (!target) {
    throw new Error('Category not found.')
  }

  const nextStatus = target.status === 'Active' ? 'Inactive' : 'Active'
  const now = new Date().toISOString()
  writeStoredCategories(
    raw.map((c) =>
      c.id === categoryId ? { ...c, status: nextStatus, updatedAt: now } : c,
    ),
  )
  return getCategoryById(categoryId)
}

export function deleteCategory(categoryId, { reassignToCategoryId = null, actorName = 'Operator' } = {}) {
  const enriched = listCategories()
  const target = enriched.find((c) => c.id === categoryId)
  if (!target) {
    throw new Error('Category not found.')
  }

  if (target.childCount > 0) {
    throw new Error(
      `Cannot delete "${target.name}" while it has ${target.childCount} child subcategories. Move or delete child categories first.`,
    )
  }

  if (target.directProductCount > 0) {
    if (!reassignToCategoryId) {
      throw new Error(
        `"${target.name}" has ${target.directProductCount} assigned products. Select a category to reassign them first.`,
      )
    }
    if (reassignToCategoryId === categoryId) {
      throw new Error('Choose a different target category for product reassignment.')
    }
    reassignProductsCategory(categoryId, reassignToCategoryId, actorName)
  }

  const raw = readStoredCategories()
  writeStoredCategories(raw.filter((c) => c.id !== categoryId))
  return listCategories()
}

export function exportCategoriesToCsv(categories) {
  const headers = [
    'ID',
    'Code',
    'Name',
    'Slug',
    'Parent Category',
    'Level',
    'Subcategories',
    'Products',
    'Display Order',
    'Status',
    'Created Date',
  ]
  const rows = categories.map((c) => [
    c.id,
    c.code,
    `"${c.name.replace(/"/g, '""')}"`,
    c.slug || '',
    `"${c.parentName || 'Main Category'}"`,
    c.depth,
    c.childCount,
    c.productCount,
    c.displayOrder,
    c.status,
    c.createdAt,
  ])
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `stockflow-categories-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
