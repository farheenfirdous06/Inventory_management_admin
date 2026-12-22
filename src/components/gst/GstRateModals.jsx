import { useState } from 'react'
import { AlertBanner, Badge, Button, FormField, Modal, Select } from '@/components/ui'
import { GST_SLAB_PRESETS, GST_STATUSES, GST_TYPES } from '@/data/mockGst'
import { getGstStatusTone, splitGstRates } from '@/utils/gstUtils'

function buildInitialRateForm(rate) {
  if (rate) {
    return {
      name: rate.name || '',
      type: rate.type || 'Custom GST Rate',
      percentage: String(rate.percentage ?? ''),
      description: rate.description || '',
      status: rate.status || 'Active',
    }
  }
  return {
    name: '',
    type: 'Custom GST Rate',
    percentage: '',
    description: '',
    status: 'Active',
  }
}

export function GstRateFormModal({ open, rate, onClose, onSave }) {
  const isEdit = Boolean(rate)
  const [formData, setFormData] = useState(() => buildInitialRateForm(rate))
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')

  const handleTypeChange = (event) => {
    const nextType = event.target.value
    const preset = GST_SLAB_PRESETS[nextType]
    setFormData((prev) => ({
      ...prev,
      type: nextType,
      name: preset ? preset.name : prev.name,
      percentage: preset ? String(preset.percentage) : prev.percentage,
    }))
    setErrors((prev) => ({ ...prev, type: '', name: '', percentage: '' }))
    setSubmitError('')
  }

  const handleFieldChange = (field) => (event) => {
    const value = event.target.value
    setFormData((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setSubmitError('')
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    try {
      onSave(formData, rate?.id || null)
    } catch (error) {
      if (error.validationErrors) {
        setErrors(error.validationErrors)
      }
      setSubmitError(error.message || 'Unable to save GST rate.')
    }
  }

  const previewRate = Math.min(100, Math.max(0, Number(formData.percentage) || 0))
  const intraSplit = splitGstRates(previewRate, 'CGST_SGST')
  const interSplit = splitGstRates(previewRate, 'IGST')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? `Edit ${rate.name}` : 'Add GST Rate'}
      description={
        isEdit
          ? 'Update GST slab name, rate percentage, or availability.'
          : 'Configure a standard or custom GST rate for products and transactions.'
      }
      size="md"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button size="sm" type="submit" form="gst-rate-form">
            {isEdit ? 'Save Changes' : 'Create GST Rate'}
          </Button>
        </>
      }
    >
      <form id="gst-rate-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        {submitError && (
          <AlertBanner
            tone="error"
            message={submitError}
            onDismiss={() => setSubmitError('')}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            id="gst-type"
            label="GST Type"
            required
            value={formData.type}
            onChange={handleTypeChange}
            error={errors.type}
            options={GST_TYPES.map((t) => ({ value: t, label: t }))}
          />

          <Select
            id="gst-status"
            label="Status"
            required
            value={formData.status}
            onChange={handleFieldChange('status')}
            error={errors.status}
            options={GST_STATUSES.map((s) => ({ value: s, label: s }))}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            id="gst-name"
            label="GST Name"
            placeholder="e.g. GST 18% or GST 3%"
            required
            value={formData.name}
            onChange={handleFieldChange('name')}
            error={errors.name}
          />

          <FormField
            id="gst-percentage"
            label="GST Percentage (%)"
            type="number"
            min="0"
            max="100"
            step="0.01"
            placeholder="e.g. 18"
            required
            value={formData.percentage}
            onChange={handleFieldChange('percentage')}
            error={errors.percentage}
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="gst-description" className="block text-[13px] font-medium text-slate-700">
            Description
          </label>
          <textarea
            id="gst-description"
            rows={2}
            value={formData.description}
            onChange={handleFieldChange('description')}
            placeholder="Applicable product groups or HSN notes..."
            className="w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 p-2.5 text-sm text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-300 hover:bg-white focus:border-slate-900 focus:bg-white focus:outline-none focus:ring-4 focus:ring-slate-900/8"
          />
        </div>

        <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Intra-state (Same State)
            </span>
            <p className="mt-1 font-mono font-semibold text-slate-900">
              CGST {intraSplit.cgstRate}% + SGST {intraSplit.sgstRate}%
            </p>
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Inter-state (Different State)
            </span>
            <p className="mt-1 font-mono font-semibold text-slate-900">
              IGST {interSplit.igstRate}%
            </p>
          </div>
        </div>
      </form>
    </Modal>
  )
}

export function GstRateViewModal({ open, rate, onClose }) {
  if (!rate) return null
  const intra = splitGstRates(rate.percentage, 'CGST_SGST')
  const inter = splitGstRates(rate.percentage, 'IGST')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={rate.name}
      description="GST rate configuration and tax split breakdown"
      size="sm"
      footer={
        <Button variant="outline" size="sm" onClick={onClose}>
          Close
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              GST Type
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900">{rate.type}</p>
          </div>
          <Badge tone={getGstStatusTone(rate.status)} dot>
            {rate.status}
          </Badge>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-slate-200 p-2.5">
            <p className="text-[11px] text-slate-500">Total GST</p>
            <p className="mt-1 font-mono text-base font-bold text-slate-950">
              {rate.percentage}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-2.5">
            <p className="text-[11px] text-slate-500">CGST / SGST</p>
            <p className="mt-1 font-mono text-sm font-semibold text-teal-700">
              {intra.cgstRate}% + {intra.sgstRate}%
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 p-2.5">
            <p className="text-[11px] text-slate-500">IGST</p>
            <p className="mt-1 font-mono text-base font-semibold text-indigo-700">
              {inter.igstRate}%
            </p>
          </div>
        </div>

        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Description
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-700">
            {rate.description || 'No description provided.'}
          </p>
        </div>
      </div>
    </Modal>
  )
}

export function GstStatusConfirmModal({ open, rate, onClose, onConfirm }) {
  if (!rate) return null
  const isActivating = rate.status !== 'Active'

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isActivating ? `Activate ${rate.name}?` : `Deactivate ${rate.name}?`}
      description="Confirm GST rate availability change"
      size="sm"
      footer={
        <>
          <Button variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant={isActivating ? 'primary' : 'danger'}
            size="sm"
            onClick={() => onConfirm(rate)}
          >
            {isActivating ? 'Activate Rate' : 'Deactivate Rate'}
          </Button>
        </>
      }
    >
      <p className="text-xs leading-relaxed text-slate-600">
        {isActivating
          ? `Activating ${rate.name} (${rate.percentage}%) will make it selectable across products, purchases, and sales orders.`
          : `Deactivating ${rate.name} (${rate.percentage}%) removes it from new product and order selections while keeping existing historical records intact.`}
      </p>
    </Modal>
  )
}
