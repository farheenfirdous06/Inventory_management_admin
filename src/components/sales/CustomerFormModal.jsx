import { useState } from 'react'
import { Sparkles, UserPlus } from 'lucide-react'
import {
  AlertBanner,
  Button,
  Checkbox,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { CUSTOMER_STATUSES, CUSTOMER_TYPES } from '@/data/mockCustomers'
import {
  createCustomer,
  generateNextCustomerCode,
  listCustomers,
  updateCustomer,
} from '@/services/customerService'
import { validateCustomerForm } from '@/utils/salesValidation'

function buildInitial(customer) {
  if (customer) {
    return {
      name: customer.name || '',
      code: customer.code || '',
      customerType: customer.customerType || 'Business',
      companyName: customer.companyName || '',
      email: customer.email || '',
      phone: customer.phone || '',
      altPhone: customer.altPhone || '',
      gstin: customer.gstin || '',
      country: customer.country || 'India',
      state: customer.state || '',
      city: customer.city || '',
      pinCode: customer.pinCode || '',
      billingAddress: customer.billingAddress || '',
      shippingAddress: customer.shippingAddress || '',
      sameAsBilling: Boolean(customer.sameAsBilling),
      notes: customer.notes || '',
      status: customer.status || 'Active',
    }
  }
  return {
    name: '',
    code: generateNextCustomerCode('CUS'),
    customerType: 'Business',
    companyName: '',
    email: '',
    phone: '',
    altPhone: '',
    gstin: '',
    country: 'India',
    state: 'Maharashtra',
    city: '',
    pinCode: '',
    billingAddress: '',
    shippingAddress: '',
    sameAsBilling: true,
    notes: '',
    status: 'Active',
  }
}

export function CustomerFormModal({ open, customer = null, onClose, onSaved }) {
  const isEdit = Boolean(customer)
  const [formData, setFormData] = useState(() => buildInitial(customer))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const handleChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => {
      const next = { ...prev, [field]: value }
      if (field === 'billingAddress' && prev.sameAsBilling) {
        next.shippingAddress = value
      }
      return next
    })
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
    if (submitError) setSubmitError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const existing = listCustomers()
    const validation = validateCustomerForm(formData, existing, customer?.id || null)
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      const saved = isEdit
        ? updateCustomer(customer.id, formData)
        : createCustomer(formData)
      onSaved?.(saved)
    } catch (err) {
      setSubmitError(err.message || 'Unable to save customer.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${customer.name}` : 'Add Customer'}
      description="Customer contact, GSTIN, and billing/shipping addresses"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="customer-modal-form">
            <UserPlus className="h-3.5 w-3.5" />
            {isEdit ? 'Update Customer' : 'Save Customer'}
          </Button>
        </>
      }
    >
      <form
        id="customer-modal-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {submitError && <AlertBanner tone="error" message={submitError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="cus-name"
            label="Customer Name"
            required
            placeholder="e.g. Reliance Retail Supply"
            value={formData.name}
            onChange={handleChange('name')}
            error={errors.name}
          />
          <FormField
            id="cus-code"
            label="Customer Code (Unique)"
            required
            value={formData.code}
            onChange={handleChange('code')}
            error={errors.code}
            rightAction={
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    code: generateNextCustomerCode(prev.name || 'CUS'),
                  }))
                }
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-700 cursor-pointer"
              >
                <Sparkles className="h-3 w-3" />
                Generate
              </button>
            }
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <Select
            id="cus-type"
            label="Customer Type"
            value={formData.customerType}
            onChange={handleChange('customerType')}
            options={CUSTOMER_TYPES.map((t) => ({ value: t, label: t }))}
          />
          <FormField
            id="cus-company"
            label="Company Name (Optional)"
            placeholder="Legal company name"
            value={formData.companyName}
            onChange={handleChange('companyName')}
          />
          <Select
            id="cus-status"
            label="Status"
            value={formData.status}
            onChange={handleChange('status')}
            options={CUSTOMER_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="cus-email"
            label="Email Address"
            type="email"
            required
            placeholder="buyer@company.in"
            value={formData.email}
            onChange={handleChange('email')}
            error={errors.email}
          />
          <FormField
            id="cus-phone"
            label="Phone Number"
            required
            placeholder="+91 98201 11223"
            value={formData.phone}
            onChange={handleChange('phone')}
            error={errors.phone}
          />
          <FormField
            id="cus-alt-phone"
            label="Alternative Phone"
            placeholder="Optional"
            value={formData.altPhone}
            onChange={handleChange('altPhone')}
            error={errors.altPhone}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-5">
          <FormField
            id="cus-gstin"
            label="GSTIN (Optional)"
            placeholder="27AAACR5055K1Z1"
            value={formData.gstin}
            onChange={handleChange('gstin')}
            error={errors.gstin}
          />
          <FormField
            id="cus-city"
            label="City"
            required
            placeholder="Mumbai"
            value={formData.city}
            onChange={handleChange('city')}
            error={errors.city}
          />
          <FormField
            id="cus-state"
            label="State"
            placeholder="Maharashtra"
            value={formData.state}
            onChange={handleChange('state')}
          />
          <FormField
            id="cus-pin"
            label="PIN Code"
            placeholder="400051"
            value={formData.pinCode}
            onChange={handleChange('pinCode')}
            error={errors.pinCode}
          />
          <FormField
            id="cus-country"
            label="Country"
            value={formData.country}
            onChange={handleChange('country')}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="cus-billing" className="block text-[13px] font-medium text-slate-700">
              Billing Address
            </label>
            <textarea
              id="cus-billing"
              rows={2}
              value={formData.billingAddress}
              onChange={handleChange('billingAddress')}
              placeholder="Full billing address..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs text-slate-900"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="cus-shipping" className="block text-[13px] font-medium text-slate-700">
              Shipping Address
            </label>
            <textarea
              id="cus-shipping"
              rows={2}
              disabled={formData.sameAsBilling}
              value={formData.sameAsBilling ? formData.billingAddress : formData.shippingAddress}
              onChange={handleChange('shippingAddress')}
              placeholder="Delivery address..."
              className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs text-slate-900 disabled:bg-slate-100"
            />
          </div>
        </div>

        <Checkbox
          id="cus-same-addr"
          checked={formData.sameAsBilling}
          onChange={(e) =>
            setFormData((prev) => ({
              ...prev,
              sameAsBilling: e.target.checked,
              shippingAddress: e.target.checked ? prev.billingAddress : prev.shippingAddress,
            }))
          }
          label="Use the same address for billing and shipping"
        />

        <div className="space-y-1.5">
          <label htmlFor="cus-notes" className="block text-[13px] font-medium text-slate-700">
            Customer Notes
          </label>
          <textarea
            id="cus-notes"
            rows={2}
            value={formData.notes}
            onChange={handleChange('notes')}
            placeholder="Credit terms, delivery instructions, or account remarks..."
            className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-xs text-slate-900"
          />
        </div>
      </form>
    </Modal>
  )
}
