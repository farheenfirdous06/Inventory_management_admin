import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Calendar,
  Edit3,
  FolderPlus,
  GitBranch,
  Package,
  Power,
  Trash2,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CategoryThumbnail } from '@/components/categories/CategoryThumbnail'
import { DeleteCategoryModal } from '@/components/categories/DeleteCategoryModal'
import { MoveCategoryModal } from '@/components/categories/MoveCategoryModal'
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
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import {
  deleteCategory,
  getCategoryById,
  getProductsForCategory,
  listCategories,
  moveCategory,
  toggleCategoryStatus,
} from '@/services/categoryService'

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

export function CategoryDetailPage() {
  const { categoryId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [allCategories, setAllCategories] = useState(() => listCategories())
  const [category, setCategory] = useState(() => getCategoryById(categoryId))
  const [associatedProducts, setAssociatedProducts] = useState(() =>
    getProductsForCategory(categoryId),
  )
  const [moveOpen, setMoveOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [notice, setNotice] = useState(() => location.state?.notice || '')

  const refreshDetail = () => {
    setAllCategories(listCategories())
    setCategory(getCategoryById(categoryId))
    setAssociatedProducts(getProductsForCategory(categoryId))
  }

  if (!category) {
    return (
      <Card>
        <CardContent className="p-10 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Category not found</h1>
          <p className="text-sm text-slate-500">
            This category may have been deleted or the URL ID is invalid.
          </p>
          <Link to={`${basePath}/categories`}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Return to Categories
            </Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const childCategories = allCategories.filter((c) => c.parentId === category.id)

  const handleToggleStatus = () => {
    const updated = toggleCategoryStatus(category.id)
    refreshDetail()
    setNotice(`Category status changed to ${updated.status}.`)
  }

  const handleConfirmMove = (id, newParentId) => {
    const moved = moveCategory(id, newParentId)
    refreshDetail()
    setMoveOpen(false)
    setNotice(
      moved.parentName
        ? `Moved "${moved.name}" under "${moved.parentName}".`
        : `Promoted "${moved.name}" to Main Category.`,
    )
  }

  const handleConfirmDelete = (id, reassignToCategoryId) => {
    const name = category.name
    deleteCategory(id, {
      reassignToCategoryId,
      actorName: user?.fullName,
    })
    navigate(`${basePath}/categories`, {
      replace: true,
      state: {
        notice: reassignToCategoryId
          ? `Reassigned products and deleted "${name}".`
          : `Deleted category "${name}".`,
      },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={category.status === 'Active' ? 'success' : 'neutral'} dot>
              {category.status}
            </Badge>
            <Badge tone={category.parentId ? 'info' : 'brand'}>
              {category.parentId ? `Level ${category.depth} Subcategory` : 'Main Category'}
            </Badge>
          </div>
        }
        title={category.name}
        description={`Code ${category.code} • ${category.productCount} products • ${category.childCount} child categories`}
        actions={
          <>
            <Link to={`${basePath}/categories`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Categories
              </Button>
            </Link>

            <PermissionGate requires={PERMISSIONS.INVENTORY_VIEW}>
              <Link to={`${basePath}/inventory`}>
                <Button variant="outline" size="sm">
                  <Package className="h-3.5 w-3.5" />
                  View Products
                </Button>
              </Link>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.CATEGORIES_EDIT}>
              <Button variant="outline" size="sm" onClick={handleToggleStatus}>
                <Power className="h-3.5 w-3.5" />
                {category.status === 'Active' ? 'Deactivate' : 'Activate'}
              </Button>

              <Link to={`${basePath}/categories/${category.id}/edit`}>
                <Button size="sm">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Category
                </Button>
              </Link>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.CATEGORIES_DELETE}>
              <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
                <Trash2 className="h-3.5 w-3.5" />
                Delete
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

      <div className="grid gap-6 xl:grid-cols-3">
        {/* Category Info Card */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Category Overview &amp; Hierarchy</CardTitle>
            <CardDescription>
              Hierarchy Path:{' '}
              {category.trail.map((node, idx) => (
                <span key={node.id}>
                  {idx > 0 && ' / '}
                  <Link
                    to={`${basePath}/categories/${node.id}`}
                    className="font-medium text-teal-700 hover:underline"
                  >
                    {node.name}
                  </Link>
                </span>
              ))}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <CategoryThumbnail category={category} size="lg" />
              </div>

              <div className="sm:col-span-7 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">Category Code</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-950">
                      {category.code}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">Slug / Display Order</span>
                    <p className="mt-1 font-mono text-xs font-semibold text-slate-800 truncate">
                      /{category.slug || '—'} • #{category.displayOrder}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">Parent Category</span>
                    <p className="mt-1 font-semibold text-slate-900">
                      {category.parentId ? (
                        <Link
                          to={`${basePath}/categories/${category.parentId}`}
                          className="text-teal-700 hover:underline"
                        >
                          {category.parentName}
                        </Link>
                      ) : (
                        'Main Category (Root)'
                      )}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">Total Products</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-teal-700">
                      {category.productCount}{' '}
                      <span className="text-[11px] font-normal text-slate-500">
                        ({category.directProductCount} direct)
                      </span>
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      Created Date
                    </span>
                    <p className="mt-1 font-medium text-slate-800">
                      {formatDateTime(category.createdAt)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Calendar className="h-3.5 w-3.5" />
                      Last Updated
                    </span>
                    <p className="mt-1 font-medium text-slate-800">
                      {formatDateTime(category.updatedAt)}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-1.5 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {category.description || 'No description provided.'}
              </p>
              {category.notes && (
                <p className="pt-1 text-xs text-slate-500">
                  <strong>Notes:</strong> {category.notes}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Child Subcategories Card */}
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
            <div>
              <div className="flex items-center gap-2">
                <GitBranch className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">Child Categories</CardTitle>
              </div>
              <CardDescription>{childCategories.length} direct subcategories</CardDescription>
            </div>
            <PermissionGate requires={PERMISSIONS.CATEGORIES_CREATE}>
              <Link to={`${basePath}/categories/new?parentId=${category.id}`}>
                <Button variant="outline" size="sm">
                  <FolderPlus className="h-3.5 w-3.5" />
                  Add Sub
                </Button>
              </Link>
            </PermissionGate>
          </CardHeader>
          <CardContent className="pt-2">
            {childCategories.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center text-xs text-slate-500">
                No child subcategories under {category.name}.
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {childCategories.map((child) => (
                  <li
                    key={child.id}
                    className="flex items-center justify-between gap-2 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <Link
                        to={`${basePath}/categories/${child.id}`}
                        className="block truncate font-semibold text-slate-900 hover:text-teal-700"
                      >
                        {child.name}
                      </Link>
                      <p className="font-mono text-[11px] text-slate-400">
                        {child.code} • {child.productCount} products
                      </p>
                    </div>
                    <Badge tone={child.status === 'Active' ? 'success' : 'neutral'} dot>
                      {child.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Products Under This Category */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Products Under This Category</CardTitle>
            <CardDescription>
              Live records from Product Management assigned to {category.name} or its subcategories
            </CardDescription>
          </div>
          <PermissionGate requires={PERMISSIONS.INVENTORY_VIEW}>
            <Link to={`${basePath}/inventory`}>
              <Button variant="outline" size="sm">
                Open Product Catalog
              </Button>
            </Link>
          </PermissionGate>
        </CardHeader>
        <CardContent>
          {associatedProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center text-xs text-slate-500">
              No products are currently assigned to this category.
            </div>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>SKU</TableHeaderCell>
                <TableHeaderCell>Subcategory</TableHeaderCell>
                <TableHeaderCell>Brand</TableHeaderCell>
                <TableHeaderCell className="text-right">Selling Price</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {associatedProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <ProductThumbnail product={product} size="sm" />
                        <Link
                          to={`${basePath}/inventory/${product.id}`}
                          className="font-semibold text-xs sm:text-sm text-slate-900 hover:text-teal-700"
                        >
                          {product.name}
                        </Link>
                      </div>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-700">
                      {product.sku}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {product.subcategory || 'Direct'}
                    </TableCell>
                    <TableCell className="text-xs text-slate-700">{product.brand}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                      {formatCurrencyINR(product.sellingPrice)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-800">
                      {product.currentStock} {product.unit}
                    </TableCell>
                    <TableCell>
                      <Badge tone={product.status === 'Active' ? 'success' : 'neutral'} dot>
                        {product.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <MoveCategoryModal
        key={moveOpen ? category.id : 'move-closed'}
        category={moveOpen ? category : null}
        allCategories={allCategories}
        onClose={() => setMoveOpen(false)}
        onConfirm={handleConfirmMove}
      />

      <DeleteCategoryModal
        key={deleteOpen ? category.id : 'del-closed'}
        category={deleteOpen ? category : null}
        allCategories={allCategories}
        onClose={() => setDeleteOpen(false)}
        onConfirmDelete={handleConfirmDelete}
        onOpenMoveModal={() => setMoveOpen(true)}
      />
    </div>
  )
}
