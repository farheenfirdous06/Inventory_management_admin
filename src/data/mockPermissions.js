import { ALL_PERMISSION_KEYS, PERMISSIONS } from '@/config/permissions'

export const PERMISSION_GROUPS_STORAGE_KEY = 'stockflow_permission_groups_v1'
export const PERMISSIONS_CATALOG_STORAGE_KEY = 'stockflow_permissions_catalog_v1'
export const PERMISSION_TEMPLATES_STORAGE_KEY = 'stockflow_permission_templates_v1'
export const PERMISSION_HISTORY_STORAGE_KEY = 'stockflow_permission_history_v1'

export const INITIAL_PERMISSION_GROUPS = [
  {
    key: 'dashboard',
    name: 'Dashboard',
    description: 'Executive workspace overview, KPIs, and operational charts.',
    routeBase: '/admin',
    order: 1,
    isSystem: true,
  },
  {
    key: 'products',
    name: 'Products',
    description: 'Product catalog, SKUs, barcodes, pricing, and CSV export.',
    routeBase: '/admin/inventory',
    order: 2,
    isSystem: true,
  },
  {
    key: 'categories',
    name: 'Categories',
    description: 'Nested category and subcategory hierarchy management.',
    routeBase: '/admin/categories',
    order: 3,
    isSystem: true,
  },
  {
    key: 'suppliers',
    name: 'Suppliers',
    description: 'Vendor directory, multi-contact records, and tax compliance.',
    routeBase: '/admin/suppliers',
    order: 4,
    isSystem: true,
  },
  {
    key: 'purchases',
    name: 'Purchase Management',
    description: 'Purchase orders, approval workflow, receiving, and settlements.',
    routeBase: '/admin/orders',
    order: 5,
    isSystem: true,
  },
  {
    key: 'sales',
    name: 'Sales Management',
    description: 'Sales orders, dispatch lifecycle, invoices, and returns.',
    routeBase: '/admin/sales',
    order: 6,
    isSystem: true,
  },
  {
    key: 'customers',
    name: 'Customer Management',
    description: 'Buyer profiles, GSTIN records, and order balances.',
    routeBase: '/admin/sales/customers',
    order: 7,
    isSystem: true,
  },
  {
    key: 'inventory',
    name: 'Inventory & Stock Management',
    description: 'Stock levels, adjustments, transfers, movement ledger, and valuation.',
    routeBase: '/admin/movements',
    order: 8,
    isSystem: true,
  },
  {
    key: 'warehouses',
    name: 'Warehouse Management',
    description: 'Storage hubs, capacity tracking, and facility activation.',
    routeBase: '/admin/warehouses',
    order: 9,
    isSystem: true,
  },
  {
    key: 'finance',
    name: 'Financial Management',
    description: 'Invoice settlements, purchase payables, refunds, and valuation.',
    routeBase: '/admin/sales/invoices',
    order: 10,
    isSystem: true,
  },
  {
    key: 'reports',
    name: 'Reports & Analytics',
    description: 'Operational reports, exports, and printable summaries.',
    routeBase: '/admin/reports',
    order: 11,
    isSystem: true,
  },
  {
    key: 'users',
    name: 'User Management',
    description: 'Employee directory, onboarding, departments, and account status.',
    routeBase: '/admin/users',
    order: 12,
    isSystem: true,
  },
  {
    key: 'roles',
    name: 'Role Management',
    description: 'System and custom role creation, duplication, and lifecycle.',
    routeBase: '/admin/roles',
    order: 13,
    isSystem: true,
  },
  {
    key: 'permissions',
    name: 'Permission Management',
    description: 'Permission matrix, templates, comparisons, and audit history.',
    routeBase: '/admin/permissions',
    order: 14,
    isSystem: true,
  },
  {
    key: 'notifications',
    name: 'Notifications',
    description: 'In-app stock alerts, approval notices, and inbox feed.',
    routeBase: '/admin',
    order: 15,
    isSystem: true,
  },
  {
    key: 'settings',
    name: 'Settings',
    description: 'Inventory defaults, valuation method, and workspace settings.',
    routeBase: '/admin/settings',
    order: 16,
    isSystem: true,
  },
]

