import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  Edit3,
  Eye,
  FolderInput,
  FolderPlus,
  Trash2,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CategoryThumbnail } from '@/components/categories/CategoryThumbnail'
import { Badge, Button } from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'

function collectExpandableIds(nodes) {
  const ids = []
  nodes.forEach((node) => {
    if (node.children?.length > 0) {
      ids.push(node.id, ...collectExpandableIds(node.children))
    }
  })
  return ids
}

function TreeNode({
  node,
  level = 0,
  expandedIds,
  onToggleExpand,
  basePath,
  onMoveRequest,
  onDeleteRequest,
}) {
  const hasChildren = node.children?.length > 0
  const isExpanded = expandedIds.has(node.id)

  return (
    <div className="select-none">
      <div
        className="group flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 transition-all hover:border-slate-300 hover:bg-slate-50/70"
        style={{ marginLeft: `${level * 22}px` }}
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => onToggleExpand(node.id)}
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <span className="inline-block h-6 w-6 shrink-0" />
          )}

          <CategoryThumbnail category={node} size="sm" />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <Link
                to={`${basePath}/categories/${node.id}`}
                className="truncate text-xs sm:text-sm font-semibold text-slate-900 hover:text-teal-700"
              >
                {node.name}
              </Link>
              <span className="font-mono text-[11px] text-slate-400">{node.code}</span>
              <Badge tone={node.status === 'Active' ? 'success' : 'neutral'} dot>
                {node.status}
              </Badge>
            </div>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {node.childCount} child {node.childCount === 1 ? 'category' : 'categories'} •{' '}
              <span className="font-medium text-slate-700">{node.productCount} products</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Link
            to={`${basePath}/categories/${node.id}`}
            title="View details"
            className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          >
            <Eye className="h-3.5 w-3.5" />
          </Link>

          <PermissionGate requires={PERMISSIONS.CATEGORIES_CREATE}>
            <Link
              to={`${basePath}/categories/new?parentId=${node.id}`}
              title="Add nested subcategory"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700"
            >
              <FolderPlus className="h-3.5 w-3.5" />
            </Link>
          </PermissionGate>

          <PermissionGate requires={PERMISSIONS.CATEGORIES_EDIT}>
            <Link
              to={`${basePath}/categories/${node.id}/edit`}
              title="Edit category"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
            >
              <Edit3 className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => onMoveRequest?.(node)}
              title="Move to another parent"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 cursor-pointer"
            >
              <FolderInput className="h-3.5 w-3.5" />
            </button>
          </PermissionGate>

          <PermissionGate requires={PERMISSIONS.CATEGORIES_DELETE}>
            <button
              type="button"
              onClick={() => onDeleteRequest?.(node)}
              title="Delete category"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </PermissionGate>
        </div>
      </div>

      {hasChildren && isExpanded && (
        <div className="mt-1.5 space-y-1.5">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              expandedIds={expandedIds}
              onToggleExpand={onToggleExpand}
              basePath={basePath}
              onMoveRequest={onMoveRequest}
              onDeleteRequest={onDeleteRequest}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function CategoryTreeView({
  tree = [],
  basePath = '/admin',
  onMoveRequest,
  onDeleteRequest,
}) {
  const [expandedIds, setExpandedIds] = useState(
    () => new Set(collectExpandableIds(tree)),
  )

  const toggleNode = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs">
        <span className="font-medium text-slate-600">
          Nested Category Hierarchy (multi-level tree)
        </span>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandedIds(new Set(collectExpandableIds(tree)))}
          >
            Expand All
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setExpandedIds(new Set())}
          >
            Collapse All
          </Button>
        </div>
      </div>

      <div className="space-y-2 overflow-x-auto pb-1">
        {tree.map((rootNode) => (
          <TreeNode
            key={rootNode.id}
            node={rootNode}
            level={0}
            expandedIds={expandedIds}
            onToggleExpand={toggleNode}
            basePath={basePath}
            onMoveRequest={onMoveRequest}
            onDeleteRequest={onDeleteRequest}
          />
        ))}
      </div>
    </div>
  )
}
