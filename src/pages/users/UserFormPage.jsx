import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Briefcase, Plus, Save, Sparkles, Upload, User } from 'lucide-react'
import { UserAvatar } from '@/components/users/UserAvatar'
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
import { USER_STATUSES } from '@/data/mockUsers'
import { useAuth } from '@/hooks/useAuth'
import {
  addDepartment,
  addDesignation,
  createUser,
  generateNextEmployeeId,
  getAvailableRoles,
  getUserById,
  listDepartments,
  listDesignations,
  listUsers,
  listWarehouseScopes,
  updateUser,
} from '@/services/userService'
import { validateUserForm } from '@/utils/userValidation'

export function UserFormPage() {
  const { userId } = useParams()
  const isEdit = Boolean(userId)
  const navigate = useNavigate()
  const { user: currentUser } = useAuth()
  const basePath = currentUser?.assignedRole?.homePath || '/admin'
  const actorName = currentUser?.name || currentUser?.fullName || 'Aarav Mehta'

  const existingUser = useMemo(() => (isEdit ? getUserById(userId) : null), [isEdit, userId])
  const allUsers = useMemo(() => listUsers(), [])
  const roles = useMemo(() => getAvailableRoles(), [])
  const [departments, setDepartments] = useState(() => listDepartments())
  const [designations, setDesignations] = useState(() => listDesignations())
  const warehouseScopes = useMemo(() => listWarehouseScopes(), [])

  const [addingDept, setAddingDept] = useState(false)
  const [newDeptName, setNewDeptName] = useState('')
  const [deptError, setDeptError] = useState('')

  const [addingDesig, setAddingDesig] = useState(false)
  const [newDesigName, setNewDesigName] = useState('')
  const [desigError, setDesigError] = useState('')

  const [formData, setFormData] = useState(() =>
    existingUser
      ? {
          fullName: existingUser.fullName || '',
          email: existingUser.email || '',
          phone: existingUser.phone || '',
          profileImage: existingUser.profileImage || '',
          employeeId: existingUser.employeeId || '',
          department: existingUser.department || departments[0] || '',
          designation: existingUser.designation || designations[0] || '',
          roleId: existingUser.roleId || '',
          warehouse: existingUser.warehouse || warehouseScopes[0] || 'All Warehouses',
          statusLabel: existingUser.statusLabel || 'Active',
          joiningDate: existingUser.joiningDate || new Date().toISOString().slice(0, 10),
          address: existingUser.address || '',
        }
      : {
          fullName: '',
          email: '',
          phone: '',
          profileImage: '',
          employeeId: generateNextEmployeeId(),
          department: departments[0] || '',
          designation: designations[0] || '',
          roleId: roles[2]?.id || '',
          warehouse: warehouseScopes[0] || 'All Warehouses',
          statusLabel: 'Active',
          joiningDate: new Date().toISOString().slice(0, 10),
          address: '',
        },
  )

  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  if (isEdit && !existingUser) {
    return (
      <div className="space-y-6">
        <PageHeader title="User Not Found" />
        <AlertBanner tone="error" message={`User "${userId}" could not be found.`} />
        <Link to={`${basePath}/users`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to User Directory
          </Button>
        </Link>
      </div>
    )
  }

  const updateField = (field) => (event) => {
    const val = event.target.value
    setFormData((prev) => ({ ...prev, [field]: val }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
    if (submitError) setSubmitError('')
  }

  const handleImageUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > 1024 * 1024) {
      setSubmitError('Profile image must be under 1 MB.')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, profileImage: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateUserForm(formData, {
      existingUsers: allUsers,
      editingUserId: isEdit ? userId : null,
    })
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      setSubmitError('Please fix the highlighted validation errors before saving.')
      return
    }

    try {
      const saved = isEdit
        ? updateUser(userId, formData, actorName)
        : createUser(formData, actorName)
      navigate(`${basePath}/users/${saved.id}`, {
        state: {
          toast: {
            tone: 'success',
            message: isEdit
              ? `Updated profile for ${saved.fullName}.`
              : `Created user account for ${saved.fullName} (${saved.id}).`,
          },
        },
      })
    } catch (err) {
      setSubmitError(err.message || 'Unable to save user.')
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? `Edit User — ${existingUser.fullName}` : 'Add New User'}
        description={
          isEdit
            ? 'Update user profile and status.'
            : 'Add a new team member.'
        }
        actions={
          <Link to={`${basePath}/users`}>
            <Button variant="outline" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Directory
            </Button>
          </Link>
        }
      />

      {submitError && <AlertBanner tone="error" message={submitError} />}

      <form onSubmit={handleSubmit} noValidate className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Personal Information */}
          <Card>
            <CardHeader className="border-b border-slate-100">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-teal-600" />
                <CardTitle>Personal Information</CardTitle>
              </div>
              <CardDescription>Identity, contact details, and residential address</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
              <FormField
                id="usr-name"
                label="Full Name"
                required
                placeholder="e.g. Rohan Verma"
                value={formData.fullName}
                onChange={updateField('fullName')}
                error={errors.fullName}
              />
              <FormField
                id="usr-email"
                label="Work Email"
                type="email"
                required
                placeholder="e.g. rohan.verma@stockflow.io"
                value={formData.email}
                onChange={updateField('email')}
                error={errors.email}
              />
              <FormField
                id="usr-phone"
                label="Phone Number"
                required
                placeholder="+91 98200 11223"
                value={formData.phone}
                onChange={updateField('phone')}
                error={errors.phone}
              />
              <FormField
                id="usr-joining"
                label="Joining Date"
                type="date"
                required
                value={formData.joiningDate}
                onChange={updateField('joiningDate')}
                error={errors.joiningDate}
              />
              <div className="sm:col-span-2">
                <FormField
                  id="usr-address"
                  label="Address"
                  required
                  placeholder="Street, Locality, City, State, PIN Code"
                  value={formData.address}
                  onChange={updateField('address')}
                  error={errors.address}
                />
              </div>
            </CardContent>
          </Card>

          {/* Professional & Account Status Information */}
          <Card>
            <CardHeader className="border-b border-slate-100">
              <div className="flex items-center gap-2">
                <Briefcase className="h-4 w-4 text-teal-600" />
                <CardTitle>Professional & Account Details</CardTitle>
              </div>
              <CardDescription>
                Department mapping, role assignment, and account lifecycle status
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label
                    htmlFor="usr-emp-id"
                    className="text-xs font-semibold text-slate-700"
                  >
                    Employee ID <span className="text-rose-500">*</span>
                  </label>
                  {!isEdit && (
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((prev) => ({
                          ...prev,
                          employeeId: generateNextEmployeeId(),
                        }))
                      }
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700"
                    >
                      <Sparkles className="h-3 w-3" />
                      Auto-generate
                    </button>
                  )}
                </div>
                <FormField
                  id="usr-emp-id"
                  placeholder="EMP-1013"
                  value={formData.employeeId}
                  onChange={updateField('employeeId')}
                  error={errors.employeeId}
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="usr-dept" className="text-[13px] font-medium text-slate-700">
                    Department <span className="ml-0.5 text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingDept((prev) => !prev)
                      setDeptError('')
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700"
                  >
                    <Plus className="h-3 w-3" />
                    {addingDept ? 'Close' : 'Add Department'}
                  </button>
                </div>
                <Select
                  id="usr-dept"
                  required
                  value={formData.department}
                  onChange={updateField('department')}
                  error={errors.department}
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                {addingDept && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={newDeptName}
                        onChange={(e) => {
                          setNewDeptName(e.target.value)
                          if (deptError) setDeptError('')
                        }}
                        placeholder="e.g. Cold Chain Ops"
                        className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-teal-500"
                      />
                      {deptError && <p className="mt-1 text-[11px] text-rose-600">{deptError}</p>}
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => {
                        try {
                          const res = addDepartment(newDeptName)
                          setDepartments(res.list)
                          setFormData((p) => ({ ...p, department: res.added }))
                          setErrors((p) => ({ ...p, department: '' }))
                          setNewDeptName('')
                          setAddingDept(false)
                        } catch (err) {
                          setDeptError(err.message)
                        }
                      }}
                    >
                      Save
                    </Button>
                  </div>
                )}
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="usr-desig" className="text-[13px] font-medium text-slate-700">
                    Designation <span className="ml-0.5 text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setAddingDesig((prev) => !prev)
                      setDesigError('')
                    }}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700"
                  >
                    <Plus className="h-3 w-3" />
                    {addingDesig ? 'Close' : 'Add Designation'}
                  </button>
                </div>
                <Select
                  id="usr-desig"
                  required
                  value={formData.designation}
                  onChange={updateField('designation')}
                  error={errors.designation}
                >
                  {designations.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </Select>
                {addingDesig && (
                  <div className="mt-2 flex items-start gap-2 rounded-xl border border-slate-200 bg-slate-50/80 p-2.5">
                    <div className="flex-1">
                      <input
                        type="text"
                        value={newDesigName}
                        onChange={(e) => {
                          setNewDesigName(e.target.value)
                          if (desigError) setDesigError('')
                        }}
                        placeholder="e.g. Logistics Coordinator"
                        className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-teal-500"
                      />
                      {desigError && <p className="mt-1 text-[11px] text-rose-600">{desigError}</p>}
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      onClick={() => {
                        try {
                          const res = addDesignation(newDesigName)
                          setDesignations(res.list)
                          setFormData((p) => ({ ...p, designation: res.added }))
                          setErrors((p) => ({ ...p, designation: '' }))
                          setNewDesigName('')
                          setAddingDesig(false)
                        } catch (err) {
                          setDesigError(err.message)
                        }
                      }}
                    >
                      Save
                    </Button>
                  </div>
                )}
              </div>

              <Select
                id="usr-role"
                label="Assigned Role"
                value={formData.roleId}
                onChange={updateField('roleId')}
                error={errors.roleId}
              >
                <option value="">Unassigned (Pending Role)</option>
                {roles
                  .filter((r) => r.status === 'Active' || r.id === formData.roleId)
                  .map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                      {r.status !== 'Active' ? ' (Inactive)' : ''}
                    </option>
                  ))}
              </Select>

              <Select
                id="usr-warehouse"
                label="Assigned Warehouse / Location"
                value={formData.warehouse}
                onChange={updateField('warehouse')}
              >
                {warehouseScopes.map((w) => (
                  <option key={w} value={w}>
                    {w}
                  </option>
                ))}
              </Select>

              <Select
                id="usr-status"
                label="Account Status"
                required
                value={formData.statusLabel}
                onChange={updateField('statusLabel')}
              >
                {USER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: Profile Image Preview & Actions */}
        <div className="space-y-6">
          <Card>
            <CardHeader className="border-b border-slate-100">
              <CardTitle>Profile Avatar</CardTitle>
              <CardDescription>Upload a photo or paste an image URL</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 p-5">
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-6">
                <UserAvatar
                  name={formData.fullName || 'New User'}
                  src={formData.profileImage}
                  size="xl"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50">
                  <Upload className="h-3.5 w-3.5 text-teal-600" />
                  Upload Image
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </label>
                {formData.profileImage && (
                  <button
                    type="button"
                    onClick={() => setFormData((p) => ({ ...p, profileImage: '' }))}
                    className="text-[11px] font-medium text-rose-600 hover:underline"
                  >
                    Remove image
                  </button>
                )}
              </div>

              <FormField
                id="usr-avatar-url"
                label="Or Profile Image URL"
                placeholder="https://example.com/avatar.jpg"
                value={
                  formData.profileImage.startsWith('data:') ? '' : formData.profileImage
                }
                onChange={updateField('profileImage')}
              />
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-3 p-5">
              <Button type="submit" className="w-full">
                <Save className="h-4 w-4" />
                {isEdit ? 'Save Changes' : 'Create User Account'}
              </Button>
              <Link to={`${basePath}/users`} className="block">
                <Button type="button" variant="outline" className="w-full">
                  Cancel
                </Button>
              </Link>
              {!isEdit && (
                <p className="text-[11px] text-slate-500">
                  Initial password:{' '}
                  <span className="font-mono font-semibold text-slate-700">Password@123</span>
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  )
}
