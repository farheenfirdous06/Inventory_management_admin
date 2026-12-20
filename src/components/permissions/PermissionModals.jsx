import { useState } from 'react'
import { Copy, KeyRound, Layers } from 'lucide-react'
import {
  AlertBanner,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { PERMISSION_ACTIONS } from '@/config/permissions'

export function CreatePermissionModal({
  open,
  groups = [],
  onClose,
  onSavePermission,
}) {
  const [name, setName] = useState('')
  const [moduleKey, setModuleKey] = useState(groups[0]?.key || '')
  const [action, setAction] = useState(PERMISSION_ACTIONS[0])
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    try {
      onSavePermission?.({
        name,
        moduleKey,
        action,
        code: code || `${moduleKey}_${action}`.toUpperCase(),
        description,
      })
    } catch (err) {
      setError(err.message || 'Unable to create permission.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Permission"
      description="Add an action-level permission to any ERP module group."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleSubmit}>
            <KeyRound className="h-4 w-4" />
            Save Permission
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}
        <FormField
          id="perm-name"
          label="Permission Name"
          required
          placeholder="e.g. Approve Inventory Adjustments"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            if (error) setError('')
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="perm-group"
            label="Permission Group"
            required
            value={moduleKey}
            onChange={(e) => setModuleKey(e.target.value)}
          >
            {groups.map((g) => (
              <option key={g.key} value={g.key}>
                {g.name}
              </option>
            ))}
          </Select>

          <Select
            id="perm-action"
            label="Action"
            required
            value={action}
            onChange={(e) => setAction(e.target.value)}
          >
            {PERMISSION_ACTIONS.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </Select>
        </div>
        <FormField
          id="perm-code"
          label="Permission Code (Unique)"
          placeholder={
            moduleKey && action
              ? `${moduleKey.toUpperCase()}_${action.toUpperCase()}`
              : 'MODULE_ACTION'
          }
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <FormField
          id="perm-desc"
          label="Description"
          placeholder="Describe what this permission allows..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
    </Modal>
  )
}

export function CopyPermissionsModal({
  open,
  roles = [],
  targetRoleId = '',
  onClose,
  onConfirmCopy,
}) {
  const eligibleSources = roles.filter((r) => r.id !== targetRoleId)
  const [sourceRoleId, setSourceRoleId] = useState(eligibleSources[0]?.id || '')
  const [mode, setMode] = useState('replace')
  const [error, setError] = useState('')

  const targetRole = roles.find((r) => r.id === targetRoleId)
  const sourceRole = roles.find((r) => r.id === sourceRoleId)

  const handleSubmit = () => {
    try {
      onConfirmCopy?.(sourceRoleId, targetRoleId, mode)
    } catch (err) {
      setError(err.message || 'Unable to copy permissions.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Copy Permissions to ${targetRole?.name || 'Role'}`}
      description="Clone or merge permission sets from another workspace role."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>
            <Copy className="h-4 w-4" />
            Confirm Copy
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}
        {mode === 'replace' && (
          <AlertBanner
            tone="warning"
            message={`Replacing overwrites all current permissions on "${targetRole?.name}" with permissions from "${sourceRole?.name || 'Source'}".`}
          />
        )}
        <Select
          id="copy-src-role"
          label="Copy From Role"
          value={sourceRoleId}
          onChange={(e) => setSourceRoleId(e.target.value)}
        >
          {eligibleSources.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({(r.permissionKeys || []).length} permissions)
            </option>
          ))}
        </Select>
        <Select
          id="copy-mode"
          label="Copy Mode"
          value={mode}
          onChange={(e) => setMode(e.target.value)}
        >
          <option value="replace">Replace existing permissions</option>
          <option value="merge">Merge with existing permissions</option>
        </Select>
      </div>
    </Modal>
  )
}

export function ApplyTemplateModal({
  open,
  templates = [],
  roles = [],
  presetRoleId = '',
  presetTemplateId = '',
  onClose,
  onConfirmApply,
}) {
  const [templateId, setTemplateId] = useState(
    presetTemplateId || templates[0]?.id || '',
  )
  const [roleId, setRoleId] = useState(presetRoleId || roles[0]?.id || '')
  const [error, setError] = useState('')

  const selectedTemplate = templates.find((t) => t.id === templateId)
  const selectedRole = roles.find((r) => r.id === roleId)

  const handleConfirm = () => {
    try {
      onConfirmApply?.(templateId, roleId)
    } catch (err) {
      setError(err.message || 'Unable to apply template.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Apply Permission Template"
      description="Overwrite a role's permissions using a reusable template."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={handleConfirm}>
            <Layers className="h-4 w-4" />
            Confirm Apply
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <AlertBanner tone="error" message={error} />}
        <AlertBanner
          tone="warning"
          message={`Applying "${selectedTemplate?.name || 'Template'}" (${(selectedTemplate?.permissionKeys || []).length} permissions) will replace current permissions on "${selectedRole?.name || 'Role'}".`}
        />
        <Select
          id="tpl-select"
          label="Template"
          value={templateId}
          onChange={(e) => setTemplateId(e.target.value)}
        >
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({(t.permissionKeys || []).length} permissions)
            </option>
          ))}
        </Select>
        <Select
          id="tpl-role-select"
          label="Target Role"
          value={roleId}
          onChange={(e) => setRoleId(e.target.value)}
        >
          {roles.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} ({(r.permissionKeys || []).length} current)
            </option>
          ))}
        </Select>
      </div>
    </Modal>
  )
}
