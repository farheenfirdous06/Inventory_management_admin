import { Navigate, Route, Routes } from 'react-router-dom'
import { PERMISSIONS } from '@/config/permissions'
import { useAuth } from '@/hooks/useAuth'
import { AppLayout } from '@/layouts/AppLayout'
import { AccountSummaryPage } from '@/pages/AccountSummaryPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { WorkspaceModulePage } from '@/pages/WorkspaceModulePage'
import { AdminHome } from '@/pages/admin/AdminHome'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { PendingApprovalPage } from '@/pages/auth/PendingApprovalPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { UnauthorizedPage } from '@/pages/auth/UnauthorizedPage'
import { ManagerHome } from '@/pages/manager/ManagerHome'
import { CategoryDetailPage } from '@/pages/categories/CategoryDetailPage'
import { CategoryFormPage } from '@/pages/categories/CategoryFormPage'
import { CategoryListPage } from '@/pages/categories/CategoryListPage'
import { InventoryDashboardPage } from '@/pages/inventory/InventoryDashboardPage'
import { InventoryReportsPage } from '@/pages/inventory/InventoryReportsPage'
import { InventorySettingsPage } from '@/pages/inventory/InventorySettingsPage'
import { InventoryValuationPage } from '@/pages/inventory/InventoryValuationPage'
import { GstManagementPage } from '@/pages/gst/GstManagementPage'
import { InvoiceManagementPage } from '@/pages/invoices/InvoiceManagementPage'
import { PurchaseInvoiceFormPage } from '@/pages/invoices/PurchaseInvoiceFormPage'
import { SalesInvoiceFormPage } from '@/pages/invoices/SalesInvoiceFormPage'
import { UnifiedInvoiceDetailPage } from '@/pages/invoices/UnifiedInvoiceDetailPage'
import { PaymentManagementPage } from '@/pages/payments/PaymentManagementPage'
import { ExpenseManagementPage } from '@/pages/expenses/ExpenseManagementPage'
import { ReturnFormPage } from '@/pages/returns/ReturnFormPage'
import { ReturnsManagementPage } from '@/pages/returns/ReturnsManagementPage'
import { ActivityAccessLogsPage } from '@/pages/logs/ActivityAccessLogsPage'
import { StockAdjustmentsPage } from '@/pages/inventory/StockAdjustmentsPage'
import { StockAlertsPage } from '@/pages/inventory/StockAlertsPage'
import { StockDetailPage } from '@/pages/inventory/StockDetailPage'
import { StockMovementsPage } from '@/pages/inventory/StockMovementsPage'
import { StockTransferDetailPage } from '@/pages/inventory/StockTransferDetailPage'
import { StockTransfersPage } from '@/pages/inventory/StockTransfersPage'
import { WarehouseDetailPage } from '@/pages/inventory/WarehouseDetailPage'
import { WarehousesPage } from '@/pages/inventory/WarehousesPage'
import { PermissionDetailPage } from '@/pages/permissions/PermissionDetailPage'
import { PermissionHistoryPage } from '@/pages/permissions/PermissionHistoryPage'
import { PermissionTemplatesPage } from '@/pages/permissions/PermissionTemplatesPage'
import { PermissionsDashboardPage } from '@/pages/permissions/PermissionsDashboardPage'
import { RolePermissionMatrixPage } from '@/pages/permissions/RolePermissionMatrixPage'
import { ProductDetailPage } from '@/pages/products/ProductDetailPage'
import { ProductFormPage } from '@/pages/products/ProductFormPage'
import { ProductListPage } from '@/pages/products/ProductListPage'
import { InboundReceivingPage } from '@/pages/purchases/InboundReceivingPage'
import { PurchaseDetailPage } from '@/pages/purchases/PurchaseDetailPage'
import { PurchaseFormPage } from '@/pages/purchases/PurchaseFormPage'
import { PurchaseListPage } from '@/pages/purchases/PurchaseListPage'
import { PurchaseReportsPage } from '@/pages/purchases/PurchaseReportsPage'
import { CustomerDetailPage } from '@/pages/sales/CustomerDetailPage'
import { CustomersPage } from '@/pages/sales/CustomersPage'
import { InvoiceDetailPage } from '@/pages/sales/InvoiceDetailPage'
import { InvoicesPage } from '@/pages/sales/InvoicesPage'
import { SalesDetailPage } from '@/pages/sales/SalesDetailPage'
import { SalesFormPage } from '@/pages/sales/SalesFormPage'
import { SalesListPage } from '@/pages/sales/SalesListPage'
import { SalesReportsPage } from '@/pages/sales/SalesReportsPage'
import { SalesReturnsPage } from '@/pages/sales/SalesReturnsPage'
import { SupplierDetailPage } from '@/pages/suppliers/SupplierDetailPage'
import { SupplierFormPage } from '@/pages/suppliers/SupplierFormPage'
import { SupplierListPage } from '@/pages/suppliers/SupplierListPage'
import { StaffHome } from '@/pages/staff/StaffHome'
import { RoleAssignmentDetailPage } from '@/pages/roles/RoleAssignmentDetailPage'
import { RoleAssignmentListPage } from '@/pages/roles/RoleAssignmentListPage'
import { RoleDetailPage } from '@/pages/roles/RoleDetailPage'
import { RoleFormPage } from '@/pages/roles/RoleFormPage'
import { RoleListPage } from '@/pages/roles/RoleListPage'
import { UserDetailPage } from '@/pages/users/UserDetailPage'
import { UserFormPage } from '@/pages/users/UserFormPage'
import { UserListPage } from '@/pages/users/UserListPage'
import { ProtectedRoute } from '@/routes/ProtectedRoute'
import { PublicOnlyRoute } from '@/routes/PublicOnlyRoute'
import { getAuthenticatedHomePath } from '@/utils/validation'