function buildCatalogEntry(
  key,
  code,
  name,
  moduleKey,
  action,
  description,
  createdDate = '2026-01-15',
  updatedDate = '2026-12-10',
) {
  return {
    id: code,
    key,
    code,
    name,
    moduleKey,
    action,
    description,
    status: 'Active',
    isSystem: true,
    createdDate,
    updatedDate,
  }
}

export const INITIAL_PERMISSIONS_CATALOG = [
  // Dashboard
  buildCatalogEntry(PERMISSIONS.DASHBOARD_VIEW, 'DASHBOARD_VIEW', 'View Dashboard', 'dashboard', 'View', 'Access workspace dashboard and operational overview.'),
  buildCatalogEntry(PERMISSIONS.DASHBOARD_ANALYTICS, 'DASHBOARD_EXPORT', 'Export Dashboard Analytics', 'dashboard', 'Export', 'Inspect and export executive KPI trend metrics.'),

  // Products
  buildCatalogEntry(PERMISSIONS.INVENTORY_VIEW, 'PRODUCT_VIEW', 'View Products', 'products', 'View', 'Browse SKU catalog, pricing, and product details.'),
  buildCatalogEntry(PERMISSIONS.INVENTORY_CREATE, 'PRODUCT_CREATE', 'Create Products', 'products', 'Create', 'Add new SKUs, pricing, and stock thresholds.'),
  buildCatalogEntry(PERMISSIONS.INVENTORY_EDIT, 'PRODUCT_EDIT', 'Edit Products', 'products', 'Edit', 'Update existing product details and pricing.'),
  buildCatalogEntry(PERMISSIONS.INVENTORY_DELETE, 'PRODUCT_DELETE', 'Delete Products', 'products', 'Delete', 'Remove unused products from the catalog.'),
  buildCatalogEntry(PERMISSIONS.INVENTORY_EXPORT, 'PRODUCT_EXPORT', 'Export Products', 'products', 'Export', 'Export product catalog records to CSV.'),

  // Categories
  buildCatalogEntry(PERMISSIONS.CATEGORIES_VIEW, 'CATEGORY_VIEW', 'View Categories', 'categories', 'View', 'View category list and hierarchical tree.'),
  buildCatalogEntry(PERMISSIONS.CATEGORIES_CREATE, 'CATEGORY_CREATE', 'Create Categories', 'categories', 'Create', 'Add main categories and nested subcategories.'),
  buildCatalogEntry(PERMISSIONS.CATEGORIES_EDIT, 'CATEGORY_EDIT', 'Edit Categories', 'categories', 'Edit', 'Update category names, hierarchy, and display order.'),
  buildCatalogEntry(PERMISSIONS.CATEGORIES_DELETE, 'CATEGORY_DELETE', 'Delete Categories', 'categories', 'Delete', 'Delete categories and reassign child products.'),
  buildCatalogEntry(PERMISSIONS.CATEGORIES_EXPORT, 'CATEGORY_EXPORT', 'Export Categories', 'categories', 'Export', 'Download category hierarchy CSV.'),

  // Suppliers
  buildCatalogEntry(PERMISSIONS.SUPPLIERS_VIEW, 'SUPPLIER_VIEW', 'View Suppliers', 'suppliers', 'View', 'View vendor directory, contacts, and tax profiles.'),
  buildCatalogEntry(PERMISSIONS.SUPPLIERS_CREATE, 'SUPPLIER_CREATE', 'Create Suppliers', 'suppliers', 'Create', 'Onboard new supplier companies and contacts.'),
  buildCatalogEntry(PERMISSIONS.SUPPLIERS_EDIT, 'SUPPLIER_EDIT', 'Edit Suppliers', 'suppliers', 'Edit', 'Update vendor contacts, addresses, and payment terms.'),
  buildCatalogEntry(PERMISSIONS.SUPPLIERS_DELETE, 'SUPPLIER_DELETE', 'Delete Suppliers', 'suppliers', 'Delete', 'Delete inactive suppliers without open PO dependencies.'),
  buildCatalogEntry(PERMISSIONS.SUPPLIERS_EXPORT, 'SUPPLIER_EXPORT', 'Export Suppliers', 'suppliers', 'Export', 'Export supplier records to CSV.'),
  buildCatalogEntry(PERMISSIONS.SUPPLIERS_MANAGE, 'SUPPLIER_MANAGE', 'Manage Suppliers', 'suppliers', 'Manage', 'Full supplier lifecycle, verification, and preferred toggle.'),

  // Purchase Management
  buildCatalogEntry(PERMISSIONS.ORDERS_VIEW, 'PURCHASE_VIEW', 'View Purchase Orders', 'purchases', 'View', 'Inspect purchase orders, statuses, and vendor totals.'),
  buildCatalogEntry(PERMISSIONS.ORDERS_CREATE, 'PURCHASE_CREATE', 'Create Purchase Orders', 'purchases', 'Create', 'Draft and submit new supplier purchase orders.'),
  buildCatalogEntry(PERMISSIONS.ORDERS_EDIT, 'PURCHASE_EDIT', 'Edit Purchase Orders', 'purchases', 'Edit', 'Modify draft or pending purchase orders.'),
  buildCatalogEntry(PERMISSIONS.ORDERS_DELETE, 'PURCHASE_DELETE', 'Cancel / Delete Purchase Orders', 'purchases', 'Delete', 'Cancel eligible draft or open purchase orders.'),
  buildCatalogEntry(PERMISSIONS.ORDERS_APPROVE, 'PURCHASE_APPROVE', 'Approve Purchase Orders', 'purchases', 'Approve', 'Approve or reject submitted purchase orders.'),
  buildCatalogEntry(PERMISSIONS.ORDERS_EXPORT, 'PURCHASE_EXPORT', 'Export Purchase Orders', 'purchases', 'Export', 'Export purchase order logs and reports.'),
  buildCatalogEntry(PERMISSIONS.ORDERS_RECEIVE, 'PURCHASE_MANAGE', 'Receive Purchase Goods', 'purchases', 'Manage', 'Record inbound goods receipts against purchase orders.'),

  // Sales Management
  buildCatalogEntry(PERMISSIONS.SALES_VIEW, 'SALES_VIEW', 'View Sales Orders', 'sales', 'View', 'View sales orders, delivery statuses, and sales history.'),
  buildCatalogEntry(PERMISSIONS.SALES_CREATE, 'SALES_CREATE', 'Create Sales Orders', 'sales', 'Create', 'Create new customer sales orders with stock validation.'),
  buildCatalogEntry(PERMISSIONS.SALES_EDIT, 'SALES_EDIT', 'Edit Sales Orders', 'sales', 'Edit', 'Modify draft or unshipped sales orders.'),
  buildCatalogEntry(PERMISSIONS.SALES_DELETE, 'SALES_DELETE', 'Cancel Sales Orders', 'sales', 'Delete', 'Cancel orders and release reserved stock.'),
  buildCatalogEntry(PERMISSIONS.SALES_APPROVE, 'SALES_APPROVE', 'Confirm Sales Orders', 'sales', 'Approve', 'Confirm sales orders and reserve warehouse stock.'),
  buildCatalogEntry(PERMISSIONS.SALES_EXPORT, 'SALES_EXPORT', 'Export Sales Orders', 'sales', 'Export', 'Export sales orders and sales reports.'),
  buildCatalogEntry(PERMISSIONS.MOVEMENTS_DISPATCH, 'SALES_MANAGE', 'Fulfill & Dispatch Sales', 'sales', 'Manage', 'Pack, ship, deliver orders, and process sales returns.'),

  // Customer Management
  buildCatalogEntry(PERMISSIONS.CUSTOMERS_VIEW, 'CUSTOMER_VIEW', 'View Customers', 'customers', 'View', 'View buyer directory, GSTIN, and order history.'),
  buildCatalogEntry(PERMISSIONS.CUSTOMERS_CREATE, 'CUSTOMER_CREATE', 'Create Customers', 'customers', 'Create', 'Add retail or B2B customer accounts.'),
  buildCatalogEntry(PERMISSIONS.CUSTOMERS_EDIT, 'CUSTOMER_EDIT', 'Edit Customers', 'customers', 'Edit', 'Update customer contact, billing, and shipping details.'),
  buildCatalogEntry(PERMISSIONS.CUSTOMERS_DELETE, 'CUSTOMER_DELETE', 'Delete Customers', 'customers', 'Delete', 'Remove customers with no active order history.'),

  // Inventory & Stock Management
  buildCatalogEntry(PERMISSIONS.MOVEMENTS_VIEW, 'INVENTORY_VIEW', 'View Inventory & Ledger', 'inventory', 'View', 'View warehouse stock balances, alerts, and movement ledger.'),
  buildCatalogEntry(PERMISSIONS.MOVEMENTS_CREATE, 'INVENTORY_CREATE', 'Create Stock Transfers', 'inventory', 'Create', 'Draft inter-warehouse stock transfer requests.'),
  buildCatalogEntry(PERMISSIONS.MOVEMENTS_EDIT, 'INVENTORY_EDIT', 'Edit Draft Transfers', 'inventory', 'Edit', 'Modify draft stock transfers prior to dispatch.'),
  buildCatalogEntry(PERMISSIONS.MOVEMENTS_APPROVE, 'INVENTORY_APPROVE', 'Approve Stock Transfers', 'inventory', 'Approve', 'Approve pending inter-warehouse stock transfers.'),
  buildCatalogEntry(PERMISSIONS.MOVEMENTS_EXPORT, 'INVENTORY_EXPORT', 'Export Stock & Reports', 'inventory', 'Export', 'Export inventory balances, ledger, and valuation CSVs.'),
  buildCatalogEntry(PERMISSIONS.INVENTORY_ADJUST, 'INVENTORY_MANAGE', 'Adjust & Transfer Stock', 'inventory', 'Manage', 'Execute stock adjustments, cycle counts, and transfer receipts.'),

  // Warehouse Management
  buildCatalogEntry(PERMISSIONS.WAREHOUSES_VIEW, 'WAREHOUSE_VIEW', 'View Warehouses', 'warehouses', 'View', 'View warehouse hubs, capacity, and facility balances.'),
  buildCatalogEntry(PERMISSIONS.WAREHOUSES_CREATE, 'WAREHOUSE_CREATE', 'Create Warehouses', 'warehouses', 'Create', 'Register new storage hubs and depots.'),
  buildCatalogEntry(PERMISSIONS.WAREHOUSES_EDIT, 'WAREHOUSE_EDIT', 'Edit Warehouses', 'warehouses', 'Edit', 'Update warehouse managers, addresses, and capacity.'),
  buildCatalogEntry(PERMISSIONS.WAREHOUSES_DELETE, 'WAREHOUSE_DELETE', 'Delete Warehouses', 'warehouses', 'Delete', 'Remove empty warehouses without historical stock.'),
  buildCatalogEntry(PERMISSIONS.WAREHOUSES_MANAGE, 'WAREHOUSE_MANAGE', 'Manage Warehouse Status', 'warehouses', 'Manage', 'Activate or deactivate storage facilities.'),

  // Financial Management
  buildCatalogEntry(PERMISSIONS.FINANCE_VIEW, 'FINANCE_VIEW', 'View Financial Ledgers', 'finance', 'View', 'Inspect GST invoices, payables, receivables, and valuation.'),
  buildCatalogEntry(PERMISSIONS.FINANCE_CREATE, 'FINANCE_CREATE', 'Record Payments', 'finance', 'Create', 'Record supplier payments and customer invoice settlements.'),
  buildCatalogEntry(PERMISSIONS.FINANCE_APPROVE, 'FINANCE_APPROVE', 'Approve Refunds & Credits', 'finance', 'Approve', 'Authorize customer refunds and credit adjustments.'),
  buildCatalogEntry(PERMISSIONS.FINANCE_EXPORT, 'FINANCE_EXPORT', 'Export Financial Reports', 'finance', 'Export', 'Export payables, receivables, and valuation CSVs.'),
  buildCatalogEntry(PERMISSIONS.FINANCE_MANAGE, 'FINANCE_MANAGE', 'Manage Financial Terms', 'finance', 'Manage', 'Configure tax breakdown and valuation preferences.'),

  // Reports & Analytics
  buildCatalogEntry(PERMISSIONS.REPORTS_VIEW, 'REPORTS_VIEW', 'View Reports', 'reports', 'View', 'Access purchase, sales, and inventory analytics reports.'),
  buildCatalogEntry(PERMISSIONS.REPORTS_EXPORT, 'REPORTS_EXPORT', 'Export Reports', 'reports', 'Export', 'Download CSV datasets across reporting views.'),

  // User Management
  buildCatalogEntry(PERMISSIONS.USERS_VIEW, 'USER_VIEW', 'View Users', 'users', 'View', 'View user directory, departments, and account profiles.'),
  buildCatalogEntry(PERMISSIONS.USERS_CREATE, 'USER_CREATE', 'Create Users', 'users', 'Create', 'Register new team members and employee profiles.'),
  buildCatalogEntry(PERMISSIONS.USERS_EDIT, 'USER_EDIT', 'Edit Users', 'users', 'Edit', 'Update employee info, department, and designation.'),
  buildCatalogEntry(PERMISSIONS.USERS_DELETE, 'USER_DELETE', 'Delete Users', 'users', 'Delete', 'Remove non-protected user accounts.'),
  buildCatalogEntry(PERMISSIONS.USERS_EXPORT, 'USER_EXPORT', 'Export Users', 'users', 'Export', 'Export employee directory CSV.'),
  buildCatalogEntry(PERMISSIONS.USERS_MANAGE, 'USER_MANAGE', 'Manage User Accounts', 'users', 'Manage', 'Activate, deactivate, suspend, and bulk manage users.'),

  // Role Management
  buildCatalogEntry(PERMISSIONS.ROLES_VIEW, 'ROLE_VIEW', 'View Roles', 'roles', 'View', 'Inspect system/custom roles and assigned users.'),
  buildCatalogEntry(PERMISSIONS.ROLES_CREATE, 'ROLE_CREATE', 'Create Roles', 'roles', 'Create', 'Create new custom organizational roles.'),
  buildCatalogEntry(PERMISSIONS.ROLES_EDIT, 'ROLE_EDIT', 'Edit Roles', 'roles', 'Edit', 'Update custom role details and status.'),
  buildCatalogEntry(PERMISSIONS.ROLES_DELETE, 'ROLE_DELETE', 'Delete Roles', 'roles', 'Delete', 'Delete unassigned custom roles.'),
  buildCatalogEntry(PERMISSIONS.ROLES_MANAGE, 'ROLE_MANAGE', 'Manage Role Lifecycle', 'roles', 'Manage', 'Duplicate roles, toggle status, and assign users.'),

  // Permission Management
  buildCatalogEntry(PERMISSIONS.PERMISSIONS_VIEW, 'PERMISSION_VIEW', 'View Permissions', 'permissions', 'View', 'Access permission catalog, templates, matrix, and audit log.', '2026-12-19', '2026-12-19'),
  buildCatalogEntry(PERMISSIONS.PERMISSIONS_CREATE, 'PERMISSION_CREATE', 'Create Permissions', 'permissions', 'Create', 'Add new permission groups, actions, and custom templates.', '2026-12-19', '2026-12-19'),
  buildCatalogEntry(PERMISSIONS.PERMISSIONS_EDIT, 'PERMISSION_EDIT', 'Edit Permissions', 'permissions', 'Edit', 'Modify role permission sets and template configurations.', '2026-12-19', '2026-12-19'),
  buildCatalogEntry(PERMISSIONS.PERMISSIONS_EXPORT, 'PERMISSION_EXPORT', 'Export Permission Audit', 'permissions', 'Export', 'Export role matrix and permission history CSVs.', '2026-12-19', '2026-12-19'),
  buildCatalogEntry(PERMISSIONS.PERMISSIONS_MANAGE, 'PERMISSION_MANAGE', 'Manage Permissions', 'permissions', 'Manage', 'Full access to configure role permissions and templates.', '2026-12-19', '2026-12-19'),

  // Notifications
  buildCatalogEntry(PERMISSIONS.NOTIFICATIONS_VIEW, 'NOTIFICATION_VIEW', 'View Notifications', 'notifications', 'View', 'Read workspace alert inbox and stock notices.'),
  buildCatalogEntry(PERMISSIONS.NOTIFICATIONS_MANAGE, 'NOTIFICATION_MANAGE', 'Manage Notifications', 'notifications', 'Manage', 'Dismiss, mark read, and configure alert settings.'),

  // Settings
  buildCatalogEntry(PERMISSIONS.SETTINGS_VIEW, 'SETTINGS_VIEW', 'View Settings', 'settings', 'View', 'Inspect inventory and system configuration settings.'),
  buildCatalogEntry(PERMISSIONS.SETTINGS_EDIT, 'SETTINGS_EDIT', 'Edit Settings', 'settings', 'Edit', 'Modify warehouse defaults and operational preferences.'),
  buildCatalogEntry(PERMISSIONS.SETTINGS_MANAGE, 'SETTINGS_MANAGE', 'Manage System Settings', 'settings', 'Manage', 'Full governance over system and security rules.'),
]

