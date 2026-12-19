import { Link } from 'react-router-dom'
import { Edit3, Eye, FolderInput, FolderPlus, Power, Trash2 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CategoryThumbnail } from '@/components/categories/CategoryThumbnail'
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

function formatShortDate(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

export function CategoryTable({
  categories = [],
  basePath = '/admin',
  onToggleStatus,
  onMoveRequest,
  onDeleteRequest,
}) {
  return (
    <Table>
      <TableHead>
        <TableHeaderCell>Category</TableHeaderCell>
        <TableHeaderCell>Code</TableHeaderCell>
        <TableHeaderCell>Parent Category</TableHeaderCell>
        <TableHeaderCell className="text-right">Subcategories</TableHeaderCell>
        <TableHeaderCell className="text-right">Products</TableHeaderCell>
        <TableHeaderCell>Description</TableHeaderCell>
        <TableHeaderCell>Created</TableHeaderCell>
        <TableHeaderCell>Status</TableHeaderCell>
        <TableHeaderCell className="text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {categories.map((cat) => (
          <TableRow key={cat.id}>
            <TableCell className="min-w-[210px]">
              <div className="flex items-center gap-3">
                <CategoryThumbnail category={cat} size="sm" />
                <div className="min-w-0">
                  <Link
                    to={`${basePath}/categories/${cat.id}`}
                    className="block truncate text-xs sm:text-sm font-semibold text-slate-900 transition-colors hover:text-teal-700"
                  >
                    {cat.name}
                  </Link>
                  <p className="text-[11px] text-slate-400">
                    Order #{cat.displayOrder} {cat.depth > 0 ? `• Level ${cat.depth}` : '• Main'}
                  </p>
                </div>
              </div>
            </TableCell>
            <TableCell className="font-mono text-xs font-semibold text-slate-800 whitespace-nowrap">
              {cat.code}
            </TableCell>
            <TableCell className="text-xs whitespace-nowrap">
              {cat.parentName ? (
                <Link
                  to={`${basePath}/categories/${cat.parentId}`}
                  className="font-medium text-indigo-700 hover:underline"
                >
                  {cat.parentName}
                </Link>
              ) : (
                <span className="text-slate-400">Main Category</span>
              )}
            </TableCell>
            <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-800">
              {cat.childCount}
            </TableCell>
            <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
              {cat.productCount}
            </TableCell>
            <TableCell className="max-w-[220px] truncate text-xs text-slate-500">
              {cat.description || '—'}
            </TableCell>
            <TableCell className="text-xs text-slate-500 whitespace-nowrap">
              {formatShortDate(cat.createdAt)}
            </TableCell>
            <TableCell className="whitespace-nowrap">
              <Badge tone={cat.status === 'Active' ? 'success' : 'neutral'} dot>
                {cat.status}
              </Badge>
            </TableCell>
            <TableCell className="text-right whitespace-nowrap">
              <div className="inline-flex items-center gap-1">
                <Link
                  to={`${basePath}/categories/${cat.id}`}
                  title="View details"
                  aria-label={`View ${cat.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                >
                  <Eye className="h-3.5 w-3.5" />
                </Link>

                <PermissionGate requires={PERMISSIONS.CATEGORIES_CREATE}>
                  <Link
                    to={`${basePath}/categories/new?parentId=${cat.id}`}
                    title="Add subcategory"
                    aria-label={`Add subcategory under ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
                  >
                    <FolderPlus className="h-3.5 w-3.5" />
                  </Link>
                </PermissionGate>

                <PermissionGate requires={PERMISSIONS.CATEGORIES_EDIT}>
                  <Link
                    to={`${basePath}/categories/${cat.id}/edit`}
                    title="Edit category"
                    aria-label={`Edit ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </Link>

                  <button
                    type="button"
                    onClick={() => onMoveRequest?.(cat)}
                    title="Move parent category"
                    aria-label={`Move ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
                  >
                    <FolderInput className="h-3.5 w-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onToggleStatus?.(cat)}
                    title={cat.status === 'Active' ? 'Deactivate' : 'Activate'}
                    aria-label={`Toggle status for ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                  >
                    <Power className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>

                <PermissionGate requires={PERMISSIONS.CATEGORIES_DELETE}>
                  <button
                    type="button"
                    onClick={() => onDeleteRequest?.(cat)}
                    title="Delete category"
                    aria-label={`Delete ${cat.name}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </PermissionGate>
              </div>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
