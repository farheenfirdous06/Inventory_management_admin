import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Building2,
  Calendar,
  ClipboardList,
  CreditCard,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Globe,
  Mail,
  MapPin,
  Package,
  Phone,
  Plus,
  Power,
  ShieldCheck,
  Star,
  Trash2,
  Users,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { ProductThumbnail } from '@/components/products/ProductThumbnail'
import { DeleteSupplierModal } from '@/components/suppliers/DeleteSupplierModal'
import { SupplierThumbnail } from '@/components/suppliers/SupplierThumbnail'
import {
  getPaymentStatusTone,
  getPoStatusTone,
} from '@/utils/purchaseValidation'
import { getSupplierStatusTone, validateContactPerson } from '@/utils/supplierValidation'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Modal,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import {
  addSupplierContact,
  deleteSupplier,
  getProductsForSupplier,
  getPurchaseHistoryForSupplier,
  getSupplierById,
  listSuppliers,
  maskAccountNumber,
  removeSupplierContact,
  togglePreferredSupplier,
  toggleSupplierStatus,
  updateSupplierContact,
} from '@/services/supplierService'

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso))
}

function formatDateOnly(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

const PO_STATUS_TONE = {
  Received: 'success',
  'In Transit': 'brand',
  Pending: 'warning',
}

export function SupplierDetailPage() {
  const { supplierId } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [allSuppliers, setAllSuppliers] = useState(() => listSuppliers())
  const [supplier, setSupplier] = useState(() => getSupplierById(supplierId))
  const [suppliedProducts, setSuppliedProducts] = useState(() =>
    getProductsForSupplier(supplierId),
  )

  const [activeTab, setActiveTab] = useState('overview')
  const [showAccountNumber, setShowAccountNumber] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorMsg, setErrorMsg] = useState('')

  // Contact modal state
  const [contactModalOpen, setContactModalOpen] = useState(false)
  const [editingContact, setEditingContact] = useState(null)
  const [contactForm, setContactForm] = useState({
    name: '',
    designation: '',
    email: '',
    phone: '',
  })
  const [contactErrors, setContactErrors] = useState({})

  const refreshDetail = () => {
    setAllSuppliers(listSuppliers())
    setSupplier(getSupplierById(supplierId))
    setSuppliedProducts(getProductsForSupplier(supplierId))
  }

  if (!supplier) {
    return (
      <Card>
        <CardContent className="p-10 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Supplier not found</h1>
          <p className="text-sm text-slate-500">
            This supplier may have been deleted or the URL ID is invalid.
          </p>
          <Link to={`${basePath}/suppliers`}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Return to Suppliers
            </Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const purchaseHistory = getPurchaseHistoryForSupplier(supplier)
  const contacts = Array.isArray(supplier.contacts) && supplier.contacts.length > 0
    ? supplier.contacts
    : [
        {
          id: 'primary',
          name: supplier.primaryContactName,
          designation: supplier.designation,
          email: supplier.email,
          phone: supplier.phone,
          isPrimary: true,
        },
      ]

  const handleToggleStatus = () => {
    const nextStatus = supplier.status === 'Active' ? 'Inactive' : 'Active'
    const updated = toggleSupplierStatus(supplier.id, nextStatus, user?.fullName)
    refreshDetail()
    setNotice(`Supplier status changed to ${updated.status}.`)
  }

  const handleTogglePreferred = () => {
    const updated = togglePreferredSupplier(supplier.id, user?.fullName)
    refreshDetail()
    setNotice(
      updated.isPreferred
        ? `Marked "${updated.name}" as Preferred Supplier.`
        : `Removed Preferred status from "${updated.name}".`,
    )
  }

  const handleConfirmDelete = (id, reassignProductsToSupplierId) => {
    const name = supplier.name
    deleteSupplier(id, {
      reassignProductsToSupplierId,
      actorName: user?.fullName,
    })
    navigate(`${basePath}/suppliers`, {
      replace: true,
      state: {
        notice: reassignProductsToSupplierId
          ? `Reassigned products and deleted "${name}".`
          : `Deleted supplier "${name}".`,
      },
    })
  }

  const openAddContactModal = () => {
    setEditingContact(null)
    setContactForm({ name: '', designation: '', email: '', phone: '' })
    setContactErrors({})
    setContactModalOpen(true)
  }

  const openEditContactModal = (contact) => {
    setEditingContact(contact)
    setContactForm({
      name: contact.name || '',
      designation: contact.designation || '',
      email: contact.email || '',
      phone: contact.phone || '',
    })
    setContactErrors({})
    setContactModalOpen(true)
  }

  const handleSaveContact = (event) => {
    event.preventDefault()
    const errs = validateContactPerson(contactForm)
    if (Object.keys(errs).length > 0) {
      setContactErrors(errs)
      return
    }
    try {
      if (editingContact) {
        updateSupplierContact(supplier.id, editingContact.id, contactForm, user?.fullName)
        setNotice(`Updated contact "${contactForm.name.trim()}".`)
      } else {
        addSupplierContact(supplier.id, contactForm, user?.fullName)
        setNotice(`Added contact "${contactForm.name.trim()}".`)
      }
      refreshDetail()
      setContactModalOpen(false)
    } catch (err) {
      setErrorMsg(err.message || 'Unable to save contact.')
    }
  }

  const handleRemoveContact = (contact) => {
    try {
      removeSupplierContact(supplier.id, contact.id, user?.fullName)
      refreshDetail()
      setNotice(`Removed contact "${contact.name}".`)
    } catch (err) {
      setErrorMsg(err.message || 'Unable to remove contact.')
    }
  }

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'contacts', label: 'Contacts', icon: Users, count: contacts.length },
    {
      id: 'products',
      label: 'Products Supplied',
      icon: Package,
      count: suppliedProducts.length,
    },
    {
      id: 'purchases',
      label: 'Purchase History',
      icon: ClipboardList,
      count: purchaseHistory.length,
    },
    {
      id: 'activity',
      label: 'Activity History',
      icon: Activity,
      count: supplier.activities?.length || 0,
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={getSupplierStatusTone(supplier.status)} dot>
              {supplier.status}
            </Badge>
            <Badge tone="info">{supplier.supplierType}</Badge>
            {supplier.isPreferred && (
              <Badge tone="brand">
                <Star className="h-3 w-3 fill-teal-600 text-teal-600" />
                Preferred Supplier
              </Badge>
            )}
          </div>
        }
        title={supplier.name}
        description={`Code ${supplier.code} • ${supplier.locationLabel} • ${suppliedProducts.length} product(s) supplied`}
        actions={
          <>
            <Link to={`${basePath}/suppliers`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Suppliers
              </Button>
            </Link>

            <PermissionGate requires={PERMISSIONS.SUPPLIERS_MANAGE}>
              <Button variant="outline" size="sm" onClick={handleTogglePreferred}>
                <Star
                  className={`h-3.5 w-3.5 ${
                    supplier.isPreferred ? 'fill-amber-400 text-amber-500' : ''
                  }`}
                />
                {supplier.isPreferred ? 'Preferred' : 'Mark Preferred'}
              </Button>

              <Button variant="outline" size="sm" onClick={handleToggleStatus}>
                <Power className="h-3.5 w-3.5" />
                {supplier.status === 'Active' ? 'Deactivate' : 'Activate'}
              </Button>

              <Link to={`${basePath}/suppliers/${supplier.id}/edit`}>
                <Button size="sm">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Supplier
                </Button>
              </Link>

              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </Button>
            </PermissionGate>
          </>
        }
      />

      {notice && (
        <AlertBanner
          tone="success"
          message={notice}
          onDismiss={() => setNotice('')}
        />
      )}

      {errorMsg && (
        <AlertBanner
          tone="error"
          message={errorMsg}
          onDismiss={() => setErrorMsg('')}
        />
      )}

      {supplier.status !== 'Active' && (
        <AlertBanner
          tone="warning"
          title={`Supplier is currently ${supplier.status}`}
          message="Inactive and pending-verification suppliers are excluded from new Purchase Orders in Purchase Management while preserving historical records."
        />
      )}

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-950 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-950'
              }`}
            >
              <Icon className={`h-3.5 w-3.5 ${active ? 'text-teal-400' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.count !== undefined && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] ${
                    active ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid gap-6 xl:grid-cols-3">
          <div className="xl:col-span-2 space-y-6">
            {/* Company & Contact Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Company & Contact Overview</CardTitle>
                <CardDescription>
                  Core vendor identity, registration date, and primary point of contact
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                  <SupplierThumbnail supplier={supplier} size="lg" />
                  <div className="grid flex-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Supplier Code</p>
                      <p className="mt-1 font-mono font-semibold text-slate-900">
                        {supplier.code}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Primary Contact</p>
                      <p className="mt-1 font-semibold text-slate-900">
                        {supplier.primaryContactName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {supplier.designation || 'Primary Contact'}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Registered Date</p>
                      <p className="mt-1 font-medium text-slate-800">
                        {formatDateOnly(supplier.registrationDate)}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Email Address</p>
                      <p className="mt-1 truncate font-medium text-slate-900">
                        {supplier.email}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Phone</p>
                      <p className="mt-1 font-mono font-medium text-slate-900">
                        {supplier.phone}
                      </p>
                      {supplier.altPhone && (
                        <p className="font-mono text-[11px] text-slate-500">
                          Alt: {supplier.altPhone}
                        </p>
                      )}
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                      <p className="text-[11px] text-slate-400">Website</p>
                      {supplier.website ? (
                        <a
                          href={supplier.website}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-1 inline-flex items-center gap-1 font-medium text-teal-700 hover:underline truncate max-w-full"
                        >
                          <Globe className="h-3 w-3 shrink-0" />
                          <span className="truncate">{supplier.website}</span>
                        </a>
                      ) : (
                        <p className="mt-1 text-slate-400">—</p>
                      )}
                    </div>
                  </div>
                </div>

                {supplier.description && (
                  <div className="border-t border-slate-100 pt-4">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Business Description
                    </p>
                    <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                      {supplier.description}
                    </p>
                  </div>
                )}

                {(supplier.tags?.length > 0 || supplier.notes) && (
                  <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2 text-xs">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Tags
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {supplier.tags?.length > 0 ? (
                          supplier.tags.map((tag) => (
                            <Badge key={tag} tone="neutral">
                              #{tag}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-slate-400">No tags</span>
                        )}
                      </div>
                    </div>
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Internal Notes
                      </p>
                      <p className="mt-1.5 text-slate-600">
                        {supplier.notes || '—'}
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Address Information */}
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">Address Information</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="grid gap-4 sm:grid-cols-2 text-xs">
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-1">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Billing Address
                  </p>
                  <p className="leading-relaxed text-slate-700">
                    {supplier.billingAddress || supplier.locationLabel}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Shipping Address
                    </p>
                    {supplier.sameAsBilling && (
                      <Badge tone="info" className="text-[10px]">
                        Same as billing
                      </Badge>
                    )}
                  </div>
                  <p className="leading-relaxed text-slate-700">
                    {supplier.shippingAddress || supplier.billingAddress || supplier.locationLabel}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column: Tax, Legal & Payment */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">Tax & Legal</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">GSTIN</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {supplier.gstin || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">PAN Number</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {supplier.panNumber || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Tax Type</span>
                  <span className="font-medium text-slate-800">
                    {supplier.taxRegistrationType}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Business Reg. No.</span>
                  <span className="font-mono text-slate-800">
                    {supplier.businessRegNumber || '—'}
                  </span>
                </div>

                {supplier.documents?.length > 0 && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Attached Documents
                    </p>
                    {supplier.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="flex items-center justify-between rounded-lg border border-slate-200/80 bg-slate-50/70 px-3 py-2"
                      >
                        <span className="inline-flex items-center gap-2 truncate text-slate-800 font-medium">
                          <FileText className="h-3.5 w-3.5 shrink-0 text-teal-700" />
                          <span className="truncate">{doc.name}</span>
                        </span>
                        <span className="shrink-0 text-[11px] text-slate-400">
                          {doc.sizeLabel}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-teal-700" />
                  <CardTitle className="text-base">Payment & Banking</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Payment Terms</span>
                  <Badge tone="brand">{supplier.paymentTerms}</Badge>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Credit Limit</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCurrencyINR(supplier.creditLimit || 0)}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Preferred Method</span>
                  <span className="font-medium text-slate-800">
                    {supplier.preferredPaymentMethod}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Bank Name</span>
                  <span className="font-medium text-slate-800">
                    {supplier.bankName || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Account Holder</span>
                  <span className="font-medium text-slate-800">
                    {supplier.bankAccountHolder || '—'}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
                  <span className="text-slate-500">Account Number</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-900">
                      {showAccountNumber
                        ? supplier.accountNumber || '—'
                        : maskAccountNumber(supplier.accountNumber)}
                    </span>
                    {supplier.accountNumber && (
                      <button
                        type="button"
                        onClick={() => setShowAccountNumber((prev) => !prev)}
                        aria-label={
                          showAccountNumber ? 'Hide account number' : 'Reveal account number'
                        }
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                      >
                        {showAccountNumber ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">IFSC Code</span>
                  <span className="font-mono text-slate-800">
                    {supplier.ifscCode || '—'}
                  </span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* TAB 2: CONTACTS */}
      {activeTab === 'contacts' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <CardTitle className="text-base">Supplier Contact Directory</CardTitle>
                <CardDescription>
                  Primary and additional contact persons for orders, dispatch, and billing
                </CardDescription>
              </div>

              <PermissionGate requires={PERMISSIONS.SUPPLIERS_MANAGE}>
                <Button size="sm" onClick={openAddContactModal}>
                  <Plus className="h-3.5 w-3.5" />
                  Add Contact Person
                </Button>
              </PermissionGate>
            </div>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 space-y-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold text-slate-950">
                        {contact.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {contact.designation || 'Team Contact'}
                      </p>
                    </div>
                    {contact.isPrimary && <Badge tone="brand">Primary</Badge>}
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-center gap-2 truncate">
                      <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{contact.email}</span>
                    </p>
                    <p className="flex items-center gap-2 font-mono">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>{contact.phone}</span>
                    </p>
                  </div>
                </div>

                <PermissionGate requires={PERMISSIONS.SUPPLIERS_MANAGE}>
                  <div className="flex items-center justify-end gap-1.5 border-t border-slate-200/80 pt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditContactModal(contact)}
                    >
                      <Edit3 className="h-3 w-3" />
                      Edit
                    </Button>
                    {!contact.isPrimary && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleRemoveContact(contact)}
                        className="text-rose-600 hover:bg-rose-50 hover:text-rose-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove
                      </Button>
                    )}
                  </div>
                </PermissionGate>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* TAB 3: PRODUCTS SUPPLIED */}
      {activeTab === 'products' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Products Supplied</CardTitle>
                <CardDescription>
                  Live catalog SKUs linked to {supplier.name} with Category Management taxonomy
                </CardDescription>
              </div>

              <PermissionGate requires={PERMISSIONS.INVENTORY_VIEW}>
                <Link to={`${basePath}/inventory`}>
                  <Button variant="outline" size="sm">
                    Open Product Catalog
                  </Button>
                </Link>
              </PermissionGate>
            </div>
          </CardHeader>
          <CardContent>
            {suppliedProducts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-2">
                <Package className="mx-auto h-7 w-7 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">
                  No products assigned to this supplier yet
                </p>
                <p className="text-xs text-slate-500">
                  Products linked to {supplier.id} in Product Management will automatically appear here.
                </p>
              </div>
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>Product</TableHeaderCell>
                  <TableHeaderCell>SKU</TableHeaderCell>
                  <TableHeaderCell>Category</TableHeaderCell>
                  <TableHeaderCell className="text-right">Purchase Price</TableHeaderCell>
                  <TableHeaderCell className="text-right">Current Stock</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {suppliedProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <ProductThumbnail product={product} size="sm" />
                          <Link
                            to={`${basePath}/inventory/${product.id}`}
                            className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {product.name}
                          </Link>
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-700">
                        {product.sku}
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        <span className="font-medium text-slate-800">
                          {product.categoryName}
                        </span>
                        {product.subcategoryName && (
                          <span className="text-slate-400">
                            {' '}
                            / {product.subcategoryName}
                          </span>
                        )}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                        {product.purchasePrice !== undefined
                          ? formatCurrencyINR(product.purchasePrice)
                          : '—'}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-slate-700">
                        {product.currentStock} {product.unit}
                      </TableCell>
                      <TableCell>
                        <Badge
                          tone={product.status === 'Active' ? 'success' : 'neutral'}
                          dot
                        >
                          {product.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 4: PURCHASE HISTORY */}
      {activeTab === 'purchases' && (
        <Card>
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="text-base">Purchase History</CardTitle>
                <CardDescription>
                  Live purchase orders recorded for {supplier.name} • Total Value:{' '}
                  {formatCurrencyINR(supplier.totalPurchaseValue || 0)}
                </CardDescription>
              </div>
              <PermissionGate requires={PERMISSIONS.ORDERS_VIEW}>
                <Link to={`${basePath}/orders`}>
                  <Button variant="outline" size="sm">
                    Open Purchase Orders
                  </Button>
                </Link>
              </PermissionGate>
            </div>
          </CardHeader>
          <CardContent>
            {purchaseHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-2">
                <ClipboardList className="mx-auto h-7 w-7 text-slate-400" />
                <p className="text-sm font-medium text-slate-700">
                  No purchase order records found
                </p>
                <p className="mx-auto max-w-md text-xs text-slate-500">
                  This supplier currently has no purchase transaction history. Purchase Orders created for this supplier will appear here automatically.
                </p>
              </div>
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>PO Number</TableHeaderCell>
                  <TableHeaderCell>Order Date</TableHeaderCell>
                  <TableHeaderCell className="text-right">Qty</TableHeaderCell>
                  <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                  <TableHeaderCell>Payment</TableHeaderCell>
                  <TableHeaderCell>PO Status</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {purchaseHistory.map((po) => (
                    <TableRow key={po.id}>
                      <TableCell className="font-mono text-xs font-semibold text-slate-900">
                        <Link
                          to={`${basePath}/orders/${po.id}`}
                          className="text-teal-700 hover:underline"
                        >
                          {po.poNumber || po.id}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs text-slate-600">
                        {formatDateOnly(po.date)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs tabular-nums text-slate-800">
                        {po.items}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-900">
                        {formatCurrencyINR(po.amount)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={getPaymentStatusTone(po.paymentStatus)} dot>
                          {po.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge
                          tone={PO_STATUS_TONE[po.status] || getPoStatusTone(po.status)}
                          dot
                        >
                          {po.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}

      {/* TAB 5: ACTIVITY HISTORY */}
      {activeTab === 'activity' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Supplier Activity History</CardTitle>
            <CardDescription>
              Audit trail of onboarding, profile edits, status transitions, and contact updates
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(supplier.activities || []).length === 0 ? (
              <p className="text-xs text-slate-500">No recorded activities yet.</p>
            ) : (
              supplier.activities.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col gap-1 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <p className="text-xs font-semibold text-slate-900">{item.action}</p>
                    <p className="text-xs text-slate-600">{item.detail}</p>
                  </div>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
                    <span>{item.actor}</span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatDateTime(item.timestamp)}
                    </span>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Add / Edit Contact Modal */}
      <Modal
        open={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        title={editingContact ? 'Edit Contact Person' : 'Add Contact Person'}
        description={`${supplier.name} (${supplier.code})`}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setContactModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="supplier-contact-form">
              {editingContact ? 'Save Contact' : 'Add Contact'}
            </Button>
          </>
        }
      >
        <form
          id="supplier-contact-form"
          onSubmit={handleSaveContact}
          noValidate
          className="space-y-4"
        >
          <FormField
            id="modal-contact-name"
            label="Full Name"
            required
            placeholder="e.g. Meenakshi Iyer"
            value={contactForm.name}
            onChange={(e) => {
              setContactForm((prev) => ({ ...prev, name: e.target.value }))
              setContactErrors((prev) => ({ ...prev, name: '' }))
            }}
            error={contactErrors.name}
          />
          <FormField
            id="modal-contact-role"
            label="Designation"
            placeholder="e.g. Dispatch Coordinator"
            value={contactForm.designation}
            onChange={(e) =>
              setContactForm((prev) => ({ ...prev, designation: e.target.value }))
            }
          />
          <FormField
            id="modal-contact-email"
            label="Email Address"
            type="email"
            required
            placeholder="contact@company.com"
            value={contactForm.email}
            onChange={(e) => {
              setContactForm((prev) => ({ ...prev, email: e.target.value }))
              setContactErrors((prev) => ({ ...prev, email: '' }))
            }}
            error={contactErrors.email}
          />
          <FormField
            id="modal-contact-phone"
            label="Phone Number"
            required
            placeholder="+91 98204 51299"
            value={contactForm.phone}
            onChange={(e) => {
              setContactForm((prev) => ({ ...prev, phone: e.target.value }))
              setContactErrors((prev) => ({ ...prev, phone: '' }))
            }}
            error={contactErrors.phone}
          />
        </form>
      </Modal>

      <DeleteSupplierModal
        supplier={deleteOpen ? supplier : null}
        allSuppliers={allSuppliers}
        onClose={() => setDeleteOpen(false)}
        onConfirmDelete={handleConfirmDelete}
        onDeactivateInstead={(sup) => {
          toggleSupplierStatus(sup.id, 'Inactive', user?.fullName)
          refreshDetail()
          setNotice(
            `Deactivated "${sup.name}". Historical purchase records remain preserved.`,
          )
        }}
      />
    </div>
  )
}
