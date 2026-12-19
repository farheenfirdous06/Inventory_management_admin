import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Download } from 'lucide-react'
import {
  PurchaseTrendChartCard,
  SupplierSpendChartCard,
} from '@/components/purchases/PurchaseCharts'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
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
  exportReportRowsToCsv,
  getPurchaseReports,
} from '@/services/purchaseService'
import { listSuppliers } from '@/services/supplierService'
import {
  getPaymentStatusTone,
  getPoStatusTone,
} from '@/utils/purchaseValidation'

const DATE_PRESETS = [
  { value: 'all', label: 'All Time' },
  { value: '7d', label: 'Last 7 Days' },
  { value: '30d', label: 'Last 30 Days' },
  { value: 'month', label: 'This Month' },
  { value: 'custom', label: 'Custom Range' },
]

export function PurchaseReportsPage() {
  const { user } = useAuth()
  const basePath = user?.assignedRole?.homePath || '/admin'
  const suppliers = useMemo(() => listSuppliers(), [])

  const [dateRange, setDateRange] = useState('all')
  const [customStart, setCustomStart] = useState('2026-11-01')
  const [customEnd, setCustomEnd] = useState('2026-12-18')
  const [supplierFilter, setSupplierFilter] = useState('All')
  const [activeReportTab, setActiveReportTab] = useState('supplier')

  const report = useMemo(
    () =>
      getPurchaseReports({
        dateRange,
        customStart,
        customEnd,
        supplierId: supplierFilter,
      }),
    [dateRange, customStart, customEnd, supplierFilter],
  )

  const handleExportCurrentReport = () => {
    if (activeReportTab === 'supplier') {
      exportReportRowsToCsv(
        ['Supplier', 'Code', 'Orders', 'Ordered Qty', 'Received Qty', 'Total Spend', 'Paid', 'Outstanding'],
        report.supplierWise.map((s) => [
          s.supplierName,
          s.supplierCode,
          s.orderCount,
          s.totalQty,
          s.receivedQty,
          s.totalAmount,
          s.paidAmount,
          s.outstandingAmount,
        ]),
        'supplier-wise-purchase-report.csv',
      )
    } else if (activeReportTab === 'product') {
      exportReportRowsToCsv(
        ['Product', 'SKU', 'Category', 'Orders', 'Ordered Qty', 'Received Qty', 'Pending Qty', 'Total Spend'],
        report.productWise.map((p) => [
          p.productName,
          p.sku,
          p.categoryName,
          p.orderCount,
          p.orderedQty,
          p.receivedQty,
          p.pendingQty,
          p.totalSpend,
        ]),
        'product-wise-purchase-report.csv',
      )
    } else if (activeReportTab === 'pending') {
      exportReportRowsToCsv(
        ['PO Number', 'Supplier', 'Order Date', 'Expected Delivery', 'Ordered Qty', 'Received Qty', 'Pending Qty', 'Status'],
        report.pendingOrders.map((po) => [
          po.poNumber,
          po.supplierName,
          po.orderDate,
          po.expectedDeliveryDate,
          po.totalQuantity,
          po.receivedQuantity,
          po.pendingQuantity,
          po.status,
        ]),
        'pending-purchase-orders-report.csv',
      )
    } else {
      exportReportRowsToCsv(
        ['PO Number', 'Supplier', 'Grand Total', 'Paid', 'Remaining Balance', 'Payment Status', 'PO Status'],
        report.outstandingOrders.map((po) => [
          po.poNumber,
          po.supplierName,
          po.grandTotal,
          po.amountPaid,
          po.remainingBalance,
          po.paymentStatus,
          po.status,
        ]),
        'outstanding-payments-report.csv',
      )
    }
  }

  const tabs = [
    { id: 'supplier', label: 'Supplier-wise Purchases' },
    { id: 'product', label: 'Product-wise Purchases' },
    { id: 'pending', label: 'Pending & Received vs Pending' },
    { id: 'payments', label: 'Outstanding Payment Summary' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Purchase Reports"
        description="Supplier spend, order trends, and payable summaries."
        actions={
          <>
            <Link to={`${basePath}/orders`}>
              <Button variant="outline" size="sm">
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Purchase Orders
              </Button>
            </Link>
            <Button size="sm" onClick={handleExportCurrentReport}>
              <Download className="h-3.5 w-3.5" />
              Export Report CSV
            </Button>
          </>
        }
      />

      {/* Date Range & Supplier Filter Bar */}
      <Card>
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {DATE_PRESETS.map((preset) => (
              <button
                key={preset.value}
                type="button"
                onClick={() => setDateRange(preset.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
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
              aria-label="Filter report by supplier"
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="h-9 rounded-[10px] border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700"
            >
              <option value="All">All Suppliers</option>
              {suppliers.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.name}
                </option>
              ))}
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Purchase Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Purchase Spend</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-950">
              {formatCurrencyINR(report.summary.totalSpend)}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Across {report.summary.activeOrders} active PO(s)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Paid vs Outstanding</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700">
              {formatCurrencyINR(report.summary.totalPaid)}
            </p>
            <p className="mt-1 text-[11px] font-medium text-amber-700">
              Outstanding: {formatCurrencyINR(report.summary.totalOutstanding)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Received vs Pending Qty</p>
            <p className="mt-1 font-mono text-2xl font-bold text-teal-700">
              {report.summary.totalReceivedUnits} / {report.summary.totalOrderedUnits}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              {report.summary.totalPendingUnits} unit(s) pending delivery
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Open / Pending POs</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-950">
              {report.pendingOrders.length}
            </p>
            <p className="mt-1 text-[11px] text-slate-400">
              Draft, Pending Approval, Ordered, Partial
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-5 xl:grid-cols-2">
        <PurchaseTrendChartCard
          data={report.monthlyTrends}
          totalAmount={report.summary.totalSpend}
          title="Monthly Purchase Trends"
          description="Spend progression across selected date range"
        />
        <SupplierSpendChartCard data={report.supplierWise} />
      </div>

      {/* Tabbed Breakdown Tables */}
      <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-2xs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveReportTab(tab.id)}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
              activeReportTab === tab.id
                ? 'bg-slate-950 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeReportTab === 'supplier' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Supplier-wise Purchases</CardTitle>
            <CardDescription>Aggregated order count, quantities, and payables per vendor</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Supplier</TableHeaderCell>
                <TableHeaderCell>Code</TableHeaderCell>
                <TableHeaderCell className="text-right">Orders</TableHeaderCell>
                <TableHeaderCell className="text-right">Ordered Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Received Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Total Spend</TableHeaderCell>
                <TableHeaderCell className="text-right">Paid</TableHeaderCell>
                <TableHeaderCell className="text-right">Outstanding</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.supplierWise.map((row) => (
                  <TableRow key={row.supplierId}>
                    <TableCell>
                      <Link
                        to={`${basePath}/suppliers/${row.supplierId}`}
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {row.supplierName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{row.supplierCode}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.orderCount}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.totalQty}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">
                      {row.receivedQty}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatCurrencyINR(row.totalAmount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">
                      {formatCurrencyINR(row.paidAmount)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-amber-700">
                      {formatCurrencyINR(row.outstandingAmount)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeReportTab === 'product' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Product-wise Purchases</CardTitle>
            <CardDescription>Procurement volume and spend grouped by SKU</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>Product</TableHeaderCell>
                <TableHeaderCell>SKU</TableHeaderCell>
                <TableHeaderCell>Category</TableHeaderCell>
                <TableHeaderCell className="text-right">POs</TableHeaderCell>
                <TableHeaderCell className="text-right">Ordered</TableHeaderCell>
                <TableHeaderCell className="text-right">Received</TableHeaderCell>
                <TableHeaderCell className="text-right">Pending</TableHeaderCell>
                <TableHeaderCell className="text-right">Total Spend</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.productWise.map((row) => (
                  <TableRow key={row.productId}>
                    <TableCell>
                      <Link
                        to={`${basePath}/inventory/${row.productId}`}
                        className="text-xs font-semibold text-slate-900 hover:text-teal-700"
                      >
                        {row.productName}
                      </Link>
                    </TableCell>
                    <TableCell className="font-mono text-xs">{row.sku}</TableCell>
                    <TableCell className="text-xs text-slate-600">{row.categoryName}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{row.orderCount}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {row.orderedQty} {row.unit}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">
                      {row.receivedQty}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-amber-700">
                      {row.pendingQty}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold">
                      {formatCurrencyINR(row.totalSpend)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeReportTab === 'pending' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Pending Purchase Orders & Quantity Fulfillment</CardTitle>
            <CardDescription>Open orders awaiting approval, dispatch, or remaining delivery</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>PO Number</TableHeaderCell>
                <TableHeaderCell>Supplier</TableHeaderCell>
                <TableHeaderCell>Expected Delivery</TableHeaderCell>
                <TableHeaderCell className="text-right">Ordered Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Received Qty</TableHeaderCell>
                <TableHeaderCell className="text-right">Pending Qty</TableHeaderCell>
                <TableHeaderCell>PO Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.pendingOrders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell>
                      <Link
                        to={`${basePath}/orders/${po.id}`}
                        className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {po.poNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{po.supplierName}</TableCell>
                    <TableCell className="text-xs text-slate-600">{po.expectedDeliveryDate}</TableCell>
                    <TableCell className="text-right font-mono text-xs">{po.totalQuantity}</TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">
                      {po.receivedQuantity}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-semibold text-amber-700">
                      {po.pendingQuantity}
                    </TableCell>
                    <TableCell>
                      <Badge tone={getPoStatusTone(po.status)} dot>
                        {po.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {activeReportTab === 'payments' && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Outstanding Payment Summary</CardTitle>
            <CardDescription>Unpaid and partially paid purchase orders</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHead>
                <TableHeaderCell>PO Number</TableHeaderCell>
                <TableHeaderCell>Supplier</TableHeaderCell>
                <TableHeaderCell className="text-right">Grand Total</TableHeaderCell>
                <TableHeaderCell className="text-right">Paid</TableHeaderCell>
                <TableHeaderCell className="text-right">Remaining Balance</TableHeaderCell>
                <TableHeaderCell>Payment Status</TableHeaderCell>
                <TableHeaderCell>PO Status</TableHeaderCell>
              </TableHead>
              <TableBody>
                {report.outstandingOrders.map((po) => (
                  <TableRow key={po.id}>
                    <TableCell>
                      <Link
                        to={`${basePath}/orders/${po.id}`}
                        className="font-mono text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {po.poNumber}
                      </Link>
                    </TableCell>
                    <TableCell className="text-xs font-medium">{po.supplierName}</TableCell>
                    <TableCell className="text-right font-mono text-xs">
                      {formatCurrencyINR(po.grandTotal)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs text-emerald-700">
                      {formatCurrencyINR(po.amountPaid)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs font-bold text-amber-700">
                      {formatCurrencyINR(po.remainingBalance)}
                    </TableCell>
                    <TableCell>
                      <Badge tone={getPaymentStatusTone(po.paymentStatus)} dot>
                        {po.paymentStatus}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge tone={getPoStatusTone(po.status)} dot>
                        {po.status}
                      </Badge>
                    </TableCell>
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