function RootRedirect() {
  const { isAuthenticated, user } = useAuth()
  if (isAuthenticated && user) {
    return <Navigate to={getAuthenticatedHomePath(user)} replace />
  }
  return <Navigate to="/login" replace />
}

const PRODUCT_BASE_PATHS = [
  '/admin/inventory',
  '/manager/inventory',
  '/staff/inventory',
  '/workspace/inventory',
]

const CATEGORY_BASE_PATHS = [
  '/admin/categories',
  '/manager/categories',
  '/staff/categories',
  '/workspace/categories',
]

const SUPPLIER_BASE_PATHS = [
  '/admin/suppliers',
  '/manager/suppliers',
  '/workspace/suppliers',
]

const ORDER_BASE_PATHS = [
  '/admin/orders',
  '/manager/orders',
  '/workspace/orders',
]

const SALES_BASE_PATHS = [
  '/admin/sales',
  '/manager/sales',
  '/staff/sales',
  '/workspace/sales',
]

const WAREHOUSE_BASE_PATHS = [
  '/admin/warehouses',
  '/manager/warehouses',
  '/workspace/warehouses',
]

const INVENTORY_MOVEMENT_BASE_PATHS = [
  '/admin/movements',
  '/manager/movements',
  '/staff/movements',
  '/workspace/movements',
]

const INVOICE_BASE_PATHS = [
  '/admin/invoices',
  '/manager/invoices',
  '/workspace/invoices',
]

