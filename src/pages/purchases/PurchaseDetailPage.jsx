import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  Activity,
  ArrowLeft,
  Ban,
  Building2,
  Calendar,
  CheckCircle2,
  CreditCard,
  Download,
  Edit3,
  FileText,
  PackageCheck,
  Printer,
  Send,
  Truck,
  XCircle,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  ApprovePoModal,
  CancelPoModal,
  RejectPoModal,
} from '@/components/purchases/PoActionModals'
import { ReceiveGoodsModal } from '@/components/purchases/ReceiveGoodsModal'
import { RecordPaymentModal } from '@/components/purchases/RecordPaymentModal'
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
  approvePurchaseOrder,
  cancelPurchaseOrder,
  getPurchaseOrderById,
  markPurchaseOrderOrdered,
  receivePurchaseGoods,
  recordPurchasePayment,
  rejectPurchaseOrder,
  submitDraftForApproval,
} from '@/services/purchaseService'
import {
  getDeliveryStatusTone,
  getPaymentStatusTone,
  getPoStatusTone,
} from '@/utils/purchaseValidation'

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
  }).format(new Date(`${iso}T00:00:00`))
}

export function PurchaseDetailPage() {
  const { poId } = useParams()
  const location = useLocation()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [po, setPo] = useState(() => getPurchaseOrderById(poId))
  const [approveOpen, setApproveOpen] = useState(false)
  const [rejectOpen, setRejectOpen] = useState(false)
  const [cancelOpen, setCancelOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [paymentOpen, setPaymentOpen] = useState(false)

  const [notice, setNotice] = useState(() => location.state?.notice || '')
  const [errorBanner, setErrorBanner] = useState('')

  const refresh = () => setPo(getPurchaseOrderById(poId))

  if (!po) {
    return (
      <Card>
        <CardContent className="p-10 text-center space-y-4">
          <h1 className="text-lg font-semibold text-slate-950">Purchase Order not found</h1>
          <p className="text-sm text-slate-500">
            The requested purchase order ({poId}) does not exist.
          </p>
          <Link to={`${basePath}/orders`}>
            <Button variant="outline">
              <ArrowLeft className="h-4 w-4" />
              Back to Purchase Orders
            </Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  const canEdit = ['Draft', 'Pending Approval', 'Approved'].includes(po.status)
  const canSubmitDraft = po.status === 'Draft'
  const canApproveReject = po.status === 'Pending Approval'
  const canMarkOrdered = po.status === 'Approved'
  const canReceive = ['Approved', 'Ordered', 'Partially Received'].includes(po.status)
  const canCancel = ['Draft', 'Pending Approval', 'Approved', 'Ordered'].includes(po.status)
  const canRecordPayment =
    !['Cancelled', 'Rejected'].includes(po.status) && (po.remainingBalance || 0) > 0

  const handleDownloadPo = () => {
    const lines = [
      `PURCHASE ORDER: ${po.poNumber}`,
      `Status: ${po.status} | Payment: ${po.paymentStatus} | Delivery: ${po.deliveryStatus}`,
      `Order Date: ${po.orderDate} | Expected Delivery: ${po.expectedDeliveryDate}`,
      `Warehouse: ${po.warehouse}`,
      '',
      `Supplier: ${po.supplierSnapshot?.name || po.supplierName} (${po.supplierSnapshot?.code || ''})`,
      `GSTIN: ${po.supplierSnapshot?.gstin || '—'}`,
      `Contact: ${po.supplierSnapshot?.primaryContactName || ''} (${po.supplierSnapshot?.email || ''}, ${po.supplierSnapshot?.phone || ''})`,
      '',
      'LINE ITEMS:',
      ...po.items.map(
        (i, idx) =>
          `${idx + 1}. ${i.productName} [${i.sku}] | Qty: ${i.orderedQty} ${i.unit} | Recv: ${i.receivedQty || 0} | Rate: INR ${i.purchasePrice} | Tax: ${i.taxPercent}% | Total: INR ${i.lineTotal}`,
      ),
      '',
      `Subtotal: INR ${po.pricing?.subtotal || 0}`,
      `Discounts: INR ${(po.pricing?.itemDiscountTotal || 0) + (po.pricing?.overallDiscount || 0)}`,
      `Tax Total: INR ${po.pricing?.taxTotal || 0}`,
      `Shipping & Additional: INR ${(po.pricing?.shippingCharges || 0) + (po.pricing?.additionalCharges || 0)}`,
      `GRAND TOTAL: INR ${po.grandTotal}`,
      `Amount Paid: INR ${po.amountPaid || 0}`,
      `Remaining Balance: INR ${po.remainingBalance || 0}`,
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${po.poNumber}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    setNotice(`Downloaded ${po.poNumber}.txt summary.`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={getPoStatusTone(po.status)} dot>
              {po.status}
            </Badge>
            <Badge tone={getPaymentStatusTone(po.paymentStatus)} dot>
              {po.paymentStatus}
            </Badge>
            <Badge tone={getDeliveryStatusTone(po.deliveryStatus)}>
              Delivery: {po.deliveryStatus}
            </Badge>
          </div>
        }
        title={po.poNumber}
        description={`${po.supplierName} • Order Date ${formatDateOnly(po.orderDate)} • Expected ${formatDateOnly(po.expectedDeliveryDate)} • ${po.warehouse}`}
        actions={
          <>
            <Link to={`${basePath}/orders`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All POs
              </Button>
            </Link>

            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" />
              Print PO
            </Button>

            <Button variant="outline" size="sm" onClick={handleDownloadPo}>
              <Download className="h-3.5 w-3.5" />
              Download
            </Button>

            {canEdit && (
              <PermissionGate requires={PERMISSIONS.ORDERS_EDIT}>
                <Link to={`${basePath}/orders/${po.id}/edit`}>
                  <Button variant="outline" size="sm">
                    <Edit3 className="h-3.5 w-3.5" />
                    Edit PO
                  </Button>
                </Link>
              </PermissionGate>
            )}

            {canSubmitDraft && (
              <PermissionGate requires={PERMISSIONS.ORDERS_CREATE}>
                <Button
                  size="sm"
                  onClick={() => {
                    const updated = submitDraftForApproval(po.id, user?.fullName)
                    refresh()
                    setNotice(`${updated.poNumber} submitted for approval.`)
                  }}
                >
                  <Send className="h-3.5 w-3.5" />
                  Submit for Approval
                </Button>
              </PermissionGate>
            )}

            {canApproveReject && (
              <PermissionGate requires={PERMISSIONS.ORDERS_APPROVE}>
                <Button size="sm" onClick={() => setApproveOpen(true)}>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve
                </Button>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setRejectOpen(true)}
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject
                </Button>
              </PermissionGate>
            )}

            {canMarkOrdered && (
              <PermissionGate requires={PERMISSIONS.ORDERS_APPROVE}>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    const updated = markPurchaseOrderOrdered(po.id, {
                      actorName: user?.fullName,
                    })
                    refresh()
                    setNotice(`${updated.poNumber} marked as Ordered.`)
                  }}
                >
                  <Truck className="h-3.5 w-3.5" />
                  Mark Ordered
                </Button>
              </PermissionGate>
            )}

            {canReceive && (
              <PermissionGate requires={PERMISSIONS.ORDERS_RECEIVE}>
                <Button size="sm" onClick={() => setReceiveOpen(true)}>
                  <PackageCheck className="h-3.5 w-3.5" />
                  Receive Products
                </Button>
              </PermissionGate>
            )}

            {canRecordPayment && (
              <PermissionGate anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.ORDERS_EDIT]}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentOpen(true)}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  Record Payment
                </Button>
              </PermissionGate>
            )}

            {canCancel && (
              <PermissionGate anyOf={[PERMISSIONS.ORDERS_DELETE, PERMISSIONS.ORDERS_APPROVE]}>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setCancelOpen(true)}
                >
                  <Ban className="h-3.5 w-3.5" />
                  Cancel PO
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
        <AlertBanner
          tone="error"
          message={errorBanner}
          onDismiss={() => setErrorBanner('')}
        />
      )}

      {po.status === 'Rejected' && po.rejectionReason && (
        <AlertBanner
          tone="error"
          title="Purchase Order Rejected"
          message={`Reason: ${po.rejectionReason}`}
        />
      )}

      {po.status === 'Cancelled' && po.cancellationReason && (
        <AlertBanner
          tone="warning"
          title="Purchase Order Cancelled"
          message={`Reason: ${po.cancellationReason}`}
        />
      )}

      {/* Top Grid: Supplier Snapshot + Order Summary + Payment Summary */}
      <div className="grid gap-5 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Building2 className="h-4 w-4 text-teal-700" />
                <CardTitle className="text-base">Supplier Snapshot</CardTitle>
              </div>
              <Link
                to={`${basePath}/suppliers/${po.supplierId}`}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                View Profile
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-xs text-slate-600">
            <p className="text-sm font-semibold text-slate-950">{po.supplierName}</p>
            <p className="font-mono text-slate-500">
              {po.supplierCode} • GSTIN: {po.supplierSnapshot?.gstin || '—'}
            </p>
            <p>
              <strong>Contact:</strong> {po.supplierSnapshot?.primaryContactName || '—'}
            </p>
            <p>
              <strong>Email:</strong> {po.supplierSnapshot?.email || '—'}
            </p>
            <p>
              <strong>Phone:</strong> {po.supplierSnapshot?.phone || '—'}
            </p>
            <p className="pt-1 text-[11px] text-slate-500">
              <strong>Billing:</strong> {po.supplierSnapshot?.billingAddress || '—'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Order & Tax Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Subtotal</span>
              <span className="font-mono text-slate-900">
                {formatCurrencyINR(po.pricing?.subtotal || 0)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Discounts</span>
              <span className="font-mono text-rose-600">
                -
                {formatCurrencyINR(
                  (po.pricing?.itemDiscountTotal || 0) +
                    (po.pricing?.overallDiscount || 0),
                )}
              </span>
            </div>
            {po.gstMode === 'CGST_SGST' ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">CGST</span>
                  <span className="font-mono text-slate-800">
                    {formatCurrencyINR(po.pricing?.cgstAmount || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">SGST</span>
                  <span className="font-mono text-slate-800">
                    {formatCurrencyINR(po.pricing?.sgstAmount || 0)}
                  </span>
                </div>
              </>
            ) : (
              <div className="flex justify-between">
                <span className="text-slate-500">IGST</span>
                <span className="font-mono text-slate-800">
                  {formatCurrencyINR(po.pricing?.igstAmount || 0)}
                </span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Shipping & Additional</span>
              <span className="font-mono text-slate-800">
                {formatCurrencyINR(
                  (po.pricing?.shippingCharges || 0) +
                    (po.pricing?.additionalCharges || 0),
                )}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm">
              <span className="font-bold text-slate-950">Grand Total</span>
              <span className="font-mono font-bold text-teal-700">
                {formatCurrencyINR(po.grandTotal)}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payment & Settlement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Terms</span>
              <span className="font-semibold text-slate-900">{po.paymentTerms}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Preferred Method</span>
              <span className="font-medium text-slate-800">{po.paymentMethod}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Amount Paid</span>
              <span className="font-mono font-semibold text-emerald-700">
                {formatCurrencyINR(po.amountPaid || 0)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2">
              <span className="font-semibold text-slate-700">Remaining Balance</span>
              <span className="font-mono text-sm font-bold text-amber-700">
                {formatCurrencyINR(po.remainingBalance || 0)}
              </span>
            </div>
            {po.documents?.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <p className="text-[11px] font-semibold text-slate-500">Documents</p>
                {po.documents.map((d) => (
                  <p key={d.id} className="inline-flex items-center gap-1.5 text-slate-700 mr-3">
                    <FileText className="h-3.5 w-3.5 text-teal-700" />
                    {d.name}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Product Line Items Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Ordered Products & Fulfillment Progress</CardTitle>
          <CardDescription>
            Ordered: {po.totalQuantity} • Received: {po.receivedQuantity} • Pending:{' '}
            {po.pendingQuantity}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>SKU</TableHeaderCell>
              <TableHeaderCell>Category</TableHeaderCell>
              <TableHeaderCell className="text-right">Rate</TableHeaderCell>
              <TableHeaderCell className="text-right">Ordered</TableHeaderCell>
              <TableHeaderCell className="text-right">Received</TableHeaderCell>
              <TableHeaderCell className="text-right">Pending</TableHeaderCell>
              <TableHeaderCell className="text-right">Tax %</TableHeaderCell>
              <TableHeaderCell className="text-right">Line Total</TableHeaderCell>
            </TableHead>
            <TableBody>
              {po.items.map((item) => {
                const pending = Math.max(0, item.orderedQty - (item.receivedQty || 0))
                return (
                  <TableRow key={item.lineId}>
                    <TableCell>
                      <Link
                        to={`${basePath}/inventory/${item.productId}`}
                        className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                      >
                        {item.productName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-600">
                      {item.sku}
                    </TableCell>
                    <TableCell className="text-xs text-slate-600">
                      {item.categoryName}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs tabular-nums">
                      {formatCurrencyINR(item.purchasePrice)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums">
                      {item.orderedQty} {item.unit}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-emerald-700">
                      {item.receivedQty || 0}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-amber-700">
                      {pending}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-slate-600">
                      {item.taxPercent}%
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-950">
                      {formatCurrencyINR(item.lineTotal)}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Goods Receiving History & Payment History */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Goods Receiving History (GRNs)</CardTitle>
            <CardDescription>
              Partial and full receipts synced with shared product stock
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!po.receipts?.length ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No goods receipts recorded yet.
              </p>
            ) : (
              po.receipts.map((grn) => (
                <div
                  key={grn.id}
                  className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-teal-700">
                      {grn.receiptNumber}
                    </span>
                    <span className="text-slate-500">
                      {formatDateOnly(grn.receivingDate)} • By {grn.receivedBy}
                    </span>
                  </div>
                  {grn.deliveryReference && (
                    <p className="text-slate-600">
                      Delivery Ref: <strong>{grn.deliveryReference}</strong>
                    </p>
                  )}
                  <ul className="space-y-1 border-t border-slate-200/80 pt-2">
                    {grn.lines.map((line, i) => (
                      <li key={i} className="flex justify-between text-slate-700">
                        <span>{line.productName}</span>
                        <span className="font-mono font-semibold">
                          +{line.acceptedQty} accepted
                          {line.damagedQty > 0 ? ` (${line.damagedQty} damaged)` : ''}
                        </span>
                      </li>
                    ))}
                  </ul>
                  {grn.notes && <p className="text-[11px] text-slate-500">{grn.notes}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Payment History</CardTitle>
            <CardDescription>
              Advance, partial, and final settlement transactions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {!po.payments?.length ? (
              <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
                No payments recorded yet.
              </p>
            ) : (
              po.payments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 px-4 py-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone="brand">{pay.type}</Badge>
                      <span className="font-medium text-slate-900">{pay.method}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {formatDateOnly(pay.date)} • Ref: {pay.referenceNumber || '—'} • By{' '}
                      {pay.recordedBy}
                    </p>
                    {pay.notes && <p className="text-[11px] text-slate-500">{pay.notes}</p>}
                  </div>
                  <span className="font-mono text-sm font-bold text-emerald-700">
                    {formatCurrencyINR(pay.amount)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-teal-700" />
            <CardTitle className="text-base">Activity & Status Timeline</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {(po.activities || []).map((act) => (
            <div
              key={act.id}
              className="flex flex-col gap-1 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 sm:flex-row sm:items-center sm:justify-between text-xs"
            >
              <div>
                <p className="font-semibold text-slate-900">{act.action}</p>
                <p className="text-slate-600">{act.detail}</p>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-400 shrink-0">
                <span>{act.actor}</span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3 w-3" />
                  {formatDateTime(act.timestamp)}
                </span>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <ApprovePoModal
        key={`detail-app-${po.id}-${approveOpen}`}
        po={approveOpen ? po : null}
        onClose={() => setApproveOpen(false)}
        onConfirm={(id, opts) => {
          const updated = approvePurchaseOrder(id, { ...opts, actorName: user?.fullName })
          refresh()
          setApproveOpen(false)
          setNotice(`${updated.poNumber} updated to ${updated.status}.`)
        }}
      />

      <RejectPoModal
        key={`detail-rej-${po.id}-${rejectOpen}`}
        po={rejectOpen ? po : null}
        onClose={() => setRejectOpen(false)}
        onConfirm={(id, opts) => {
          const updated = rejectPurchaseOrder(id, { ...opts, actorName: user?.fullName })
          refresh()
          setRejectOpen(false)
          setNotice(`${updated.poNumber} rejected.`)
        }}
      />

      <CancelPoModal
        key={`detail-can-${po.id}-${cancelOpen}`}
        po={cancelOpen ? po : null}
        onClose={() => setCancelOpen(false)}
        onConfirm={(id, opts) => {
          try {
            const updated = cancelPurchaseOrder(id, { ...opts, actorName: user?.fullName })
            refresh()
            setCancelOpen(false)
            setNotice(`${updated.poNumber} cancelled.`)
          } catch (err) {
            setErrorBanner(err.message)
          }
        }}
      />

      <ReceiveGoodsModal
        key={`detail-rcv-${po.id}-${receiveOpen}-${po.receipts?.length || 0}`}
        po={receiveOpen ? po : null}
        onClose={() => setReceiveOpen(false)}
        onConfirmReceive={(id, payload) => {
          const updated = receivePurchaseGoods(id, payload, user?.fullName)
          refresh()
          setReceiveOpen(false)
          setNotice(
            `Recorded goods receipt for ${updated.poNumber} (${updated.status}). Shared product stock updated.`,
          )
        }}
      />

      <RecordPaymentModal
        key={`detail-pay-${po.id}-${paymentOpen}-${po.payments?.length || 0}`}
        po={paymentOpen ? po : null}
        onClose={() => setPaymentOpen(false)}
        onConfirmPayment={(id, payload) => {
          const updated = recordPurchasePayment(id, payload, user?.fullName)
          refresh()
          setPaymentOpen(false)
          setNotice(`Payment recorded (${updated.paymentStatus}).`)
        }}
      />
    </div>
  )
}
