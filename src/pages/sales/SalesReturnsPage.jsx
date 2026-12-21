import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Plus, RotateCcw } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { SalesReturnModal } from '@/components/sales/SalesModals'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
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
import { useAuth } from '@/hooks/useAuth'
import {
  listSalesOrders,
  listSalesReturns,
  processSalesReturn,
} from '@/services/salesService'
import { getReturnStatusTone } from '@/utils/salesValidation'

export function SalesReturnsPage() {
  const { user } = useAuth()
  const location = useLocation()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [returns, setReturns] = useState(() => listSalesReturns())
  const [orders, setOrders] = useState(() => listSalesOrders())
  const [selectedOrderId, setSelectedOrderId] = useState('')
  const [returnTarget, setReturnTarget] = useState(null)
  const [notice, setNotice] = useState(() => location.state?.notice || '')

  const eligibleOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          ['Delivered', 'Returned'].includes(o.status) &&
          (o.items || []).some((i) => i.orderedQty > (i.returnedQty || 0)),
      ),
    [orders],
  )

  const handleOpenReturn = () => {
    const order = eligibleOrders.find((o) => o.id === selectedOrderId) || eligibleOrders[0]
    if (order) setReturnTarget(order)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Returns & Refunds"
        description="Record returned items and refunds."
      />

      <SalesSubNav basePath={basePath} />

      {notice && (
        <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />
      )}

      <PermissionGate anyOf={[PERMISSIONS.MOVEMENTS_DISPATCH, PERMISSIONS.SALES_EDIT]}>
        <Card>
          <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-1 flex-wrap items-center gap-3 min-w-0 w-full sm:min-w-[220px]">
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                aria-label="Select delivered sales order for return"
                className="h-9 flex-1 min-w-0 w-full sm:min-w-[220px] rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
              >
                <option value="">
                  {eligibleOrders.length === 0
                    ? 'No delivered orders eligible for return'
                    : 'Select a delivered sales order to process return...'}
                </option>
                {eligibleOrders.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.orderNumber} — {o.customerName} ({formatCurrencyINR(o.grandTotal)})
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                disabled={eligibleOrders.length === 0}
                onClick={handleOpenReturn}
              >
                <Plus className="h-3.5 w-3.5" />
                Process Return
              </Button>
            </div>
          </CardContent>
        </Card>
      </PermissionGate>

      {returns.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <RotateCcw className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">No sales returns recorded</p>
          </CardContent>
        </Card>
      ) : (
        <Table>
          <TableHead>
            <TableHeaderCell>Return #</TableHeaderCell>
            <TableHeaderCell>Sales Order</TableHeaderCell>
            <TableHeaderCell>Customer</TableHeaderCell>
            <TableHeaderCell>Return Date</TableHeaderCell>
            <TableHeaderCell>Items & Condition</TableHeaderCell>
            <TableHeaderCell>Stock Impact</TableHeaderCell>
            <TableHeaderCell className="text-right">Refund Amount</TableHeaderCell>
            <TableHeaderCell>Method</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
          </TableHead>
          <TableBody>
            {returns.map((ret) => (
              <TableRow key={ret.id}>
                <TableCell className="font-mono text-xs font-semibold text-slate-900">
                  {ret.returnNumber}
                </TableCell>
                <TableCell>
                  <Link
                    to={`${basePath}/sales/${ret.salesOrderId}`}
                    className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                  >
                    {ret.orderNumber}
                  </Link>
                </TableCell>
                <TableCell className="text-xs font-medium text-slate-900">
                  {ret.customerName}
                </TableCell>
                <TableCell className="text-xs text-slate-600">{ret.returnDate}</TableCell>
                <TableCell className="text-xs text-slate-600">
                  {(ret.items || []).map((i, idx) => (
                    <p key={idx}>
                      {i.productName} × {i.returnQty} ({i.condition})
                    </p>
                  ))}
                  <p className="text-[11px] text-slate-400">{ret.reason}</p>
                </TableCell>
                <TableCell>
                  <Badge tone={ret.stockRestocked ? 'success' : 'warning'}>
                    {ret.stockRestocked ? 'Restocked to Inventory' : 'Not Restocked'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold text-rose-700">
                  {formatCurrencyINR(ret.refundAmount)}
                </TableCell>
                <TableCell className="text-xs text-slate-600">{ret.refundMethod}</TableCell>
                <TableCell>
                  <Badge tone={getReturnStatusTone(ret.status)} dot>
                    {ret.status}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <SalesReturnModal
        key={`ret-mod-${returnTarget?.id || 'none'}`}
        order={returnTarget}
        onClose={() => setReturnTarget(null)}
        onConfirmReturn={(id, payload) => {
          const created = processSalesReturn(id, payload, user?.fullName)
          setReturns(listSalesReturns())
          setOrders(listSalesOrders())
          setReturnTarget(null)
          setSelectedOrderId('')
          setNotice(
            `Processed return ${created.returnNumber} (Refund: ${formatCurrencyINR(created.refundAmount)}).`,
          )
        }}
      />
    </div>
  )
}
