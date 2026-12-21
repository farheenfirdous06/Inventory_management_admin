import { useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  Download,
  Folder,
  FolderCheck,
  FolderPlus,
  FolderTree,
  FolderX,
  GitBranch,
  LayoutGrid,
  List,
  PauseCircle,
  Search,
  X,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CategoryGrid } from '@/components/categories/CategoryGrid'
import { CategoryTable } from '@/components/categories/CategoryTable'
import { CategoryTreeView } from '@/components/categories/CategoryTreeView'
import { DeleteCategoryModal } from '@/components/categories/DeleteCategoryModal'
import { MoveCategoryModal } from '@/components/categories/MoveCategoryModal'
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  PageHeader,
  Pagination,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  deleteCategory,
  exportCategoriesToCsv,
  getCategoryOverviewStats,
  getCategoryTreeWithMetrics,
  listCategories,
  moveCategory,
  toggleCategoryStatus,
} from '@/services/categoryService'

const SORT_OPTIONS = [
  { value: 'order-asc', label: 'Order: Display Order' },
  { value: 'name-asc', label: 'Name: A → Z' },
  { value: 'name-desc', label: 'Name: Z → A' },
  { value: 'products-desc', label: 'Products: High → Low' },
  { value: 'products-asc', label: 'Products: Low → High' },
  { value: 'created-desc', label: 'Created: Newest First' },
]

