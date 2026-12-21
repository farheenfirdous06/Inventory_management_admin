import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  CreditCard,
  Edit3,
  Eye,
  FileText,
  Truck,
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
import { getPaymentStatusTone } from '@/utils/purchaseValidation'
import { getSoStatusTone } from '@/utils/salesValidation'

function formatShortDate(iso) {
  if (!iso) return '—'
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${iso}T00:00:00`))
}

export function SalesTable({
  orders = [],
  basePath = '/admin',
  onQuickConfirm,
  onQuickPayment,
  onQuickGenerateInvoice,
}) {
  return (
    <Table>
      <TableHead>
        <TableHeaderCell>Order #</TableHeaderCell>
        <TableHeaderCell>Customer</TableHeaderCell>
        <TableHeaderCell>Order Date</TableHeaderCell>
        <TableHeaderCell className="text-right">Items</TableHeaderCell>
        <TableHeaderCell className="text-right">Qty</TableHeaderCell>
        <TableHeaderCell className="text-right">Subtotal</TableHeaderCell>
        <TableHeaderCell className="text-right">Tax</TableHeaderCell>
        <TableHeaderCell className="text-right">Discount</TableHeaderCell>
        <TableHeaderCell className="text-right">Grand Total</TableHeaderCell>
        <TableHeaderCell>Payment</TableHeaderCell>
        <TableHeaderCell>Order Status</TableHeaderCell>
        <TableHeaderCell className="text-right">Actions</TableHeaderCell>
      </TableHead>
      <TableBody>
        {orders.map((order) => {
          const canEdit = ['Draft', 'Pending Confirmation'].includes(order.status)
          const canConfirm = order.status === 'Pending Confirmation'
          const canPay = order.status !== 'Cancelled' && (order.remainingBalance || 0) > 0
          const canInvoice = order.status !== 'Cancelled' && !order.invoiceId

          return (
            <TableRow key={order.id}>
              <TableCell className="whitespace-nowrap">
                <Link
                  to={`${basePath}/sales/${order.id}`}
                  className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                >
                  {order.orderNumber}
                </Link>
                <p className="text-[10px] text-slate-400">{order.salesChannel}</p>
              </TableCell>

              <TableCell className="min-w-[170px]">
                <Link
                  to={`${basePath}/sales/customers/${order.customerId}`}
                  className="block truncate text-xs font-semibold text-slate-900 hover:text-teal-700"
                >
                  {order.customerName}
                </Link>
                <p className="text-[11px] text-slate-400 truncate">
                  {order.salesperson || order.warehouse}
                </p>
              </TableCell>

              <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                {formatShortDate(order.orderDate)}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums">
                {order.totalItems}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums">
                {order.totalQuantity}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                {formatCurrencyINR(order.subtotal)}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums text-slate-600 whitespace-nowrap">
                {formatCurrencyINR(order.taxTotal)}
              </TableCell>

              <TableCell className="text-right font-mono text-xs tabular-nums text-rose-600 whitespace-nowrap">
                {order.discountTotal > 0 ? `-${formatCurrencyINR(order.discountTotal)}` : '—'}
              </TableCell>

              <TableCell className="text-right whitespace-nowrap">
                <p className="font-mono text-xs font-semibold tabular-nums text-slate-950">
                  {formatCurrencyINR(order.grandTotal)}
                </p>
                {order.remainingBalance > 0 && order.amountPaid > 0 && (
                  <p className="font-mono text-[10px] text-amber-700">
                    Due {formatCurrencyINR(order.remainingBalance)}
                  </p>
                )}
              </TableCell>

              <TableCell className="whitespace-nowrap">
                <Badge tone={getPaymentStatusTone(order.paymentStatus)} dot>
                  {order.paymentStatus}
                </Badge>
              </TableCell>

              <TableCell className="whitespace-nowrap">
                <Badge tone={getSoStatusTone(order.status)} dot>
                  {order.status}
                </Badge>
              </TableCell>

              <TableCell className="text-right whitespace-nowrap">
                <div className="inline-flex items-center gap-1">
                  <Link
                    to={`${basePath}/sales/${order.id}`}
                    title="View order details"
                    aria-label={`View ${order.orderNumber}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                  >
                    <Eye className="h-3.5 w-3.5" />
                  </Link>

                  {canEdit && (
                    <PermissionGate requires={PERMISSIONS.SALES_EDIT}>
                      <Link
                        to={`${basePath}/sales/${order.id}/edit`}
                        title="Edit order"
                        aria-label={`Edit ${order.orderNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </Link>
                    </PermissionGate>
                  )}

                  {canConfirm && (
                    <PermissionGate requires={PERMISSIONS.SALES_APPROVE}>
                      <button
                        type="button"
                        onClick={() => onQuickConfirm?.(order)}
                        title="Confirm order & reserve stock"
                        aria-label={`Confirm ${order.orderNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-emerald-600 hover:border-emerald-300 hover:bg-emerald-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                  )}

                  {order.invoiceId ? (
                    <Link
                      to={`${basePath}/sales/invoices/${order.invoiceId}`}
                      title={`View Invoice ${order.invoiceId}`}
                      aria-label={`View Invoice ${order.invoiceId}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-teal-700 hover:border-teal-300 hover:bg-teal-50"
                    >
                      <FileText className="h-3.5 w-3.5" />
                    </Link>
                  ) : (
                    canInvoice && (
                      <PermissionGate anyOf={[PERMISSIONS.SALES_CREATE, PERMISSIONS.FINANCE_CREATE, PERMISSIONS.MOVEMENTS_DISPATCH]}>
                        <button
                          type="button"
                          onClick={() => onQuickGenerateInvoice?.(order)}
                          title="Generate GST invoice"
                          aria-label={`Generate invoice for ${order.orderNumber}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-teal-300 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                        >
                          <Truck className="h-3.5 w-3.5" />
                        </button>
                      </PermissionGate>
                    )
                  )}

                  {canPay && (
                    <PermissionGate anyOf={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_EDIT, PERMISSIONS.MOVEMENTS_DISPATCH]}>
                      <button
                        type="button"
                        onClick={() => onQuickPayment?.(order)}
                        title="Record payment"
                        aria-label={`Record payment for ${order.orderNumber}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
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
