import { useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Ban,
  Box,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileText,
  PackageCheck,
  Printer,
  RotateCcw,
  Send,
  Truck,
  Users,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  CancelSalesOrderModal,
  RecordSalesPaymentModal,
  SalesReturnModal,
} from '@/components/sales/SalesModals'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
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
  downloadInvoiceDocument,
  generateInvoiceForOrder,
  getInvoiceById,
  getSalesOrderById,
  processSalesReturn,
  recordSalesPayment,
  transitionSalesOrderStatus,
} from '@/services/salesService'
import { getPaymentStatusTone } from '@/utils/purchaseValidation'
import { getSoStatusTone } from '@/utils/salesValidation'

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

export function SalesDetailPage() {
  const { orderId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [order, setOrder] = useState(() => getSalesOrderById(orderId))
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [returnOpen, setReturnOpen] = useState(false)
  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorBanner, setErrorBanner] = useState('')

  const refresh = () => setOrder(getSalesOrderById(orderId))

  if (!order) {
    return (
      <Card>
        <CardContent className="p-10 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Sales Order not found</h1>
          <Link to={`${basePath}/sales`}>
            <Button variant="outline">Back to Sales Orders</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const handleTransition = (targetStatus) => {
    try {
      const updated = transitionSalesOrderStatus(order.id, targetStatus, {
        actorName: user?.fullName,
      })
      refresh()
      setNotice(`${updated.orderNumber} updated to ${updated.status}.`)
    } catch (err) {
      setErrorBanner(err.message)
    }
  }

  const handleGenerateInvoice = () => {
    try {
      const inv = generateInvoiceForOrder(order.id, user?.fullName)
      refresh()
      setNotice(`Generated GST Invoice ${inv.invoiceNumber}.`)
    } catch (err) {
      setErrorBanner(err.message)
    }
  }

  const handleDownloadInvoice = () => {
    try {
      const inv = order.invoiceId
        ? getInvoiceById(order.invoiceId)
        : generateInvoiceForOrder(order.id, user?.fullName)
      refresh()
      downloadInvoiceDocument(inv)
      setNotice(`Downloaded GST Invoice ${inv.invoiceNumber}.`)
    } catch (err) {
      setErrorBanner(err.message)
    }
  }

  const canEdit = ['Draft', 'Pending Confirmation'].includes(order.status)
  const canSubmitDraft = order.status === 'Draft'
  const canConfirm = order.status === 'Pending Confirmation'
  const canStartProcessing = order.status === 'Confirmed'
  const canPack = order.status === 'Processing'
  const canShip = order.status === 'Packed'
  const canDeliver = order.status === 'Shipped'
  const canReturn = ['Delivered', 'Returned'].includes(order.status) && order.items.some((i) => i.orderedQty > (i.returnedQty || 0))
  const canCancel = ['Draft', 'Pending Confirmation', 'Confirmed', 'Processing', 'Packed'].includes(order.status)
  const canPay = order.status !== 'Cancelled' && (order.remainingBalance || 0) > 0

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={getSoStatusTone(order.status)} dot>
              {order.status}
            </Badge>
            <Badge tone={getPaymentStatusTone(order.paymentStatus)} dot>
              {order.paymentStatus}
            </Badge>
            <Badge tone="info">{order.salesChannel}</Badge>
          </div>
        }
        title={order.orderNumber}
        description={`${order.customerName} • Order Date ${order.orderDate} • Warehouse: ${order.warehouse}`}
        actions={
          <>
            <Link to={`${basePath}/sales`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Sales
              </Button>
            </Link>

            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print Order
            </Button>

            {order.status !== 'Cancelled' && (
              order.invoiceId ? (
                <Link to={`${basePath}/sales/invoices/${order.invoiceId}`}>
                  <Button variant="outline" size="sm">
                    <FileText className="h-3.5 w-3.5" />
                    View Invoice
                  </Button>
                </Link>
              ) : (
                <PermissionGate anyOf={[PERMISSIONS.SALES_CREATE, PERMISSIONS.FINANCE_CREATE, PERMISSIONS.MOVEMENTS_DISPATCH]}>
                  <Button variant="outline" size="sm" onClick={handleGenerateInvoice}>
                    <FileText className="h-3.5 w-3.5" />
                    Generate Invoice
                  </Button>
                </PermissionGate>
              )
            )}

            {order.status !== 'Cancelled' && (
              <Button variant="outline" size="sm" onClick={handleDownloadInvoice}>
                <Download className="h-3.5 w-3.5" />
                Download Invoice
              </Button>
            )}

            {canEdit && (
              <PermissionGate requires={PERMISSIONS.SALES_EDIT}>
                <Link to={`${basePath}/sales/${order.id}/edit`}>
                  <Button variant="outline" size="sm">
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                </Link>
              </PermissionGate>
            )}
            {canSubmitDraft && (
              <PermissionGate anyOf={[PERMISSIONS.SALES_CREATE, PERMISSIONS.SALES_EDIT]}>
                <Button size="sm" onClick={() => handleTransition('Pending Confirmation')}>
                  <Send className="h-3.5 w-3.5" />
                  Submit Order
                </Button>
              </PermissionGate>
            )}
            {canConfirm && (
              <PermissionGate requires={PERMISSIONS.SALES_APPROVE}>
                <Button size="sm" onClick={() => handleTransition('Confirmed')}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Confirm Order
                </Button>
              </PermissionGate>
            )}
            <PermissionGate requires={PERMISSIONS.MOVEMENTS_DISPATCH}>
              {canStartProcessing && (
                <Button size="sm" onClick={() => handleTransition('Processing')}>
                  <Box className="h-3.5 w-3.5" />
                  Start Processing
                </Button>
              )}
              {canPack && (
                <Button size="sm" onClick={() => handleTransition('Packed')}>
                  <PackageCheck className="h-3.5 w-3.5" />
                  Mark Packed
                </Button>
              )}
              {canShip && (
                <Button size="sm" onClick={() => handleTransition('Shipped')}>
                  <Truck className="h-3.5 w-3.5" />
                  Mark Shipped
                </Button>
              )}
              {canDeliver && (
                <Button size="sm" onClick={() => handleTransition('Delivered')}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Mark Delivered
                </Button>
              )}
              {canReturn && (
                <Button variant="secondary" size="sm" onClick={() => setReturnOpen(true)}>
                  <RotateCcw className="h-3.5 w-3.5" />
                  Process Return
                </Button>
              )}
            </PermissionGate>
            {canPay && (
              <PermissionGate anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_EDIT, PERMISSIONS.MOVEMENTS_DISPATCH]}>
                <Button variant="outline" size="sm" onClick={() => setPaymentOpen(true)}>
                  <CreditCard className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              </PermissionGate>
            )}
            {canCancel && (
              <PermissionGate anyOf={[PERMISSIONS.SALES_DELETE, PERMISSIONS.SALES_APPROVE]}>
                <Button variant="danger" size="sm" onClick={() => setCancelOpen(true)}>
                  <Ban className="h-3.5 w-3.5" />
                  Cancel Order
                </Button>
              </PermissionGate>
            )}
          </>
        }
      />

      {notice && (
        <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />
      )}
      {errorBanner && (
        <AlertBanner tone="error" message={errorBanner} onDismiss={() => setErrorBanner('')} />
      )}
      {order.status === 'Cancelled' && order.cancellationReason && (
        <AlertBanner
          tone="warning"
          title="Order Cancelled"
          message={`Reason: ${order.cancellationReason}`}
        />
      )}

      {/* Top Summary Cards */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">Customer Information</CardTitle>
              </div>
              <Link
                to={`${basePath}/sales/customers/${order.customerId}`}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Profile
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-1.5 text-xs text-slate-600">
            <p className="text-sm font-semibold text-slate-950">{order.customerName}</p>
            <p className="font-mono text-slate-500">
              {order.customerCode} • {order.customerSnapshot?.gstin || 'No GSTIN'}
            </p>
            <p>{order.customerSnapshot?.email}</p>
            <p className="font-mono">{order.customerSnapshot?.phone}</p>
            <p className="pt-1">
              <strong>Billing:</strong> {order.customerSnapshot?.billingAddress || '—'}
            </p>
            <p>
              <strong>Shipping:</strong> {order.customerSnapshot?.shippingAddress || '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Pricing & GST Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-mono">{formatCurrencyINR(order.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Discounts</span>
              <span className="font-mono text-rose-600">-{formatCurrencyINR(order.discountTotal)}</span>
            </div>
            {order.gstMode === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">CGST</span>
                  <span className="font-mono">{formatCurrencyINR(order.pricing?.cgstAmount || 0)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SGST</span>
                  <span className="font-mono">{formatCurrencyINR(order.pricing?.sgstAmount || 0)}</span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-slate-500">IGST</span>
                <span className="font-mono">{formatCurrencyINR(order.pricing?.igstAmount || 0)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Shipping & Additional</span>
              <span className="font-mono">
                {formatCurrencyINR(
                  (order.pricing?.shippingCharges || 0) + (order.pricing?.additionalCharges || 0),
                )}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
              <span className="font-bold text-slate-950">Grand Total</span>
              <span className="font-mono font-bold text-teal-700">
                {formatCurrencyINR(order.grandTotal)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Delivery & Payment</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Expected Delivery</span>
              <span className="font-medium text-slate-900">{order.expectedDeliveryDate}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Salesperson</span>
              <span className="font-medium text-slate-800">{order.salesperson}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Stock State</span>
              <Badge tone="neutral">{order.stockState || 'none'}</Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount Paid</span>
              <span className="font-mono font-semibold text-emerald-700">
                {formatCurrencyINR(order.amountPaid || 0)}
              </span>
            </div>
            {order.refundedAmount > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-500">Refunded</span>
                <span className="font-mono text-rose-600">
                  -{formatCurrencyINR(order.refundedAmount)}
                </span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold text-slate-700">Remaining Balance</span>
              <span className="font-mono text-sm font-bold text-amber-700">
                {formatCurrencyINR(order.remainingBalance || 0)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Line Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Ordered Products</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>SKU</TableHeaderCell>
              <TableHeaderCell className="text-right">Rate</TableHeaderCell>
              <TableHeaderCell className="text-right">Qty</TableHeaderCell>
              <TableHeaderCell className="text-right">Returned</TableHeaderCell>
              <TableHeaderCell className="text-right">Disc %</TableHeaderCell>
              <TableHeaderCell className="text-right">GST %</TableHeaderCell>
              <TableHeaderCell className="text-right">Line Total</TableHeaderCell>
            </TableHead>
            <TableBody>
              {order.items.map((item) => (
                <TableRow key={item.lineId}>
                  <TableCell>
                    <Link
                      to={`${basePath}/inventory/${item.productId}`}
                      className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                    >
                      {item.productName}
                    </Link>
                  </TableCell>
                  <TableCell className="font-mono text-xs text-slate-600">{item.sku}</TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {formatCurrencyINR(item.sellingPrice)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold">
                    {item.orderedQty} {item.unit}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs text-rose-600">
                    {item.returnedQty || 0}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">{item.discountPercent || 0}%</TableCell>
                  <TableCell className="text-right font-mono text-xs">{item.taxPercent || 0}%</TableCell>
                  <TableCell className="text-right font-mono text-xs font-semibold text-slate-950">
                    {formatCurrencyINR(item.lineTotal)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Payments & Activity Timeline */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payment History</CardTitle>
            <CardDescription>Advance, partial, and final payment receipts</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {!order.payments?.length ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No payments recorded yet.
              </p>
            ) : (
              order.payments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">{pay.type}</Badge>
                      <span className="font-medium text-slate-900">{pay.method}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {pay.date} • Ref: {pay.referenceNumber || '—'} • {pay.recordedBy}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-bold text-emerald-700">
                    {formatCurrencyINR(pay.amount)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-teal-700" />
              <CardTitle className="text-base">Order Activity Timeline</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {(order.activities || []).map((act) => (
              <div
                key={act.id}
                className="flex flex-col gap-1 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between text-xs"
              >
                <div>
                  <p className="font-semibold text-slate-900">{act.action}</p>
                  <p className="text-slate-600">{act.detail}</p>
                </div>
                <div className="text-[11px] text-slate-400 shrink-0">
                  <span className="mr-2">{act.actor}</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {formatDateTime(act.timestamp)}
                  </span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <RecordSalesPaymentModal
        key={`det-spay-${order.id}-${paymentOpen}-${order.payments?.length || 0}`}
        order={paymentOpen ? order : null}
        onClose={() => setPaymentOpen(false)}
        onConfirmPayment={(id, payload) => {
          const updated = recordSalesPayment(id, payload, user?.fullName)
          refresh()
          setPaymentOpen(false)
          setNotice(`Payment collected (${updated.paymentStatus}).`)
        }}
      />

      <CancelSalesOrderModal
        key={`det-scan-${order.id}-${cancelOpen}`}
        order={cancelOpen ? order : null}
        onClose={() => setCancelOpen(false)}
        onConfirmCancel={(id, reason) => {
          const updated = transitionSalesOrderStatus(id, 'Cancelled', {
            reason,
            actorName: user?.fullName,
          })
          refresh()
          setCancelOpen(false)
          setNotice(`Cancelled ${updated.orderNumber}.`)
        }}
      />

      <SalesReturnModal
        key={`det-sret-${order.id}-${returnOpen}-${order.appliedReturnIds?.length || 0}`}
        order={returnOpen ? order : null}
        onClose={() => setReturnOpen(false)}
        onConfirmReturn={(id, payload) => {
          const ret = processSalesReturn(id, payload, user?.fullName)
          refresh()
          setReturnOpen(false)
          navigate(`${basePath}/sales/returns`, {
            state: { notice: `Processed sales return ${ret.returnNumber}.` },
          })
        }}
      />
    </div>
  )
}
