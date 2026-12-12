import { Link } from 'react-router-dom'
import { ArrowRight, Box, Cpu, HardHat, Layers, Package, Tag } from 'lucide-react'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { usePermission } from '@/hooks/usePermission'

const CATEGORY_ICON = {
  Electronics: Cpu,
  Packaging: Box,
  'Warehouse Gear': Layers,
  'Safety & PPE': HardHat,
  Consumables: Tag,
}

export function TopSellingProductsCard({
  products = [],
  rangeLabel,
  basePath = '/admin',
  loading,
}) {
  const { can } = usePermission()
  const maxRevenue = products.length > 0 ? products[0].revenue : 1
  const totalShownRevenue = products.reduce((sum, p) => sum + p.revenue, 0)
  const canViewInventory = can(PERMISSIONS.INVENTORY_VIEW)

  return (
    <Card className="flex flex-col transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5">
      <CardHeader className="flex flex-row items-start justify-between gap-2 pb-3">
        <div>
          <CardTitle className="text-base">Top Selling Products</CardTitle>
          <CardDescription>Ranked by revenue ({rangeLabel})</CardDescription>
        </div>
        {canViewInventory && (
          <Link
            to={`${basePath}/inventory`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800"
          >
            View All
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </CardHeader>

      <CardContent className="flex-1 pt-2">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
            <Package className="h-6 w-6 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-slate-700">
              No sales recorded in this range
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Select a wider date range to see top-performing SKUs.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {products.map((product, index) => {
              const Icon = CATEGORY_ICON[product.category] || Package
              const sharePct = Math.max(8, Math.round((product.revenue / maxRevenue) * 100))
              const revenueWeight =
                totalShownRevenue > 0
                  ? Math.round((product.revenue / totalShownRevenue) * 100)
                  : 0
              return (
                <li
                  key={product.sku}
                  style={{ animationDelay: `${index * 55}ms` }}
                  className="animate-sf-card rounded-xl border border-slate-100 bg-slate-50/60 p-3.5 transition-all duration-150 hover:border-slate-200 hover:bg-white hover:shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-slate-200 bg-white text-teal-700 shadow-2xs">
                        <Icon className="h-4 w-4" />
                        <span className="absolute -left-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-slate-950 px-1 text-[9px] font-bold text-white">
                          {index + 1}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs sm:text-sm font-semibold text-slate-900">
                          {product.name}
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          <span className="font-mono">{product.sku}</span> •{' '}
                          <span className="tabular-nums font-medium text-slate-700">
                            {product.unitsSold} units sold
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="block font-mono text-xs sm:text-sm font-semibold tabular-nums text-slate-950">
                        {formatCurrencyINR(product.revenue)}
                      </span>
                      <Badge tone="neutral" className="mt-1">
                        {revenueWeight}% share
                      </Badge>
                    </div>
                  </div>

                  <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full bg-teal-700 transition-all duration-500 ease-out"
                      style={{ width: `${sharePct}%` }}
                    />
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  )
}