export function CategoryListPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [categories, setCategories] = useState(() => listCategories())
  const [treeData, setTreeData] = useState(() => getCategoryTreeWithMetrics())
  const [stats, setStats] = useState(() => getCategoryOverviewStats())

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [parentFilter, setParentFilter] = useState('All')
  const [productPresenceFilter, setProductPresenceFilter] = useState('All')
  const [sortBy, setSortBy] = useState('order-asc')
  const [viewMode, setViewMode] = useState('table')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(8)
  const [isLoading] = useState(false)

  const [moveTarget, setMoveTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorBanner, setErrorBanner] = useState('')

  const reloadData = () => {
    setCategories(listCategories())
    setTreeData(getCategoryTreeWithMetrics())
    setStats(getCategoryOverviewStats())
  }

  const parentFilterOptions = useMemo(() => {
    return categories
      .filter((c) => c.childCount > 0 || !c.parentId)
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [categories])

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const filtered = categories.filter((c) => {
      const matchesSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q)
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter
      const matchesParent =
        parentFilter === 'All' ||
        (parentFilter === 'ROOT'
          ? !c.parentId
          : parentFilter === 'SUB'
            ? Boolean(c.parentId)
            : c.parentId === parentFilter)
      const matchesProductPresence =
        productPresenceFilter === 'All' ||
        (productPresenceFilter === 'WITH' ? c.productCount > 0 : c.productCount === 0)

      return matchesSearch && matchesStatus && matchesParent && matchesProductPresence
    })

    return [...filtered].sort((a, b) => {
      switch (sortBy) {
        case 'name-asc':
          return a.name.localeCompare(b.name)
        case 'name-desc':
          return b.name.localeCompare(a.name)
        case 'products-desc':
          return b.productCount - a.productCount
        case 'products-asc':
          return a.productCount - b.productCount
        case 'created-desc':
          return new Date(b.createdAt) - new Date(a.createdAt)
        case 'order-asc':
        default:
          return (
            (a.displayOrder ?? 999) - (b.displayOrder ?? 999) ||
            a.name.localeCompare(b.name)
          )
      }
    })
  }, [categories, searchQuery, statusFilter, parentFilter, productPresenceFilter, sortBy])

  const totalPages = Math.max(1, Math.ceil(filteredCategories.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedCategories = useMemo(() => {
    const start = (safePage - 1) * pageSize
    return filteredCategories.slice(start, start + pageSize)
  }, [filteredCategories, safePage, pageSize])

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    statusFilter !== 'All' ||
    parentFilter !== 'All' ||
    productPresenceFilter !== 'All'

  const resetFilters = () => {
    setSearchQuery('')
    setStatusFilter('All')
    setParentFilter('All')
    setProductPresenceFilter('All')
    setCurrentPage(1)
  }

  const handleToggleStatus = (cat) => {
    const updated = toggleCategoryStatus(cat.id)
    reloadData()
    setNotice(`"${updated.name}" is now ${updated.status}.`)
  }

  const handleConfirmMove = (categoryId, newParentId) => {
    const moved = moveCategory(categoryId, newParentId)
    reloadData()
    setMoveTarget(null)
    setNotice(
      moved.parentName
        ? `Moved "${moved.name}" under "${moved.parentName}".`
        : `Promoted "${moved.name}" to Main Category.`,
    )
  }

  const handleConfirmDelete = (categoryId, reassignToCategoryId) => {
    const targetName = deleteTarget?.name
    deleteCategory(categoryId, {
      reassignToCategoryId,
      actorName: user?.fullName,
    })
    reloadData()
    setDeleteTarget(null)
    setNotice(
      reassignToCategoryId
        ? `Reassigned products and deleted category "${targetName}".`
        : `Deleted category "${targetName}".`,
    )
  }

  const overviewCards = [
    {
      label: 'Total Categories',
      value: stats.totalCategories,
      icon: FolderTree,
      onClick: resetFilters,
      style: 'from-indigo-50/70 via-white to-white border-indigo-200/70',
      iconStyle: 'bg-indigo-600 text-white',
    },
    {
      label: 'Active Categories',
      value: stats.activeCategories,
      icon: CheckCircle2,
      onClick: () => {
        setStatusFilter('Active')
        setCurrentPage(1)
      },
      style: 'from-emerald-50/70 via-white to-white border-emerald-200/70',
      iconStyle: 'bg-emerald-600 text-white',
    },
    {
      label: 'Inactive Categories',
      value: stats.inactiveCategories,
      icon: PauseCircle,
      onClick: () => {
        setStatusFilter('Inactive')
        setCurrentPage(1)
      },
      style: 'from-slate-100/80 via-white to-white border-slate-200',
      iconStyle: 'bg-slate-700 text-white',
    },
    {
      label: 'Total Subcategories',
      value: stats.totalSubcategories,
      icon: GitBranch,
      onClick: () => {
        setParentFilter('SUB')
        setCurrentPage(1)
      },
      style: 'from-teal-50/70 via-white to-white border-teal-200/70',
      iconStyle: 'bg-teal-600 text-white',
    },
    {
      label: 'With Products',
      value: stats.categoriesWithProducts,
      icon: FolderCheck,
      onClick: () => {
        setProductPresenceFilter('WITH')
        setCurrentPage(1)
      },
      style: 'from-sky-50/70 via-white to-white border-sky-200/70',
      iconStyle: 'bg-sky-600 text-white',
    },
    {
      label: 'Without Products',
      value: stats.categoriesWithoutProducts,
      icon: FolderX,
      onClick: () => {
        setProductPresenceFilter('WITHOUT')
        setCurrentPage(1)
      },
      style: 'from-amber-50/80 via-white to-white border-amber-200/80',
      iconStyle: 'bg-amber-500 text-white',
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Categories"
        description="Organize product categories and subcategories."
        actions={
          <>
            <PermissionGate anyOf={[PERMISSIONS.CATEGORIES_EXPORT, PERMISSIONS.REPORTS_EXPORT]}>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  exportCategoriesToCsv(filteredCategories)
                  setNotice(`Exported ${filteredCategories.length} categories to CSV.`)
                }}
              >
                <Download className="h-3.5 w-3.5" />
                Export Categories
              </Button>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.CATEGORIES_CREATE}>
              <Button
                size="sm"
                onClick={() => navigate(`${basePath}/categories/new`)}
              >
                <FolderPlus className="h-3.5 w-3.5" />
                Add Category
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

      {errorBanner && (
        <AlertBanner
          tone="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner('')}
        />
      )}

      {/* 6 Dynamic Overview Cards */}
      <section
        aria-label="Category overview statistics"
        className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6"
      >
        {overviewCards.map((card, idx) => {
          const Icon = card.icon
          return (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              style={{ animationDelay: `${idx * 40}ms` }}
              className={`animate-sf-card flex items-center justify-between gap-2 rounded-2xl border bg-gradient-to-br p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md cursor-pointer ${card.style}`}
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-slate-600">
                  {card.label}
                </p>
                <p className="mt-1.5 text-xl font-semibold tabular-nums text-slate-950">
                  {card.value}
                </p>
              </div>
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl shadow-xs ${card.iconStyle}`}
              >
                <Icon className="h-4 w-4" />
              </div>
            </button>
          )
        })}
      </section>

      {/* Main Listing Card */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder="Search by category name or code..."
                aria-label="Search categories"
                className="h-9 w-full rounded-[10px] border border-slate-200 bg-slate-50/70 pl-9.5 pr-3 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-3 focus:ring-slate-900/10"
              />
            </div>

            {/* Filters, Sort & View Toggle */}
            <div className="flex flex-wrap items-center gap-2">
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
              </select>

              <select
                aria-label="Filter by parent category"
                value={parentFilter}
                onChange={(e) => {
                  setParentFilter(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-slate-900 focus:outline-none"
              >
                <option value="All">All Hierarchy Levels</option>
                <option value="ROOT">Main Categories Only</option>
                <option value="SUB">Subcategories Only</option>
                {parentFilterOptions.map((parent) => (
                  <option key={parent.id} value={parent.id}>
                    Under: {parent.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Sort categories"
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

              {/* Table / Grid / Tree View Switcher */}
              <div
                role="group"
                aria-label="Category view mode"
                className="inline-flex rounded-[10px] border border-slate-200 bg-slate-100/80 p-0.5"
              >
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  title="Table view"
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
                  title="Grid view"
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
                <button
                  type="button"
                  onClick={() => setViewMode('tree')}
                  title="Hierarchy tree view"
                  aria-label="Tree view"
                  aria-pressed={viewMode === 'tree'}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    viewMode === 'tree'
                      ? 'bg-white text-slate-950 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <GitBranch className="h-4 w-4" />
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
          ) : viewMode === 'tree' ? (
            treeData.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 p-10 text-center text-xs text-slate-500">
                No categories configured yet.
              </div>
            ) : (
              <CategoryTreeView
                tree={treeData}
                basePath={basePath}
                onMoveRequest={setMoveTarget}
                onDeleteRequest={setDeleteTarget}
              />
            )
          ) : paginatedCategories.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-14 text-center">
              <Folder className="h-8 w-8 text-slate-400" />
              <h2 className="mt-3 text-sm font-semibold text-slate-900">
                No categories match your filters
              </h2>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Adjust your search or hierarchy filter, or create a new category.
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {hasActiveFilters && (
                  <Button variant="outline" size="sm" onClick={resetFilters}>
                    Reset Filters
                  </Button>
                )}
                <PermissionGate requires={PERMISSIONS.CATEGORIES_CREATE}>
                  <Button
                    size="sm"
                    onClick={() => navigate(`${basePath}/categories/new`)}
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                    Add Category
                  </Button>
                </PermissionGate>
              </div>
            </div>
          ) : (
            <>
              {viewMode === 'table' ? (
                <CategoryTable
                  categories={paginatedCategories}
                  basePath={basePath}
                  onToggleStatus={handleToggleStatus}
                  onMoveRequest={setMoveTarget}
                  onDeleteRequest={setDeleteTarget}
                />
              ) : (
                <CategoryGrid
                  categories={paginatedCategories}
                  basePath={basePath}
                  onToggleStatus={handleToggleStatus}
                  onMoveRequest={setMoveTarget}
                  onDeleteRequest={setDeleteTarget}
                />
              )}

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredCategories.length}
                pageSize={pageSize}
                pageSizeOptions={[8, 12, 20]}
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

      <MoveCategoryModal
        key={moveTarget?.id || 'move-closed'}
        category={moveTarget}
        allCategories={categories}
        onClose={() => setMoveTarget(null)}
        onConfirm={handleConfirmMove}
      />

      <DeleteCategoryModal
        key={deleteTarget?.id || 'delete-closed'}
        category={deleteTarget}
        allCategories={categories}
        onClose={() => setDeleteTarget(null)}
        onConfirmDelete={handleConfirmDelete}
        onOpenMoveModal={setMoveTarget}
      />
    </div>
  )
}
