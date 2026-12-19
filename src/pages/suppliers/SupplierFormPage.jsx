import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  ImagePlus,
  MapPin,
  Phone,
  Plus,
  Save,
  Settings2,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react'
import { SupplierThumbnail } from '@/components/suppliers/SupplierThumbnail'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  FormField,
  PageHeader,
  Select,
} from '@/components/ui'
import {
  PAYMENT_METHOD_OPTIONS,
  PAYMENT_TERMS_OPTIONS,
  SUPPLIER_STATUSES,
  SUPPLIER_TYPES,
  TAX_REGISTRATION_TYPES,
} from '@/data/mockSuppliers'
import { useAuth } from '@/hooks/useAuth'
import {
  createSupplier,
  getSupplierById,
  listSuppliers,
  updateSupplier,
} from '@/services/supplierService'
import { validateSupplierForm } from '@/utils/supplierValidation'

function buildInitialForm(editingSupplier) {
  if (editingSupplier) {
    const additionalContacts = (editingSupplier.contacts || [])
      .filter((c) => !c.isPrimary)
      .map((c) => ({
        id: c.id,
        name: c.name || '',
        designation: c.designation || '',
        email: c.email || '',
        phone: c.phone || '',
      }))

    return {
      name: editingSupplier.name || '',
      code: editingSupplier.code || '',
      logoUrl: editingSupplier.logoUrl || '',
      supplierType: editingSupplier.supplierType || 'Manufacturer',
      description: editingSupplier.description || '',
      website: editingSupplier.website || '',
      registrationDate: editingSupplier.registrationDate || '',
      primaryContactName: editingSupplier.primaryContactName || '',
      designation: editingSupplier.designation || '',
      email: editingSupplier.email || '',
      phone: editingSupplier.phone || '',
      altPhone: editingSupplier.altPhone || '',
      contacts: additionalContacts,
      country: editingSupplier.country || 'India',
      state: editingSupplier.state || '',
      city: editingSupplier.city || '',
      pinCode: editingSupplier.pinCode || '',
      streetAddress: editingSupplier.streetAddress || '',
      billingAddress: editingSupplier.billingAddress || '',
      shippingAddress: editingSupplier.shippingAddress || '',
      sameAsBilling: Boolean(editingSupplier.sameAsBilling),
      gstin: editingSupplier.gstin || '',
      panNumber: editingSupplier.panNumber || '',
      businessRegNumber: editingSupplier.businessRegNumber || '',
      taxRegistrationType: editingSupplier.taxRegistrationType || 'Regular GST',
      documents: Array.isArray(editingSupplier.documents) ? editingSupplier.documents : [],
      paymentTerms: editingSupplier.paymentTerms || 'Net 30',
      creditLimit: String(editingSupplier.creditLimit ?? 0),
      preferredPaymentMethod:
        editingSupplier.preferredPaymentMethod || PAYMENT_METHOD_OPTIONS[0],
      bankAccountHolder: editingSupplier.bankAccountHolder || '',
      bankName: editingSupplier.bankName || '',
      accountNumber: editingSupplier.accountNumber || '',
      ifscCode: editingSupplier.ifscCode || '',
      status: editingSupplier.status || 'Active',
      isPreferred: Boolean(editingSupplier.isPreferred),
      notes: editingSupplier.notes || '',
      tags: Array.isArray(editingSupplier.tags) ? editingSupplier.tags : [],
    }
  }

  return {
    name: '',
    code: '',
    logoUrl: '',
    supplierType: 'Manufacturer',
    description: '',
    website: '',
    registrationDate: new Date().toISOString().slice(0, 10),
    primaryContactName: '',
    designation: '',
    email: '',
    phone: '',
    altPhone: '',
    contacts: [],
    country: 'India',
    state: '',
    city: '',
    pinCode: '',
    streetAddress: '',
    billingAddress: '',
    shippingAddress: '',
    sameAsBilling: true,
    gstin: '',
    panNumber: '',
    businessRegNumber: '',
    taxRegistrationType: 'Regular GST',
    documents: [],
    paymentTerms: 'Net 30',
    creditLimit: '500000',
    preferredPaymentMethod: PAYMENT_METHOD_OPTIONS[0],
    bankAccountHolder: '',
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    status: 'Active',
    isPreferred: false,
    notes: '',
    tags: [],
  }
}