const REPORT_ACTIONS = [
  { label: 'Export Report CSV', permission: PERMISSIONS.REPORTS_EXPORT },
]

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path="/pending-approval" element={<PendingApprovalPage />} />
      </Route>

      {/* Permission-gated Common Application Layout */}
      <Route element={<ProtectedRoute requireAssignedRole />}>
        <Route element={<AppLayout />}>
          {/* Admin workspace routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.DASHBOARD_VIEW]} />}>
            <Route path="/admin" element={<AdminHome />} />
            <Route path="/manager" element={<ManagerHome />} />
            <Route path="/staff" element={<StaffHome />} />
            <Route path="/workspace" element={<DashboardPage />} />
          </Route>

          <Route path="/admin/profile" element={<AccountSummaryPage />} />
          <Route path="/manager/profile" element={<AccountSummaryPage />} />
          <Route path="/staff/profile" element={<AccountSummaryPage />} />
          <Route path="/workspace/profile" element={<AccountSummaryPage />} />

          {/* Product Management module routes (Phase 4.2) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.INVENTORY_VIEW]} />}>
            {PRODUCT_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<ProductListPage />} />
            ))}
            {PRODUCT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-detail`}
                path={`${base}/:productId`}
                element={<ProductDetailPage />}
              />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.INVENTORY_CREATE]} />}>
            {PRODUCT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-new`}
                path={`${base}/new`}
                element={<ProductFormPage />}
              />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.INVENTORY_EDIT]} />}>
            {PRODUCT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-edit`}
                path={`${base}/:productId/edit`}
                element={<ProductFormPage />}
              />
            ))}
          </Route>

          {/* Category & Subcategory Management module routes (Phase 4.3) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.CATEGORIES_VIEW]} />}>
            {CATEGORY_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<CategoryListPage />} />
            ))}
            {CATEGORY_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-detail`}
                path={`${base}/:categoryId`}
                element={<CategoryDetailPage />}
              />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.CATEGORIES_CREATE]} />}>
            {CATEGORY_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-new`}
                path={`${base}/new`}
                element={<CategoryFormPage />}
              />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.CATEGORIES_EDIT]} />}>
            {CATEGORY_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-edit`}
                path={`${base}/:categoryId/edit`}
                element={<CategoryFormPage />}
              />
            ))}
          </Route>

          {/* Warehouses module routes (Phase 4.7) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.WAREHOUSES_VIEW]} />}>
            {WAREHOUSE_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<WarehousesPage />} />
            ))}
            {WAREHOUSE_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-detail`}
                path={`${base}/:warehouseId`}
                element={<WarehouseDetailPage />}
              />
            ))}
          </Route>

          {/* Suppliers module routes (Phase 4.4) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SUPPLIERS_VIEW]} />}>
            {SUPPLIER_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<SupplierListPage />} />
            ))}
            {SUPPLIER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-detail`}
                path={`${base}/:supplierId`}
                element={<SupplierDetailPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.SUPPLIERS_CREATE, PERMISSIONS.SUPPLIERS_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {SUPPLIER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-new`}
                path={`${base}/new`}
                element={<SupplierFormPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.SUPPLIERS_EDIT, PERMISSIONS.SUPPLIERS_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {SUPPLIER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-edit`}
                path={`${base}/:supplierId/edit`}
                element={<SupplierFormPage />}
              />
            ))}
          </Route>

          {/* Purchase Orders module routes (Phase 4.5) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ORDERS_VIEW]} />}>
            {ORDER_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<PurchaseListPage />} />
            ))}
            {ORDER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-detail`}
                path={`${base}/:poId`}
                element={<PurchaseDetailPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.ORDERS_VIEW, PERMISSIONS.REPORTS_VIEW]}
              />
            }
          >
            {ORDER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-reports`}
                path={`${base}/reports`}
                element={<PurchaseReportsPage />}
              />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ORDERS_CREATE]} />}>
            {ORDER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-new`}
                path={`${base}/new`}
                element={<PurchaseFormPage />}
              />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ORDERS_EDIT]} />}>
            {ORDER_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-edit`}
                path={`${base}/:poId/edit`}
                element={<PurchaseFormPage />}
              />
            ))}
          </Route>

          {/* Staff Receiving route */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ORDERS_RECEIVE]} />}>
            <Route path="/staff/receiving" element={<InboundReceivingPage />} />
          </Route>

          {/* Sales & Customer Management module routes (Phase 4.6) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.SALES_VIEW, PERMISSIONS.MOVEMENTS_DISPATCH]}
                permissionMode="any"
              />
            }
          >
            {SALES_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<SalesListPage />} />
            ))}
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-invoices`} path={`${base}/invoices`} element={<InvoicesPage />} />
            ))}
            {SALES_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-invoice-detail`}
                path={`${base}/invoices/:invoiceId`}
                element={<InvoiceDetailPage />}
              />
            ))}
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-returns`} path={`${base}/returns`} element={<SalesReturnsPage />} />
            ))}
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-detail`} path={`${base}/:orderId`} element={<SalesDetailPage />} />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.CUSTOMERS_VIEW]} />}>
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-customers`} path={`${base}/customers`} element={<CustomersPage />} />
            ))}
            {SALES_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-customer-detail`}
                path={`${base}/customers/:customerId`}
                element={<CustomerDetailPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.SALES_VIEW, PERMISSIONS.REPORTS_VIEW]}
              />
            }
          >
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-reports`} path={`${base}/reports`} element={<SalesReportsPage />} />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SALES_CREATE]} />}>
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-new`} path={`${base}/new`} element={<SalesFormPage />} />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SALES_EDIT]} />}>
            {SALES_BASE_PATHS.map((base) => (
              <Route key={`${base}-edit`} path={`${base}/:orderId/edit`} element={<SalesFormPage />} />
            ))}
          </Route>

          {/* Inventory & Stock Management module routes (Phase 4.7) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.MOVEMENTS_VIEW]} />}>
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<InventoryDashboardPage />} />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-stock-detail`}
                path={`${base}/stock/:productId`}
                element={<StockDetailPage />}
              />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-adjustments`}
                path={`${base}/adjustments`}
                element={<StockAdjustmentsPage />}
              />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-transfers`}
                path={`${base}/transfers`}
                element={<StockTransfersPage />}
              />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-transfer-detail`}
                path={`${base}/transfers/:transferId`}
                element={<StockTransferDetailPage />}
              />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-ledger`}
                path={`${base}/ledger`}
                element={<StockMovementsPage />}
              />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-alerts`}
                path={`${base}/alerts`}
                element={<StockAlertsPage />}
              />
            ))}
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-valuation`}
                path={`${base}/valuation`}
                element={<InventoryValuationPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.MOVEMENTS_VIEW, PERMISSIONS.REPORTS_VIEW]}
              />
            }
          >
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-reports`}
                path={`${base}/reports`}
                element={<InventoryReportsPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.SETTINGS_VIEW, PERMISSIONS.SETTINGS_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {INVENTORY_MOVEMENT_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-settings`}
                path={`${base}/settings`}
                element={<InventorySettingsPage />}
              />
            ))}
          </Route>

          {/* Reports module routes */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.REPORTS_VIEW]} />}>
            {['/admin/reports', '/manager/reports', '/workspace/reports'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <WorkspaceModulePage
                    title="Reports & Analytics"
                    description="Inventory valuation summaries, movement trends, and audit exports."
                    requiredPermission={PERMISSIONS.REPORTS_VIEW}
                    actions={REPORT_ACTIONS}
                  />
                }
              />
            ))}
          </Route>

          {/* User Management module routes (Phase 5.1) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.USERS_VIEW]} />}>
            {['/admin/users', '/manager/users', '/workspace/users'].map((base) => (
              <Route key={base} path={base} element={<UserListPage />} />
            ))}
            {['/admin/users', '/manager/users', '/workspace/users'].map((base) => (
              <Route key={`${base}-detail`} path={`${base}/:userId`} element={<UserDetailPage />} />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.USERS_CREATE, PERMISSIONS.USERS_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {['/admin/users', '/manager/users', '/workspace/users'].map((base) => (
              <Route key={`${base}-new`} path={`${base}/new`} element={<UserFormPage />} />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.USERS_EDIT, PERMISSIONS.USERS_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {['/admin/users', '/manager/users', '/workspace/users'].map((base) => (
              <Route key={`${base}-edit`} path={`${base}/:userId/edit`} element={<UserFormPage />} />
            ))}
          </Route>

          {/* Role Management module routes (Phase 5.2) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ROLES_VIEW]} />}>
            {['/admin/roles', '/manager/roles', '/workspace/roles'].map((base) => (
              <Route key={base} path={base} element={<RoleListPage />} />
            ))}
            {['/admin/roles', '/manager/roles', '/workspace/roles'].map((base) => (
              <Route key={`${base}-detail`} path={`${base}/:roleId`} element={<RoleDetailPage />} />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.ROLES_CREATE, PERMISSIONS.ROLES_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {['/admin/roles', '/manager/roles', '/workspace/roles'].map((base) => (
              <Route key={`${base}-new`} path={`${base}/new`} element={<RoleFormPage />} />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.ROLES_EDIT, PERMISSIONS.ROLES_MANAGE]}
                permissionMode="any"
              />
            }
          >
            {['/admin/roles', '/manager/roles', '/workspace/roles'].map((base) => (
              <Route key={`${base}-edit`} path={`${base}/:roleId/edit`} element={<RoleFormPage />} />
            ))}
          </Route>

          {/* Role Assignment module routes (Phase 5.4) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.ROLES_VIEW]} />}>
            {['/admin/role-assignments', '/manager/role-assignments', '/workspace/role-assignments'].map((base) => (
              <Route key={base} path={base} element={<RoleAssignmentListPage />} />
            ))}
            {['/admin/role-assignments', '/manager/role-assignments', '/workspace/role-assignments'].map((base) => (
              <Route key={`${base}-detail`} path={`${base}/:userId`} element={<RoleAssignmentDetailPage />} />
            ))}
          </Route>

          {/* Permission Management module routes (Phase 5.3) */}
          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.PERMISSIONS_VIEW]} />}>
            {['/admin/permissions', '/manager/permissions', '/workspace/permissions'].map((base) => (
              <Route key={base} path={base} element={<PermissionsDashboardPage />} />
            ))}
            {['/admin/permissions', '/manager/permissions', '/workspace/permissions'].map((base) => (
              <Route key={`${base}-matrix`} path={`${base}/matrix`} element={<RolePermissionMatrixPage />} />
            ))}
            {['/admin/permissions', '/manager/permissions', '/workspace/permissions'].map((base) => (
              <Route key={`${base}-templates`} path={`${base}/templates`} element={<PermissionTemplatesPage />} />
            ))}
            {['/admin/permissions', '/manager/permissions', '/workspace/permissions'].map((base) => (
              <Route key={`${base}-history`} path={`${base}/history`} element={<PermissionHistoryPage />} />
            ))}
            {['/admin/permissions', '/manager/permissions', '/workspace/permissions'].map((base) => (
              <Route key={`${base}-detail`} path={`${base}/:permissionId`} element={<PermissionDetailPage />} />
            ))}
          </Route>

          {/* User Activity & Access Logs routes (Phase 5.6) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[
                  PERMISSIONS.USERS_VIEW,
                  PERMISSIONS.ROLES_VIEW,
                  PERMISSIONS.PERMISSIONS_VIEW,
                ]}
                permissionMode="any"
              />
            }
          >
            {['/admin/activity-logs', '/manager/activity-logs', '/workspace/activity-logs'].map((path) => (
              <Route key={path} path={path} element={<ActivityAccessLogsPage />} />
            ))}
          </Route>

          {/* Invoice Management module routes (Phase 6.2) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[
                  PERMISSIONS.FINANCE_VIEW,
                  PERMISSIONS.SALES_VIEW,
                  PERMISSIONS.ORDERS_VIEW,
                ]}
                permissionMode="any"
              />
            }
          >
            {INVOICE_BASE_PATHS.map((base) => (
              <Route key={base} path={base} element={<InvoiceManagementPage />} />
            ))}
            {INVOICE_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-detail`}
                path={`${base}/:invoiceId`}
                element={<UnifiedInvoiceDetailPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.SALES_CREATE]}
                permissionMode="any"
              />
            }
          >
            {INVOICE_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-sales-new`}
                path={`${base}/sales/new`}
                element={<SalesInvoiceFormPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[
                  PERMISSIONS.FINANCE_CREATE,
                  PERMISSIONS.SALES_CREATE,
                  PERMISSIONS.SALES_EDIT,
                ]}
                permissionMode="any"
              />
            }
          >
            {INVOICE_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-sales-edit`}
                path={`${base}/sales/:invoiceId/edit`}
                element={<SalesInvoiceFormPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.FINANCE_CREATE, PERMISSIONS.ORDERS_CREATE]}
                permissionMode="any"
              />
            }
          >
            {INVOICE_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-purchase-new`}
                path={`${base}/purchase/new`}
                element={<PurchaseInvoiceFormPage />}
              />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[
                  PERMISSIONS.FINANCE_CREATE,
                  PERMISSIONS.ORDERS_CREATE,
                  PERMISSIONS.ORDERS_EDIT,
                ]}
                permissionMode="any"
              />
            }
          >
            {INVOICE_BASE_PATHS.map((base) => (
              <Route
                key={`${base}-purchase-edit`}
                path={`${base}/purchase/:invoiceId/edit`}
                element={<PurchaseInvoiceFormPage />}
              />
            ))}
          </Route>

          {/* Payment Management routes (Phase 6.3) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.FINANCE_VIEW, PERMISSIONS.FINANCE_CREATE]}
                permissionMode="any"
              />
            }
          >
            {['/admin/payments', '/manager/payments', '/workspace/payments'].map((path) => (
              <Route key={path} path={path} element={<PaymentManagementPage />} />
            ))}
          </Route>

          {/* Expense Management routes (Phase 6.4) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.FINANCE_VIEW, PERMISSIONS.FINANCE_CREATE]}
                permissionMode="any"
              />
            }
          >
            {['/admin/expenses', '/manager/expenses', '/workspace/expenses'].map((path) => (
              <Route key={path} path={path} element={<ExpenseManagementPage />} />
            ))}
          </Route>

          {/* Sales & Purchase Returns routes (Phase 7.1) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[
                  PERMISSIONS.SALES_VIEW,
                  PERMISSIONS.ORDERS_VIEW,
                  PERMISSIONS.MOVEMENTS_VIEW,
                ]}
                permissionMode="any"
              />
            }
          >
            {['/admin/returns', '/manager/returns', '/workspace/returns'].map((path) => (
              <Route key={path} path={path} element={<ReturnsManagementPage />} />
            ))}
          </Route>

          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[
                  PERMISSIONS.SALES_EDIT,
                  PERMISSIONS.ORDERS_EDIT,
                  PERMISSIONS.MOVEMENTS_DISPATCH,
                  PERMISSIONS.INVENTORY_ADJUST,
                ]}
                permissionMode="any"
              />
            }
          >
            {['/admin/returns', '/manager/returns', '/workspace/returns'].map((base) => (
              <Route key={`${base}-new`} path={`${base}/new`} element={<ReturnFormPage />} />
            ))}
            {['/admin/returns', '/manager/returns', '/workspace/returns'].map((base) => (
              <Route
                key={`${base}-edit`}
                path={`${base}/:returnId/edit`}
                element={<ReturnFormPage />}
              />
            ))}
          </Route>

          {/* GST Management routes (Phase 6.1) */}
          <Route
            element={
              <ProtectedRoute
                requiredPermissions={[PERMISSIONS.SETTINGS_VIEW, PERMISSIONS.FINANCE_VIEW]}
                permissionMode="any"
              />
            }
          >
            {['/admin/gst', '/manager/gst', '/workspace/gst'].map((path) => (
              <Route key={path} path={path} element={<GstManagementPage />} />
            ))}
          </Route>

          <Route element={<ProtectedRoute requiredPermissions={[PERMISSIONS.SETTINGS_VIEW]} />}>
            {['/admin/settings', '/manager/settings', '/workspace/settings'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <WorkspaceModulePage
                    title="System Settings"
                    description="Global warehouse rules, threshold defaults, and security policies."
                    requiredPermission={PERMISSIONS.SETTINGS_VIEW}
                    actions={[{ label: 'Edit Settings', permission: PERMISSIONS.SETTINGS_MANAGE }]}
                  />
                }
              />
            ))}
          </Route>
        </Route>
      </Route>

      <Route path="/unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  )
}
