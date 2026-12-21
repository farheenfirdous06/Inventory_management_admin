import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Edit3, Eye, Mail, MapPin, Phone, Plus, Power, Search, Trash2, Users } from 'lucide-react'
import { PermissionGate } from '@/components/PermissionGate'
import { CustomerFormModal } from '@/components/sales/CustomerFormModal'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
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
import { CUSTOMER_STATUSES, CUSTOMER_TYPES } from '@/data/mockCustomers'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import {
  deleteCustomer,
  listCustomers,
  toggleCustomerStatus,
} from '@/services/customerService'

export function CustomersPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [customers, setCustomers] = useState(() => listCustomers())
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [typeFilter, setTypeFilter] = useState('All')

  const [formOpen, setFormOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [notice, setNotice] = useState('')
  const [errorBanner, setErrorBanner] = useState('')

  const reload = () => setCustomers(listCustomers())

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return customers.filter((c) => {
      const matchSearch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'All' || c.status === statusFilter
      const matchType = typeFilter === 'All' || c.customerType === typeFilter
      return matchSearch && matchStatus && matchType
    })
  }, [customers, searchQuery, statusFilter, typeFilter])

  const handleConfirmDelete = () => {
    if (!deleteTarget) return
    try {
      const res = deleteCustomer(deleteTarget.id)
      reload()
      setDeleteTarget(null)
      setNotice(`Deleted customer "${res.deletedName}".`)
    } catch (err) {
      setErrorBanner(err.message)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customers"
        description="Manage buyers, contacts, and balances."
        actions={
          <PermissionGate requires={PERMISSIONS.CUSTOMERS_CREATE}>
            <Button
              size="sm"
              onClick={() => {
                setEditingCustomer(null)
                setFormOpen(true)
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              Add Customer
            </Button>
          </PermissionGate>
        }
      />

      <SalesSubNav basePath={basePath} />

      {notice && (
        <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />
      )}
      {errorBanner && (
        <AlertBanner tone="error" message={errorBanner} onDismiss={() => setErrorBanner('')} />
      )}

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customers by name, code, email, or phone..."
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px]"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by customer type"
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
          >
            <option value="All">All Types</option>
            {CUSTOMER_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
          >
            <option value="All">All Statuses</option>
            {CUSTOMER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="p-10 text-center space-y-2">
            <Users className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">No customers found</p>
          </CardContent>
        </Card>
      ) : (
        <Table>
          <TableHead>
            <TableHeaderCell>Customer</TableHeaderCell>
            <TableHeaderCell>Code</TableHeaderCell>
            <TableHeaderCell>Type</TableHeaderCell>
            <TableHeaderCell>Contact</TableHeaderCell>
            <TableHeaderCell>Location</TableHeaderCell>
            <TableHeaderCell>GSTIN</TableHeaderCell>
            <TableHeaderCell className="text-right">Orders</TableHeaderCell>
            <TableHeaderCell className="text-right">Total Purchases</TableHeaderCell>
            <TableHeaderCell className="text-right">Outstanding</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-right">Actions</TableHeaderCell>
          </TableHead>
          <TableBody>
            {filtered.map((cus) => (
              <TableRow key={cus.id}>
                <TableCell className="min-w-[180px]">
                  <Link
                    to={`${basePath}/sales/customers/${cus.id}`}
                    className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                  >
                    {cus.name}
                  </Link>
                  {cus.companyName && (
                    <p className="text-[11px] text-slate-400 truncate">{cus.companyName}</p>
                  )}
                </TableCell>
                <TableCell className="font-mono text-xs">{cus.code}</TableCell>
                <TableCell>
                  <Badge tone="info">{cus.customerType}</Badge>
                </TableCell>
                <TableCell className="text-xs">
                  <p className="flex items-center gap-1 text-slate-700">
                    <Mail className="h-3 w-3 text-slate-400" />
                    {cus.email}
                  </p>
                  <p className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                    <Phone className="h-3 w-3 text-slate-400" />
                    {cus.phone}
                  </p>
                </TableCell>
                <TableCell className="text-xs text-slate-600 whitespace-nowrap">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3 text-slate-400" />
                    {cus.locationLabel}
                  </span>
                </TableCell>
                <TableCell className="font-mono text-xs text-slate-700">
                  {cus.gstin || '—'}
                </TableCell>
                <TableCell className="text-right font-mono text-xs">{cus.orderCount}</TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold">
                  {formatCurrencyINR(cus.totalPurchases)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold text-amber-700">
                  {formatCurrencyINR(cus.outstandingBalance)}
                </TableCell>
                <TableCell>
                  <Badge tone={cus.status === 'Active' ? 'success' : 'neutral'} dot>
                    {cus.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <Link
                      to={`${basePath}/sales/customers/${cus.id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="View profile"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <PermissionGate requires={PERMISSIONS.CUSTOMERS_EDIT}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingCustomer(cus)
                          setFormOpen(true)
                        }}
                        title="Edit customer"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = toggleCustomerStatus(cus.id)
                          reload()
                          setNotice(`Customer "${updated.name}" is now ${updated.status}.`)
                        }}
                        title="Toggle status"
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-amber-50 hover:text-amber-700 cursor-pointer"
                      >
                        <Power className="h-3.5 w-3.5" />
                      </button>
                    </PermissionGate>
                    <PermissionGate requires={PERMISSIONS.CUSTOMERS_DELETE}>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(cus)}
                        title="Delete customer"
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

      <CustomerFormModal
        key={`cus-mod-${editingCustomer?.id || 'new'}-${formOpen}`}
        open={formOpen}
        customer={editingCustomer}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          reload()
          setFormOpen(false)
          setNotice(
            editingCustomer
              ? `Updated customer "${saved.name}".`
              : `Added customer "${saved.name}" (${saved.code}).`,
          )
        }}
      />

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Customer"
        description={deleteTarget ? `${deleteTarget.name} (${deleteTarget.code})` : ''}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            {deleteTarget?.orderCount > 0 ? (
              <Button
                variant="secondary"
                onClick={() => {
                  const updated = toggleCustomerStatus(deleteTarget.id)
                  reload()
                  setDeleteTarget(null)
                  setNotice(`Marked "${updated.name}" as ${updated.status} to preserve history.`)
                }}
              >
                Deactivate Instead
              </Button>
            ) : (
              <Button variant="danger" onClick={handleConfirmDelete}>
                Confirm Delete
              </Button>
            )}
          </>
        }
      >
        {deleteTarget && (
          <p className="text-xs text-slate-600">
            {deleteTarget.orderCount > 0
              ? `"${deleteTarget.name}" has ${deleteTarget.orderCount} sales order(s). Deletion is blocked to preserve invoice and order history; you can deactivate this customer instead.`
              : `Are you sure you want to permanently delete "${deleteTarget.name}"?`}
          </p>
        )}
      </Modal>
    </div>
  )
}
