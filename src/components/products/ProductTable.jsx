import { Link } from 'react-router-dom'
import { Edit3, Eye, Power, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { ProductThumbnail } from '@/components/products/ProductThumbnail'
import {
  Badge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'

export function ProductTable({
  products = [],
  basePath = '/admin',
  onToggleStatus,
  onDeleteRequest,
}) {
  return (
    <Table>
      <TableHead>
        <TableHeaderCell>Product</TableHeaderCell>
        <TableHeaderCell>SKU</TableHeaderCell>
        <TableHeaderCell>Barcode</TableHeaderCell>
        <TableHeaderCell>Category</TableHeaderCell>
        <TableHeaderCell>Brand</TableHeaderCell>
        <TableHeaderCell className="text-right">Purchase</TableHeaderCell>
        <TableHeaderCell className="text-right">Selling</TableHeaderCell>
        <TableHeaderCell className="text-right">Stock</TableHeaderCell>
        <TableHeaderCell>Unit</TableHeaderCell>
        <TableHeaderCell>Status</TableHeaderCell>
        <TableHeaderCell className="text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {products.map((product) => {
          const isOut = product.currentStock <= 0
          const isLow = product.currentStock > 0 && product.currentStock <= product.reorderLevel
          return (
            <TableRow key={product.id}>
              <TableCell className="min-w-[220px]">
                <div className="flex items-center gap-3">
                  <ProductThumbnail product={product} size="sm" />
                  <div className="min-w-0">
                    <Link
                      to={`${basePath}/inventory/${product.id}`}
                      className="block truncate text-xs sm:text-sm font-semibold text-slate-900 transition-colors hover:text-teal-700"
                    >
                      {product.name}
                    </Link>
                    <p className="truncate text-[11px] text-slate-500">
                      {product.subcategory || product.productType}
                    </p>
                  </div>
                </div>
              </TableCell>
              <TableCell className="font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
                {product.sku}
              </TableCell>
              <TableCell className="font-mono text-xs text-slate-500 whitespace-nowrap">
                {product.barcode}
              </TableCell>
              <TableCell className="text-xs text-slate-700 whitespace-nowrap">
                {product.category}
              </TableCell>
              <TableCell className="text-xs font-medium text-slate-700 whitespace-nowrap">
                {product.brand}
              </TableCell>
              <TableCell className="text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                {formatCurrencyINR(product.purchasePrice)}
              </TableCell>
              <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-950 whitespace-nowrap">
                {formatCurrencyINR(product.sellingPrice)}
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <span
                  className={`font-mono text-xs font-semibold tabular-nums ${
                    isOut
                      ? 'text-rose-600'
                      : isLow
                        ? 'text-amber-600'
                        : 'text-emerald-700'
                  }`}
                >
                  {product.currentStock}
                </span>
                {(isOut || isLow) && (
                  <span className="ml-1.5 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                    {isOut ? 'Out' : 'Low'}
                  </span>
                )}
              </TableCell>
              <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                {product.unit}
              </TableCell>
              <TableCell className="whitespace-nowrap">
                <Badge
                  tone={product.status === 'Active' ? 'success' : 'neutral'}
                  dot
                >
                  {product.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <Link
                    to={`${basePath}/inventory/${product.id}`}
                    title="View details"
                    aria-label={`View ${product.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Link>

                  <PermissionGate requires={PERMISSIONS.INVENTORY_EDIT}>
                    <Link
                      to={`${basePath}/inventory/${product.id}/edit`}
                      title="Edit product"
                      aria-label={`Edit ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Link>

                    <button
                      type="button"
                      onClick={() => onToggleStatus?.(product)}
                      title={product.status === 'Active' ? 'Deactivate' : 'Activate'}
                      aria-label={`Toggle status for ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                    >
                      <Power className="h-3.5 w-3.5" />
                    </button>
                  </PermissionGate>

                  <PermissionGate requires={PERMISSIONS.INVENTORY_DELETE}>
                    <button
                      type="button"
                      onClick={() => onDeleteRequest?.(product)}
                      title="Delete product"
                      aria-label={`Delete ${product.name}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </PermissionGate>
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
