import { useMemo, useState } from 'react'
import { AlertTriangle, Power, Trash2 } from 'lucide-react'
import { AlertBanner, Button, Modal, Select } from '@/components/ui'

export function DeleteSupplierModal({
  supplier,
  allSuppliers = [],
  onClose,
  onConfirmDelete,
  onDeactivateInstead,
}) {
  const [reassignTargetId, setReassignTargetId] = useState('')
  const [error, setError] = useState('')

  const replacementOptions = useMemo(() => {
    if (!supplier) return []
    return allSuppliers
      .filter((s) => s.id !== supplier.id && s.status === 'Active')
      .map((s) => ({
        value: s.id,
        label: `${s.name} (${s.code})`,
      }))
  }, [supplier, allSuppliers])

  const hasPurchases = (supplier?.purchaseCount || 0) > 0
  const hasProducts = (supplier?.productCount || 0) > 0

  const handleConfirm = () => {
    if (hasPurchases) return
    try {
      onConfirmDelete(supplier.id, reassignTargetId || null)
    } catch (err) {
      setError(err.message || 'Unable to delete supplier.')
    }
  }

  return (
    <Modal
      open={Boolean(supplier)}
      onClose={onClose}
      title="Delete Supplier"
      description={supplier ? `${supplier.name} (${supplier.code})` : ''}
      size="md"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>

          {hasPurchases ? (
            supplier?.status !== 'Inactive' &&
            onDeactivateInstead && (
              <Button
                variant="secondary"
                onClick={() => {
                  const target = supplier
                  onClose()
                  onDeactivateInstead(target)
                }}
              >
                <Power className="h-3.5 w-3.5" />
                Deactivate Supplier Instead
              </Button>
            )
          ) : (
            <Button variant="danger" onClick={handleConfirm}>
              <Trash2 className="h-3.5 w-3.5" />
              {hasProducts && reassignTargetId
                ? 'Reassign Products & Delete'
                : 'Confirm Delete'}
            </Button>
          )}
        </>
      }
    >
      {supplier && (
        <div className="space-y-4 text-xs leading-relaxed text-slate-600">
          {error && <AlertBanner tone="error" message={error} />}

          {hasPurchases ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 space-y-2 text-rose-900">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="h-4 w-4 text-rose-600 shrink-0" />
                Cannot delete supplier with purchase transaction history
              </div>
              <p>
                <strong>{supplier.name}</strong> has{' '}
                <strong>{supplier.purchaseCount}</strong> associated purchase order
                record(s). To preserve historical procurement & audit records,
                deletion is blocked.
              </p>
              <p>
                {supplier.status === 'Inactive'
                  ? 'This supplier is already marked Inactive and excluded from future purchase orders.'
                  : 'You can deactivate this supplier instead so it cannot be selected for future purchase orders.'}
              </p>
            </div>
          ) : hasProducts ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-1.5 text-amber-950">
                <div className="flex items-center gap-2 font-semibold">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
                  Products linked to this supplier
                </div>
                <p>
                  <strong>{supplier.productCount}</strong> product(s) are currently
                  linked to <strong>{supplier.name}</strong>. Choose an active
                  replacement supplier below to reassign them, or leave blank to
                  unlink them before deleting.
                </p>
              </div>

              <Select
                id="reassign-supplier-select"
                label="Reassign Supplied Products To (Optional)"
                value={reassignTargetId}
                onChange={(e) => {
                  setReassignTargetId(e.target.value)
                  setError('')
                }}
                options={[
                  { value: '', label: 'Unlink supplier from products' },
                  ...replacementOptions,
                ]}
              />
            </div>
          ) : (
            <p>
              Are you sure you want to permanently delete{' '}
              <strong className="text-slate-950">{supplier.name}</strong> (
              <span className="font-mono">{supplier.code}</span>)? This supplier
              has no linked products or purchase transaction records.
            </p>
          )}
        </div>
      )}
    </Modal>
  )
}
