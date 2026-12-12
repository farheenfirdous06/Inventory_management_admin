import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  PackagePlus,
  RefreshCw,
  ShoppingCart,
  UserPlus,
} from 'lucide-react'
import {
  Badge,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui'

const ACTIVITY_META = {
  sale: { icon: ShoppingCart, style: 'bg-emerald-50 text-emerald-700 border-emerald-200/70', label: 'Sales' },
  stock: { icon: RefreshCw, style: 'bg-amber-50 text-amber-700 border-amber-200/70', label: 'Stock' },
  purchase: { icon: CheckCircle2, style: 'bg-teal-50 text-teal-700 border-teal-200/70', label: 'Purchases' },
  product: { icon: PackagePlus, style: 'bg-blue-50 text-blue-700 border-blue-200/70', label: 'Catalog' },
  supplier: { icon: UserPlus, style: 'bg-slate-100 text-slate-700 border-slate-200', label: 'Suppliers' },
}

const FILTER_TABS = [
  { key: 'all', label: 'All' },
  { key: 'sale', label: 'Sales' },
  { key: 'purchase', label: 'Purchases' },
  { key: 'stock', label: 'Stock' },
  { key: 'product', label: 'Catalog' },
]

export function RecentActivitiesCard({ activities = [], loading }) {
  const [activeType, setActiveType] = useState('all')

  const visibleActivities = useMemo(() => {
    if (activeType === 'all') return activities
    return activities.filter((item) => item.type === activeType)
  }, [activities, activeType])

  return (
    <Card className="flex flex-col transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5">
      <CardHeader className="flex flex-wrap items-start justify-between gap-3 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <CardTitle className="text-base">Recent Activities</CardTitle>
            <Badge tone="brand" dot>
              Live Feed
            </Badge>
          </div>
          <CardDescription>Operational events across inventory &amp; fulfillment</CardDescription>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveType(tab.key)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                activeType === tab.key
                  ? 'bg-slate-950 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </CardHeader>

      <CardContent className="flex-1 pt-2">
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map((idx) => (
              <Skeleton key={idx} className="h-14 w-full rounded-xl" />
            ))}
          </div>
        ) : visibleActivities.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center text-xs text-slate-500">
            No activities found for this category.
          </div>
        ) : (
          <ol className="relative space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-px before:bg-slate-200">
            {visibleActivities.map((activity, idx) => {
              const meta = ACTIVITY_META[activity.type] || ACTIVITY_META.product
              const Icon = meta.icon
              return (
                <li
                  key={activity.id}
                  style={{ animationDelay: `${idx * 45}ms` }}
                  className="animate-sf-card relative flex items-start gap-3.5 pl-0"
                >
                  <div
                    className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${meta.style}`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {idx === 0 && (
                      <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-white animate-pulse" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1 rounded-xl border border-transparent p-2 transition-colors hover:border-slate-200/80 hover:bg-slate-50/60">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-xs sm:text-sm font-semibold text-slate-900">
                        {activity.title}
                      </p>
                      <span className="shrink-0 text-[11px] text-slate-400">
                        {activity.time}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                      {activity.detail}
                    </p>
                    <p className="mt-1 text-[11px] font-medium text-slate-400">
                      By {activity.actor}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}
