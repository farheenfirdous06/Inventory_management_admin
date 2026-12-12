import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Receipt, Search } from 'lucide-react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Modal,
  Skeleton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { usePermission } from '@/hooks/usePermission'

const STATUS_TONE = {
  Received: 'success',
  Completed: 'success',
  Dispatched: 'brand',
  'In Transit': 'info',
  Processing: 'info',
  Pending: 'warning',
}

const TX_STATUS_FILTERS = ['All', 'Completed', 'Pending', 'In Transit', 'Processing']

function TransactionTableSkeleton() {
  return (
    <div className="space-y-2.5 p-4">
      {[1, 2, 3, 4].map((idx) => (
        <Skeleton key={idx} className="h-10 w-full rounded-lg" />
      ))}
    </div>
  )
}

function EmptyTransactions({ label }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 text-center">
      <Receipt className="h-6 w-6 text-slate-400" />
      <p className="mt-2 text-xs font-semibold text-slate-700">{label}</p>
      <p className="mt-1 text-[11px] text-slate-500">
        Adjust the selected date range or search query to inspect records.
      </p>
    </div>
  )
}

export function RecentTransactionsSection({
  purchases = [],
  sales = [],
  basePath = '/admin',
  loading,
}) {
  const { can } = usePermission()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedTx, setSelectedTx] = useState(null)

  const filteredPurchases = useMemo(() => {
    const q = search.trim().toLowerCase()
    return purchases.filter((p) => {
      const matchesStatus = statusFilter === 'All' || p.status === statusFilter
      const matchesSearch =
        !q ||
        p.id.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.status.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [purchases, search, statusFilter])

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase()
    return sales.filter((s) => {
      const matchesStatus = statusFilter === 'All' || s.status === statusFilter
      const matchesSearch =
        !q ||
        s.id.toLowerCase().includes(q) ||
        s.customer.toLowerCase().includes(q) ||
        s.status.toLowerCase().includes(q)
      return matchesStatus && matchesSearch
    })
  }, [sales, search, statusFilter])

  const canViewOrders = can(PERMISSIONS.ORDERS_VIEW)
  const canViewMovements = can(PERMISSIONS.MOVEMENTS_VIEW)

  return (
    <section id="recent-transactions" aria-label="Recent transactions" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-slate-950">
            Recent Transactions
          </h2>
          <p className="text-xs text-slate-500">
            Click any purchase or sales row to inspect order details
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <div className="flex flex-wrap items-center gap-1">
            {TX_STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-slate-950 text-white'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:w-56">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, partner..."
              aria-label="Search recent transactions"
              className="h-9 w-full rounded-[10px] border border-slate-200 bg-white pl-8.5 pr-3 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:border-slate-900 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* Recent Purchases */}
        <Card className="transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-base">Recent Purchases</CardTitle>
              <CardDescription>Supplier replenishment orders</CardDescription>
            </div>
            {canViewOrders && (
              <Link
                to={`${basePath}/orders`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </CardHeader>
          <CardContent className="pt-0">
            {loading ? (
              <TransactionTableSkeleton />
            ) : filteredPurchases.length === 0 ? (
              <EmptyTransactions label="No purchases match the active filters" />
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>ID</TableHeaderCell>
                  <TableHeaderCell>Supplier</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                  <TableHeaderCell className="text-right">Status</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {filteredPurchases.map((po) => (
                    <TableRow
                      key={po.id}
                      className="cursor-pointer"
                    >
                      <TableCell className="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTx({
                              kind: 'Purchase Order',
                              id: po.id,
                              partnerLabel: 'Supplier',
                              partner: po.supplier,
                              date: `${po.date} • ${po.timeSlot}`,
                              units: `${po.items} units`,
                              amount: po.amount,
                              status: po.status,
                            })
                          }
                          className="text-left hover:text-teal-700 hover:underline cursor-pointer"
                        >
                          {po.id}
                        </button>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-700 max-w-[150px] truncate">
                        {po.supplier}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {po.date}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatCurrencyINR(po.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge tone={STATUS_TONE[po.status] || 'neutral'}>
                          {po.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Recent Sales */}
        <Card className="transition-all duration-200 hover:border-slate-300 hover:shadow-md hover:shadow-slate-900/5">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="text-base">Recent Sales</CardTitle>
              <CardDescription>Customer fulfillment &amp; dispatches</CardDescription>
            </div>
            {canViewMovements && (
              <Link
                to={`${basePath}/movements`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition-colors hover:text-teal-800"
              >
                View All
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </CardHeader>
          <CardContent className="pt-0">
            {loading ? (
              <TransactionTableSkeleton />
            ) : filteredSales.length === 0 ? (
              <EmptyTransactions label="No sales match the active filters" />
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>ID</TableHeaderCell>
                  <TableHeaderCell>Customer</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                  <TableHeaderCell className="text-right">Status</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {filteredSales.map((sale) => (
                    <TableRow key={sale.id} className="cursor-pointer">
                      <TableCell className="font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedTx({
                              kind: 'Sales Order',
                              id: sale.id,
                              partnerLabel: 'Customer',
                              partner: sale.customer,
                              date: `${sale.date} • ${sale.timeSlot}`,
                              units: `${sale.units} units (${sale.sku})`,
                              amount: sale.amount,
                              status: sale.status,
                            })
                          }
                          className="text-left hover:text-teal-700 hover:underline cursor-pointer"
                        >
                          {sale.id}
                        </button>
                      </TableCell>
                      <TableCell className="text-xs font-medium text-slate-700 max-w-[150px] truncate">
                        {sale.customer}
                      </TableCell>
                      <TableCell className="text-xs text-slate-500 whitespace-nowrap">
                        {sale.date}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold tabular-nums text-slate-900 whitespace-nowrap">
                        {formatCurrencyINR(sale.amount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge tone={STATUS_TONE[sale.status] || 'neutral'}>
                          {sale.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      <Modal
        open={Boolean(selectedTx)}
        onClose={() => setSelectedTx(null)}
        title={selectedTx ? `${selectedTx.kind} • ${selectedTx.id}` : ''}
        description="Transaction summary snapshot"
        footer={<Button onClick={() => setSelectedTx(null)}>Close</Button>}
      >
        {selectedTx && (
          <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">{selectedTx.partnerLabel}</span>
              <span className="font-semibold text-slate-900">{selectedTx.partner}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Date &amp; Time</span>
              <span className="font-medium text-slate-800">{selectedTx.date}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Volume</span>
              <span className="font-medium text-slate-800">{selectedTx.units}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <Badge tone={STATUS_TONE[selectedTx.status] || 'neutral'}>
                {selectedTx.status}
              </Badge>
            </div>
            <div className="flex items-center justify-between border-t border-slate-200/80 pt-2.5">
              <span className="font-medium text-slate-600">Total Amount</span>
              <span className="text-sm font-semibold tabular-nums text-slate-950">
                {formatCurrencyINR(selectedTx.amount)}
              </span>
            </div>
          </div>
        )}
      </Modal>
    </section>
  )
}
