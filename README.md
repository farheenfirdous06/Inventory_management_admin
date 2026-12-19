# StockFlow IMS — Enterprise Inventory Management System (Frontend)

A modern, enterprise-grade SaaS frontend for multi-warehouse inventory operations, built with **React 19**, **Vite**, **Tailwind CSS v4**, **React Router v7**, **Recharts**, and **Lucide React**.

> **Current Status:** Phases 1, 2, 3, 4.1, and 4.2 are implemented using centralized frontend mock data and `localStorage` persistence (no backend/database connected yet).

---

## Tech Stack

| Category | Technology | Version |
| :--- | :--- | :--- |
| UI Library | React & React DOM | `^19.3.1` |
| Build Tool | Vite (`@vitejs/plugin-react`) | `^8.4.2` |
| Styling | Tailwind CSS (`@tailwindcss/vite`) | `^4.3.5` |
| Routing | React Router DOM | `^7.18.7` |
| Charts | Recharts | `^3.11.3` |
| Icons | Lucide React | `^1.89.0` |
| Linting | ESLint (`@eslint/js`, React Hooks, React Refresh) | `^10.16.0` |

---

## Key Features & Implemented Modules

### 1. Authentication & Onboarding (Phase 2)
- **Login (`/login`)**:
  - Email address & password inputs with inline validation, live valid indicator, and show/hide password toggle.
  - **Remember me** toggle (`localStorage` vs `sessionStorage` session persistence), **Forgot password?** link, loading spinner, and error alert banners.
  - **Quick-Fill Demo Accounts** panel for one-click testing of active roles and pending accounts.
- **Public Registration (`/register`)**:
  - Collects **Full name**, **Email address**, **Phone number**, **Password** (with 5-level strength bar & 4 requirement badges), **Confirm password** (with live match indicator), and **Terms and Conditions** checkbox + modal.
  - **OTP Verification (Frontend Mock — Option A)**: Both **Email address** and **Phone number** require 6-digit OTP verification before registration submits. Test OTPs are generated and displayed on screen with a 1-click **Auto-fill OTP** option and a 30-second resend cooldown.
  - **Pending Role Assignment Policy**: Public users cannot select their own roles. Every newly registered account is created with `roleId: null` and `accountStatus: "pending_role_assignment"`, awaiting administrator role assignment.
- **Password Recovery (`/forgot-password`)**: Simulated reset request flow against registered mock accounts.
- **Pending Approval Screen (`/pending-approval`)**: Authenticated status screen for users whose accounts are pending dynamic role assignment.

### 2. Common Application Layout (Phase 3.1)
- **Collapsible Sidebar (`Sidebar.jsx`)**: Smooth desktop expand/collapse (`256px` ↔ `74px`), responsive mobile drawer, grouped navigation sections, active link highlighting, role scope summary, and sign-out action.
- **Top Navigation Header (`TopHeader.jsx`)**: Sticky header with dynamic **Breadcrumbs**, **Global Search** modal (`Ctrl + K` / `⌘ + K`, keyboard-navigable across permitted routes), **Notifications Panel** (All/Unread filter & mark-all-read), and **User Profile Menu** (role badge, facility scope, permission count, account summary link, and sign-out).

### 3. Dynamic RBAC Foundation (Phase 3.2 & 3.3)
- **Separated Entities**:
  - **Permissions Catalog** (`src/config/permissions.js`): Module-grouped permission keys (`dashboard.*`, `inventory.*`, `warehouses.*`, `suppliers.*`, `orders.*`, `movements.*`, `reports.*`, `users.*`, `roles.*`, `settings.*`).
  - **Dynamic Roles** (`src/data/mockRoles.js`): Roles store `permissionKeys`, `navPreset`, `homePath`, and metadata independently of role names, supporting built-in presets (`Admin`, `Manager`, `Staff`) as well as custom roles (`Inventory Auditor`).
- **Permission Evaluation (`src/utils/rbac.js`, `usePermission.js`, `PermissionGate.jsx`, `ProtectedRoute.jsx`)**:
  - Zero hardcoded role-name authorization checks (`=== 'Admin'`).
  - Sidebar links, global search results, page routes, and action buttons are dynamically gated using permission keys.
- **Role-Specific Navigation Configurations (`src/config/navigation.js`)**:
  - Separate configurations (`ADMIN_NAVIGATION`, `MANAGER_NAVIGATION`, `STAFF_NAVIGATION`, `CUSTOM_ROLE_NAVIGATION`) filtered dynamically by granted permissions.

