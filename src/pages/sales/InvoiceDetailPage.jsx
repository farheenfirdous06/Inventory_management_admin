import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, Printer } from 'lucide-react'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
import {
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
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { COMPANY_SELLER_INFO } from '@/data/mockSales'
import { useAuth } from '@/hooks/useAuth'
import { getGstSettings } from '@/services/gstService'
import { downloadInvoiceDocument, getInvoiceById } from '@/services/salesService'
import { getInvoiceStatusTone } from '@/utils/salesValidation'

export function InvoiceDetailPage() {
  const { invoiceId } = useParams()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const invoice = getInvoiceById(invoiceId)

  if (!invoice) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Invoice not found</p>
          <Link to={`${basePath}/sales/invoices`}>
            <Button variant="outline">Back to Invoices</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const cust = invoice.customerSnapshot || {}
  const gstSettings = getGstSettings()
  const sellerGstin = gstSettings.companyGstin || COMPANY_SELLER_INFO.gstin
  const sellerRegType = gstSettings.registrationType || 'Regular'

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <Badge tone={getInvoiceStatusTone(invoice.status)} dot>
            {invoice.status}
          </Badge>
        }
        title={`Tax Invoice ${invoice.invoiceNumber}`}
        description={`Linked Sales Order: ${invoice.orderNumber} • Invoice Date: ${invoice.invoiceDate} • Due Date: ${invoice.dueDate}`}
        actions={
          <>
            <Link to={`${basePath}/sales/invoices`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Invoices
              </Button>
            </Link>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print / Save PDF
            </Button>
            <Button size="sm" onClick={() => downloadInvoiceDocument(invoice)}>
              <Download className="h-3.5 w-3.5" />
              Download Invoice
            </Button>
          </>
        }
      />

      <SalesSubNav basePath={basePath} />

      {/* Indian GST Tax Invoice Sheet */}
      <Card className="border-slate-300 shadow-sm">
        <CardContent className="p-6 sm:p-8 space-y-6">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Tax Invoice (GST)
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-950">
                {COMPANY_SELLER_INFO.legalName}
              </h2>
              <p className="mt-1 font-mono text-xs text-slate-700">
                GSTIN: <strong>{sellerGstin || 'Unregistered'}</strong> • {sellerRegType}
              </p>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                {COMPANY_SELLER_INFO.address}
              </p>
            </div>

            <div className="text-left sm:text-right text-xs space-y-1">
              <p className="font-mono text-base font-bold text-slate-950">
                {invoice.invoiceNumber}
              </p>
              <p className="text-slate-600">
                Order Ref:{' '}
                <Link
                  to={`${basePath}/sales/${invoice.salesOrderId}`}
                  className="font-mono font-semibold text-teal-700 hover:underline"
                >
                  {invoice.orderNumber}
                </Link>
              </p>
              <p className="text-slate-600">Invoice Date: {invoice.invoiceDate}</p>
              <p className="text-slate-600">Due Date: {invoice.dueDate}</p>
              <p className="text-slate-600">
                Supply Type:{' '}
                <strong>
                  {invoice.gstMode === 'CGST_SGST'
                    ? 'Intra-State (CGST + SGST)'
                    : 'Inter-State (IGST)'}
                </strong>
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Billed To
              </p>
              <p className="mt-1 text-sm font-bold text-slate-950">{cust.name}</p>
              <p className="font-mono text-slate-700">
                GSTIN: {cust.gstin || 'Unregistered / Consumer'}
              </p>
              <p className="mt-1 text-slate-600">{cust.billingAddress}</p>
              <p className="mt-1 text-slate-500">
                {cust.email} • {cust.phone}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Shipped To (Place of Supply: {cust.state || '—'})
              </p>
              <p className="mt-1 text-slate-600">{cust.shippingAddress || cust.billingAddress}</p>
            </div>
          </div>

          <Table>
            <TableHead>
              <TableHeaderCell>#</TableHeaderCell>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>SKU</TableHeaderCell>
              <TableHeaderCell className="text-right">Qty</TableHeaderCell>
              <TableHeaderCell className="text-right">Rate</TableHeaderCell>
              <TableHeaderCell className="text-right">Disc %</TableHeaderCell>
              <TableHeaderCell className="text-right">GST %</TableHeaderCell>
              <TableHeaderCell className="text-right">Taxable + Tax</TableHeaderCell>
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
                    {item.orderedQty} {item.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {formatCurrencyINR(item.sellingPrice)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {item.discountPercent || 0}%
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {item.taxPercent || 0}%
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {formatCurrencyINR(item.lineTotal)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          <div className="flex justify-end">
            <div className="w-full max-w-sm space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Subtotal</span>
                <span className="font-mono">{formatCurrencyINR(invoice.pricing?.subtotal || 0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Discounts</span>
                <span className="font-mono text-rose-600">
                  -
                  {formatCurrencyINR(
                    (invoice.pricing?.itemDiscountTotal || 0) +
                      (invoice.pricing?.overallDiscount || 0),
                  )}
                </span>
              </div>
              {invoice.gstMode === 'CGST_SGST' ? (
                <>
                  <div className="flex justify-between">
                    <span className="text-slate-500">CGST</span>
                    <span className="font-mono">{formatCurrencyINR(invoice.pricing?.cgstAmount || 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">SGST</span>
                    <span className="font-mono">{formatCurrencyINR(invoice.pricing?.sgstAmount || 0)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between">
                  <span className="text-slate-500">IGST</span>
                  <span className="font-mono">{formatCurrencyINR(invoice.pricing?.igstAmount || 0)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-slate-500">Shipping & Additional</span>
                <span className="font-mono">
                  {formatCurrencyINR(
                    (invoice.pricing?.shippingCharges || 0) +
                      (invoice.pricing?.additionalCharges || 0),
                  )}
                </span>
              </div>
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
                <span>Outstanding Amount</span>
                <span className="font-mono">{formatCurrencyINR(invoice.outstandingAmount || 0)}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
