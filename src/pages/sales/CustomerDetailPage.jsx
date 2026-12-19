import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Edit3 } from 'lucide-react'
import { CustomerFormModal } from '@/components/sales/CustomerFormModal'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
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
import { formatCurrencyINR } from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import {
  getCustomerById,
  getCustomerInvoices,
  getCustomerOrders,
} from '@/services/customerService'
import { getPaymentStatusTone } from '@/utils/purchaseValidation'
import { getInvoiceStatusTone, getSoStatusTone } from '@/utils/salesValidation'

export function CustomerDetailPage() {
  const { customerId } = useParams()
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'

  const [customer, setCustomer] = useState(() => getCustomerById(customerId))
  const [orders, setOrders] = useState(() => getCustomerOrders(customerId))
  const [invoices, setInvoices] = useState(() => getCustomerInvoices(customerId))
  const [editOpen, setEditOpen] = useState(false)
  const [notice, setNotice] = useState('')

  const refresh = () => {
    setCustomer(getCustomerById(customerId))
    setOrders(getCustomerOrders(customerId))
    setInvoices(getCustomerInvoices(customerId))
  }

  if (!customer) {
    return (
      <Card>
        <CardContent className="p-8 text-center space-y-3">
          <p className="text-base font-semibold">Customer not found</p>
          <Link to={`${basePath}/sales/customers`}>
            <Button variant="outline">Back to Customers</Button>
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
            <Badge tone={customer.status === 'Active' ? 'success' : 'neutral'} dot>
              {customer.status}
            </Badge>
            <Badge tone="info">{customer.customerType}</Badge>
          </div>
        }
        title={customer.name}
        description={`${customer.code} • ${customer.locationLabel} • Total Purchases: ${formatCurrencyINR(customer.totalPurchases)}`}
        actions={
          <>
            <Link to={`${basePath}/sales/customers`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                All Customers
              </Button>
            </Link>
            <Button size="sm" onClick={() => setEditOpen(true)}>
              <Edit3 className="h-3.5 w-3.5" />
              Edit Customer
            </Button>
          </>
        }
      />

      <SalesSubNav basePath={basePath} />

      {notice && <AlertBanner tone="success" message={notice} onDismiss={() => setNotice('')} />}

      <div className="grid gap-5 md:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Purchases</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-950">
              {formatCurrencyINR(customer.totalPurchases)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Amount Collected</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
              {formatCurrencyINR(customer.totalPaid)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Outstanding Balance</p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-700">
              {formatCurrencyINR(customer.outstandingBalance)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Orders / Invoices</p>
            <p className="mt-1 font-mono text-2xl font-bold text-teal-700">
              {customer.orderCount} / {customer.invoiceCount}
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Customer Profile & Addresses</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3 text-xs text-slate-600">
          <div>
            <p className="font-semibold text-slate-900">Contact & Tax</p>
            <p className="mt-1">{customer.email}</p>
            <p className="font-mono">{customer.phone}</p>
            <p className="mt-1 font-mono">GSTIN: {customer.gstin || '—'}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Billing Address</p>
            <p className="mt-1">{customer.billingAddress || '—'}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-900">Shipping Address</p>
            <p className="mt-1">{customer.shippingAddress || '—'}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sales Order History</CardTitle>
          </CardHeader>
          <CardContent>
            {orders.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No sales orders yet.</p>
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>Order #</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell className="text-right">Total</TableHeaderCell>
                  <TableHeaderCell>Payment</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {orders.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>
                        <Link
                          to={`${basePath}/sales/${o.id}`}
                          className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                        >
                          {o.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs">{o.orderDate}</TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold">
                        {formatCurrencyINR(o.pricing?.grandTotal || 0)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={getPaymentStatusTone(o.paymentStatus)} dot>
                          {o.paymentStatus}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge tone={getSoStatusTone(o.status)} dot>
                          {o.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            {invoices.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No invoices generated yet.</p>
            ) : (
              <Table>
                <TableHead>
                  <TableHeaderCell>Invoice #</TableHeaderCell>
                  <TableHeaderCell>Date</TableHeaderCell>
                  <TableHeaderCell className="text-right">Amount</TableHeaderCell>
                  <TableHeaderCell className="text-right">Outstanding</TableHeaderCell>
                  <TableHeaderCell>Status</TableHeaderCell>
                </TableHead>
                <TableBody>
                  {invoices.map((inv) => (
                    <TableRow key={inv.id}>
                      <TableCell>
                        <Link
                          to={`${basePath}/sales/invoices/${inv.id}`}
                          className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                        >
                          {inv.invoiceNumber}
                        </Link>
                      </TableCell>
                      <TableCell className="text-xs">{inv.invoiceDate}</TableCell>
                      <TableCell className="text-right font-mono text-xs font-semibold">
                        {formatCurrencyINR(inv.pricing?.grandTotal || 0)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-amber-700">
                        {formatCurrencyINR(inv.outstandingAmount || 0)}
                      </TableCell>
                      <TableCell>
                        <Badge tone={getInvoiceStatusTone(inv.status)} dot>
                          {inv.status}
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

      <CustomerFormModal
        key={`det-cus-${customer.id}-${editOpen}`}
        open={editOpen}
        customer={customer}
        onClose={() => setEditOpen(false)}
        onSaved={(saved) => {
          refresh()
          setEditOpen(false)
          setNotice(`Updated customer "${saved.name}".`)
        }}
      />
    </div>
  )
}
