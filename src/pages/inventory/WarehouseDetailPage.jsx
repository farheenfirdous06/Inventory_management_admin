import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Edit3 } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import { WarehouseFormModal } from '@/components/inventory/WarehouseFormModal'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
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
import { listProductStockSummaries } from '@/services/inventoryService'
import { getWarehouseById, listWarehouses, updateWarehouse } from '@/services/warehouseService'

export function WarehouseDetailPage() {
  const { warehouseId } = useParams()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [warehouse, setWarehouse] = useState(() => getWarehouseById(warehouseId))
  const [editOpen, setEditOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const warehouseProducts = useMemo(() => {
    const all = listProductStockSummaries()
    return all
      .map((p) => {
        const bal = p.warehouseBalances.find((b) => b.warehouseId === warehouseId)
        return bal ? { ...p, ...bal } : null
      })
      .filter(Boolean)
  }, [warehouseId])

  if (!warehouse) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Warehouse not found</p>
          <Link to={`${basePath}/warehouses`}>
            <Button variant="outline">Back to Warehouses</Button>
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        badge={
          <div className="flex gap-2">
            <Badge tone={warehouse.status === 'Active' ? 'success' : 'neutral'} dot>
              {warehouse.status}
            </Badge>
            <Badge tone="info">{warehouse.type}</Badge>
          </div>
        }
        title={warehouse.name}
        description={`${warehouse.code} • ${warehouse.city}, ${warehouse.state} • Manager: ${warehouse.managerName}`}
        actions={
          <>
            <Link to={`${basePath}/warehouses`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Warehouses
              </Button>
            </Link>
            <PermissionGate requires={PERMISSIONS.WAREHOUSES_MANAGE}>
              <Button size="sm" onClick={() => setEditOpen(true)}>
                <Edit3 className="h-3.5 w-3.5" />
                Edit Warehouse
              </Button>
            </PermissionGate>
          </>
        }
      />

      <InventorySubNav basePath={basePath} />

      {notice && <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Utilization</p><p className="mt-1 font-mono text-2xl font-bold">{warehouse.utilizationPercent}%</p><p className="text-[11px] text-slate-400">{warehouse.totalPhysicalUnits} / {warehouse.capacity} units</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Available Stock</p><p className="mt-1 font-mono text-2xl font-bold text-teal-700">{warehouse.availableUnits}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Reserved / In Transit</p><p className="mt-1 font-mono text-2xl font-bold text-sky-700">{warehouse.reservedUnits} / {warehouse.inTransitUnits}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Stock Value</p><p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{formatCurrencyINR(warehouse.stockValue)}</p></CardContent></Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Facility Info</CardTitle></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 text-xs text-slate-600">
          <div><p className="font-semibold text-slate-900">Address</p><p className="mt-1">{warehouse.address}, {warehouse.city}, {warehouse.state} - {warehouse.pinCode}</p></div>
          <div><p className="font-semibold text-slate-900">Manager</p><p className="mt-1">{warehouse.managerName}</p><p className="font-mono">{warehouse.contactNumber}</p></div>
          <div><p className="font-semibold text-slate-900">Email</p><p className="mt-1">{warehouse.email}</p></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Warehouse Stock</CardTitle></CardHeader>
        <CardContent>
          {warehouseProducts.length === 0 ? (
            <p className="py-6 text-center text-xs text-slate-500">No stock stored in this warehouse.</p>
          ) : (
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>SKU</TableHeaderCell>
                <TableHeaderCell className="text-right">Available</TableHeaderCell>
                <TableHeaderCell className="text-right">Reserved</TableHeaderCell>
                <TableHeaderCell className="text-right">Damaged</TableHeaderCell>
                <TableHeaderCell className="text-right">In Transit</TableHeaderCell>
                <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
              </TableHead>
              <TableBody>
                {warehouseProducts.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell><Link to={`${basePath}/movements/stock/${p.id}`} className="text-xs font-semibold text-teal-700 hover:underline">{p.name}</Link></TableCell>
                    <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold text-teal-700">{p.availableQty}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{p.reservedQty}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-rose-600">{p.damagedQty}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-indigo-600">{p.inTransitQty}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(p.stockValue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Warehouse Activity History</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {(warehouse.activities || []).map((a) => (
            <div key={a.id} className="flex justify-between rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs">
              <div><p className="font-semibold text-slate-900">{a.action}</p><p className="text-slate-600">{a.detail}</p></div>
              <span className="text-slate-400">{a.actor}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      <WarehouseFormModal
        key={`det-wh-${warehouse.id}-${editOpen}`}
        open={editOpen}
        warehouse={warehouse}
        existingWarehouses={listWarehouses()}
        onClose={() => setEditOpen(false)}
        onSave={(payload) => {
          const updated = updateWarehouse(warehouse.id, payload, user?.fullName)
          setWarehouse(updated)
          setEditOpen(false)
          setNotice(`Updated warehouse "${updated.name}".`)
        }}
      />
    </div>
  )
}
