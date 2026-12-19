import { Link } from 'react-router-dom'
import { Edit3, Eye, Power, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { ProductThumbnail } from '@/components/products/ProductThumbnail'
import { Badge, Card, CardContent } from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { calculatePricingMetrics } from '@/services/productService'

export function ProductGrid({
  products = [],
  basePath = '/admin',
  onToggleStatus,
  onDeleteRequest,
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((product, index) => {
        const isOut = product.currentStock <= 0
        const isLow = product.currentStock > 0 && product.currentStock <= product.reorderLevel
        const pricing = calculatePricingMetrics(product)
        const stockPct = Math.min(
          100,
          Math.round((product.currentStock / Math.max(1, product.maxStockLevel || 100)) * 100),
        )

        return (
          <Card
            key={product.id}
            style={{ animationDelay: `${index * 40}ms` }}
            className="animate-sf-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5"
          >
            <CardContent className="p-4 space-y-4">
              <div className="relative">
                <ProductThumbnail product={product} size="lg" />
                <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                  <Badge tone={product.status === 'Active' ? 'success' : 'neutral'} dot>
                    {product.status}
                  </Badge>
                </div>
                {(isOut || isLow) && (
                  <div className="absolute right-2.5 top-2.5">
                    <Badge tone={isOut ? 'danger' : 'warning'}>
                      {isOut ? 'Out of Stock' : 'Low Stock'}
                    </Badge>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <span className="font-medium text-teal-700">{product.category}</span>
                  <span>{product.brand}</span>
                </div>
                <Link
                  to={`${basePath}/inventory/${product.id}`}
                  className="mt-1 block truncate text-sm font-semibold text-slate-950 transition-colors hover:text-teal-700"
                >
                  {product.name}
                </Link>
                <p className="mt-0.5 font-mono text-[11px] text-slate-500 truncate">
                  {product.sku} • {product.barcode}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-xs">
                <div>
                  <p className="text-[10px] text-slate-400">Purchase</p>
                  <p className="font-mono font-medium tabular-nums text-slate-700">
                    {formatCurrencyINR(product.purchasePrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Selling</p>
                  <p className="font-mono font-semibold tabular-nums text-slate-950">
                    {formatCurrencyINR(product.sellingPrice)}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400">Margin</p>
                  <p className="font-mono font-semibold tabular-nums text-emerald-700">
                    {pricing.marginPercent}%
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Current Stock</span>
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    {product.currentStock} {product.unit}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isOut
                        ? 'bg-rose-500'
                        : isLow
                          ? 'bg-amber-500'
                          : 'bg-teal-600'
                    }`}
                    style={{ width: `${Math.max(4, stockPct)}%` }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <Link
                  to={`${basePath}/inventory/${product.id}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  <Eye className="h-3.5 w-3.5" />
                  View Details
                </Link>

                <div className="flex items-center gap-1">
                  <PermissionGate requires={PERMISSIONS.INVENTORY_EDIT}>
                    <Link
                      to={`${basePath}/inventory/${product.id}/edit`}
                      aria-label={`Edit ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => onToggleStatus?.(product)}
                      aria-label={`Toggle status for ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                  </PermissionGate>

                  <PermissionGate requires={PERMISSIONS.INVENTORY_DELETE}>
                    <button
                      type="button"
                      onClick={() => onDeleteRequest?.(product)}
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </PermissionGate>
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
