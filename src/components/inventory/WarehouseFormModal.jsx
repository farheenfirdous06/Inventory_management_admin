import { useState } from 'react'
import { Sparkles, Warehouse } from 'lucide-react'
import {
  AlertBanner,
  Button,
  FormField,
  Modal,
  Select,
} from '@/components/ui'
import { WAREHOUSE_STATUSES, WAREHOUSE_TYPES } from '@/data/mockWarehouses'
import { validateWarehouseForm } from '@/utils/inventoryValidation'

function buildInitial(warehouse) {
  if (warehouse) {
    return {
      name: warehouse.name || '',
      code: warehouse.code || '',
      type: warehouse.type || 'Branch Warehouse',
      managerName: warehouse.managerName || '',
      contactNumber: warehouse.contactNumber || '',
      email: warehouse.email || '',
      address: warehouse.address || '',
      city: warehouse.city || '',
      state: warehouse.state || '',
      pinCode: warehouse.pinCode || '',
      capacity: String(warehouse.capacity ?? 1000),
      status: warehouse.status || 'Active',
    }
  }
  return {
    name: '',
    code: '',
    type: 'Branch Warehouse',
    managerName: '',
    contactNumber: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pinCode: '',
    capacity: '1500',
    status: 'Active',
  }
}

export function WarehouseFormModal({
  open,
  warehouse = null,
  existingWarehouses = [],
  onClose,
  onSave,
}) {
  const isEdit = Boolean(warehouse)
  const [formData, setFormData] = useState(() => buildInitial(warehouse))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const handleChange = (field) => (event) => {
    setFormData((prev) => ({ ...prev, [field]: event.target.value }))
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }))
    if (submitError) setSubmitError('')
  }

  const handleGenerateCode = () => {
    const prefix = (formData.city || formData.name || 'WH')
      .replace(/[^A-Za-z]/g, '')
      .slice(0, 3)
      .toUpperCase()
      .padEnd(3, 'X')
    const num = String(existingWarehouses.length + 1).padStart(2, '0')
    setFormData((prev) => ({ ...prev, code: `WH-${prefix}-${num}` }))
    setErrors((prev) => ({ ...prev, code: '' }))
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    const validation = validateWarehouseForm(
      formData,
      existingWarehouses,
      warehouse?.id || null,
    )
    if (Object.keys(validation).length > 0) {
      setErrors(validation)
      return
    }
    try {
      onSave?.(formData)
    } catch (err) {
      setSubmitError(err.message || 'Unable to save warehouse.')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${warehouse.name}` : 'Add Warehouse'}
      description="Configure facility capacity, manager contact, and location details"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="warehouse-modal-form">
            <Warehouse className="h-3.5 w-3.5" />
            {isEdit ? 'Update Warehouse' : 'Save Warehouse'}
          </Button>
        </>
      }
    >
      <form
        id="warehouse-modal-form"
        onSubmit={handleSubmit}
        noValidate
        className="space-y-4"
      >
        {submitError && <AlertBanner tone="error" message={submitError} />}

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="wh-name"
            label="Warehouse Name"
            required
            placeholder="e.g. East Logistics Hub - Kolkata"
            value={formData.name}
            onChange={handleChange('name')}
            error={errors.name}
          />
          <FormField
            id="wh-code"
            label="Warehouse Code (Unique)"
            required
            placeholder="WH-KOL-06"
            value={formData.code}
            onChange={handleChange('code')}
            error={errors.code}
            rightAction={
              <button
                type="button"
                onClick={handleGenerateCode}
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
            id="wh-type"
            label="Warehouse Type"
            value={formData.type}
            onChange={handleChange('type')}
            options={WAREHOUSE_TYPES.map((t) => ({ value: t, label: t }))}
          />
          <FormField
            id="wh-capacity"
            label="Capacity (Units)"
            type="number"
            min="1"
            required
            value={formData.capacity}
            onChange={handleChange('capacity')}
            error={errors.capacity}
          />
          <Select
            id="wh-status"
            label="Status"
            value={formData.status}
            onChange={handleChange('status')}
            options={WAREHOUSE_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="wh-manager"
            label="Manager Name"
            required
            placeholder="e.g. Karan Kulkarni"
            value={formData.managerName}
            onChange={handleChange('managerName')}
            error={errors.managerName}
          />
          <FormField
            id="wh-phone"
            label="Contact Number"
            required
            placeholder="+91 98201 44100"
            value={formData.contactNumber}
            onChange={handleChange('contactNumber')}
            error={errors.contactNumber}
          />
          <FormField
            id="wh-email"
            label="Email"
            type="email"
            required
            placeholder="hub@stockflow.in"
            value={formData.email}
            onChange={handleChange('email')}
            error={errors.email}
          />
        </div>

        <FormField
          id="wh-address"
          label="Street Address"
          placeholder="Plot / Industrial Estate address"
          value={formData.address}
          onChange={handleChange('address')}
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <FormField
            id="wh-city"
            label="City"
            required
            placeholder="Mumbai"
            value={formData.city}
            onChange={handleChange('city')}
            error={errors.city}
          />
          <FormField
            id="wh-state"
            label="State"
            placeholder="Maharashtra"
            value={formData.state}
            onChange={handleChange('state')}
          />
          <FormField
            id="wh-pin"
            label="PIN Code"
            placeholder="400093"
            value={formData.pinCode}
            onChange={handleChange('pinCode')}
            error={errors.pinCode}
          />
        </div>
      </form>
    </Modal>
  )
}