export const INITIAL_PERMISSION_TEMPLATES = [
  {
    id: 'tpl_full_access',
    name: 'Full Access',
    description: 'Complete administrative access across every module and action.',
    isSystem: true,
    permissionKeys: [...ALL_PERMISSION_KEYS],
    updatedAt: '2026-12-19T09:00:00Z',
  },
  {
    id: 'tpl_read_only',
    name: 'Read Only',
    description: 'View-only access across modules with zero create, edit, or delete rights.',
    isSystem: true,
    permissionKeys: INITIAL_PERMISSIONS_CATALOG.filter((p) => p.action === 'View').map((p) => p.key),
    updatedAt: '2026-12-19T09:00:00Z',
  },
  {
    id: 'tpl_dept_manager',
    name: 'Department Manager',
    description: 'Operational create, edit, approve, and export rights without governance/security controls.',
    isSystem: false,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.DASHBOARD_ANALYTICS,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.INVENTORY_CREATE,
      PERMISSIONS.INVENTORY_EDIT,
      PERMISSIONS.INVENTORY_EXPORT,
      PERMISSIONS.CATEGORIES_VIEW,
      PERMISSIONS.CATEGORIES_CREATE,
      PERMISSIONS.CATEGORIES_EDIT,
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.SUPPLIERS_CREATE,
      PERMISSIONS.SUPPLIERS_EDIT,
      PERMISSIONS.SUPPLIERS_MANAGE,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_EDIT,
      PERMISSIONS.ORDERS_APPROVE,
      PERMISSIONS.ORDERS_RECEIVE,
      PERMISSIONS.ORDERS_EXPORT,
      PERMISSIONS.SALES_VIEW,
      PERMISSIONS.SALES_CREATE,
      PERMISSIONS.SALES_EDIT,
      PERMISSIONS.SALES_APPROVE,
      PERMISSIONS.SALES_EXPORT,
      PERMISSIONS.CUSTOMERS_VIEW,
      PERMISSIONS.CUSTOMERS_CREATE,
      PERMISSIONS.CUSTOMERS_EDIT,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_CREATE,
      PERMISSIONS.MOVEMENTS_APPROVE,
      PERMISSIONS.MOVEMENTS_TRANSFER,
      PERMISSIONS.INVENTORY_ADJUST,
      PERMISSIONS.WAREHOUSES_VIEW,
      PERMISSIONS.REPORTS_VIEW,
      PERMISSIONS.REPORTS_EXPORT,
      PERMISSIONS.NOTIFICATIONS_VIEW,
    ],
    updatedAt: '2026-12-19T09:00:00Z',
  },
  {
    id: 'tpl_inventory_ops',
    name: 'Inventory Operations',
    description: 'Stock monitoring, cycle counts, adjustments, transfers, and warehouse views.',
    isSystem: false,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.CATEGORIES_VIEW,
      PERMISSIONS.WAREHOUSES_VIEW,
      PERMISSIONS.MOVEMENTS_VIEW,
      PERMISSIONS.MOVEMENTS_CREATE,
      PERMISSIONS.MOVEMENTS_TRANSFER,
      PERMISSIONS.MOVEMENTS_CYCLE_COUNT,
      PERMISSIONS.MOVEMENTS_EXPORT,
      PERMISSIONS.INVENTORY_ADJUST,
      PERMISSIONS.NOTIFICATIONS_VIEW,
    ],
    updatedAt: '2026-12-19T09:00:00Z',
  },
  {
    id: 'tpl_sales_ops',
    name: 'Sales Operations',
    description: 'Customer management, sales orders, GST invoice printing, and payment receipts.',
    isSystem: false,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.SALES_VIEW,
      PERMISSIONS.SALES_CREATE,
      PERMISSIONS.SALES_EDIT,
      PERMISSIONS.SALES_EXPORT,
      PERMISSIONS.MOVEMENTS_DISPATCH,
      PERMISSIONS.CUSTOMERS_VIEW,
      PERMISSIONS.CUSTOMERS_CREATE,
      PERMISSIONS.CUSTOMERS_EDIT,
      PERMISSIONS.FINANCE_VIEW,
      PERMISSIONS.FINANCE_CREATE,
    ],
    updatedAt: '2026-12-19T09:00:00Z',
  },
  {
    id: 'tpl_purchase_ops',
    name: 'Purchase Operations',
    description: 'Supplier directory, drafting purchase orders, inbound goods receipt, and payables.',
    isSystem: false,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.SUPPLIERS_VIEW,
      PERMISSIONS.SUPPLIERS_CREATE,
      PERMISSIONS.SUPPLIERS_EDIT,
      PERMISSIONS.ORDERS_VIEW,
      PERMISSIONS.ORDERS_CREATE,
      PERMISSIONS.ORDERS_EDIT,
      PERMISSIONS.ORDERS_RECEIVE,
      PERMISSIONS.FINANCE_VIEW,
      PERMISSIONS.FINANCE_CREATE,
    ],
    updatedAt: '2026-12-19T09:00:00Z',
  },
  {
    id: 'tpl_custom_starter',
    name: 'Custom Template',
    description: 'Editable starter template for bespoke role configurations.',
    isSystem: false,
    permissionKeys: [
      PERMISSIONS.DASHBOARD_VIEW,
      PERMISSIONS.INVENTORY_VIEW,
      PERMISSIONS.CATEGORIES_VIEW,
      PERMISSIONS.REPORTS_VIEW,
    ],
    updatedAt: '2026-12-19T09:00:00Z',
  },
]

