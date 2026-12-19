import { useMemo, useState } from 'react'
import { AlertTriangle, Trash2 } from 'lucide-react'
import { AlertBanner, Button, Modal, Select } from '@/components/ui'
import { getDescendantIds } from '@/data/mockCategories'

export function DeleteCategoryModal({
  category,
  allCategories = [],
  onClose,
  onConfirmDelete,
  onOpenMoveModal,
}) {
  const [reassignTargetId, setReassignTargetId] = useState('')
  const [error, setError] = useState('')

  const replacementOptions = useMemo(() => {
    if (!category) return []
    const blocked = new Set([category.id, ...getDescendantIds(category.id, allCategories)])
    return allCategories
      .filter((c) => !blocked.has(c.id) && c.status === 'Active')
      .map((c) => ({
        value: c.id,
        label: `${'— '.repeat(c.depth)}${c.name} (${c.code})`,
      }))
  }, [category, allCategories])

  const hasChildren = (category?.childCount || 0) > 0
  const hasDirectProducts = (category?.directProductCount || 0) > 0

  const handleConfirm = () => {
    if (hasChildren) return
    if (hasDirectProducts && !reassignTargetId) {
      setError('Select a target category to reassign existing products before deleting.')
      return
    }
    try {
      onConfirmDelete(category.id, reassignTargetId || null)
    } catch (err) {
      setError(err.message || 'Unable to delete category.')
    }
  }

  return (
    <Modal
      open={Boolean(category)}
      onClose={onClose}
      title="Delete Category"
      description={category ? `${category.name} (${category.code})` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>

          {hasChildren ? (
            onOpenMoveModal && (
              <Button
                onClick={() => {
                  const target = category
                  onClose()
                  onOpenMoveModal(target)
                }}
              >
                Manage Hierarchy First
              </Button>
            )
          ) : (
            <Button
              variant="danger"
              disabled={hasDirectProducts && replacementOptions.length === 0}
              onClick={handleConfirm}
            >
              <Trash2 className="h-3.5 w-3.5" />
              {hasDirectProducts ? 'Reassign Products & Delete' : 'Confirm Delete'}
            </Button>
          )}
        </>
      }
    >
      {category && (
        <div className="space-y-4 text-xs leading-relaxed text-slate-600">
          {error && <AlertBanner tone="error" message={error} />}

          {hasChildren ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-2 text-rose-900">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                Cannot delete parent category with subcategories
              </div>
              <p>
                <strong>{category.name}</strong> currently contains{' '}
                <strong>{category.childCount}</strong> child subcategories (
                {category.descendantCount} total nested). Reassign or remove all child categories before deleting this parent.
              </p>
            </div>
          ) : hasDirectProducts ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-1.5 text-amber-950">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  Products assigned to this category
                </div>
                <p>
                  <strong>{category.directProductCount}</strong> product(s) are directly linked to{' '}
                  <strong>{category.name}</strong>. Products will not be silently deleted—choose an active replacement category below to reassign them first.
                </p>
              </div>

              {replacementOptions.length === 0 ? (
                <AlertBanner
                  tone="error"
                  message="No other active categories are available for reassignment. Activate or create another category first."
                />
              ) : (
                <Select
                  id="reassign-category-select"
                  label="Reassign Products To"
                  required
                  value={reassignTargetId}
                  onChange={(e) => {
                    setReassignTargetId(e.target.value)
                    setError('')
                  }}
                  options={[
                    { value: '', label: 'Select replacement category...' },
                    ...replacementOptions,
                  ]}
                />
              )}
            </div>
          ) : (
            <p>
              Are you sure you want to delete{' '}
              <strong className="text-slate-950">{category.name}</strong> (
              <span className="font-mono">{category.code}</span>)? This category has no child subcategories or assigned products.
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
