import { useMemo, useState } from 'react'
import {
  Building2,
  Calculator,
  Eye,
  Pencil,
  Percent,
  Plus,
  Power,
  Save,
  Search,
} from 'lucide-react'
import { PermissionButton } from '@/components/PermissionButton'
import {
  GstRateFormModal,
  GstRateViewModal,
  GstStatusConfirmModal,
} from '@/components/gst/GstRateModals'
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
  PageHeader,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import {
  GST_CALCULATION_METHODS,
  GST_REGISTRATION_TYPES,
  GST_STATUSES,
  INDIAN_STATES,
} from '@/data/mockGst'
import { usePermission } from '@/hooks/usePermission'
import {
  createGstRate,
  getGstSettings,
  listGstRates,
  saveGstSettings,
  toggleGstRateStatus,
  updateGstRate,
} from '@/services/gstService'
import {
  calculateGstBreakdown,
  getGstStatusTone,
  splitGstRates,
} from '@/utils/gstUtils'

export function GstManagementPage() {
  const { matches } = usePermission()
  const canEditGst = matches(
    [PERMISSIONS.SETTINGS_EDIT, PERMISSIONS.SETTINGS_MANAGE, PERMISSIONS.FINANCE_MANAGE],
    'any',
  )

  const [refreshTick, setRefreshTick] = useState(0)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')

  const [toast, setToast] = useState(null)
  const [formModalState, setFormModalState] = useState({ open: false, rate: null })
  const [viewRate, setViewRate] = useState(null)
  const [statusModalRate, setStatusModalRate] = useState(null)

  const [settingsForm, setSettingsForm] = useState(() => getGstSettings())
  const [settingsErrors, setSettingsErrors] = useState({})

  const [previewRate, setPreviewRate] = useState('18')
  const [previewAmount, setPreviewAmount] = useState('10000')
  const [previewPartyState, setPreviewPartyState] = useState(
    () => getGstSettings().state || 'Maharashtra',
  )

  const rates = useMemo(() => {
    void refreshTick
    return listGstRates({ search, status: statusFilter, type: typeFilter })
  }, [refreshTick, search, statusFilter, typeFilter])

  const activeRates = useMemo(() => {
    void refreshTick
    return listGstRates({ status: 'Active' })
  }, [refreshTick])

  const effectivePreviewRate = useMemo(() => {
    if (activeRates.some((r) => String(r.percentage) === String(previewRate))) {
      return previewRate
    }
    return String(activeRates[0]?.percentage ?? 0)
  }, [activeRates, previewRate])

  const calculationPreview = useMemo(
    () =>
      calculateGstBreakdown({
        amount: previewAmount,
        gstRate: effectivePreviewRate,
        companyState: settingsForm.state,
        partyState: previewPartyState,
        calculationMethod: settingsForm.calculationMethod,
        registrationType: settingsForm.registrationType,
      }),
    [
      previewAmount,
      effectivePreviewRate,
      settingsForm.state,
      previewPartyState,
      settingsForm.calculationMethod,
      settingsForm.registrationType,
    ],
  )

  const handleSaveRate = (payload, editingId) => {
    if (editingId) {
      const updated = updateGstRate(editingId, payload)
      setToast({ tone: 'success', message: `Updated ${updated.name} (${updated.percentage}%).` })
    } else {
      const created = createGstRate(payload)
      setToast({ tone: 'success', message: `Added ${created.name} (${created.percentage}%).` })
    }
    setFormModalState({ open: false, rate: null })
    setRefreshTick((t) => t + 1)
  }

  const handleConfirmStatusToggle = (rate) => {
    try {
      const updated = toggleGstRateStatus(rate.id)
      setToast({
        tone: 'success',
        message: `${updated.name} is now ${updated.status}.`,
      })
      setStatusModalRate(null)
      setRefreshTick((t) => t + 1)
    } catch (error) {
      setStatusModalRate(null)
      setToast({ tone: 'error', message: error.message || 'Could not update GST rate status.' })
    }
  }

  const handleSettingsChange = (field) => (event) => {
    const raw = event.target.value
    const value = field === 'companyGstin' ? raw.toUpperCase() : raw
    setSettingsForm((prev) => ({ ...prev, [field]: value }))
    setSettingsErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handleSaveSettings = (event) => {
    event.preventDefault()
    try {
      const saved = saveGstSettings(settingsForm)
      setSettingsForm(saved)
      setSettingsErrors({})
      setToast({
        tone: 'success',
        message: 'GST settings saved and applied to tax calculations.',
      })
    } catch (error) {
      if (error.validationErrors) {
        setSettingsErrors(error.validationErrors)
      }
      setToast({ tone: 'error', message: error.message || 'Please fix invalid GST settings.' })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone="brand" dot>
            Tax & GST Setup
          </Badge>
        }
        title="GST Management"
        description="Configure GST slabs, company GSTIN settings, and intra/inter-state CGST, SGST, and IGST rules."
        actions={
          <PermissionButton
            anyOf={[
              PERMISSIONS.SETTINGS_EDIT,
              PERMISSIONS.SETTINGS_MANAGE,
              PERMISSIONS.FINANCE_MANAGE,
            ]}
            size="sm"
            onClick={() => setFormModalState({ open: true, rate: null })}
          >
            <Plus className="h-3.5 w-3.5" />
            Add GST Rate
          </PermissionButton>
        }
      />

      {toast && (
        <AlertBanner
          tone={toast.tone}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      {/* Section 1: GST Rates Table */}
      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Percent className="h-4 w-4 text-teal-600" />
              <div>
                <CardTitle>GST Tax Rates</CardTitle>
                <CardDescription>
                  Manage standard (0%, 5%, 12%, 18%, 28%) and custom GST rates used across the ERP
                </CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-52">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search GST rate..."
                  className="h-8.5 w-full rounded-[10px] border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label="Filter by GST type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="h-8.5 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
              >
                <option value="All">All Types</option>
                <option value="Standard">Standard Slabs</option>
                <option value="Custom">Custom Rates</option>
              </select>

              <select
                aria-label="Filter by status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-8.5 rounded-[10px] border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700"
              >
                <option value="All">All Statuses</option>
                {GST_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          <Table>
            <TableHead>
              <TableHeaderCell>GST Name</TableHeaderCell>
              <TableHeaderCell>GST Type</TableHeaderCell>
              <TableHeaderCell className="text-right">GST %</TableHeaderCell>
              <TableHeaderCell>Intra-state (CGST + SGST)</TableHeaderCell>
              <TableHeaderCell>Inter-state (IGST)</TableHeaderCell>
              <TableHeaderCell>Description</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell className="text-right">Actions</TableHeaderCell>
            </TableHead>
            <TableBody>
              {rates.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="py-10 text-center text-xs text-slate-500">
                    No GST rates match the current search or filters.
                  </TableCell>
                </TableRow>
              ) : (
                rates.map((rate) => {
                  const intra = splitGstRates(rate.percentage, 'CGST_SGST')
                  const inter = splitGstRates(rate.percentage, 'IGST')
                  return (
                    <TableRow key={rate.id}>
                      <TableCell className="font-semibold text-slate-900 whitespace-nowrap">
                        {rate.name}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={rate.type === 'Custom GST Rate' ? 'info' : 'neutral'}>
                          {rate.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-mono font-semibold tabular-nums text-slate-950 whitespace-nowrap">
                        {rate.percentage}%
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-700 whitespace-nowrap">
                        {intra.cgstRate}% + {intra.sgstRate}%
                      </TableCell>
                      <TableCell className="font-mono text-xs text-slate-700 whitespace-nowrap">
                        {inter.igstRate}%
                      </TableCell>
                      <TableCell className="max-w-xs truncate text-xs text-slate-600">
                        {rate.description || '—'}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        <Badge tone={getGstStatusTone(rate.status)} dot>
                          {rate.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewRate(rate)}
                            title="View GST Rate"
                            aria-label={`View ${rate.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {canEditGst && (
                            <>
                              <button
                                type="button"
                                onClick={() => setFormModalState({ open: true, rate })}
                                title="Edit GST Rate"
                                aria-label={`Edit ${rate.name}`}
                                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900 cursor-pointer"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>

                              <button
                                type="button"
                                onClick={() => setStatusModalRate(rate)}
                                title={
                                  rate.status === 'Active'
                                    ? 'Deactivate GST Rate'
                                    : 'Activate GST Rate'
                                }
                                aria-label={
                                  rate.status === 'Active'
                                    ? `Deactivate ${rate.name}`
                                    : `Activate ${rate.name}`
                                }
                                className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer ${
                                  rate.status === 'Active'
                                    ? 'border-amber-200 text-amber-700 hover:bg-amber-50'
                                    : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                                }`}
                              >
                                <Power className="h-3.5 w-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Section 2 & Section 3: Company GST Settings + Tax Calculation Preview */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* GST Settings */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-teal-600" />
              <div>
                <CardTitle>GST Settings</CardTitle>
                <CardDescription>
                  Organization GSTIN, origin state, registration category, and calculation basis
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5">
            <form onSubmit={handleSaveSettings} noValidate className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  id="gst-setting-reg"
                  label="GST Registration Type"
                  required
                  disabled={!canEditGst}
                  value={settingsForm.registrationType}
                  onChange={handleSettingsChange('registrationType')}
                  error={settingsErrors.registrationType}
                  options={GST_REGISTRATION_TYPES.map((t) => ({ value: t, label: t }))}
                />

                <Select
                  id="gst-setting-method"
                  label="GST Calculation Method"
                  required
                  disabled={!canEditGst}
                  value={settingsForm.calculationMethod}
                  onChange={handleSettingsChange('calculationMethod')}
                  error={settingsErrors.calculationMethod}
                  options={GST_CALCULATION_METHODS.map((m) => ({
                    value: m,
                    label:
                      m === 'Exclusive'
                        ? 'Exclusive (Tax added to base price)'
                        : 'Inclusive (Tax included in price)',
                  }))}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="gst-setting-gstin"
                  label="Company GSTIN"
                  placeholder="27AAACS9999K1Z5"
                  maxLength={15}
                  required={settingsForm.registrationType !== 'Unregistered'}
                  disabled={!canEditGst}
                  value={settingsForm.companyGstin}
                  onChange={handleSettingsChange('companyGstin')}
                  error={settingsErrors.companyGstin}
                  hint={
                    settingsForm.registrationType === 'Unregistered'
                      ? 'Optional for unregistered businesses'
                      : '15-character Goods & Services Tax ID'
                  }
                />

                <Select
                  id="gst-setting-state"
                  label="Company State"
                  required
                  disabled={!canEditGst}
                  value={settingsForm.state}
                  onChange={handleSettingsChange('state')}
                  error={settingsErrors.state}
                  options={INDIAN_STATES.map((s) => ({ value: s, label: s }))}
                />
              </div>

              {canEditGst && (
                <div className="flex items-center justify-end pt-2 border-t border-slate-100">
                  <Button type="submit" size="sm">
                    <Save className="h-3.5 w-3.5" />
                    Save GST Settings
                  </Button>
                </div>
              )}
            </form>
          </CardContent>
        </Card>

        {/* GST Calculation Configuration & Live Calculator */}
        <Card>
          <CardHeader className="border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Calculator className="h-4 w-4 text-teal-600" />
              <div>
                <CardTitle>GST Calculation Preview</CardTitle>
                <CardDescription>
                  Verify intra-state (CGST + SGST) and inter-state (IGST) tax calculations
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <Select
                id="gst-calc-rate"
                label="GST Rate"
                value={effectivePreviewRate}
                onChange={(e) => setPreviewRate(e.target.value)}
                options={activeRates.map((r) => ({
                  value: String(r.percentage),
                  label: `${r.name} (${r.percentage}%)`,
                }))}
              />

              <FormField
                id="gst-calc-amount"
                label={
                  settingsForm.calculationMethod === 'Inclusive'
                    ? 'Gross Amount (₹)'
                    : 'Taxable Amount (₹)'
                }
                type="number"
                min="0"
                step="0.01"
                value={previewAmount}
                onChange={(e) => setPreviewAmount(e.target.value)}
              />

              <Select
                id="gst-calc-state"
                label="Party State"
                value={previewPartyState}
                onChange={(e) => setPreviewPartyState(e.target.value)}
                options={INDIAN_STATES.map((s) => ({ value: s, label: s }))}
              />
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <span className="font-medium text-slate-600">
                  Origin: <strong className="text-slate-900">{settingsForm.state}</strong> → Party:{' '}
                  <strong className="text-slate-900">{previewPartyState}</strong>
                </span>
                <Badge
                  tone={calculationPreview.supplyMode === 'CGST_SGST' ? 'success' : 'brand'}
                  dot
                >
                  {calculationPreview.supplyMode === 'CGST_SGST'
                    ? 'Intra-state (CGST + SGST)'
                    : 'Inter-state (IGST)'}
                </Badge>
              </div>

              <div className="space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Taxable Value</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCurrencyINR(calculationPreview.taxableAmount)}
                  </span>
                </div>

                {calculationPreview.supplyMode === 'CGST_SGST' ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        CGST ({calculationPreview.cgstRate}%)
                      </span>
                      <span className="font-mono text-slate-900">
                        {formatCurrencyINR(calculationPreview.cgstAmount)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        SGST ({calculationPreview.sgstRate}%)
                      </span>
                      <span className="font-mono text-slate-900">
                        {formatCurrencyINR(calculationPreview.sgstAmount)}
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="flex justify-between">
                    <span className="text-slate-500">
                      IGST ({calculationPreview.igstRate}%)
                    </span>
                    <span className="font-mono text-slate-900">
                      {formatCurrencyINR(calculationPreview.igstAmount)}
                    </span>
                  </div>
                )}

                <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-950">
                  <span>Total with Tax</span>
                  <span className="font-mono text-teal-700">
                    {formatCurrencyINR(calculationPreview.totalAmount)}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <GstRateFormModal
        key={formModalState.rate?.id || (formModalState.open ? 'new-gst' : 'closed-gst')}
        open={formModalState.open}
        rate={formModalState.rate}
        onClose={() => setFormModalState({ open: false, rate: null })}
        onSave={handleSaveRate}
      />

      <GstRateViewModal
        open={Boolean(viewRate)}
        rate={viewRate}
        onClose={() => setViewRate(null)}
      />

      <GstStatusConfirmModal
        open={Boolean(statusModalRate)}
        rate={statusModalRate}
        onClose={() => setStatusModalRate(null)}
        onConfirm={handleConfirmStatusToggle}
      />
    </div>
  )
}
