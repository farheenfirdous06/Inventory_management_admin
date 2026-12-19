export const PERMISSIONS = {
  DASHBOARD_VIEW: 'dashboard.view',
  DASHBOARD_ANALYTICS: 'dashboard.analytics',

  INVENTORY_VIEW: 'inventory.view',
  INVENTORY_CREATE: 'inventory.create',
  INVENTORY_EDIT: 'inventory.edit',
  INVENTORY_DELETE: 'inventory.delete',
  INVENTORY_ADJUST: 'inventory.adjust',

  CATEGORIES_VIEW: 'categories.view',
  CATEGORIES_CREATE: 'categories.create',
  CATEGORIES_EDIT: 'categories.edit',
  CATEGORIES_DELETE: 'categories.delete',

  WAREHOUSES_VIEW: 'warehouses.view',
  WAREHOUSES_MANAGE: 'warehouses.manage',

  SUPPLIERS_VIEW: 'suppliers.view',
  SUPPLIERS_MANAGE: 'suppliers.manage',

  ORDERS_VIEW: 'orders.view',
  ORDERS_CREATE: 'orders.create',
  ORDERS_APPROVE: 'orders.approve',
  ORDERS_RECEIVE: 'orders.receive',

  MOVEMENTS_VIEW: 'movements.view',
  MOVEMENTS_TRANSFER: 'movements.transfer',
  MOVEMENTS_DISPATCH: 'movements.dispatch',
  MOVEMENTS_CYCLE_COUNT: 'movements.cycle_count',

  REPORTS_VIEW: 'reports.view',
  REPORTS_EXPORT: 'reports.export',

  USERS_VIEW: 'users.view',
  USERS_MANAGE: 'users.manage',

  ROLES_VIEW: 'roles.view',
  ROLES_MANAGE: 'roles.manage',

  SETTINGS_VIEW: 'settings.view',
  SETTINGS_MANAGE: 'settings.manage',
}

export const PERMISSION_MODULES = [
  {
    moduleKey: 'dashboard',
    moduleLabel: 'Dashboard & Overview',
    description: 'Access role workspace overview and operational analytics.',
    permissions: [
      { key: PERMISSIONS.DASHBOARD_VIEW, label: 'View workspace overview', action: 'view' },
      { key: PERMISSIONS.DASHBOARD_ANALYTICS, label: 'View executive analytics', action: 'analytics' },
    ],
  },
  {
    moduleKey: 'inventory',
    moduleLabel: 'Inventory & SKUs',
    description: 'View catalog items, adjust stock, and manage SKU records.',
    permissions: [
      { key: PERMISSIONS.INVENTORY_VIEW, label: 'View SKU catalog', action: 'view' },
      { key: PERMISSIONS.INVENTORY_CREATE, label: 'Create SKUs', action: 'create' },
      { key: PERMISSIONS.INVENTORY_EDIT, label: 'Edit SKU details', action: 'edit' },
      { key: PERMISSIONS.INVENTORY_DELETE, label: 'Archive or delete SKUs', action: 'delete' },
      { key: PERMISSIONS.INVENTORY_ADJUST, label: 'Adjust stock quantities', action: 'adjust' },
    ],
  },
  {
    moduleKey: 'categories',
    moduleLabel: 'Categories & Hierarchy',
    description: 'Organize main categories, nested subcategories, and product taxonomy.',
    permissions: [
      { key: PERMISSIONS.CATEGORIES_VIEW, label: 'View categories & tree', action: 'view' },
      { key: PERMISSIONS.CATEGORIES_CREATE, label: 'Create categories & subcategories', action: 'create' },
      { key: PERMISSIONS.CATEGORIES_EDIT, label: 'Edit & move categories', action: 'edit' },
      { key: PERMISSIONS.CATEGORIES_DELETE, label: 'Delete & reassign categories', action: 'delete' },
    ],
  },
  {
    moduleKey: 'warehouses',
    moduleLabel: 'Warehouses',
    description: 'Monitor facility capacity and configure storage hubs.',
    permissions: [
      { key: PERMISSIONS.WAREHOUSES_VIEW, label: 'View warehouse hubs', action: 'view' },
      { key: PERMISSIONS.WAREHOUSES_MANAGE, label: 'Configure warehouses & bins', action: 'manage' },
    ],
  },
  {
    moduleKey: 'suppliers',
    moduleLabel: 'Suppliers',
    description: 'Access vendor directory and procurement contacts.',
    permissions: [
      { key: PERMISSIONS.SUPPLIERS_VIEW, label: 'View suppliers', action: 'view' },
      { key: PERMISSIONS.SUPPLIERS_MANAGE, label: 'Manage supplier records', action: 'manage' },
    ],
  },
  {
    moduleKey: 'purchase_orders',
    moduleLabel: 'Purchase Orders',
    description: 'Raise, authorize, and receive replenishment orders.',
    permissions: [
      { key: PERMISSIONS.ORDERS_VIEW, label: 'View purchase orders', action: 'view' },
      { key: PERMISSIONS.ORDERS_CREATE, label: 'Create purchase orders', action: 'create' },
      { key: PERMISSIONS.ORDERS_APPROVE, label: 'Approve purchase orders', action: 'approve' },
      { key: PERMISSIONS.ORDERS_RECEIVE, label: 'Receive inbound shipments', action: 'receive' },
    ],
  },
  {
    moduleKey: 'stock_movements',
    moduleLabel: 'Stock Movements',
    description: 'Execute transfers, dispatches, and cycle counts.',
    permissions: [
      { key: PERMISSIONS.MOVEMENTS_VIEW, label: 'View stock ledger', action: 'view' },
      { key: PERMISSIONS.MOVEMENTS_TRANSFER, label: 'Execute stock transfers', action: 'transfer' },
      { key: PERMISSIONS.MOVEMENTS_DISPATCH, label: 'Execute outbound dispatches', action: 'dispatch' },
      { key: PERMISSIONS.MOVEMENTS_CYCLE_COUNT, label: 'Submit cycle counts', action: 'cycle_count' },
    ],
  },
  {
    moduleKey: 'reports',
    moduleLabel: 'Reports & Exports',
    description: 'Inspect valuation reports and export CSV/audit data.',
    permissions: [
      { key: PERMISSIONS.REPORTS_VIEW, label: 'View operational reports', action: 'view' },
      { key: PERMISSIONS.REPORTS_EXPORT, label: 'Export report files', action: 'export' },
    ],
  },
  {
    moduleKey: 'administration',
    moduleLabel: 'Administration & Security',
    description: 'Govern workspace users, dynamic roles, and global settings.',
    permissions: [
      { key: PERMISSIONS.USERS_VIEW, label: 'View user directory', action: 'view' },
      { key: PERMISSIONS.USERS_MANAGE, label: 'Manage user accounts', action: 'manage' },
      { key: PERMISSIONS.ROLES_VIEW, label: 'View roles & permissions', action: 'view' },
      { key: PERMISSIONS.ROLES_MANAGE, label: 'Manage dynamic roles', action: 'manage' },
      { key: PERMISSIONS.SETTINGS_VIEW, label: 'View system settings', action: 'view' },
      { key: PERMISSIONS.SETTINGS_MANAGE, label: 'Update system settings', action: 'manage' },
    ],
  },
]

export const ALL_PERMISSION_KEYS = Object.values(PERMISSIONS)