export const INITIAL_PERMISSION_HISTORY = [
  {
    id: 'PHST-1003',
    action: 'Permission Template Applied',
    roleId: 'role_auditor',
    roleName: 'Inventory Auditor',
    changedBy: 'Aarav Mehta',
    timestamp: '2026-12-18T11:20:00Z',
    previousValue: '4 permissions',
    newValue: 'Inventory & Audit subset (10 permissions)',
  },
  {
    id: 'PHST-1002',
    action: 'Permission Assigned',
    roleId: 'role_manager',
    roleName: 'Manager',
    changedBy: 'Aarav Mehta',
    timestamp: '2026-12-16T15:45:00Z',
    previousValue: 'Orders Approval disabled',
    newValue: 'PURCHASE_APPROVE, SALES_APPROVE enabled',
  },
  {
    id: 'PHST-1001',
    action: 'Role Permissions Initialized',
    roleId: 'role_admin',
    roleName: 'Admin',
    changedBy: 'System',
    timestamp: '2026-01-15T09:00:00Z',
    previousValue: '—',
    newValue: `Full Access (${ALL_PERMISSION_KEYS.length} permissions)`,
  },
]

export function readStoredPermissionGroups() {
  try {
    const raw = localStorage.getItem(PERMISSION_GROUPS_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(
        PERMISSION_GROUPS_STORAGE_KEY,
        JSON.stringify(INITIAL_PERMISSION_GROUPS),
      )
      return [...INITIAL_PERMISSION_GROUPS]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : [...INITIAL_PERMISSION_GROUPS]
  } catch {
    return [...INITIAL_PERMISSION_GROUPS]
  }
}

export function writeStoredPermissionGroups(groups) {
  localStorage.setItem(PERMISSION_GROUPS_STORAGE_KEY, JSON.stringify(groups))
  return groups
}

export function readStoredPermissionsCatalog() {
  try {
    const raw = localStorage.getItem(PERMISSIONS_CATALOG_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(
        PERMISSIONS_CATALOG_STORAGE_KEY,
        JSON.stringify(INITIAL_PERMISSIONS_CATALOG),
      )
      return [...INITIAL_PERMISSIONS_CATALOG]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...INITIAL_PERMISSIONS_CATALOG]
    }
    // Reconcile system catalog items with latest code definitions while preserving custom items and status toggles
    const systemCatalogMap = new Map(INITIAL_PERMISSIONS_CATALOG.map((p) => [p.key, p]))
    const savedByKey = new Map(parsed.map((p) => [p.key, p]))

    const reconciledSystem = INITIAL_PERMISSIONS_CATALOG.map((base) => {
      const saved = savedByKey.get(base.key)
      return saved
        ? { ...base, status: saved.status || base.status, updatedDate: saved.updatedDate || base.updatedDate }
        : base
    })
    const customItems = parsed.filter((p) => !p.isSystem && !systemCatalogMap.has(p.key))
    const merged = [...reconciledSystem, ...customItems]

    if (JSON.stringify(merged) !== raw) {
      localStorage.setItem(PERMISSIONS_CATALOG_STORAGE_KEY, JSON.stringify(merged))
    }
    return merged
  } catch {
    return [...INITIAL_PERMISSIONS_CATALOG]
  }
}

