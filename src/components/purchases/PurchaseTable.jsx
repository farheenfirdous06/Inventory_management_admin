import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  PackageCheck,
  XCircle,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import {
  Badge,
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
  getDeliveryStatusTone,
  getPaymentStatusTone,
  getPoStatusTone,
} from '@/utils/purchaseValidation'

function formatShortDate(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${iso}T00:00:00`))
}

export function PurchaseTable({
  orders = [],
  basePath = '/admin',
  onApproveRequest,
  onRejectRequest,
  onReceiveRequest,
  onPaymentRequest,
}) {
  return (
    <Table>
      <TableHead>
        <TableHeaderCell>PO Number</TableHeaderCell>
        <TableHeaderCell>Supplier</TableHeaderCell>
        <TableHeaderCell>Order Date</TableHeaderCell>
        <TableHeaderCell>Expected Delivery</TableHeaderCell>
        <TableHeaderCell className="text-right">Items</TableHeaderCell>
        <TableHeaderCell className="text-right">Qty</TableHeaderCell>
        <TableHeaderCell className="text-right">Total Amount</TableHeaderCell>
        <TableHeaderCell>Payment</TableHeaderCell>
        <TableHeaderCell>Delivery</TableHeaderCell>
        <TableHeaderCell>PO Status</TableHeaderCell>
        <TableHeaderCell className="text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {orders.map((po) => {
          const canEdit = ['Draft', 'Pending Approval', 'Approved'].includes(po.status)
          const canApprove = po.status === 'Pending Approval'
          const canReceive = ['Approved', 'Ordered', 'Partially Received'].includes(po.status)
          const canPay =
            !['Cancelled', 'Rejected'].includes(po.status) && (po.remainingBalance || 0) > 0

          return (
            <TableRow key={po.id}>
              <TableCell className="whitespace-nowrap">
                <Link
                  to={`${basePath}/orders/${po.id}`}
                  className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                >
                  {po.poNumber}
                </Link>
                {po.referenceNumber && (
                  <p className="text-[11px] text-slate-400">Ref: {po.referenceNumber}</p>
                )}
              </TableCell>

              <TableCell className="min-w-[180px]">
                <Link
                  to={`${basePath}/suppliers/${po.supplierId}`}
                  className="block truncate text-xs font-semibold text-slate-900 hover:text-teal-700"
                >
                  {po.supplierName}
                </Link>
                <p className="text-[11px] text-slate-400 truncate">
                  {po.warehouse}
                </p>
              </TableCell>

              <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                {formatShortDate(po.orderDate)}
              </TableCell>

              <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                {formatShortDate(po.expectedDeliveryDate)}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums text-slate-800">
                {po.totalItems}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums text-slate-800 whitespace-nowrap">
                {po.receivedQuantity > 0
                  ? `${po.receivedQuantity}/${po.totalQuantity}`
                  : po.totalQuantity}
              </TableCell>

              <TableCell className="text-right whitespace-nowrap">
                <p className="font-mono text-xs font-semibold tabular-nums text-slate-950">
                  {formatCurrencyINR(po.grandTotal)}
                </p>
                {po.remainingBalance > 0 && po.amountPaid > 0 && (
                  <p className="font-mono text-[10px] text-amber-700">
                    Due {formatCurrencyINR(po.remainingBalance)}
                  </p>
                )}
              </TableCell>

              <TableCell className="whitespace-nowrap">
                <Badge tone={getPaymentStatusTone(po.paymentStatus)} dot>
                  {po.paymentStatus}
                </Badge>
              </TableCell>

              <TableCell className="whitespace-nowrap">
                <Badge tone={getDeliveryStatusTone(po.deliveryStatus)}>
                  {po.deliveryStatus}
                </Badge>
              </TableCell>

              <TableCell className="whitespace-nowrap">
                <Badge tone={getPoStatusTone(po.status)} dot>
                  {po.status}
                </Badge>
              </TableCell>

              <TableCell className="text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <Link
                    to={`${basePath}/orders/${po.id}`}
                    title="View purchase order"
                    aria-label={`View ${po.poNumber}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Link>

                  {canEdit && (
                    <PermissionGate requires={PERMISSIONS.ORDERS_EDIT}>
                      <Link
                        to={`${basePath}/orders/${po.id}/edit`}
                        title="Edit purchase order"
                        aria-label={`Edit ${po.poNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>
                    </PermissionGate>
                  )}

                  {canApprove && (
                    <PermissionGate requires={PERMISSIONS.ORDERS_APPROVE}>
                      <button
                        type="button"
                        onClick={() => onApproveRequest?.(po)}
                        title="Approve PO"
                        aria-label={`Approve ${po.poNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-emerald-600 transition-colors hover:border-emerald-300 hover:bg-emerald-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRejectRequest?.(po)}
                        title="Reject PO"
                        aria-label={`Reject ${po.poNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-rose-600 transition-colors hover:border-rose-300 hover:bg-rose-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                  )}

                  {canReceive && (
                    <PermissionGate requires={PERMISSIONS.ORDERS_RECEIVE}>
                      <button
                        type="button"
                        onClick={() => onReceiveRequest?.(po)}
                        title="Receive goods"
                        aria-label={`Receive goods for ${po.poNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-700 transition-colors hover:border-teal-300 hover:bg-teal-50 cursor-pointer"
                      >
                        <PackageCheck className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                  )}

                  {canPay && (
                    <PermissionGate anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.ORDERS_EDIT]}>
                      <button
                        type="button"
                        onClick={() => onPaymentRequest?.(po)}
                        title="Record payment"
                        aria-label={`Record payment for ${po.poNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                      >
                        <CreditCard className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                  )}
                </div>
              </TableCell>
            </TableRow>
          )
        })}
      </TableBody>
    </Table>
  )
}
