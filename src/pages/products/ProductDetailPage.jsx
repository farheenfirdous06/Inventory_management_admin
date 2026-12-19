import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Barcode,
  Boxes,
  Calendar,
  Clock,
  Edit3,
  IndianRupee,
  Power,
  Tag,
  Trash2,
  Warehouse,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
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
  Modal,
  PageHeader,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import {
  calculatePricingMetrics,
  deleteProduct,
  getProductById,
  toggleProductStatus,
} from '@/services/productService'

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

export function ProductDetailPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [product, setProduct] = useState(() => getProductById(productId))
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [notice, setNotice] = useState(() => location.state?.notice || '')

  const pricing = useMemo(
    () => (product ? calculatePricingMetrics(product) : null),
    [product],
  )

  if (!product) {
    return (
      <Card>
        <CardContent className="p-10 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Product not found</h1>
          <p className="text-sm text-slate-500">
            This product may have been deleted or the URL ID is invalid.
          </p>
          <Link to={`${basePath}/inventory`}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Return to Products
            </Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const isOut = product.currentStock <= 0
  const isLow = product.currentStock > 0 && product.currentStock <= product.reorderLevel
  const stockProgress = Math.min(
    100,
    Math.round((product.currentStock / Math.max(1, product.maxStockLevel || 100)) * 100),
  )

  const handleToggleStatus = () => {
    const updated = toggleProductStatus(product.id, user?.fullName)
    setProduct(updated)
    setNotice(`Product status changed to ${updated.status}.`)
  }

  const handleConfirmDelete = () => {
    deleteProduct(product.id)
    navigate(`${basePath}/inventory`, {
      replace: true,
      state: { notice: `Deleted "${product.name}" (${product.sku}).` },
    })
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={product.status === 'Active' ? 'success' : 'neutral'} dot>
              {product.status}
            </Badge>
            <Badge tone="brand">{product.category}</Badge>
            {(isOut || isLow) && (
              <Badge tone={isOut ? 'danger' : 'warning'} dot>
                {isOut ? 'Out of Stock' : 'Low Stock'}
              </Badge>
            )}
          </div>
        }
        title={product.name}
        description={`${product.sku} • Barcode ${product.barcode} • ${product.brand}`}
        actions={
          <>
            <Link to={`${basePath}/inventory`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Products
              </Button>
            </Link>

            <PermissionGate requires={PERMISSIONS.INVENTORY_EDIT}>
              <Button variant="outline" size="sm" onClick={handleToggleStatus}>
                <Power className="h-3.5 w-3.5" />
                {product.status === 'Active' ? 'Deactivate' : 'Activate'}
              </Button>

              <Link to={`${basePath}/inventory/${product.id}/edit`}>
                <Button size="sm">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Product
                </Button>
              </Link>
            </PermissionGate>

            <PermissionGate requires={PERMISSIONS.INVENTORY_DELETE}>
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
        {/* Left: Image & Basic Specs */}
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Product Overview &amp; Specifications</CardTitle>
            <CardDescription>
              Catalog ID <span className="font-mono">{product.id}</span> •{' '}
              {product.productType}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid gap-6 sm:grid-cols-12">
              <div className="sm:col-span-5">
                <ProductThumbnail product={product} size="lg" />
              </div>

              <div className="sm:col-span-7 space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">SKU Code</span>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-950">
                      {product.sku}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <Barcode className="h-3.5 w-3.5" />
                      Barcode
                    </span>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-950">
                      {product.barcode}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">Category / Subcategory</span>
                    <p className="mt-1 font-semibold text-slate-900">
                      {product.category}
                      {product.subcategory ? ` • ${product.subcategory}` : ''}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                    <span className="text-slate-500">Brand</span>
                    <p className="mt-1 font-semibold text-slate-900">{product.brand}</p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Warehouse className="h-3.5 w-3.5 text-teal-700" />
                    Assigned Warehouse
                  </span>
                  <p className="mt-1 font-semibold text-slate-900">{product.warehouse}</p>
                </div>
              </div>
            </div>

            <div className="space-y-2 border-t border-slate-100 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Description
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {product.description || 'No product description recorded.'}
              </p>
            </div>

            {product.tags?.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4">
                <Tag className="h-3.5 w-3.5 text-slate-400" />
                {product.tags.map((tag) => (
                  <Badge key={tag} tone="neutral">
                    #{tag}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right: Pricing & Stock Summary */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <IndianRupee className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">Pricing &amp; Profit Margin</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="text-slate-500">Purchase Price</span>
                <span className="font-mono font-semibold text-slate-900">
                  {formatCurrencyINR(product.purchasePrice)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="text-slate-500">Selling Price</span>
                <span className="font-mono font-semibold text-slate-950">
                  {formatCurrencyINR(product.sellingPrice)}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
                <span className="text-slate-500">Tax / GST &amp; Discount</span>
                <span className="font-mono text-slate-800">
                  {product.taxPercent}% GST • {product.discountPercent}% off
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-3">
                <span className="font-medium text-emerald-900">Profit Margin</span>
                <span className="font-mono text-sm font-semibold text-emerald-700">
                  {formatCurrencyINR(pricing.profitPerUnit)} ({pricing.marginPercent}%)
                </span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2">
                <Boxes className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">Stock Thresholds</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-slate-500">Current Stock</span>
                <span className="font-mono text-xl font-semibold tabular-nums text-slate-950">
                  {product.currentStock}{' '}
                  <span className="text-xs font-medium text-slate-500">{product.unit}</span>
                </span>
              </div>

              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full ${
                    isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-teal-600'
                  }`}
                  style={{ width: `${Math.max(4, stockProgress)}%` }}
                />
              </div>

              <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-[10px] text-slate-400">Minimum</p>
                  <p className="font-mono font-semibold text-slate-800">
                    {product.minStockLevel}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-[10px] text-slate-400">Reorder</p>
                  <p className="font-mono font-semibold text-amber-700">
                    {product.reorderLevel}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2">
                  <p className="text-[10px] text-slate-400">Maximum</p>
                  <p className="font-mono font-semibold text-slate-800">
                    {product.maxStockLevel}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Metadata & Recent Activity */}
      <div className="grid gap-6 xl:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-teal-700" />
              <CardTitle className="text-base">Audit Dates &amp; Notes</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-xs">
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-500">Created Date</span>
              <span className="font-medium text-slate-800">
                {formatDateTime(product.createdAt)}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2.5">
              <span className="text-slate-500">Last Updated</span>
              <span className="font-medium text-slate-800">
                {formatDateTime(product.updatedAt)}
              </span>
            </div>
            <div className="rounded-xl border border-slate-200/80 bg-white p-3">
              <p className="font-semibold text-slate-700 mb-1">Operational Notes</p>
              <p className="leading-relaxed text-slate-500">
                {product.notes || 'No additional notes.'}
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="xl:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-teal-700" />
              <CardTitle className="text-base">Recent Product Activity</CardTitle>
            </div>
            <CardDescription>Catalog updates, stock checks, and status changes</CardDescription>
          </CardHeader>
          <CardContent>
            {!product.recentActivities?.length ? (
              <p className="text-xs text-slate-500 py-4">
                No product activity recorded yet.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {product.recentActivities.map((act) => (
                  <li
                    key={act.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">{act.action}</p>
                      <p className="mt-0.5 text-slate-600">{act.detail}</p>
                    </div>
                    <div className="text-right text-[11px] text-slate-400">
                      <p className="font-medium text-slate-600">{act.actor}</p>
                      <p>{formatDateTime(act.timestamp)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Delete Product"
        description="Confirm removal from the catalog"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleConfirmDelete}>
              Confirm Delete
            </Button>
          </>
        }
      >
        <p className="text-xs leading-relaxed text-slate-600">
          Delete <strong className="text-slate-950">{product.name}</strong> (
          <span className="font-mono">{product.sku}</span>)? This removes the item from the active session catalog.
        </p>
      </Modal>
    </div>
  )
}
