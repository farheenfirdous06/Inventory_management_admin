import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  InventoryCategoryCard,
  PurchaseOverviewCard,
  SalesOverviewCard,
  SalesVsPurchasesCard,
  StockStatusCard,
} from '@/components/dashboard/DashboardCharts'
import { DashboardKpiGrid } from '@/components/dashboard/DashboardKpiGrid'
import { DashboardWelcome } from '@/components/dashboard/DashboardWelcome'
import { InventoryAlertsCard } from '@/components/dashboard/InventoryAlertsCard'
import { RecentActivitiesCard } from '@/components/dashboard/RecentActivitiesCard'
import { RecentTransactionsSection } from '@/components/dashboard/RecentTransactionsSection'
import { TopSellingProductsCard } from '@/components/dashboard/TopSellingProductsCard'
import { AlertBanner } from '@/components/ui'
import { PERMISSIONS } from '@/config/permissions'
import {
  REFERENCE_TODAY,
  formatCurrencyINR,
  getDashboardSnapshot,
  getProductStockStatus,
} from '@/data/mockDashboardData'
import { useAuth } from '@/hooks/useAuth'
import { usePermission } from '@/hooks/usePermission'
import { listProducts } from '@/services/productService'

export function DashboardPage() {
  const { user } = useAuth()
  const { can } = usePermission()
  const navigate = useNavigate()

  const [dateRange, setDateRange] = useState('7d')
  const [customStart, setCustomStart] = useState('2026-12-01')
  const [customEnd, setCustomEnd] = useState(REFERENCE_TODAY)
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [toastMessage, setToastMessage] = useState('')

  const basePath = user?.assignedRole?.homePath || '/workspace'

  const snapshot = useMemo(
    () => getDashboardSnapshot({ dateRange, customStart, customEnd }),
    [dateRange, customStart, customEnd],
  )

  const handleRefresh = () => {
    setIsRefreshing(true)
    setTimeout(() => {
      setIsRefreshing(false)
      setToastMessage(
        `Dashboard metrics refreshed for ${snapshot.bounds.label} (${formatCurrencyINR(snapshot.kpis.totalSalesRevenue)} sales).`,
      )
    }, 450)
  }

  const handleQuickAction = (actionType) => {
    if (actionType !== 'export') return
    const liveProducts = listProducts()
    const headers = [
      'SKU',
      'Product',
      'Category',
      'Warehouse',
      'Stock Qty',
      'Reorder Point',
      'Unit Cost (INR)',
      'Status',
    ]
    const rows = liveProducts.map((p) => [
      p.sku,
      `"${p.name.replace(/"/g, '""')}"`,
      p.category,
      `"${p.warehouse}"`,
      p.currentStock,
      p.reorderLevel,
      p.purchasePrice,
      getProductStockStatus({ stockQty: p.currentStock, reorderPoint: p.reorderLevel }),
    ])
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `stockflow-dashboard-snapshot-${dateRange}.csv`
    link.click()
    URL.revokeObjectURL(url)
    setToastMessage(`Exported inventory snapshot CSV (${liveProducts.length} SKUs).`)
  }

  const handleSelectKpi = (kpiId) => {
    if (kpiId === 'low-stock') {
      document.getElementById('inventory-alerts')?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    if (kpiId === 'sales-revenue') {
      document.getElementById('recent-transactions')?.scrollIntoView({ behavior: 'smooth' })
      return
    }
    if ((kpiId === 'products' || kpiId === 'stock-qty' || kpiId === 'inventory-value') && can(PERMISSIONS.INVENTORY_VIEW)) {
      navigate(`${basePath}/inventory`)
      return
    }
    if (kpiId === 'suppliers' && can(PERMISSIONS.SUPPLIERS_VIEW)) {
      navigate(`${basePath}/suppliers`)
      return
    }
    if (kpiId === 'pending-po' && can(PERMISSIONS.ORDERS_VIEW)) {
      navigate(`${basePath}/orders`)
      return
    }
    document.getElementById('recent-transactions')?.scrollIntoView({ behavior: 'smooth' })
  }

  const handleRestockSubmit = ({ item, quantity }) => {
    setToastMessage(
      `Replenishment request queued for ${quantity} units of ${item.sku} (${formatCurrencyINR(quantity * item.unitCost)}).`,
    )
  }

  return (
    <div className="space-y-4">
      <DashboardWelcome
        user={user}
        basePath={basePath}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        customStart={customStart}
        customEnd={customEnd}
        onCustomStartChange={setCustomStart}
        onCustomEndChange={setCustomEnd}
        isRefreshing={isRefreshing}
        onRefresh={handleRefresh}
        onQuickAction={handleQuickAction}
      />

      {toastMessage && (
        <AlertBanner
          tone="success"
          message={toastMessage}
          onDismiss={() => setToastMessage('')}
        />
      )}

      {/* 8 Animated KPI Cards with Sparklines */}
      <DashboardKpiGrid
        kpis={snapshot.kpis}
        trendMeta={snapshot.trendMeta}
        loading={isRefreshing}
        onSelectKpi={handleSelectKpi}
      />

      {/* Sales & Purchase Overview Charts */}
      <section aria-label="Sales and purchase trends" className="grid gap-4 lg:grid-cols-2">
        <SalesOverviewCard
          data={snapshot.timeSeries}
          totalRevenue={snapshot.kpis.totalSalesRevenue}
          rangeLabel={snapshot.bounds.label}
          loading={isRefreshing}
        />
        <PurchaseOverviewCard
          data={snapshot.timeSeries}
          totalPurchases={snapshot.kpis.totalPurchaseAmount}
          rangeLabel={snapshot.bounds.label}
          loading={isRefreshing}
        />
      </section>

      {/* Comparative Bar + Category Donut + Stock Status Donut */}
      <section aria-label="Inventory distribution and comparison" className="grid gap-6 lg:grid-cols-2 xl:grid-cols-12">
        <div className="lg:col-span-2 xl:col-span-6">
          <SalesVsPurchasesCard
            data={snapshot.timeSeries}
            rangeLabel={snapshot.bounds.label}
            loading={isRefreshing}
          />
        </div>
        <div className="xl:col-span-3">
          <InventoryCategoryCard
            categories={snapshot.inventoryByCategory}
            totalValue={snapshot.kpis.totalInventoryValue}
            loading={isRefreshing}
          />
        </div>
        <div className="xl:col-span-3">
          <StockStatusCard
            stockStatus={snapshot.stockStatus}
            totalProducts={snapshot.kpis.totalProducts}
            loading={isRefreshing}
          />
        </div>
      </section>

      {/* Inventory Alerts + Top Selling Products */}
      <section aria-label="Alerts and top products" className="grid gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <InventoryAlertsCard
            alerts={snapshot.alertProducts}
            basePath={basePath}
            loading={isRefreshing}
            onRestockSubmit={handleRestockSubmit}
          />
        </div>
        <div className="xl:col-span-5">
          <TopSellingProductsCard
            products={snapshot.topSellingProducts}
            rangeLabel={snapshot.bounds.label}
            basePath={basePath}
            loading={isRefreshing}
          />
        </div>
      </section>

      {/* Recent Purchases & Recent Sales */}
      <RecentTransactionsSection
        purchases={snapshot.recentPurchases}
        sales={snapshot.recentSales}
        basePath={basePath}
        loading={isRefreshing}
      />

      {/* Recent Activities */}
      <RecentActivitiesCard
        activities={snapshot.recentActivities}
        loading={isRefreshing}
      />
    </div>
  )
}
