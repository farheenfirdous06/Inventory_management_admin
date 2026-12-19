import { Link } from 'react-router-dom'
import { Edit3, Eye, FolderInput, FolderPlus, Power, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CategoryThumbnail } from '@/components/categories/CategoryThumbnail'
import { Badge, Card, CardContent } from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'

export function CategoryGrid({
  categories = [],
  basePath = '/admin',
  onToggleStatus,
  onMoveRequest,
  onDeleteRequest,
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {categories.map((cat, index) => (
        <Card
          key={cat.id}
          style={{ animationDelay: `${index * 40}ms` }}
          className="animate-sf-card group overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5"
        >
          <CardContent className="p-4 space-y-4">
            <div className="relative">
              <CategoryThumbnail category={cat} size="lg" />
              <div className="absolute left-2.5 top-2.5 flex items-center gap-1.5">
                <Badge tone={cat.status === 'Active' ? 'success' : 'neutral'} dot>
                  {cat.status}
                </Badge>
              </div>
              <div className="absolute right-2.5 top-2.5">
                <Badge tone={cat.parentId ? 'info' : 'brand'}>
                  {cat.parentId ? `Level ${cat.depth}` : 'Main'}
                </Badge>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="font-mono font-semibold text-slate-700">{cat.code}</span>
                <span className="truncate">
                  {cat.parentName ? `Under ${cat.parentName}` : 'Root Category'}
                </span>
              </div>
              <Link
                to={`${basePath}/categories/${cat.id}`}
                className="mt-1 block truncate text-sm font-semibold text-slate-950 transition-colors hover:text-teal-700"
              >
                {cat.name}
              </Link>
              <p className="mt-1 line-clamp-2 text-xs text-slate-500 min-h-[32px]">
                {cat.description || 'No description provided.'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-slate-100 bg-slate-50/80 p-2.5 text-center text-xs">
              <div>
                <p className="text-[10px] text-slate-400">Subcategories</p>
                <p className="font-mono font-semibold tabular-nums text-slate-900">
                  {cat.childCount}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Products</p>
                <p className="font-mono font-semibold tabular-nums text-teal-700">
                  {cat.productCount}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400">Order</p>
                <p className="font-mono font-semibold tabular-nums text-slate-700">
                  #{cat.displayOrder}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <Link
                to={`${basePath}/categories/${cat.id}`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:text-teal-800"
              >
                <Eye className="h-3.5 w-3.5" />
                View Details
              </Link>

              <div className="flex items-center gap-1">
                <PermissionGate requires={PERMISSIONS.CATEGORIES_CREATE}>
                  <Link
                    to={`${basePath}/categories/new?parentId=${cat.id}`}
                    title="Add subcategory"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                  </Link>
                </PermissionGate>

                <PermissionGate requires={PERMISSIONS.CATEGORIES_EDIT}>
                  <Link
                    to={`${basePath}/categories/${cat.id}/edit`}
                    title="Edit"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => onMoveRequest?.(cat)}
                    title="Move parent"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
                  >
                    <FolderInput className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleStatus?.(cat)}
                    title="Toggle status"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>

                <PermissionGate requires={PERMISSIONS.CATEGORIES_DELETE}>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest?.(cat)}
                    title="Delete"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
