import { useState } from 'react'
import { AlertTriangle, CheckCircle2, Layers, ShieldAlert, UserCheck, UserMinus } from 'lucide-react'
import {
  AlertBanner,
  Badge,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'

function todayIso() {
  return new Date().toISOString().slice(0, 10)
}

export function AssignOrChangeRoleModal({
  open,
  mode = 'assign',
  targetAssignment = null,
  users = [],
  activeRoles = [],
  onClose,
  onConfirm,
}) {
  const isChange = mode === 'change' && Boolean(targetAssignment)
  const initialUserId = isChange
    ? targetAssignment.userId
    : users.find((u) => !u.roleId)?.userId || users[0]?.userId || ''

  const [selectedUserId, setSelectedUserId] = useState(initialUserId)
  const selectedUserObj = isChange
    ? targetAssignment
    : users.find((u) => u.userId === selectedUserId) || null

  const candidateRoles = isChange
    ? activeRoles.filter((r) => r.id !== selectedUserObj?.roleId)
    : activeRoles

  const [selectedRoleId, setSelectedRoleId] = useState(
    () => candidateRoles[0]?.id || '',
  )
  const [assignmentDate, setAssignmentDate] = useState(todayIso)
  const [remarks, setRemarks] = useState('')
  const [confirmStep, setConfirmStep] = useState(false)
  const [error, setError] = useState('')

  const chosenRole = activeRoles.find((r) => r.id === selectedRoleId) || null

  const validateBeforeConfirm = () => {
    if (!selectedUserId) {
      setError('Select a user.')
      return false
    }
    if (!selectedRoleId) {
      setError('Select an active role.')
      return false
    }
    if (!assignmentDate) {
      setError('Assignment date is required.')
      return false
    }
    if (selectedUserObj?.roleId && selectedUserObj.roleId === selectedRoleId) {
      setError(`${selectedUserObj.fullName} is already assigned to "${chosenRole?.name}".`)
      return false
    }
    return true
  }

  const handlePrimaryClick = () => {
    setError('')
    if (!validateBeforeConfirm()) return
    if (isChange && !confirmStep) {
      setConfirmStep(true)
      return
    }
    try {
      onConfirm?.({
        userId: selectedUserId,
        roleId: selectedRoleId,
        assignmentDate,
        remarks,
      })
    } catch (err) {
      setError(err.message || 'Unable to update role assignment.')
      setConfirmStep(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isChange ? `Change Role — ${selectedUserObj?.fullName}` : 'Assign Role to User'}
      description={
        isChange
          ? 'Reassign this user to another active organizational role.'
          : 'Assign an active role and effective date to a workspace user.'
      }
      footer={
        <>
          {confirmStep ? (
            <Button variant="outline" onClick={() => setConfirmStep(false)}>
              Back
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          <Button onClick={handlePrimaryClick} disabled={candidateRoles.length === 0}>
            <UserCheck className="h-3.5 w-3.5" />
            {isChange
              ? confirmStep
                ? 'Confirm Role Change'
                : 'Review Change'
              : 'Assign Role'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}

        {isChange && selectedUserObj && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-slate-900">{selectedUserObj.fullName}</p>
                <p className="text-slate-500">
                  {selectedUserObj.userId} • {selectedUserObj.department}
                </p>
              </div>
              <div className="text-right">
                <span className="text-[11px] uppercase tracking-wider text-slate-400">
                  Current Role
                </span>
                <div className="mt-0.5 flex items-center justify-end gap-1.5">
                  <Badge tone={selectedUserObj.assignedRole?.badgeTone || 'neutral'}>
                    {selectedUserObj.roleName}
                  </Badge>
                  {selectedUserObj.isDeactivatedRole && (
                    <Badge tone="warning">Inactive Role</Badge>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {confirmStep ? (
          <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">Confirm Role Change</p>
                <p className="text-slate-700">
                  <strong>{selectedUserObj?.fullName}</strong> will move from{' '}
                  <strong>{selectedUserObj?.roleName}</strong> to{' '}
                  <strong>{chosenRole?.name}</strong> effective <strong>{assignmentDate}</strong>.
                </p>
                <p className="text-slate-600">
                  Effective module permissions from Permission Management will apply immediately.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            {!isChange && (
              <Select
                id="ra-user-select"
                label="Select User"
                required
                value={selectedUserId}
                onChange={(e) => {
                  const nextId = e.target.value
                  setSelectedUserId(nextId)
                  setError('')
                }}
              >
                {users.map((u) => (
                  <option key={u.userId} value={u.userId}>
                    {u.fullName} ({u.userId}) — {u.assignedRole ? u.roleName : 'Unassigned'}
                  </option>
                ))}
              </Select>
            )}

            <Select
              id="ra-role-select"
              label={isChange ? 'Select New Active Role' : 'Select Active Role'}
              required
              value={selectedRoleId}
              onChange={(e) => {
                setSelectedRoleId(e.target.value)
                setError('')
              }}
            >
              {candidateRoles.length === 0 ? (
                <option value="">No eligible active roles available</option>
              ) : (
                candidateRoles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.roleCode}) • {(r.permissionKeys || []).length} permissions
                  </option>
                ))
              )}
            </Select>

            <FormField
              id="ra-assign-date"
              label="Assignment Date"
              type="date"
              required
              value={assignmentDate}
              onChange={(e) => {
                setAssignmentDate(e.target.value)
                setError('')
              }}
            />

            <div className="space-y-1.5">
              <label htmlFor="ra-remarks" className="block text-xs font-medium text-slate-700">
                Remarks (Optional)
              </label>
              <textarea
                id="ra-remarks"
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Reason or effective scope note..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

export function BulkAssignRoleModal({
  open,
  selectedAssignments = [],
  activeRoles = [],
  onClose,
  onConfirm,
}) {
  const [roleId, setRoleId] = useState(activeRoles[0]?.id || '')
  const [assignmentDate, setAssignmentDate] = useState(todayIso)
  const [remarks, setRemarks] = useState('')
  const [confirmStep, setConfirmStep] = useState(false)
  const [error, setError] = useState('')

  const chosenRole = activeRoles.find((r) => r.id === roleId) || null

  const handleAction = () => {
    setError('')
    if (!roleId) {
      setError('Select an active role.')
      return
    }
    if (!assignmentDate) {
      setError('Assignment date is required.')
      return
    }
    if (!confirmStep) {
      setConfirmStep(true)
      return
    }
    try {
      onConfirm?.({
        userIds: selectedAssignments.map((a) => a.userId),
        roleId,
        assignmentDate,
        remarks,
      })
    } catch (err) {
      setError(err.message || 'Unable to apply bulk role assignment.')
      setConfirmStep(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Bulk Role Assignment (${selectedAssignments.length} selected)`}
      description="Assign or change the role for multiple selected users at once."
      footer={
        <>
          {confirmStep ? (
            <Button variant="outline" onClick={() => setConfirmStep(false)}>
              Back
            </Button>
          ) : (
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
          )}
          <Button onClick={handleAction} disabled={selectedAssignments.length === 0 || !roleId}>
            <Layers className="h-3.5 w-3.5" />
            {confirmStep
              ? `Apply to ${selectedAssignments.length} User(s)`
              : 'Review Bulk Assignment'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}

        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Selected Users ({selectedAssignments.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {selectedAssignments.map((a) => (
              <Badge key={a.userId} tone="neutral">
                {a.fullName} ({a.roleName})
              </Badge>
            ))}
          </div>
        </div>

        {confirmStep ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
              <div className="space-y-1">
                <p className="font-semibold text-slate-900">
                  Confirm Bulk Assignment to &ldquo;{chosenRole?.name}&rdquo;
                </p>
                <p className="text-slate-700">
                  Applying to <strong>{selectedAssignments.length} selected user(s)</strong> effective{' '}
                  <strong>{assignmentDate}</strong>.
                </p>
                <p className="text-slate-600">
                  Users already assigned this role or protected Admin accounts will be skipped automatically.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <Select
              id="bulk-ra-role"
              label="Target Active Role"
              required
              value={roleId}
              onChange={(e) => setRoleId(e.target.value)}
            >
              {activeRoles.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.roleCode})
                </option>
              ))}
            </Select>

            <FormField
              id="bulk-ra-date"
              label="Assignment Date"
              type="date"
              required
              value={assignmentDate}
              onChange={(e) => setAssignmentDate(e.target.value)}
            />

            <div className="space-y-1.5">
              <label htmlFor="bulk-ra-remarks" className="block text-xs font-medium text-slate-700">
                Remarks (Optional)
              </label>
              <textarea
                id="bulk-ra-remarks"
                rows={2}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder="Reason for bulk role update..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

export function RemoveAssignmentModal({
  open,
  targetAssignment = null,
  activeRoles = [],
  onClose,
  onConfirm,
}) {
  const replacementOptions = activeRoles.filter(
    (r) => r.id !== targetAssignment?.roleId,
  )
  const defaultFallback =
    replacementOptions.find((r) => r.id === 'role_staff')?.id ||
    replacementOptions[0]?.id ||
    ''

  const [replacementRoleId, setReplacementRoleId] = useState(defaultFallback)
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  if (!targetAssignment) return null

  const isProtected = targetAssignment.isProtectedAdmin

  const handleConfirm = () => {
    setError('')
    try {
      onConfirm?.(targetAssignment.userId, { replacementRoleId, reason })
    } catch (err) {
      setError(err.message || 'Unable to remove role assignment.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Remove Role Assignment — ${targetAssignment.fullName}`}
      description={`Remove "${targetAssignment.roleName}" assignment safely.`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          {!isProtected && (
            <Button
              variant="danger"
              disabled={!replacementRoleId}
              onClick={handleConfirm}
            >
              <UserMinus className="h-3.5 w-3.5" />
              Confirm Removal & Reassign
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}

        {isProtected ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs text-rose-800">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Protected Critical System Role</p>
                <p className="mt-1">
                  <strong>{targetAssignment.roleName}</strong> assignments are protected to prevent accidental lockout of administrative governance.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <AlertBanner
              tone="warning"
              message={`Users cannot be left without a valid role. Choose an active replacement role before removing "${targetAssignment.roleName}".`}
            />

            <Select
              id="remove-ra-fallback"
              label="Replacement Active Role"
              required
              value={replacementRoleId}
              onChange={(e) => setReplacementRoleId(e.target.value)}
            >
              {replacementOptions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.roleCode})
                </option>
              ))}
            </Select>

            <div className="space-y-1.5">
              <label htmlFor="remove-ra-reason" className="block text-xs font-medium text-slate-700">
                Reason (Optional)
              </label>
              <textarea
                id="remove-ra-reason"
                rows={2}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Reason for removing previous role..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 p-2.5 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
              />
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}
