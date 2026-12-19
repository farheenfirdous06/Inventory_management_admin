import { useState } from 'react'
import { ShieldAlert, UserCheck } from 'lucide-react'
import {
  AlertBanner,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { USER_STATUSES } from '@/data/mockUsers'

export function UserStatusModal({
  user = null,
  initialStatus = '',
  onClose,
  onConfirm,
}) {
  const [nextStatus, setNextStatus] = useState(
    () => initialStatus || user?.statusLabel || 'Active',
  )
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  if (!user) return null

  const isRestrictive = nextStatus === 'Inactive' || nextStatus === 'Suspended'

  const handleSubmit = (event) => {
    event.preventDefault()
    if (isRestrictive && reason.trim().length < 3) {
      setError('Please enter a short reason before deactivating or suspending an account.')
      return
    }
    try {
      onConfirm?.(user.id, nextStatus, reason.trim())
    } catch (err) {
      setError(err.message || 'Unable to change account status.')
    }
  }

  return (
    <Modal
      open={Boolean(user)}
      onClose={onClose}
      title={`Update Account Status — ${user.fullName}`}
      description={`Current status: ${user.statusLabel} (${user.id})`}
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            variant={nextStatus === 'Suspended' ? 'danger' : 'primary'}
            onClick={handleSubmit}
          >
            {isRestrictive ? (
              <ShieldAlert className="h-4 w-4" />
            ) : (
              <UserCheck className="h-4 w-4" />
            )}
            Confirm {nextStatus}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}

        {isRestrictive && (
          <AlertBanner
            tone="warning"
            message={
              nextStatus === 'Suspended'
                ? 'Suspended users are immediately blocked from signing in until reinstated by an administrator.'
                : 'Inactive users cannot sign in to the workspace while deactivated.'
            }
          />
        )}

        <Select
          id="user-status-select"
          label="New Account Status"
          value={nextStatus}
          onChange={(e) => {
            setNextStatus(e.target.value)
            setError('')
          }}
        >
          {USER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </Select>

        <FormField
          id="user-status-reason"
          label={isRestrictive ? 'Reason for Status Change' : 'Activity Note (Optional)'}
          required={isRestrictive}
          placeholder="Verification completed, sabbatical leave, policy hold..."
          value={reason}
          onChange={(e) => {
            setReason(e.target.value)
            if (error) setError('')
          }}
        />
      </div>
    </Modal>
  )
}
