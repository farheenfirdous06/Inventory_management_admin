import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download, Eye, FileSpreadsheet, Search } from 'lucide-react'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
import {
  Badge,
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
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { INVOICE_STATUSES } from '@/data/mockSales'
import { useAuth } from '@/hooks/useAuth'
import { downloadInvoiceDocument, listInvoices } from '@/services/salesService'
import { getInvoiceStatusTone } from '@/utils/salesValidation'

export function InvoicesPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [invoices] = useState(() => listInvoices())
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return invoices.filter((inv) => {
      const matchSearch =
        !q ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.orderNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q)
      const matchStatus = statusFilter === 'All' || inv.status === statusFilter
      return matchSearch && matchStatus
    })
  }, [invoices, searchQuery, statusFilter])

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Invoices (GST)"
        description="View, print, and track customer GST invoices."
      />

      <SalesSubNav basePath={basePath} />

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by invoice #, order #, or customer..."
              className="h-9 w-full rounded-[10px] border border-slate-200/90 bg-slate-50/70 pl-9 pr-3 text-[13px]"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by invoice status"
            className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
          >
            <option value="All">All Invoice Statuses</option>
            {INVOICE_STATUSES.map((s) => (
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
            <FileSpreadsheet className="mx-auto h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-900">No invoices found</p>
          </CardContent>
        </Card>
      ) : (
        <Table>
          <TableHead>
            <TableHeaderCell>Invoice #</TableHeaderCell>
            <TableHeaderCell>Order #</TableHeaderCell>
            <TableHeaderCell>Customer</TableHeaderCell>
            <TableHeaderCell>Invoice Date</TableHeaderCell>
            <TableHeaderCell>Due Date</TableHeaderCell>
            <TableHeaderCell className="text-right">Grand Total</TableHeaderCell>
            <TableHeaderCell className="text-right">Paid</TableHeaderCell>
            <TableHeaderCell className="text-right">Outstanding</TableHeaderCell>
            <TableHeaderCell>Status</TableHeaderCell>
            <TableHeaderCell className="text-right">Actions</TableHeaderCell>
          </TableHead>
          <TableBody>
            {filtered.map((inv) => (
              <TableRow key={inv.id}>
                <TableCell>
                  <Link
                    to={`${basePath}/sales/invoices/${inv.id}`}
                    className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                  >
                    {inv.invoiceNumber}
                  </Link>
                </TableCell>
                <TableCell>
                  <Link
                    to={`${basePath}/sales/${inv.salesOrderId}`}
                    className="font-mono text-xs text-slate-700 hover:underline"
                  >
                    {inv.orderNumber}
                  </Link>
                </TableCell>
                <TableCell className="text-xs font-medium text-slate-900">
                  {inv.customerName}
                  {inv.customerGstin && (
                    <p className="font-mono text-[10px] text-slate-400">{inv.customerGstin}</p>
                  )}
                </TableCell>
                <TableCell className="text-xs text-slate-600">{inv.invoiceDate}</TableCell>
                <TableCell className="text-xs text-slate-600">{inv.dueDate}</TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold">
                  {formatCurrencyINR(inv.grandTotal)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs text-emerald-700">
                  {formatCurrencyINR(inv.amountPaid || 0)}
                </TableCell>
                <TableCell className="text-right font-mono text-xs font-semibold text-amber-700">
                  {formatCurrencyINR(inv.outstandingAmount || 0)}
                </TableCell>
                <TableCell>
                  <Badge tone={getInvoiceStatusTone(inv.status)} dot>
                    {inv.status}
                  </Badge>
                </TableCell>
                <TableCell className="text-right whitespace-nowrap">
                  <div className="inline-flex items-center gap-1">
                    <Link
                      to={`${basePath}/sales/invoices/${inv.id}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50"
                      title="View GST Invoice"
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => downloadInvoiceDocument(inv)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                      title="Download Invoice"
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </div>
  )
}
