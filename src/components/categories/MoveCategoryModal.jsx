import { useMemo, useState } from 'react'
import { FolderInput } from 'lucide-react'
import { AlertBanner, Button, Modal, Select } from '@/components/ui'
import { getDescendantIds } from '@/data/mockCategories'

export function MoveCategoryModal({
  category,
  allCategories = [],
  onClose,
  onConfirm,
}) {
  const [targetParentId, setTargetParentId] = useState(category?.parentId || '')
  const [error, setError] = useState('')

  const validParents = useMemo(() => {
    if (!category) return []
    const blocked = new Set([category.id, ...getDescendantIds(category.id, allCategories)])
    return allCategories.filter((c) => !blocked.has(c.id))
  }, [category, allCategories])

  const options = useMemo(
    () => [
      { value: '', label: 'None (Promote to Main Category)' },
      ...validParents.map((c) => ({
        value: c.id,
        label: `${'— '.repeat(c.depth)}${c.name} (${c.code})`,
      })),
    ],
    [validParents],
  )

  const handleSubmit = (event) => {
    event.preventDefault()
    try {
      onConfirm(category.id, targetParentId || null)
    } catch (err) {
      setError(err.message || 'Unable to move category.')
    }
  }

  return (
    <Modal
      open={Boolean(category)}
      onClose={onClose}
      title="Move Category Hierarchy"
      description={category ? `Reassign parent for "${category.name}"` : ''}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="move-category-form">
            <FolderInput className="h-3.5 w-3.5" />
            Save New Parent
          </Button>
        </>
      }
    >
      {category && (
        <form id="move-category-form" onSubmit={handleSubmit} className="space-y-4">
          {error && <AlertBanner tone="error" message={error} />}

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs space-y-1">
            <p className="font-semibold text-slate-900">{category.name}</p>
            <p className="text-slate-500">
              Current parent:{' '}
              <strong className="text-slate-800">
                {category.parentName || 'Main Category (Root)'}
              </strong>
            </p>
          </div>

          <Select
            id="move-target-parent"
            label="New Parent Category"
            value={targetParentId}
            onChange={(e) => {
              setTargetParentId(e.target.value)
              setError('')
            }}
            options={options}
            helperText="Self and nested child categories are excluded to prevent circular hierarchy."
          />
        </form>
      )}
    </Modal>
  )
}
