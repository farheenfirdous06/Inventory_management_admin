import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Edit3,
  PackageCheck,
  Send,
  Truck,
  XCircle,
} from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import {
  ReceiveTransferModal,
  TransferFormModal,
} from '@/components/inventory/StockTransferModals'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Modal,
  PageHeader,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import {
  approveStockTransfer,
  cancelStockTransfer,
  dispatchStockTransfer,
  getStockTransferById,
  receiveStockTransfer,
  rejectStockTransfer,
  updateStockTransfer,
} from '@/services/inventoryService'
import { getTransferStatusTone } from '@/utils/inventoryValidation'

export function StockTransferDetailPage() {
  const { transferId } = useParams()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const actorName = user?.name || 'Aarav Mehta'

  const [transfer, setTransfer] = useState(() => getStockTransferById(transferId))
  const [editOpen, setEditOpen] = useState(false)
  const [receiveOpen, setReceiveOpen] = useState(false)
  const [rejectModalOpen, setRejectModalOpen] = useState(false)
  const [rejectReason, setRejectReason] = useState('')
  const [toast, setToast] = useState(null)

  const refresh = () => {
    setTransfer(getStockTransferById(transferId))
  }

  if (!transfer) {
    return (
      <div className="space-y-6">
        <PageHeader title="Transfer Not Found" />
        <AlertBanner tone="error" message={`Transfer "${transferId}" could not be found.`} />
        <Link to={`${basePath}/movements/transfers`}>
          <Button variant="outline">
            <ArrowLeft className="h-4 w-4" />
            Back to Transfers
          </Button>
        </Link>
      </div>
    )
  }

  const runAction = (fn, successMsg) => {
    try {
      fn()
      refresh()
      setToast({ tone: 'success', message: successMsg })
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  const handleSaveEdit = (formData, { asDraft }) => {
    updateStockTransfer(transfer.id, formData, { submit: !asDraft, actorName })
    refresh()
    setEditOpen(false)
    setToast({ tone: 'success', message: `${transfer.transferNumber} updated.` })
  }

  const handleReceive = (id, payload) => {
    const updated = receiveStockTransfer(id, payload, actorName)
    refresh()
    setReceiveOpen(false)
    setToast({
      tone: 'success',
      message: `Receipt recorded (${updated.status}). Destination balances updated.`,
    })
  }

  const handleReject = () => {
    try {
      rejectStockTransfer(transfer.id, rejectReason, actorName)
      refresh()
      setRejectModalOpen(false)
      setRejectReason('')
      setToast({ tone: 'warning', message: `${transfer.transferNumber} rejected.` })
    } catch (err) {
      setToast({ tone: 'error', message: err.message })
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={`${transfer.transferNumber} — ${transfer.sourceWarehouseName} → ${transfer.destinationWarehouseName}`}
        description={`Date: ${transfer.transferDate} • Reason: ${transfer.reason}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link to={`${basePath}/movements/transfers`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back
              </Button>
            </Link>

            <PermissionGate anyOf={[PERMISSIONS.MOVEMENTS_TRANSFER]}>
              {transfer.status === 'Draft' && (
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Draft
                </Button>
              )}

              {['Draft', 'Pending Approval'].includes(transfer.status) && (
                <Button
                  size="sm"
                  onClick={() =>
                    runAction(
                      () => approveStockTransfer(transfer.id, actorName),
                      `${transfer.transferNumber} approved for dispatch.`,
                    )
                  }
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Approve
                </Button>
              )}

              {transfer.status === 'Pending Approval' && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setRejectModalOpen(true)}
                >
                  <XCircle className="h-3.5 w-3.5 text-rose-600" />
                  Reject
                </Button>
              )}

              {transfer.status === 'Approved' && (
                <Button
                  size="sm"
                  onClick={() =>
                    runAction(
                      () => dispatchStockTransfer(transfer.id, actorName),
                      `${transfer.transferNumber} dispatched from ${transfer.sourceWarehouseName} (In Transit).`,
                    )
                  }
                >
                  <Send className="h-3.5 w-3.5" />
                  Confirm Dispatch
                </Button>
              )}

              {['In Transit', 'Partially Received'].includes(transfer.status) && (
                <Button size="sm" onClick={() => setReceiveOpen(true)}>
                  <PackageCheck className="h-3.5 w-3.5" />
                  Receive Goods
                </Button>
              )}

              {['Draft', 'Pending Approval', 'Approved'].includes(transfer.status) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    runAction(
                      () => cancelStockTransfer(transfer.id, 'Cancelled by admin', actorName),
                      `${transfer.transferNumber} cancelled.`,
                    )
                  }
                >
                  <Ban className="h-3.5 w-3.5 text-slate-500" />
                  Cancel
                </Button>
              )}
            </PermissionGate>
          </div>
        }
      />

      <InventorySubNav basePath={basePath} />

      {toast && (
        <AlertBanner
          tone={toast.tone}
          message={toast.message}
          onDismiss={() => setToast(null)}
        />
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Status</p>
            <div className="mt-2">
              <Badge tone={getTransferStatusTone(transfer.status)}>{transfer.status}</Badge>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Source</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{transfer.sourceWarehouseName}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Destination
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {transfer.destinationWarehouseName}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Reference / By
            </p>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              {transfer.referenceNumber || '—'} • {transfer.createdBy}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="border-b border-slate-100">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-teal-600" />
            <CardTitle>Transfer Line Items & Transit Progress</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHead>
              <TableHeaderCell>Product</TableHeaderCell>
              <TableHeaderCell>SKU</TableHeaderCell>
              <TableHeaderCell className="text-right">Requested</TableHeaderCell>
              <TableHeaderCell className="text-right">Dispatched</TableHeaderCell>
              <TableHeaderCell className="text-right">Accepted</TableHeaderCell>
              <TableHeaderCell className="text-right">Transit Damaged</TableHeaderCell>
              <TableHeaderCell className="text-right">Remaining In Transit</TableHeaderCell>
            </TableHead>
            <TableBody>
              {(transfer.items || []).map((item) => {
                const remaining = Math.max(
                  0,
                  (item.dispatchedQty || 0) - ((item.receivedQty || 0) + (item.damagedQty || 0)),
                )
                return (
                  <TableRow key={item.lineId}>
                    <TableCell className="text-xs font-semibold text-slate-900">
                      {item.productName}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-slate-500">{item.sku}</TableCell>
                    <TableCell className="text-right text-xs font-medium text-slate-700">
                      {item.transferQty} {item.unit}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-slate-900">
                      {item.dispatchedQty || 0}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-emerald-700">
                      {item.receivedQty || 0}
                    </TableCell>
                    <TableCell className="text-right text-xs font-semibold text-amber-700">
                      {item.damagedQty || 0}
                    </TableCell>
                    <TableCell className="text-right text-xs font-bold text-slate-950">
                      {['In Transit', 'Partially Received'].includes(transfer.status) ? remaining : 0}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Receiving History ({(transfer.receipts || []).length})</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {(transfer.receipts || []).length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                No destination receipts recorded yet.
              </p>
            ) : (
              transfer.receipts.map((r) => (
                <div key={r.id} className="space-y-1 p-4 text-xs">
                  <div className="flex items-center justify-between font-semibold text-slate-900">
                    <span>{r.id} • {r.receivingDate}</span>
                    <span className="text-slate-500">By {r.receivedBy}</span>
                  </div>
                  <div className="text-slate-600">
                    {(r.lines || []).map((l) => (
                      <span key={l.lineId} className="mr-3">
                        {l.productName}: +{l.acceptedQty} accepted
                        {l.damagedQty > 0 ? `, ${l.damagedQty} damaged` : ''}
                      </span>
                    ))}
                  </div>
                  {r.notes && <p className="text-slate-500">Note: {r.notes}</p>}
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-slate-100">
            <CardTitle>Workflow Activity Timeline</CardTitle>
          </CardHeader>
          <CardContent className="divide-y divide-slate-100 p-0">
            {(transfer.activities || []).map((act) => (
              <div key={act.id} className="p-4 text-xs">
                <div className="flex items-center justify-between font-semibold text-slate-900">
                  <span>{act.action}</span>
                  <span className="text-[11px] font-normal text-slate-400">
                    {act.timestamp ? act.timestamp.slice(0, 16).replace('T', ' ') : ''}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{act.detail}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">By {act.actor}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {editOpen && (
        <TransferFormModal
          open={editOpen}
          transfer={transfer}
          onClose={() => setEditOpen(false)}
          onSaveTransfer={handleSaveEdit}
        />
      )}

      {receiveOpen && (
        <ReceiveTransferModal
          transfer={transfer}
          onClose={() => setReceiveOpen(false)}
          onConfirmReceive={handleReceive}
        />
      )}

      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Reject Stock Transfer"
        description="Provide a mandatory reason for rejecting this pending transfer."
        footer={
          <>
            <Button variant="outline" onClick={() => setRejectModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleReject}>Confirm Rejection</Button>
          </>
        }
      >
        <FormField
          id="reject-reason"
          label="Rejection Reason"
          required
          placeholder="Insufficient demand at destination, revise quantities..."
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
        />
      </Modal>
    </div>
  )
}
