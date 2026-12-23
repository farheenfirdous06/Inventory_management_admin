import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Download,
  Pencil,
  Printer,
} from 'lucide-react'
import { CancelInvoiceModal } from '@/components/invoices/CancelInvoiceModal'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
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
import { COMPANY_SELLER_INFO } from '@/data/mockSales'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import { getGstSettings } from '@/services/gstService'
import {
  cancelInvoice,
  finalizeInvoice,
  getInvoiceRecordById,
} from '@/services/invoiceService'
import { downloadInvoiceAsPdf } from '@/utils/invoicePdf'
import {
  getInvoicePaymentBadgeTone,
  getInvoiceStatusBadgeTone,
} from '@/utils/invoiceValidation'

export function UnifiedInvoiceDetailPage() {
  const { invoiceId } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { matches } = usePermission()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [refreshTick, setRefreshTick] = useState(0)
  const [toast, setToast] = useState(() =>
    location.state?.notice ? { tone: 'success', message: location.state.notice } : null,
  )
  const [cancelOpen, setCancelOpen] = useState(false)

  const invoice = getInvoiceRecordById(invoiceId)
  void refreshTick

  useEffect(() => {
    if (searchParams.get('print') === '1' && invoice) {
      const timer = setTimeout(() => {
        window.print()
        setSearchParams({}, { replace: true })
      }, 250)
      return () => clearTimeout(timer)
    }
    return undefined
  }, [searchParams, invoice, setSearchParams])

  if (!invoice) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Invoice not found</p>
          <Link to={`${basePath}/invoices`}>
            <Button variant="outline">Back to Invoices</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const isPurchase = invoice.invoiceType === 'purchase'
  const party = invoice.partySnapshot || {}
  const gstSettings = getGstSettings()
  const sellerGstin = gstSettings.companyGstin || COMPANY_SELLER_INFO.gstin
  const sellerState = gstSettings.state || COMPANY_SELLER_INFO.state

  const canEditDraft =
    invoice.invoiceStatus === 'Draft' &&
    matches(
      isPurchase
        ? [PERMISSIONS.FINANCE_CREATE, PERMISSIONS.ORDERS_CREATE, PERMISSIONS.ORDERS_EDIT]
        : [PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_EDIT],
      'any',
    )
  const canFinalize =
    invoice.invoiceStatus === 'Draft' &&
    matches(
      [PERMISSIONS.FINANCE_APPROVE, PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_APPROVE, PERMISSIONS.ORDERS_APPROVE],
      'any',
    )
  const canCancel =
    invoice.invoiceStatus !== 'Cancelled' &&
    matches(
      [PERMISSIONS.FINANCE_MANAGE, PERMISSIONS.SALES_DELETE, PERMISSIONS.ORDERS_DELETE],
      'any',
    )

  const handleFinalize = () => {
    try {
      const updated = finalizeInvoice(invoice.id)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Invoice ${updated.invoiceNumber} has been finalized.`,
      })
    } catch (error) {
      setToast({ tone: 'error', message: error.message || 'Unable to finalize invoice.' })
    }
  }

  const handleConfirmCancel = (target, reason) => {
    try {
      const cancelled = cancelInvoice(target.id, reason)
      setCancelOpen(false)
      setRefreshTick((t) => t + 1)
      setToast({
        tone: 'success',
        message: `Invoice ${cancelled.invoiceNumber} cancelled.`,
      })
    } catch (error) {
      setCancelOpen(false)
      setToast({ tone: 'error', message: error.message || 'Unable to cancel invoice.' })
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print space-y-4">
        <PageHeader
          badge={
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={getInvoiceStatusBadgeTone(invoice.invoiceStatus)} dot>
                {invoice.invoiceStatus}
              </Badge>
              <Badge tone={getInvoicePaymentBadgeTone(invoice.paymentStatus)} dot>
                Payment: {invoice.paymentStatus}
              </Badge>
            </div>
          }
          title={`${isPurchase ? 'Purchase' : 'Sales'} Invoice ${invoice.invoiceNumber}`}
          description={`Invoice Date: ${invoice.invoiceDate} • Due Date: ${invoice.dueDate}`}
          actions={
            <>
              <Link
                to={`${basePath}/invoices`}
                state={{ category: isPurchase ? 'purchase' : 'sales' }}
              >
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-3.5 w-3.5" />
                  All Invoices
                </Button>
              </Link>

              {canEditDraft && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    navigate(`${basePath}/invoices/${invoice.invoiceType}/${invoice.id}/edit`)
                  }
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Draft
                </Button>
              )}

              {canFinalize && (
                <Button size="sm" onClick={handleFinalize}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Finalize Invoice
                </Button>
              )}

              <Button variant="outline" size="sm" onClick={() => window.print()}>
                <Printer className="h-3.5 w-3.5" />
                Print Invoice
              </Button>

              <Button size="sm" onClick={() => downloadInvoiceAsPdf(invoice)}>
                <Download className="h-3.5 w-3.5" />
                Download PDF
              </Button>

              {canCancel && (
                <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)}>
                  <Ban className="h-3.5 w-3.5" />
                  Cancel Invoice
                </Button>
              )}
            </>
          }
        />

        {toast && (
          <AlertBanner
            tone={toast.tone}
            message={toast.message}
            onDismiss={() => setToast(null)}
          />
        )}

        {invoice.invoiceStatus === 'Cancelled' && invoice.cancellationReason && (
          <AlertBanner
            tone="error"
            title="Invoice Cancelled"
            message={`Reason: ${invoice.cancellationReason}`}
          />
        )}
      </div>

      {/* Clean Printable GST Tax Invoice Sheet */}
      <Card className="print-invoice-sheet border-slate-300 shadow-sm">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                {isPurchase ? 'Purchase Tax Invoice (GST)' : 'Sales Tax Invoice (GST)'}
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-950">
                {COMPANY_SELLER_INFO.legalName}
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-700">
                GSTIN: <strong>{sellerGstin || 'Unregistered'}</strong> • State: {sellerState}
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                {COMPANY_SELLER_INFO.address}
              </p>
            </div>

            <div className="text-left sm:text-right text-xs space-y-1">
              <p className="font-mono text-base font-bold text-slate-950">
                {invoice.invoiceNumber}
              </p>
              {isPurchase && invoice.supplierInvoiceNumber && (
                <p className="text-slate-600">
                  Supplier Bill #: <strong className="font-mono">{invoice.supplierInvoiceNumber}</strong>
                </p>
              )}
              {invoice.orderNumber && (
                <p className="text-slate-600">
                  Sales Order: <strong className="font-mono">{invoice.orderNumber}</strong>
                </p>
              )}
              {invoice.poNumber && (
                <p className="text-slate-600">
                  Purchase Order: <strong className="font-mono">{invoice.poNumber}</strong>
                </p>
              )}
              <p className="text-slate-600">Invoice Date: {invoice.invoiceDate}</p>
              <p className="text-slate-600">Due Date: {invoice.dueDate}</p>
              <p className="text-slate-600">
                Supply Type:{' '}
                <strong>
                  {invoice.gstMode === 'CGST_SGST'
                    ? 'Intra-state (CGST + SGST)'
                    : 'Inter-state (IGST)'}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {isPurchase ? 'Supplier Details' : 'Customer Details'}
              </p>
              <p className="mt-1 text-sm font-bold text-slate-950">{party.name || '—'}</p>
              <p className="font-mono text-slate-700">
                GSTIN: {party.gstin || 'Unregistered'}
              </p>
              <p className="mt-1 text-slate-600">
                {party.billingAddress || '—'}
              </p>
              <p className="mt-1 text-slate-500">
                {[party.email, party.phone].filter(Boolean).join(' • ')}
              </p>
            </div>

            <div className="space-y-1 sm:text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Invoice & Payment Status
              </p>
              <p className="text-slate-700">
                Invoice Status: <strong>{invoice.invoiceStatus}</strong>
              </p>
              <p className="text-slate-700">
                Payment Status: <strong>{invoice.paymentStatus}</strong>
              </p>
              <p className="text-slate-600">
                Place of Supply: <strong>{party.state || sellerState}</strong>
              </p>
            </div>
          </div>

          <Table>
            <TableHead>
              <TableHeaderCell>#</TableHeaderCell>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>SKU</TableHeaderCell>
              <TableHeaderCell className="text-right">Qty</TableHeaderCell>
              <TableHeaderCell className="text-right">Unit Price</TableHeaderCell>
              {!isPurchase && <TableHeaderCell className="text-right">Disc %</TableHeaderCell>}
              <TableHeaderCell className="text-right">GST %</TableHeaderCell>
              <TableHeaderCell className="text-right">Taxable</TableHeaderCell>
              <TableHeaderCell className="text-right">Total</TableHeaderCell>
            </TableHead>
            <TableBody>
              {(invoice.items || []).map((item, idx) => (
                <TableRow key={item.lineId || idx}>
                  <TableCell className="font-mono text-xs">{idx + 1}</TableCell>
                  <TableCell className="text-xs font-semibold text-slate-900">
                    {item.productName}
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-600">{item.sku}</TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {item.quantity} {item.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {formatCurrencyINR(item.unitPrice)}
                  </TableCell>
                  {!isPurchase && (
                    <TableCell className="text-right font-mono text-xs">
                      {item.discountPercent || 0}%
                    </TableCell>
                  )}
                  <TableCell className="text-right font-mono text-xs">
                    {item.taxPercent || 0}%
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {formatCurrencyINR(item.taxableAmount)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrencyINR(item.totalAmount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex justify-end">
            <div className="w-full max-w-sm space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-mono">{formatCurrencyINR(invoice.pricing.subtotal)}</span>
              </div>
              {(invoice.pricing.totalDiscount || 0) > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-500">Total Discount</span>
                  <span className="font-mono text-rose-600">
                    -{formatCurrencyINR(invoice.pricing.totalDiscount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Taxable Amount</span>
                <span className="font-mono">
                  {formatCurrencyINR(invoice.pricing.taxableAmount)}
                </span>
              </div>
              {invoice.gstMode === 'CGST_SGST' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CGST</span>
                    <span className="font-mono">
                      {formatCurrencyINR(invoice.pricing.cgstAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SGST</span>
                    <span className="font-mono">
                      {formatCurrencyINR(invoice.pricing.sgstAmount)}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span className="text-slate-500">IGST</span>
                  <span className="font-mono">
                    {formatCurrencyINR(invoice.pricing.igstAmount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-300 pt-2 text-sm font-bold text-slate-950">
                <span>Grand Total</span>
                <span className="font-mono text-teal-700">
                  {formatCurrencyINR(invoice.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Amount Paid</span>
                <span className="font-mono">{formatCurrencyINR(invoice.amountPaid || 0)}</span>
              </div>
              <div className="flex justify-between text-amber-700 font-bold">
                <span>Remaining Balance</span>
                <span className="font-mono">{formatCurrencyINR(invoice.outstandingAmount || 0)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <CancelInvoiceModal
        open={cancelOpen}
        invoice={invoice}
        onClose={() => setCancelOpen(false)}
        onConfirm={handleConfirmCancel}
      />
    </div>
  )
}