### 4. Inventory Management Dashboard (Phase 4.1)
- **Welcome & Controls (`DashboardWelcome.jsx`)**: Time-of-day greeting, current date, RBAC-gated quick actions (`Add Product`, `New Purchase`, `Stock Ledger`, `Export Snapshot` CSV), **Refresh** button with skeleton loaders, and **Date Range Selector** (`Today`, `7 Days`, `30 Days`, `This Month`, `Custom`).
- **8 Calculated KPI Cards (`DashboardKpiGrid.jsx`)**:
  - `Total Products`, `Total Stock Quantity`, `Total Inventory Value`, `Total Suppliers`, `Total Customers`, `Low Stock Products`, `Pending Purchase Orders`, and `Total Sales Revenue`.
  - Features animated numeric count-up (`useCountUp.js`), 6-point SVG sparklines, semantic color themes, hover micro-interactions, and click-to-inspect navigation/scrolling.
- **5 Interactive Charts (`DashboardCharts.jsx`)**:
  - **Sales Overview** (Area chart)
  - **Purchase Overview** (Gradient Bar chart)
  - **Sales vs Purchases** (Comparative grouped Bar chart with calculated **Net Spread** badge)
  - **Inventory by Category** (Donut chart with valuation & category breakdown)
  - **Stock Status** (Donut chart + progress bars for `In Stock`, `Low Stock`, and `Out of Stock`)
- **Inventory Alerts (`InventoryAlertsCard.jsx`)**: Filterable (`All`, `Out of Stock`, `Low Stock`, `Critical`) and searchable alert list with visual stock depletion bars and a permission-gated **Restock** modal (`orders.create`).
- **Top Selling Products (`TopSellingProductsCard.jsx`)**: Ranked SKUs by revenue for the selected date range with units sold, share badges, and progress bars.
- **Recent Transactions (`RecentTransactionsSection.jsx`)**: Separate **Recent Purchases** and **Recent Sales** tables with status filters, search, empty states, and clickable rows opening a Transaction Summary modal.
- **Recent Activities (`RecentActivitiesCard.jsx`)**: Live operational event timeline with category filter chips (`All`, `Sales`, `Purchases`, `Stock`, `Catalog`).

### 5. Product Management Module (Phase 4.2)
- **Product Listing (`ProductListPage.jsx`)**:
  - Summary cards (`Total Products`, `Active Products`, `Inactive Products`, `Low-Stock Products`) with click-to-filter support.
  - Real-time search by **Product Name, SKU, or Barcode**, plus filters for **Category**, **Brand**, and **Status**, and sorting by Name, Selling Price, Stock, and Updated Date.
  - Toggle between **Table View** (`ProductTable.jsx`) and **Grid View** (`ProductGrid.jsx`), with **Pagination** (`Pagination.jsx`), **CSV Export**, empty states, and permission-gated actions.
- **Add & Edit Product (`ProductFormPage.jsx`)**:
  - Four structured sections: **Basic Information** (Name, unique SKU, unique Barcode, auto-generators, Brand, Category/Subcategory, Description, Image upload/URL with live preview), **Pricing Information** (Purchase Price, Selling Price, Tax/GST %, Discount %, and live auto-calculated **Profit Margin**), **Inventory Information** (Unit of Measurement, Opening/Current Stock, Min/Max/Reorder levels, Warehouse), and **Additional Details** (Active/Inactive status, Product Type, interactive Tag chips, Notes).
  - Full client-side validation (`productValidation.js`) preventing duplicate SKUs and Barcodes.
- **Product Details (`ProductDetailPage.jsx`)**:
  - Displays product image, SKU, barcode, category/brand, pricing & profit margin breakdown, stock threshold gauge (Min / Reorder / Max), created/updated timestamps, notes, recent product activity feed, Activate/Deactivate toggle, Edit action, and Delete confirmation modal.
- **Dashboard & Persistence Sync (`productService.js`, `mockProducts.js`)**:
  - Products persist in `localStorage` (`stockflow_products_v1`), reference categories by `categoryId`, and dynamically update Phase 4.1 Dashboard KPIs, charts, and stock alerts.

---

## Demo Accounts

All demo accounts in `src/data/mockUsers.js` use the password **`Password@123`** (or can be auto-filled from the Login page):

| Role | Email | Password | Landing Route | Scope |
| :--- | :--- | :--- | :--- | :--- |
| **Admin** | `admin@stockflow.io` | `Password@123` | `/admin` | All Warehouses (all permissions) |
| **Manager** | `manager@stockflow.io` | `Password@123` | `/manager` | Central Hub - Mumbai |
| **Staff** | `staff@stockflow.io` | `Password@123` | `/staff` | Central Hub - Mumbai |
| **Inventory Auditor** *(Custom Role)* | `auditor@stockflow.io` | `Password@123` | `/workspace` | All Warehouses (read/audit & reports) |
| **Pending Account** | `pending@stockflow.io` | `Password@123` | `/pending-approval` | Unassigned (`pending_role_assignment`) |

---

## Application Routes

