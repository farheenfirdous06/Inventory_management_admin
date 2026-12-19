import { useState } from 'react'
import { Link } from 'react-router-dom'
import { PackageCheck } from 'lucide-react'
import { ReceiveGoodsModal } from '@/components/purchases/ReceiveGoodsModal'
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
import { useAuth } from '@/hooks/useAuth'
import {
  listPurchaseOrders,
  receivePurchaseGoods,
} from '@/services/purchaseService'
import { getPoStatusTone } from '@/utils/purchaseValidation'

export function InboundReceivingPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/staff'
  const [orders, setOrders] = useState(() => listPurchaseOrders())
  const [receiveTarget, setReceiveTarget] = useState(null)
  const [notice, setNotice] = useState('')

  const receivableOrders = orders.filter((po) =>
    ['Approved', 'Ordered', 'Partially Received'].includes(po.status),
  )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Inbound Receiving"
        description="Check in incoming purchase order shipments into warehouse bins and update shared inventory stock."
      />

      {notice && (
        <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />
      )}

      {receivableOrders.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <PackageCheck className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">
              No inbound shipments awaiting receipt
            </p>
            <p className="text-xs text-slate-500">
              Approved and Ordered Purchase Orders will appear here automatically.
            </p>
          </CardContent>
        </Card>
      ) : (
        <Table>
          <TableHead>
            <TableHeaderCell>PO Number</TableHeaderCell>
            <TableHeaderCell>Supplier</TableHeaderCell>
            <TableHeaderCell>Warehouse</TableHeaderCell>
            <TableHeaderCell>Expected Delivery</TableHeaderCell>
            <TableHeaderCell className="text-right">Received / Ordered</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-right">Action</TableHeaderCell>
          </TableHead>
          <TableBody>
            {receivableOrders.map((po) => (
              <TableRow key={po.id}>
                <TableCell className="font-mono text-xs font-semibold text-teal-700">
                  <Link to={`${basePath}/orders/${po.id}`} className="hover:underline">
                    {po.poNumber}
                  </Link>
                </TableCell>
                <TableCell className="text-xs font-medium text-slate-900">
                  {po.supplierName}
                </TableCell>
                <TableCell className="text-xs text-slate-600">{po.warehouse}</TableCell>
                <TableCell className="text-xs text-slate-600">{po.expectedDeliveryDate}</TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold">
                  {po.receivedQuantity} / {po.totalQuantity}
                </TableCell>
                <TableCell>
                  <Badge tone={getPoStatusTone(po.status)} dot>
                    {po.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button size="sm" onClick={() => setReceiveTarget(po)}>
                    <PackageCheck className="h-3.5 w-3.5" />
                    Receive Goods
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <ReceiveGoodsModal
        key={`staff-rcv-${receiveTarget?.id || 'none'}`}
        po={receiveTarget}
        onClose={() => setReceiveTarget(null)}
        onConfirmReceive={(id, payload) => {
          const updated = receivePurchaseGoods(id, payload, user?.fullName)
          setOrders(listPurchaseOrders())
          setReceiveTarget(null)
          setNotice(
            `Received shipment for ${updated.poNumber} (${updated.status}). Product stock updated.`,
          )
        }}
      />
    </div>
  )
}
