import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  LayoutGrid,
  List,
  Package,
  PackagePlus,
  PauseCircle,
  Search,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { ProductGrid } from '@/components/products/ProductGrid'
import { ProductTable } from '@/components/products/ProductTable'
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  Modal,
  PageHeader,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { buildCategoryTree, getDescendantIds } from '@/data/mockCategories'
import { MOCK_BRANDS } from '@/data/mockProducts'
import { useAuth } from '@/hooks/useAuth'
import { listCategories } from '@/services/categoryService'
import {
  deleteProduct,
  exportProductsToCsv,
  listProducts,
  toggleProductStatus,
} from '@/services/productService'

const SORT_OPTIONS = [
  { value: 'updated-desc', label: 'Date: Newest First' },
  { value: 'updated-asc', label: 'Date: Oldest First' },
  { value: 'name-asc', label: 'Name: A → Z' },
  { value: 'name-desc', label: 'Name: Z → A' },
  { value: 'price-asc', label: 'Price: Low → High' },
  { value: 'price-desc', label: 'Price: High → Low' },
  { value: 'stock-asc', label: 'Stock: Low → High' },
  { value: 'stock-desc', label: 'Stock: High → Low' },
]

export function ProductListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [products, setProducts] = useState(() => listProducts())
  const categories = useMemo(() => listCategories(), [])
  const categoryFilterOptions = useMemo(() => {
    const tree = buildCategoryTree(categories)
    const flat = []
    const walk = (nodes, depth = 0) => {
      nodes.forEach((node) => {
        const prefix = depth > 0 ? `${'— '.repeat(depth)}` : ''
        flat.push({
          id: node.id,
          label: `${prefix}${node.name}${node.status === 'Inactive' ? ' (Inactive)' : ''}`,
        })
        if (node.children?.length) {
          walk(node.children, depth + 1)
        }
      })
    }
    walk(tree)
    return flat
  }, [categories])
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('All')
  const [brandFilter, setBrandFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')
  const [sortBy, setSortBy] = useState('updated-desc')
  const [viewMode, setViewMode] = useState('table')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isLoading] = useState(false)
  const [notice, setNotice] = useState(() => location.state?.notice || '')

  const summary = useMemo(() => {
    const total = products.length
    const active = products.filter((p) => p.status === 'Active').length
    const inactive = products.filter((p) => p.status === 'Inactive').length
    const lowStock = products.filter((p) => p.currentStock <= p.reorderLevel).length
    return { total, active, inactive, lowStock }
  }, [products])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const categoryScopeIds =
      categoryFilter === 'All'
        ? null
        : new Set([categoryFilter, ...getDescendantIds(categoryFilter, categories)])
    const filtered = products.filter((p) => {
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      const matchesCategory =
        !categoryScopeIds ||
        categoryScopeIds.has(p.categoryId) ||
        (p.subcategoryId && categoryScopeIds.has(p.subcategoryId))
      const matchesBrand = brandFilter === 'All' || p.brandId === brandFilter
      const matchesStatus =
        statusFilter === 'All' ||
        (statusFilter === 'Low Stock'
          ? p.currentStock <= p.reorderLevel
          : p.status === statusFilter)
      return matchesSearch && matchesCategory && matchesBrand && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        case 'price-asc':
          return a.sellingPrice - b.sellingPrice
        case 'price-desc':
          return b.sellingPrice - a.sellingPrice
        case 'stock-asc':
          return a.currentStock - b.currentStock
        case 'stock-desc':
          return b.currentStock - a.currentStock
        case 'updated-asc':
          return new Date(a.updatedAt) - new Date(b.updatedAt)
        case 'updated-desc':
        default:
          return new Date(b.updatedAt) - new Date(a.updatedAt)
      }
    })
  }, [products, categories, searchQuery, categoryFilter, brandFilter, statusFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredProducts.slice(start, start + pageSize)
  }, [filteredProducts, safePage, pageSize])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    categoryFilter !== 'All' ||
    brandFilter !== 'All' ||
    statusFilter !== 'All'

  const resetFilters = () => {
    setSearchQuery('')
    setCategoryFilter('All')
    setBrandFilter('All')
    setStatusFilter('All')
    setCurrentPage(1)
  }

  const handleToggleStatus = (product) => {
    const updated = toggleProductStatus(product.id, user?.fullName)
    setProducts(listProducts())
    setNotice(`"${updated.name}" is now ${updated.status}.`)
  }

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    const deletedName = deleteTarget.name
    setProducts(deleteProduct(deleteTarget.id))
    setDeleteTarget(null)
    setNotice(`Deleted "${deletedName}" from the product catalog.`)
  }

  const summaryCards = [
    {
      label: 'Total Products',
      value: summary.total,
      icon: Package,
      filterValue: 'All',
      cardStyle: 'from-indigo-50/70 via-white to-white border-indigo-200/70',
      iconStyle: 'bg-indigo-600 text-white',
    },
    {
      label: 'Active Products',
      value: summary.active,
      icon: CheckCircle2,
      filterValue: 'Active',
      cardStyle: 'from-emerald-50/70 via-white to-white border-emerald-200/70',
      iconStyle: 'bg-emerald-600 text-white',
    },
    {
      label: 'Inactive Products',
      value: summary.inactive,
      icon: PauseCircle,
      filterValue: 'Inactive',
      cardStyle: 'from-slate-100/80 via-white to-white border-slate-200',
      iconStyle: 'bg-slate-700 text-white',
    },
    {
      label: 'Low-Stock Products',
      value: summary.lowStock,
      icon: AlertTriangle,
      filterValue: 'Low Stock',
      cardStyle: 'from-rose-50/80 via-white to-white border-rose-200/80',
      iconStyle: 'bg-rose-600 text-white',
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Products & SKUs"
        description="Manage product catalog, pricing, and stock levels."
        actions={
          <>
            <PermissionGate anyOf={[PERMISSIONS.INVENTORY_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  exportProductsToCsv(filteredProducts)
                  setNotice(`Exported ${filteredProducts.length} products to CSV.`)
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export Products
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.INVENTORY_CREATE}>
              <Button
                size="sm"
                onClick={() => navigate(`${basePath}/inventory/new`)}
              >
                <PackagePlus className="h-3.5 w-3.5" />
                Add Product
              </Button>
            </PermissionGate>
          </>
        }
      />

      {notice && (
        <AlertBanner
          tone="success"
          message={notice}
          onDismiss={() => setNotice('')}
        />
      )}

      {/* Summary Cards */}
      <section aria-label="Product catalog summary" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {summaryCards.map((card, index) => {
          const Icon = card.icon
          const isSelected = statusFilter === card.filterValue
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => {
                setStatusFilter(card.filterValue)
                setCurrentPage(1)
              }}
              style={{ animationDelay: `${index * 45}ms` }}
              className={`animate-sf-card flex items-center justify-between rounded-2xl border bg-gradient-to-br p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${
                card.cardStyle
              } ${isSelected ? 'ring-2 ring-slate-900/15' : ''}`}
            >
              <div>
                <p className="text-xs font-medium text-slate-600">{card.label}</p>
                <p className="mt-1.5 text-2xl font-semibold tabular-nums text-slate-950">
                  {card.value}
                </p>
              </div>
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl shadow-xs ${card.iconStyle}`}>
                <Icon className="h-4.5 w-4.5" />
              </div>
            </button>
          )
        })}
      </section>

      {/* Filter, Search, Sort & View Controls */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search input */}
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by product name, SKU, or barcode..."
                aria-label="Search products by name, SKU, or barcode"
                className="h-9 w-full rounded-[10px] border border-slate-200 bg-slate-50/70 pl-9.5 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-3 focus:ring-slate-900/10"
              />
            </div>

            {/* Filters + Sort + View Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => {
                  setCategoryFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                <option value="All">All Categories</option>
                {categoryFilterOptions.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by brand"
                value={brandFilter}
                onChange={(e) => {
                  setBrandFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                <option value="All">All Brands</option>
                {MOCK_BRANDS.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                <option value="All">All Statuses</option>
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Low Stock">Low Stock</option>
              </select>

              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex h-9 items-center gap-1 rounded-[10px] border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}

              {/* View Mode Switcher */}
              <div
                role="group"
                aria-label="Toggle product view mode"
                className="inline-flex rounded-[10px] border border-slate-200 bg-slate-100/80 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                  aria-pressed={viewMode === 'table'}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                  aria-pressed={viewMode === 'grid'}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((idx) => (
                <Skeleton key={idx} className="h-14 w-full rounded-xl" />
              ))}
            </div>
          ) : paginatedProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
              <Package className="h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                No products match your criteria
              </h2>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Adjust your search query or filters, or add a new product to the catalog.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {hasActiveFilters && (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                )}
                <PermissionGate requires={PERMISSIONS.INVENTORY_CREATE}>
                  <Button size="sm" onClick={() => navigate(`${basePath}/inventory/new`)}>
                    <PackagePlus className="h-3.5 w-3.5" />
                    Add Product
                  </Button>
                </PermissionGate>
              </div>
            </div>
          ) : (
            <>
              {viewMode === 'table' ? (
                <ProductTable
                  products={paginatedProducts}
                  basePath={basePath}
                  onToggleStatus={handleToggleStatus}
                  onDeleteRequest={setDeleteTarget}
                />
              ) : (
                <ProductGrid
                  products={paginatedProducts}
                  basePath={basePath}
                  onToggleStatus={handleToggleStatus}
                  onDeleteRequest={setDeleteTarget}
                />
              )}

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredProducts.length}
                pageSize={pageSize}
                onPageChange={setCurrentPage}
                onPageSizeChange={(newSize) => {
                  setPageSize(newSize)
                  setCurrentPage(1)
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Product"
        description="This action removes the product from the current workspace session."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        {deleteTarget && (
          <div className="space-y-3 text-xs leading-relaxed text-slate-600">
            <p>
              Are you sure you want to delete{' '}
              <strong className="text-slate-950">{deleteTarget.name}</strong> (
              <span className="font-mono">{deleteTarget.sku}</span>)?
            </p>
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-rose-800">
              Current stock on record: <strong>{deleteTarget.currentStock} {deleteTarget.unit}</strong>.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