- **Public Routes** (`PublicOnlyRoute`): `/login`, `/register`, `/forgot-password`
- **Authenticated Pending Route**: `/pending-approval`
- **Admin Workspace** (`/admin`): `/admin`, `/admin/profile`, `/admin/inventory`, `/admin/inventory/new`, `/admin/inventory/:productId`, `/admin/inventory/:productId/edit`, `/admin/warehouses`, `/admin/suppliers`, `/admin/orders`, `/admin/movements`, `/admin/reports`, `/admin/users`, `/admin/roles`, `/admin/settings`
- **Manager Workspace** (`/manager`): `/manager`, `/manager/profile`, `/manager/inventory`, `/manager/inventory/new`, `/manager/inventory/:productId`, `/manager/inventory/:productId/edit`, `/manager/suppliers`, `/manager/orders`, `/manager/movements`, `/manager/reports`
- **Staff Workspace** (`/staff`): `/staff`, `/staff/profile`, `/staff/inventory`, `/staff/inventory/:productId`, `/staff/receiving`, `/staff/movements`
- **Custom Dynamic Role Workspace** (`/workspace`): `/workspace`, `/workspace/profile`, `/workspace/inventory`, `/workspace/inventory/:productId`, `/workspace/warehouses`, `/workspace/orders`, `/workspace/movements`, `/workspace/reports`
- **Fallback / Access Control**: `/unauthorized`

---

## Project Structure

```text
frontend/
├── index.html
├── package.json
├── vite.config.js
└── src/
    ├── App.jsx
    ├── main.jsx
    ├── styles/
    │   └── index.css               # Tailwind v4 theme tokens & accessible animations
    ├── config/
    │   ├── navigation.js           # Role-preset navigation configs filtered by RBAC
    │   └── permissions.js          # Centralized module-wise permission definitions
    ├── data/
    │   ├── mockDashboardData.js    # Centralized orders, sales, & live dashboard snapshot calculator
    │   ├── mockNotifications.js    # Mock header notifications
    │   ├── mockProducts.js         # Mock categories, brands, units, warehouses, & initial products
    │   ├── mockRoles.js            # Dynamic role definitions (Admin, Manager, Staff, Custom)
    │   └── mockUsers.js            # Demo user accounts
    ├── hooks/
    │   ├── authContext.js
    │   ├── useAuth.js
    │   ├── useCountUp.js           # Animated numeric counter hook
    │   └── usePermission.js        # Permission evaluation hook
    ├── layouts/
    │   └── AppLayout.jsx           # Shared Sidebar + TopHeader + GlobalSearch shell
    ├── routes/
    │   ├── AppRoutes.jsx
    │   ├── ProtectedRoute.jsx
    │   └── PublicOnlyRoute.jsx
    ├── services/
    │   ├── authService.js          # Mock auth, OTP generator, & localStorage session service
    │   └── productService.js       # Product CRUD, pricing margin math, CSV export, & localStorage store
    ├── utils/
    │   ├── productValidation.js    # Product form & duplicate SKU/barcode validators
    │   ├── rbac.js                 # Permission-checking & nav-filtering helpers
    │   └── validation.js           # Email, phone, password strength, & form validators
    ├── components/
    │   ├── AuthBrandPanel.jsx
    │   ├── AuthProvider.jsx
    │   ├── Button.jsx
    │   ├── FormField.jsx
    │   ├── PermissionGate.jsx
    │   ├── dashboard/              # KPI grid, Recharts cards, alerts, transactions, activities
    │   ├── layout/                 # Sidebar, TopHeader, Breadcrumb, Notifications, Search, Profile
    │   ├── products/               # ProductTable, ProductGrid, ProductThumbnail
    │   └── ui/                     # Badge, Card, Checkbox, Dropdown, Loader/Skeleton, Modal, OTP, Pagination, Select, Table
    └── pages/
        ├── AccountSummaryPage.jsx
        ├── DashboardPage.jsx
        ├── WorkspaceHomePage.jsx
        ├── WorkspaceModulePage.jsx
        ├── admin/AdminHome.jsx
        ├── manager/ManagerHome.jsx
        ├── staff/StaffHome.jsx
        ├── products/               # ProductListPage, ProductFormPage, ProductDetailPage
        └── auth/
            ├── ForgotPasswordPage.jsx
            ├── LoginPage.jsx
            ├── PendingApprovalPage.jsx
            ├── RegisterPage.jsx
            └── UnauthorizedPage.jsx
```

---

## Getting Started

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Run ESLint
npm run lint

# 4. Build for production
npm run build

# 5. Preview the production build locally
npm run preview
```

---

## Planned / Upcoming Modules

- **Phase 4.3 – 4.7**: Full CRUD & transactional UIs for Categories, Suppliers, Purchase Orders, Sales, and Inventory Stock Movements.
- **Phase 5**: Admin User Directory and Dynamic Role & Permission Management UI.
- **Backend Integration**: Replace mock `authService.js` and `mockDashboardData.js` with REST/GraphQL APIs and real email/SMS OTP delivery.
