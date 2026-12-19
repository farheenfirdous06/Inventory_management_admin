import { useState } from 'react'
import { AlertTriangle, Copy, Lock, Power, Trash2 } from 'lucide-react'
import { AlertBanner, Button, FormField, Modal } from '@/components/ui'
import { suggestRoleCode } from '@/utils/roleValidation'

export function DuplicateRoleModal({
  role = null,
  existingRoles = [],
  onClose,
  onConfirm,
}) {
  const [name, setName] = useState(() => (role ? `${role.name} (Copy)` : ''))
  const [roleCode, setRoleCode] = useState(() =>
    role ? suggestRoleCode(`${role.name} Copy`, 'Custom', existingRoles) : '',
  )
  const [error, setError] = useState('')

  if (!role) return null

  const handleSubmit = (event) => {
    event.preventDefault()
    try {
      onConfirm?.(role.id, { name, roleCode })
    } catch (err) {
      setError(err.message || 'Unable to duplicate role.')
    }
  }

  return (
    <Modal
      open={Boolean(role)}
      onClose={onClose}
      title={`Duplicate Role — ${role.name}`}
      description="Creates an independent Custom copy that can be freely modified and assigned to users."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit}>
            <Copy className="h-4 w-4" />
            Create Duplicate Role
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}
        <FormField
          id="dup-role-name"
          label="New Role Name"
          required
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (error) setError('')
          }}
        />
        <FormField
          id="dup-role-code"
          label="New Role Code (Unique)"
          required
          value={roleCode}
          onChange={(e) => {
            setRoleCode(e.target.value.toUpperCase())
            if (error) setError('')
          }}
        />
      </div>
    </Modal>
  )
}

export function RoleStatusModal({ role = null, onClose, onConfirm }) {
  if (!role) return null
  const nextStatus = role.status === 'Active' ? 'Inactive' : 'Active'

  return (
    <Modal
      open={Boolean(role)}
      onClose={onClose}
      title={`${nextStatus === 'Active' ? 'Activate' : 'Deactivate'} Role — ${role.name}`}
      description={`Code: ${role.roleCode} • ${role.assignedUsersCount} assigned user(s)`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => onConfirm?.(role.id, nextStatus)}>
            <Power className="h-4 w-4" />
            Confirm {nextStatus}
          </Button>
        </>
      }
    >
      <div className="space-y-3 text-xs text-slate-600">
        {nextStatus === 'Inactive' && role.assignedUsersCount > 0 && (
          <AlertBanner
            tone="warning"
            message={`Warning: ${role.assignedUsersCount} user(s) are currently assigned to "${role.name}". Deactivating hides it from new user assignments while preserving existing accounts.`}
          />
        )}
        <p>
          Proceed with changing <span className="font-semibold text-slate-900">{role.name}</span>{' '}
          from <span className="font-semibold">{role.status}</span> to{' '}
          <span className="font-semibold text-slate-900">{nextStatus}</span>?
        </p>
      </div>
    </Modal>
  )
}

export function DeleteRoleModal({ role = null, onClose, onConfirm }) {
  if (!role) return null

  const blockedBySystem = Boolean(role.isSystem || role.isProtectedSystem)
  const blockedByUsers = role.assignedUsersCount > 0
  const isBlocked = blockedBySystem || blockedByUsers

  return (
    <Modal
      open={Boolean(role)}
      onClose={onClose}
      title="Delete Role"
      description={`${role.name} (${role.roleCode})`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {!isBlocked && (
            <Button variant="danger" onClick={() => onConfirm?.(role.id)}>
              <Trash2 className="h-4 w-4" />
              Confirm Delete
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-3 text-xs text-slate-600">
        {blockedBySystem ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-amber-900">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Protected System Role</p>
              <p className="mt-0.5">
                Core system roles such as Admin, Manager, and Staff cannot be deleted.
              </p>
            </div>
          </div>
        ) : blockedByUsers ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-rose-900">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div>
              <p className="font-semibold">
                Deletion Blocked — {role.assignedUsersCount} Assigned User(s)
              </p>
              <p className="mt-0.5">
                Users are still assigned to &ldquo;{role.name}&rdquo;. Reassign those users in
                Role Details or User Management before deleting this role.
              </p>
            </div>
          </div>
        ) : (
          <p>
            Are you sure you want to permanently delete the custom role{' '}
            <span className="font-semibold text-slate-950">{role.name}</span> ({role.roleCode})?
            Zero users are currently assigned to it.
          </p>
        )}
      </div>
    </Modal>
  )
}
