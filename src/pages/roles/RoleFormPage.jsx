import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Save, Shield, Sparkles } from 'lucide-react'
import {
  AlertBanner,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  PageHeader,
  Select,
} from '@/components/ui'
import { ROLE_STATUSES, ROLE_TYPES } from '@/data/mockRoles'
import { useAuth } from '@/hooks/useAuth'
import {
  createRole,
  getRoleById,
  listRoles,
  updateRole,
} from '@/services/roleService'
import { suggestRoleCode, validateRoleForm } from '@/utils/roleValidation'

export function RoleFormPage() {
  const { roleId } = useParams()
  const isEdit = Boolean(roleId)
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'

  const existingRoles = useMemo(() => listRoles(), [])
  const existingRole = useMemo(() => (isEdit ? getRoleById(roleId) : null), [isEdit, roleId])

  const [codeEditedManually, setCodeEditedManually] = useState(isEdit)
  const [formData, setFormData] = useState(() =>
    existingRole
      ? {
          name: existingRole.name || '',
          roleCode: existingRole.roleCode || '',
          description: existingRole.description || '',
          roleType: existingRole.roleType || 'Custom',
          status: existingRole.status || 'Active',
          notes: existingRole.notes || '',
        }
      : {
          name: '',
          roleCode: '',
          description: '',
          roleType: 'Custom',
          status: 'Active',
          notes: '',
        },
  )

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  if (isEdit && !existingRole) {
    return (
      <div className="space-y-6">
        <PageHeader title="Role Not Found" />
        <AlertBanner tone="error" message={`Role "${roleId}" could not be found.`} />
        <Link to={`${basePath}/roles`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Roles
          </Button>
        </Link>
      </div>
    )
  }

  const isProtectedAdmin = Boolean(existingRole?.isProtectedSystem)
  const isSystemLocked = Boolean(existingRole?.isSystem)

  const handleNameChange = (event) => {
    const nextName = event.target.value
    setFormData((prev) => ({
      ...prev,
      name: nextName,
      roleCode:
        !isEdit && !codeEditedManually
          ? suggestRoleCode(nextName, prev.roleType, existingRoles)
          : prev.roleCode,
    }))
    if (errors.name || errors.roleCode) {
      setErrors((prev) => ({ ...prev, name: '', roleCode: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleFieldChange = (field) => (event) => {
    const val = event.target.value
    if (field === 'roleCode') setCodeEditedManually(true)
    setFormData((prev) => ({
      ...prev,
      [field]: field === 'roleCode' ? val.toUpperCase() : val,
    }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
    if (submitError) setSubmitError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateRoleForm(formData, {
      existingRoles,
      editingRoleId: isEdit ? roleId : null,
    })
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      setSubmitError('Please fix the highlighted validation errors before saving.')
      return
    }

    try {
      const saved = isEdit
        ? updateRole(roleId, formData)
        : createRole(formData)
      navigate(`${basePath}/roles/${saved.id}`, {
        state: {
          toast: {
            tone: 'success',
            message: isEdit
              ? `Updated role "${saved.name}". Changes are active across User Management.`
              : `Created role "${saved.name}" (${saved.roleCode}). It is now available in User Management dropdowns.`,
          },
        },
      })
    } catch (err) {
      setSubmitError(err.message || 'Unable to save role.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? `Edit Role — ${existingRole.name}` : 'Create New Role'}
        description={
          isEdit
            ? 'Update role details and status.'
            : 'Add a new role for your workspace.'
        }
        actions={
          <Link to={`${basePath}/roles`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Roles
            </Button>
          </Link>
        }
      />

      {submitError && <AlertBanner tone="error" message={submitError} />}

      {isProtectedAdmin && (
        <AlertBanner
          tone="info"
          message="Admin role name, code, and active status are locked."
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-teal-600" />
                <CardTitle>Role Details</CardTitle>
              </div>
              <CardDescription>
                Unique role name, code, classification, and operational notes
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
              <FormField
                id="role-name"
                label="Role Name"
                required
                disabled={isProtectedAdmin}
                placeholder="e.g. Regional Dispatch Coordinator"
                value={formData.name}
                onChange={handleNameChange}
                error={errors.name}
              />

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="role-code" className="text-[13px] font-medium text-slate-700">
                    Role Code <span className="ml-0.5 text-rose-500">*</span>
                  </label>
                  {!isSystemLocked && (
                    <button
                      type="button"
                      onClick={() => {
                        setCodeEditedManually(false)
                        setFormData((p) => ({
                          ...p,
                          roleCode: suggestRoleCode(
                            p.name || 'Role',
                            p.roleType,
                            existingRoles,
                          ),
                        }))
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700"
                    >
                      <Sparkles className="h-3 w-3" />
                      Suggest Code
                    </button>
                  )}
                </div>
                <FormField
                  id="role-code"
                  disabled={isSystemLocked}
                  placeholder="CUST-RDC"
                  value={formData.roleCode}
                  onChange={handleFieldChange('roleCode')}
                  error={errors.roleCode}
                />
              </div>

              <Select
                id="role-type"
                label="Role Type"
                required
                disabled={isSystemLocked}
                value={formData.roleType}
                onChange={handleFieldChange('roleType')}
                error={errors.roleType}
              >
                {ROLE_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>

              <Select
                id="role-status"
                label="Status"
                required
                disabled={isProtectedAdmin}
                value={formData.status}
                onChange={handleFieldChange('status')}
                error={errors.status}
              >
                {ROLE_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>

              <div className="sm:col-span-2">
                <FormField
                  id="role-desc"
                  label="Description"
                  required
                  placeholder="Summarize responsibilities for this role..."
                  value={formData.description}
                  onChange={handleFieldChange('description')}
                  error={errors.description}
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="role-notes"
                  className="mb-1.5 block text-[13px] font-medium text-slate-700"
                >
                  Notes
                </label>
                <textarea
                  id="role-notes"
                  rows={3}
                  value={formData.notes}
                  onChange={handleFieldChange('notes')}
                  placeholder="Optional governance notes or onboarding guidance..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 shadow-2xs outline-none transition-all focus:border-indigo-500 focus:ring-3 focus:ring-indigo-500/15"
                />
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardContent className="space-y-3 p-5">
              <Button type="submit" className="w-full">
                <Save className="h-4 w-4" />
                {isEdit ? 'Save Role Changes' : 'Create Role'}
              </Button>
              <Link to={`${basePath}/roles`} className="block">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
