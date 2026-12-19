import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Download } from 'lucide-react'
import { SalesRevenueTrendCard } from '@/components/sales/SalesCharts'
import { SalesSubNav } from '@/components/sales/SalesSubNav'
import {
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
import { listCustomers } from '@/services/customerService'
import { exportReportRowsToCsv } from '@/services/purchaseService'
import { getSalesReports } from '@/services/salesService'
import { getPaymentStatusTone } from '@/utils/purchaseValidation'
import { getReturnStatusTone } from '@/utils/salesValidation'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: 'today', label: 'Daily (Today)' },
  { value: '7d', label: 'Weekly (7 Days)' },
  { value: 'month', label: 'Monthly' },
  { value: 'custom', label: 'Custom Range' },
]

export function SalesReportsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const customers = useMemo(() => listCustomers(), [])

  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('2026-11-01')
  const [customEnd, setCustomEnd] = useState('2026-12-31')
  const [customerFilter, setCustomerFilter] = useState('All')
  const [activeTab, setActiveTab] = useState('period')

  const report = useMemo(
    () =>
      getSalesReports({
        dateRange,
        customStart,
        customEnd,
        customerId: customerFilter,
      }),
    [dateRange, customStart, customEnd, customerFilter],
  )

  const handleExport = () => {
    if (activeTab === 'period') {
      exportReportRowsToCsv(
        ['Period', 'Orders', 'Units', 'Revenue', 'Collected'],
        report.monthlyReport.map((r) => [r.label, r.orders, r.units, r.revenue, r.collected]),
        'sales-period-report.csv',
      )
    } else if (activeTab === 'customer') {
      exportReportRowsToCsv(
        ['Customer', 'Code', 'Orders', 'Units', 'Revenue', 'Collected', 'Outstanding'],
        report.customerWise.map((c) => [c.customerName, c.customerCode, c.orders, c.units, c.revenue, c.paid, c.outstanding]),
        'customer-wise-sales-report.csv',
      )
    } else if (activeTab === 'product') {
      exportReportRowsToCsv(
        ['Product', 'SKU', 'Category', 'Units Sold', 'Returned', 'Revenue'],
        report.productWise.map((p) => [p.productName, p.sku, p.categoryName, p.unitsSold, p.returnedQty, p.revenue]),
        'product-wise-sales-report.csv',
      )
    } else if (activeTab === 'category') {
      exportReportRowsToCsv(
        ['Category', 'Units Sold', 'Revenue'],
        report.categoryWise.map((c) => [c.categoryName, c.unitsSold, c.revenue]),
        'category-wise-sales-report.csv',
      )
    } else if (activeTab === 'salesperson') {
      exportReportRowsToCsv(
        ['Salesperson', 'Orders', 'Units', 'Revenue', 'Collected'],
        report.salespersonWise.map((s) => [s.salesperson, s.orders, s.units, s.revenue, s.collected]),
        'salesperson-wise-sales-report.csv',
      )
    } else if (activeTab === 'collections') {
      exportReportRowsToCsv(
        ['Date', 'Order #', 'Customer', 'Method', 'Reference', 'Amount'],
        report.paymentCollections.map((p) => [p.date, p.orderNumber, p.customerName, p.method, p.referenceNumber, p.amount]),
        'payment-collection-report.csv',
      )
    } else if (activeTab === 'outstanding') {
      exportReportRowsToCsv(
        ['Order #', 'Customer', 'Grand Total', 'Paid', 'Outstanding', 'Payment Status'],
        report.outstandingOrders.map((o) => [o.orderNumber, o.customerName, o.grandTotal, o.amountPaid, o.remainingBalance, o.paymentStatus]),
        'outstanding-sales-report.csv',
      )
    } else {
      exportReportRowsToCsv(
        ['Return #', 'Order #', 'Customer', 'Date', 'Condition', 'Refund Amount', 'Status'],
        report.returnsReport.map((r) => [r.returnNumber, r.orderNumber, r.customerName, r.returnDate, r.condition, r.refundAmount, r.status]),
        'sales-returns-report.csv',
      )
    }
  }

  const tabs = [
    { id: 'period', label: 'Daily / Weekly / Monthly' },
    { id: 'customer', label: 'Customer-wise' },
    { id: 'product', label: 'Product-wise' },
    { id: 'category', label: 'Category-wise' },
    { id: 'salesperson', label: 'Salesperson-wise' },
    { id: 'collections', label: 'Payment Collections' },
    { id: 'outstanding', label: 'Outstanding Payments' },
    { id: 'returns', label: 'Sales Returns' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sales Reports"
        description="Sales trends, customer revenue, and payment reports."
        actions={
          <Button size="sm" onClick={handleExport}>
            <Download className="h-3.5 w-3.5" />
            Export Current Report
          </Button>
        }
      />

      <SalesSubNav basePath={basePath} />

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setDateRange(preset.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  dateRange === preset.value
                    ? 'bg-slate-950 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {dateRange === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                />
                <span className="text-xs text-slate-400">to</span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="h-9 rounded-lg border border-slate-200 px-2.5 text-xs"
                />
              </>
            )}
            <select
              value={customerFilter}
              onChange={(e) => setCustomerFilter(e.target.value)}
              aria-label="Filter report by customer"
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium"
            >
              <option value="All">All Customers</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Gross Revenue</p><p className="mt-1 font-mono text-2xl font-bold text-slate-950">{formatCurrencyINR(report.summary.grossRevenue)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Amount Collected</p><p className="mt-1 font-mono text-2xl font-bold text-emerald-700">{formatCurrencyINR(report.summary.collectedAmount)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Outstanding Receivables</p><p className="mt-1 font-mono text-2xl font-bold text-amber-700">{formatCurrencyINR(report.summary.outstandingAmount)}</p></CardContent></Card>
        <Card><CardContent className="p-4"><p className="text-xs text-slate-500">Total Refunds</p><p className="mt-1 font-mono text-2xl font-bold text-rose-700">{formatCurrencyINR(report.summary.refundTotal)}</p></CardContent></Card>
      </div>

      <SalesRevenueTrendCard
        data={report.monthlyReport}
        totalRevenue={report.summary.grossRevenue}
        title="Sales Trends & Analytics"
        description="Monthly revenue progression across selected range"
      />

      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              activeTab === tab.id ? 'bg-slate-950 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'period' && (
        <div className="grid gap-6 xl:grid-cols-3">
          {[
            { title: 'Daily Sales Report', rows: report.dailyReport },
            { title: 'Weekly Sales Report', rows: report.weeklyReport },
            { title: 'Monthly Sales Report', rows: report.monthlyReport },
          ].map((sec) => (
            <Card key={sec.title}>
              <CardHeader className="pb-2"><CardTitle className="text-base">{sec.title}</CardTitle></CardHeader>
              <CardContent>
                <Table>
                  <TableHead>
                    <TableHeaderCell>Period</TableHeaderCell>
                    <TableHeaderCell className="text-right">Orders</TableHeaderCell>
                    <TableHeaderCell className="text-right">Revenue</TableHeaderCell>
                  </TableHead>
                  <TableBody>
                    {sec.rows.map((r) => (
                      <TableRow key={r.key}>
                        <TableCell className="font-mono text-xs">{r.label}</TableCell>
                        <TableCell className="text-right font-mono text-xs">{r.orders}</TableCell>
                        <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(r.revenue)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {activeTab === 'customer' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Customer-wise Sales</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Customer</TableHeaderCell>
                <TableHeaderCell className="text-right">Orders</TableHeaderCell>
                <TableHeaderCell className="text-right">Units</TableHeaderCell>
                <TableHeaderCell className="text-right">Revenue</TableHeaderCell>
                <TableHeaderCell className="text-right">Collected</TableHeaderCell>
                <TableHeaderCell className="text-right">Outstanding</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.customerWise.map((c) => (
                  <TableRow key={c.customerId}>
                    <TableCell>
                      <Link to={`${basePath}/sales/customers/${c.customerId}`} className="text-xs font-semibold text-teal-700 hover:underline">
                        {c.customerName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs">{c.orders}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{c.units}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(c.revenue)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">{formatCurrencyINR(c.paid)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-amber-700">{formatCurrencyINR(c.outstanding)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'product' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Product-wise Sales</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>SKU</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Units Sold</TableHeaderCell>
                <TableHeaderCell className="text-right">Returned</TableHeaderCell>
                <TableHeaderCell className="text-right">Revenue</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.productWise.map((p) => (
                  <TableRow key={p.productId}>
                    <TableCell className="text-xs font-semibold">{p.productName}</TableCell>
                    <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                    <TableCell className="text-xs text-slate-600">{p.categoryName}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{p.unitsSold}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-rose-600">{p.returnedQty}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(p.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'category' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Category-wise Sales</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">Units Sold</TableHeaderCell>
                <TableHeaderCell className="text-right">Revenue</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.categoryWise.map((c) => (
                  <TableRow key={c.categoryName}>
                    <TableCell className="text-xs font-semibold">{c.categoryName}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{c.unitsSold}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(c.revenue)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'salesperson' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Salesperson-wise Sales</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Salesperson</TableHeaderCell>
                <TableHeaderCell className="text-right">Orders</TableHeaderCell>
                <TableHeaderCell className="text-right">Units</TableHeaderCell>
                <TableHeaderCell className="text-right">Revenue</TableHeaderCell>
                <TableHeaderCell className="text-right">Collected</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.salespersonWise.map((s) => (
                  <TableRow key={s.salesperson}>
                    <TableCell className="text-xs font-semibold">{s.salesperson}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{s.orders}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{s.units}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">{formatCurrencyINR(s.revenue)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">{formatCurrencyINR(s.collected)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'collections' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Payment Collection Report</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Order #</TableHeaderCell>
                <TableHeaderCell>Customer</TableHeaderCell>
                <TableHeaderCell>Method</TableHeaderCell>
                <TableHeaderCell>Reference</TableHeaderCell>
                <TableHeaderCell className="text-right">Amount</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.paymentCollections.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="text-xs">{p.date}</TableCell>
                    <TableCell className="font-mono text-xs font-semibold text-teal-700">{p.orderNumber}</TableCell>
                    <TableCell className="text-xs">{p.customerName}</TableCell>
                    <TableCell className="text-xs">{p.method}</TableCell>
                    <TableCell className="font-mono text-xs">{p.referenceNumber}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-emerald-700">{formatCurrencyINR(p.amount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'outstanding' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Outstanding Payment Report</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Order #</TableHeaderCell>
                <TableHeaderCell>Customer</TableHeaderCell>
                <TableHeaderCell className="text-right">Grand Total</TableHeaderCell>
                <TableHeaderCell className="text-right">Collected</TableHeaderCell>
                <TableHeaderCell className="text-right">Outstanding</TableHeaderCell>
                <TableHeaderCell>Payment Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.outstandingOrders.map((o) => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <Link to={`${basePath}/sales/${o.id}`} className="font-mono text-xs font-semibold text-teal-700 hover:underline">
                        {o.orderNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{o.customerName}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{formatCurrencyINR(o.grandTotal)}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">{formatCurrencyINR(o.amountPaid)}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold text-amber-700">{formatCurrencyINR(o.remainingBalance)}</TableCell>
                    <TableCell><Badge tone={getPaymentStatusTone(o.paymentStatus)} dot>{o.paymentStatus}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeTab === 'returns' && (
        <Card>
          <CardHeader><CardTitle className="text-base">Sales Return Report</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Return #</TableHeaderCell>
                <TableHeaderCell>Order #</TableHeaderCell>
                <TableHeaderCell>Customer</TableHeaderCell>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Condition</TableHeaderCell>
                <TableHeaderCell className="text-right">Refund</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.returnsReport.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell className="font-mono text-xs font-semibold">{r.returnNumber}</TableCell>
                    <TableCell className="font-mono text-xs text-teal-700">{r.orderNumber}</TableCell>
                    <TableCell className="text-xs">{r.customerName}</TableCell>
                    <TableCell className="text-xs">{r.returnDate}</TableCell>
                    <TableCell className="text-xs">{r.condition}</TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-rose-700">{formatCurrencyINR(r.refundAmount)}</TableCell>
                    <TableCell><Badge tone={getReturnStatusTone(r.status)} dot>{r.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