export function SupplierFormPage() {
  const { supplierId } = useParams()
  const isEditMode = Boolean(supplierId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const allSuppliers = useMemo(() => listSuppliers(), [])
  const editingSupplier = useMemo(
    () => (isEditMode ? getSupplierById(supplierId) : null),
    [isEditMode, supplierId],
  )

  const [formData, setFormData] = useState(() => buildInitialForm(editingSupplier))
  const [tagInput, setTagInput] = useState('')
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  if (isEditMode && !editingSupplier) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Supplier not found</h1>
          <p className="text-sm text-slate-500">
            The requested supplier ({supplierId}) does not exist.
          </p>
          <Link to={`${basePath}/suppliers`}>
            <Button variant="outline">Back to Suppliers</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'billingAddress' && prev.sameAsBilling) {
        next.shippingAddress = value
      }
      return next
    })
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }))
    }
    if (submitError) setSubmitError('')
  }

  const handleSameAsBillingChange = (event) => {
    const checked = event.target.checked
    setFormData((prev) => ({
      ...prev,
      sameAsBilling: checked,
      shippingAddress: checked ? prev.billingAddress : prev.shippingAddress,
    }))
  }

  const handleGenerateCode = () => {
    const prefix = (formData.name || 'SUP')
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 3)
      .toUpperCase()
      .padEnd(3, 'X')
    const digits = Math.floor(100 + Math.random() * 900)
    setFormData((prev) => ({ ...prev, code: `SUP-${prefix}-${digits}` }))
    setErrors((prev) => ({ ...prev, code: '' }))
  }

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setSubmitError('Please select a valid image file (PNG, JPG, WebP, SVG).')
      return
    }
    const reader = new FileReader()
    reader.onload = () => {
      setFormData((prev) => ({ ...prev, logoUrl: String(reader.result || '') }))
    }
    reader.readAsDataURL(file)
  }

  const handleDocumentUpload = (event) => {
    const files = Array.from(event.target.files || [])
    if (files.length === 0) return

    const newDocs = files.map((file) => ({
      id: `DOC-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      name: file.name,
      type: file.type || 'application/octet-stream',
      sizeLabel:
        file.size >= 1024 * 1024
          ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
          : `${Math.max(1, Math.round(file.size / 1024))} KB`,
      uploadedAt: new Date().toISOString(),
    }))

    setFormData((prev) => ({
      ...prev,
      documents: [...prev.documents, ...newDocs],
    }))
    event.target.value = ''
  }

  const handleRemoveDocument = (docId) => {
    setFormData((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== docId),
    }))
  }

  const handleAddContactRow = () => {
    setFormData((prev) => ({
      ...prev,
      contacts: [
        ...prev.contacts,
        {
          id: `CNT-${Date.now()}-${prev.contacts.length + 1}`,
          name: '',
          designation: '',
          email: '',
          phone: '',
        },
      ],
    }))
  }

  const handleContactChange = (contactId, field, value) => {
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.map((c) =>
        c.id === contactId ? { ...c, [field]: value } : c,
      ),
    }))
    if (errors.contactItems?.[contactId]?.[field]) {
      setErrors((prev) => ({
        ...prev,
        contactItems: {
          ...prev.contactItems,
          [contactId]: {
            ...prev.contactItems[contactId],
            [field]: '',
          },
        },
      }))
    }
  }

  const handleRemoveContactRow = (contactId) => {
    setFormData((prev) => ({
      ...prev,
      contacts: prev.contacts.filter((c) => c.id !== contactId),
    }))
  }

  const handleAddTag = () => {
    const clean = tagInput.trim().toLowerCase().replace(/\s+/g, '-')
    if (!clean) return
    if (!formData.tags.includes(clean)) {
      setFormData((prev) => ({ ...prev, tags: [...prev.tags, clean] }))
    }
    setTagInput('')
  }

  const handleRemoveTag = (tag) => {
    setFormData((prev) => ({
      ...prev,
      tags: prev.tags.filter((t) => t !== tag),
    }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validationErrors = validateSupplierForm(
      formData,
      allSuppliers,
      editingSupplier?.id || null,
    )
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors)
      setSubmitError('Please fix the highlighted validation errors before saving.')
      return
    }

    setIsSaving(true)
    try {
      if (isEditMode) {
        const updated = updateSupplier(editingSupplier.id, formData, user?.fullName)
        navigate(`${basePath}/suppliers/${updated.id}`, {
          replace: true,
          state: { notice: `Updated supplier "${updated.name}" (${updated.code}).` },
        })
      } else {
        const created = createSupplier(formData, user?.fullName)
        navigate(`${basePath}/suppliers/${created.id}`, {
          replace: true,
          state: { notice: `Onboarded supplier "${created.name}" (${created.code}).` },
        })
      }
    } catch (err) {
      setSubmitError(err.message || 'Unable to save supplier.')
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone={formData.isPreferred ? 'brand' : 'info'} dot>
            {isEditMode ? `Editing ${editingSupplier.code}` : 'New Supplier Onboarding'}
          </Badge>
        }
        title={isEditMode ? `Edit ${editingSupplier.name}` : 'Add Supplier'}
        description="Enter company, contact, address, tax, and payment details."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`${basePath}/suppliers`)}
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Suppliers
          </Button>
        }
      />

      {submitError && (
        <AlertBanner
          tone="error"
          title="Could not save supplier"
          message={submitError}
          onDismiss={() => setSubmitError('')}
        />
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Left 2 Columns */}
          <div className="xl:col-span-2 space-y-6">
            {/* A. Company Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">A. Company Information</CardTitle>
                </div>
                <CardDescription>
                  Legal vendor name, unique supplier code, type, and registration details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="sup-name"
                    label="Supplier / Company Name"
                    placeholder="e.g. CryoShield Packaging Pvt Ltd"
                    required
                    value={formData.name}
                    onChange={handleFieldChange('name')}
                    error={errors.name}
                  />

                  <FormField
                    id="sup-code"
                    label="Supplier Code (Unique)"
                    placeholder="SUP-CRY-011"
                    required
                    value={formData.code}
                    onChange={handleFieldChange('code')}
                    error={errors.code}
                    rightAction={
                      <button
                        type="button"
                        onClick={handleGenerateCode}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 hover:text-teal-800 cursor-pointer"
                      >
                        <Sparkles className="h-3 w-3" />
                        Auto-generate
                      </button>
                    }
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    id="sup-type"
                    label="Supplier Type"
                    value={formData.supplierType}
                    onChange={handleFieldChange('supplierType')}
                    options={SUPPLIER_TYPES.map((t) => ({ value: t, label: t }))}
                  />

                  <FormField
                    id="sup-website"
                    label="Website"
                    placeholder="https://company.com"
                    value={formData.website}
                    onChange={handleFieldChange('website')}
                    error={errors.website}
                  />

                  <FormField
                    id="sup-reg-date"
                    label="Date of Registration"
                    type="date"
                    value={formData.registrationDate}
                    onChange={handleFieldChange('registrationDate')}
                  />
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="sup-desc"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Business Description
                  </label>
                  <textarea
                    id="sup-desc"
                    rows={3}
                    value={formData.description}
                    onChange={handleFieldChange('description')}
                    placeholder="Describe product lines, manufacturing capabilities, and delivery regions..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/8"
                  />
                </div>
              </CardContent>
            </Card>

            {/* B. Contact Information */}
            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-teal-700" />
                      <CardTitle className="text-base">B. Contact Information</CardTitle>
                    </div>
                    <CardDescription>
                      Primary point of contact and additional team contacts
                    </CardDescription>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleAddContactRow}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Contact Person
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField
                    id="sup-primary-contact"
                    label="Primary Contact Person"
                    placeholder="e.g. Siddharth Kulkarni"
                    required
                    value={formData.primaryContactName}
                    onChange={handleFieldChange('primaryContactName')}
                    error={errors.primaryContactName}
                  />

                  <FormField
                    id="sup-designation"
                    label="Designation"
                    placeholder="e.g. Account Manager"
                    value={formData.designation}
                    onChange={handleFieldChange('designation')}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <FormField
                    id="sup-email"
                    label="Email Address"
                    type="email"
                    placeholder="vendor@company.com"
                    required
                    value={formData.email}
                    onChange={handleFieldChange('email')}
                    error={errors.email}
                  />

                  <FormField
                    id="sup-phone"
                    label="Primary Phone Number"
                    placeholder="+91 98204 51230"
                    required
                    value={formData.phone}
                    onChange={handleFieldChange('phone')}
                    error={errors.phone}
                  />

                  <FormField
                    id="sup-alt-phone"
                    label="Alternative Phone"
                    placeholder="+91 22 4092 8810"
                    value={formData.altPhone}
                    onChange={handleFieldChange('altPhone')}
                    error={errors.altPhone}
                  />
                </div>

                {/* Additional Contact Persons */}
                {formData.contacts.length > 0 && (
                  <div className="space-y-3 border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Users className="h-3.5 w-3.5 text-teal-700" />
                      Additional Contact Persons ({formData.contacts.length})
                    </div>

                    {formData.contacts.map((contact, idx) => {
                      const cErr = errors.contactItems?.[contact.id] || {}
                      return (
                        <div
                          key={contact.id}
                          className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-800">
                              Contact #{idx + 2}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleRemoveContactRow(contact.id)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              Remove
                            </button>
                          </div>

                          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                            <FormField
                              id={`contact-name-${contact.id}`}
                              label="Name"
                              required
                              placeholder="Full name"
                              value={contact.name}
                              onChange={(e) =>
                                handleContactChange(contact.id, 'name', e.target.value)
                              }
                              error={cErr.name}
                            />
                            <FormField
                              id={`contact-role-${contact.id}`}
                              label="Designation"
                              placeholder="Role / Dept"
                              value={contact.designation}
                              onChange={(e) =>
                                handleContactChange(contact.id, 'designation', e.target.value)
                              }
                            />
                            <FormField
                              id={`contact-email-${contact.id}`}
                              label="Email"
                              type="email"
                              required
                              placeholder="email@company.com"
                              value={contact.email}
                              onChange={(e) =>
                                handleContactChange(contact.id, 'email', e.target.value)
                              }
                              error={cErr.email}
                            />
                            <FormField
                              id={`contact-phone-${contact.id}`}
                              label="Phone"
                              required
                              placeholder="+91 98..."
                              value={contact.phone}
                              onChange={(e) =>
                                handleContactChange(contact.id, 'phone', e.target.value)
                              }
                              error={cErr.phone}
                            />
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* C. Address Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">C. Address Information</CardTitle>
                </div>
                <CardDescription>
                  Registered location, billing address, and dispatch/shipping address
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <FormField
                    id="sup-country"
                    label="Country"
                    placeholder="India"
                    value={formData.country}
                    onChange={handleFieldChange('country')}
                  />
                  <FormField
                    id="sup-state"
                    label="State"
                    placeholder="Maharashtra"
                    value={formData.state}
                    onChange={handleFieldChange('state')}
                  />
                  <FormField
                    id="sup-city"
                    label="City"
                    placeholder="Mumbai"
                    required
                    value={formData.city}
                    onChange={handleFieldChange('city')}
                    error={errors.city}
                  />
                  <FormField
                    id="sup-pin"
                    label="PIN Code"
                    placeholder="400093"
                    value={formData.pinCode}
                    onChange={handleFieldChange('pinCode')}
                    error={errors.pinCode}
                  />
                </div>

                <FormField
                  id="sup-street"
                  label="Street Address"
                  placeholder="Plot 14, MIDC Central Road, Andheri East"
                  value={formData.streetAddress}
                  onChange={handleFieldChange('streetAddress')}
                />

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="sup-billing"
                      className="block text-[13px] font-medium text-slate-700"
                    >
                      Billing Address
                    </label>
                    <textarea
                      id="sup-billing"
                      rows={3}
                      value={formData.billingAddress}
                      onChange={handleFieldChange('billingAddress')}
                      placeholder="Full billing address (auto-built from above if left blank)..."
                      className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor="sup-shipping"
                        className="block text-[13px] font-medium text-slate-700"
                      >
                        Shipping Address
                      </label>
                    </div>
                    <textarea
                      id="sup-shipping"
                      rows={3}
                      disabled={formData.sameAsBilling}
                      value={
                        formData.sameAsBilling
                          ? formData.billingAddress
                          : formData.shippingAddress
                      }
                      onChange={handleFieldChange('shippingAddress')}
                      placeholder="Warehouse dispatch / return shipping address..."
                      className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                </div>

                <Checkbox
                  id="sup-same-billing"
                  checked={formData.sameAsBilling}
                  onChange={handleSameAsBillingChange}
                  label="Use the same address for billing and shipping"
                />
              </CardContent>
            </Card>

            {/* D. Tax & Legal Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">D. Tax & Legal Information</CardTitle>
                </div>
                <CardDescription>
                  GSTIN, PAN, registration identifiers, and KYC document previews
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <FormField
                    id="sup-gstin"
                    label="GSTIN"
                    placeholder="27AAACZ1234F1Z5"
                    value={formData.gstin}
                    onChange={handleFieldChange('gstin')}
                    error={errors.gstin}
                  />
                  <FormField
                    id="sup-pan"
                    label="PAN Number"
                    placeholder="AAACZ1234F"
                    value={formData.panNumber}
                    onChange={handleFieldChange('panNumber')}
                    error={errors.panNumber}
                  />
                  <FormField
                    id="sup-reg-num"
                    label="Business Reg. Number"
                    placeholder="CIN / Udyam No."
                    value={formData.businessRegNumber}
                    onChange={handleFieldChange('businessRegNumber')}
                  />
                  <Select
                    id="sup-tax-type"
                    label="Tax Registration Type"
                    value={formData.taxRegistrationType}
                    onChange={handleFieldChange('taxRegistrationType')}
                    options={TAX_REGISTRATION_TYPES.map((t) => ({ value: t, label: t }))}
                  />
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-medium text-slate-700">
                      Compliance Documents (Frontend Preview Only)
                    </span>
                    <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 shadow-2xs hover:bg-slate-50 cursor-pointer">
                      <Upload className="h-3.5 w-3.5 text-teal-700" />
                      <span>Attach Document</span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.png,.jpg,.jpeg,.webp"
                        onChange={handleDocumentUpload}
                        className="sr-only"
                      />
                    </label>
                  </div>

                  {formData.documents.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
                      No KYC or GST certificates attached yet. Attach PDF or image files for session preview.
                    </p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      {formData.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <FileText className="h-4 w-4 shrink-0 text-teal-700" />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-slate-800">{doc.name}</p>
                              <p className="text-[11px] text-slate-400">{doc.sizeLabel}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveDocument(doc.id)}
                            aria-label={`Remove ${doc.name}`}
                            className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* E. Business & Payment Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">E. Business & Payment Information</CardTitle>
                </div>
                <CardDescription>
                  Settlement terms, credit limits, and confidential payout bank details
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-3">
                  <Select
                    id="sup-payment-terms"
                    label="Payment Terms"
                    value={formData.paymentTerms}
                    onChange={handleFieldChange('paymentTerms')}
                    options={PAYMENT_TERMS_OPTIONS.map((t) => ({ value: t, label: t }))}
                  />
                  <FormField
                    id="sup-credit-limit"
                    label="Credit Limit (₹)"
                    type="number"
                    min="0"
                    value={formData.creditLimit}
                    onChange={handleFieldChange('creditLimit')}
                    error={errors.creditLimit}
                  />
                  <Select
                    id="sup-payment-method"
                    label="Preferred Payment Method"
                    value={formData.preferredPaymentMethod}
                    onChange={handleFieldChange('preferredPaymentMethod')}
                    options={PAYMENT_METHOD_OPTIONS.map((m) => ({ value: m, label: m }))}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <FormField
                    id="sup-bank-holder"
                    label="Bank Account Holder"
                    placeholder="Legal beneficiary name"
                    value={formData.bankAccountHolder}
                    onChange={handleFieldChange('bankAccountHolder')}
                  />
                  <FormField
                    id="sup-bank-name"
                    label="Bank Name"
                    placeholder="e.g. HDFC Bank"
                    value={formData.bankName}
                    onChange={handleFieldChange('bankName')}
                  />
                  <FormField
                    id="sup-account-num"
                    label="Account Number"
                    placeholder="9–18 digits"
                    value={formData.accountNumber}
                    onChange={handleFieldChange('accountNumber')}
                    error={errors.accountNumber}
                  />
                  <FormField
                    id="sup-ifsc"
                    label="IFSC Code"
                    placeholder="HDFC0000240"
                    value={formData.ifscCode}
                    onChange={handleFieldChange('ifscCode')}
                    error={errors.ifscCode}
                  />
                </div>

                <p className="text-[11px] text-slate-500">
                  Security note: Bank account numbers and IFSC codes are masked on profile views and excluded from supplier directory listings and CSV exports.
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Logo + Status & Additional Info */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ImagePlus className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">Company Logo</CardTitle>
                </div>
                <CardDescription>Upload a logo image or paste a logo URL</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <SupplierThumbnail
                  supplier={{
                    name: formData.name || 'Supplier Preview',
                    logoUrl: formData.logoUrl,
                    isPreferred: formData.isPreferred,
                  }}
                  size="xl"
                />

                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex flex-1 items-center justify-center gap-2 rounded-[10px] border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 cursor-pointer">
                    <ImagePlus className="h-3.5 w-3.5 text-teal-700" />
                    <span>Upload Logo</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleLogoUpload}
                      className="sr-only"
                    />
                  </label>
                  {formData.logoUrl && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setFormData((prev) => ({ ...prev, logoUrl: '' }))}
                    >
                      Clear
                    </Button>
                  )}
                </div>

                <FormField
                  id="sup-logo-url"
                  label="Or Logo URL"
                  placeholder="https://example.com/logo.png"
                  value={formData.logoUrl}
                  onChange={handleFieldChange('logoUrl')}
                />
              </CardContent>
            </Card>

            {/* F. Additional Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">F. Additional Information</CardTitle>
                </div>
                <CardDescription>
                  Status lifecycle, preferred flag, tags, and notes
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Select
                  id="sup-status"
                  label="Supplier Status"
                  value={formData.status}
                  onChange={handleFieldChange('status')}
                  options={SUPPLIER_STATUSES.map((s) => ({ value: s, label: s }))}
                  helperText="Inactive suppliers are excluded from new Purchase Orders."
                />

                <div className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-3">
                  <div className="flex items-center gap-2">
                    <Star
                      className={`h-4 w-4 ${
                        formData.isPreferred
                          ? 'fill-amber-400 text-amber-500'
                          : 'text-slate-400'
                      }`}
                    />
                    <div>
                      <p className="text-xs font-semibold text-slate-900">
                        Preferred Supplier
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Prioritize in vendor listings
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={formData.isPreferred}
                    onClick={() =>
                      setFormData((prev) => ({
                        ...prev,
                        isPreferred: !prev.isPreferred,
                      }))
                    }
                    className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                      formData.isPreferred ? 'bg-teal-600' : 'bg-slate-300'
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                        formData.isPreferred ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <label
                    htmlFor="sup-tag-input"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Tags
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Tag className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        id="sup-tag-input"
                        type="text"
                        value={tagInput}
                        onChange={(e) => setTagInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault()
                            handleAddTag()
                          }
                        }}
                        placeholder="Add tag & press Enter"
                        className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                      />
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={handleAddTag}>
                      Add
                    </Button>
                  </div>
                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {formData.tags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => handleRemoveTag(tag)}
                            aria-label={`Remove tag ${tag}`}
                            className="text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Notes */}
                <div className="space-y-1.5">
                  <label
                    htmlFor="sup-notes"
                    className="block text-[13px] font-medium text-slate-700"
                  >
                    Internal Notes
                  </label>
                  <textarea
                    id="sup-notes"
                    rows={3}
                    value={formData.notes}
                    onChange={handleFieldChange('notes')}
                    placeholder="SLA notes, escalation terms, or inspection remarks..."
                    className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Sticky/Bottom Form Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
          <span className="inline-flex items-center gap-2 text-xs text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-teal-700" />
            Supplier code uniqueness, email/phone, GSTIN, PAN, and IFSC formats are validated on save.
          </span>

          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              onClick={() =>
                navigate(
                  isEditMode
                    ? `${basePath}/suppliers/${editingSupplier.id}`
                    : `${basePath}/suppliers`,
                )
              }
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSaving}>
              <Save className="h-4 w-4" />
              {isEditMode ? 'Update Supplier' : 'Save Supplier'}
            </Button>
          </div>
        </div>
      </form>
    </div>
  )
}