export function writeStoredPermissionsCatalog(catalog) {
  localStorage.setItem(PERMISSIONS_CATALOG_STORAGE_KEY, JSON.stringify(catalog))
  return catalog
}

export function readStoredPermissionTemplates() {
  try {
    const raw = localStorage.getItem(PERMISSION_TEMPLATES_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(
        PERMISSION_TEMPLATES_STORAGE_KEY,
        JSON.stringify(INITIAL_PERMISSION_TEMPLATES),
      )
      return [...INITIAL_PERMISSION_TEMPLATES]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return [...INITIAL_PERMISSION_TEMPLATES]
    }
    const validKeySet = new Set(ALL_PERMISSION_KEYS)
    const systemTplMap = new Map(INITIAL_PERMISSION_TEMPLATES.map((t) => [t.id, t]))
    const cleaned = parsed.map((t) => {
      if (t.isSystem && systemTplMap.has(t.id)) {
        return { ...t, permissionKeys: [...systemTplMap.get(t.id).permissionKeys] }
      }
      return {
        ...t,
        permissionKeys: (t.permissionKeys || []).filter((k) => validKeySet.has(k) || k.includes('.')),
      }
    })
    return cleaned
  } catch {
    return [...INITIAL_PERMISSION_TEMPLATES]
  }
}

export function writeStoredPermissionTemplates(templates) {
  localStorage.setItem(PERMISSION_TEMPLATES_STORAGE_KEY, JSON.stringify(templates))
  return templates
}

export function readStoredPermissionHistory() {
  try {
    const raw = localStorage.getItem(PERMISSION_HISTORY_STORAGE_KEY)
    if (!raw) {
      localStorage.setItem(
        PERMISSION_HISTORY_STORAGE_KEY,
        JSON.stringify(INITIAL_PERMISSION_HISTORY),
      )
      return [...INITIAL_PERMISSION_HISTORY]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...INITIAL_PERMISSION_HISTORY]
  } catch {
    return [...INITIAL_PERMISSION_HISTORY]
  }
}

export function writeStoredPermissionHistory(history) {
  localStorage.setItem(PERMISSION_HISTORY_STORAGE_KEY, JSON.stringify(history))
  return history
}
