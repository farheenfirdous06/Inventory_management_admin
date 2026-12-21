import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Edit3, Eye, MapPin, Plus, Power, Search, Trash2, Warehouse } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { InventorySubNav } from '@/components/inventory/InventorySubNav'
import { WarehouseFormModal } from '@/components/inventory/WarehouseFormModal'
import {
  AlertBanner,
  Badge,
  Button,
  Card,
  CardContent,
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
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { WAREHOUSE_STATUSES, WAREHOUSE_TYPES } from '@/data/mockWarehouses'
import { useAuth } from '@/hooks/useAuth'
import {
  createWarehouse,
  deleteWarehouse,
  listWarehouses,
  toggleWarehouseStatus,
  updateWarehouse,
} from '@/services/warehouseService'

export function WarehousesPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [warehouses, setWarehouses] = useState(() => listWarehouses())
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('All')
  const [statusFilter, setStatusFilter] = useState('All')

  const [formOpen, setFormOpen] = useState(false)
  const [editingWh, setEditingWh] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState('')
  const [errorBanner, setErrorBanner] = useState('')

  const reload = () => setWarehouses(listWarehouses())

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return warehouses.filter((w) => {
      const matchSearch =
        !q ||
        w.name.toLowerCase().includes(q) ||
        w.code.toLowerCase().includes(q) ||
        w.city.toLowerCase().includes(q) ||
        w.managerName.toLowerCase().includes(q)
      const matchType = typeFilter === 'All' || w.type === typeFilter
      const matchStatus = statusFilter === 'All' || w.status === statusFilter
      return matchSearch && matchType && matchStatus
    })
  }, [warehouses, searchQuery, typeFilter, statusFilter])

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    try {
      const res = deleteWarehouse(deleteTarget.id)
      reload()
      setDeleteTarget(null)
      setNotice(`Deleted warehouse "${res.deletedName}".`)
    } catch (err) {
      setErrorBanner(err.message)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Warehouses"
        description="Manage storage hubs and locations."
        actions={
          <PermissionGate requires={PERMISSIONS.WAREHOUSES_MANAGE}>
            <Button
              size="sm"
              onClick={() => {
                setEditingWh(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Warehouse
            </Button>
          </PermissionGate>
        }
      />

      <InventorySubNav basePath={basePath} />

      {notice && <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}
      {errorBanner && <AlertBanner tone="error" message={errorBanner} onDismiss={() => setErrorBanner('')} />}

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by warehouse name, code, city, or manager..."
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by warehouse type"
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
          >
            <option value="All">All Types</option>
            {WAREHOUSE_TYPES.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
          >
            <option value="All">All Statuses</option>
            {WAREHOUSE_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <Warehouse className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">No warehouses found</p>
          </CardContent>
        </Card>
      ) : (
        <Table>
          <TableHead>
            <TableHeaderCell>Warehouse</TableHeaderCell>
            <TableHeaderCell>Code</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
            <TableHeaderCell>Manager & Contact</TableHeaderCell>
            <TableHeaderCell>Location</TableHeaderCell>
            <TableHeaderCell className="text-right">Capacity / Util.</TableHeaderCell>
            <TableHeaderCell className="text-right">Available Units</TableHeaderCell>
            <TableHeaderCell className="text-right">Stock Value</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-right">Actions</TableHeaderCell>
          </TableHead>
          <TableBody>
            {filtered.map((wh) => (
              <TableRow key={wh.id}>
                <TableCell className="min-w-[180px]">
                  <Link
                    to={`${basePath}/warehouses/${wh.id}`}
                    className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                  >
                    {wh.name}
                  </Link>
                  <p className="text-[11px] text-slate-400">{wh.skuCount} active SKUs</p>
                </TableCell>
                <TableCell className="font-mono text-xs font-semibold">{wh.code}</TableCell>
                <TableCell><Badge tone="info">{wh.type}</Badge></TableCell>
                <TableCell className="text-xs">
                  <p className="font-medium text-slate-900">{wh.managerName}</p>
                  <p className="font-mono text-[11px] text-slate-500">{wh.contactNumber}</p>
                </TableCell>
                <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    {wh.city}, {wh.state}
                  </span>
                </TableCell>
                <TableCell className="text-right font-mono text-xs">
                  {wh.totalPhysicalUnits} / {wh.capacity} ({wh.utilizationPercent}%)
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-bold text-teal-700">
                  {wh.availableUnits}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold">
                  {formatCurrencyINR(wh.stockValue)}
                </TableCell>
                <TableCell>
                  <Badge tone={wh.status === 'Active' ? 'success' : 'neutral'} dot>
                    {wh.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <Link
                      to={`${basePath}/warehouses/${wh.id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="View warehouse"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <PermissionGate requires={PERMISSIONS.WAREHOUSES_MANAGE}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWh(wh)
                          setFormOpen(true)
                        }}
                        title="Edit warehouse"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = toggleWarehouseStatus(wh.id, user?.fullName)
                          reload()
                          setNotice(`Warehouse "${updated.name}" is now ${updated.status}.`)
                        }}
                        title="Activate / Deactivate"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(wh)}
                        title="Delete warehouse"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <WarehouseFormModal
        key={`wh-mod-${editingWh?.id || 'new'}-${formOpen}`}
        open={formOpen}
        warehouse={editingWh}
        existingWarehouses={warehouses}
        onClose={() => setFormOpen(false)}
        onSave={(payload) => {
          const saved = editingWh
            ? updateWarehouse(editingWh.id, payload, user?.fullName)
            : createWarehouse(payload, user?.fullName)
          reload()
          setFormOpen(false)
          setNotice(
            editingWh
              ? `Updated warehouse "${saved.name}".`
              : `Created warehouse "${saved.name}" (${saved.code}).`,
          )
        }}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Warehouse"
        description={deleteTarget ? `${deleteTarget.name} (${deleteTarget.code})` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            {deleteTarget?.hasHistory || deleteTarget?.totalPhysicalUnits > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const updated = toggleWarehouseStatus(deleteTarget.id, user?.fullName)
                  reload()
                  setDeleteTarget(null)
                  setNotice(`Marked "${updated.name}" as ${updated.status} to preserve stock records.`)
                }}
              >
                Deactivate Instead
              </Button>
            ) : (
              <Button variant="danger" onClick={handleConfirmDelete}>Confirm Delete</Button>
            )}
          </>
        }
      >
        {deleteTarget && (
          <p className="text-xs text-slate-600">
            {deleteTarget.hasHistory || deleteTarget.totalPhysicalUnits > 0
              ? `"${deleteTarget.name}" holds stock (${deleteTarget.totalPhysicalUnits} units) or historical movement records. Deletion is blocked; deactivate instead.`
              : `Permanently delete warehouse "${deleteTarget.name}"?`}
          </p>
        )}
      </Modal>
    </div>
  )
}
