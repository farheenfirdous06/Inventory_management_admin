# StockFlow IMS (Frontend)

Web-based Inventory and ERP Management frontend built with React, Vite, and Tailwind CSS. Uses modular service layers and `localStorage` persistence for client-side workflows.

## Tech Stack

- **Framework:** React 19, Vite 8
- **Routing:** React Router DOM 7
- **Styling:** Tailwind CSS 4
- **Charts & Icons:** Recharts 3, Lucide React
- **Linting:** ESLint

## Modules Included

- **Authentication & Access Control:** Login, registration with email/phone verification, password recovery, pending-approval flow, and role-based routes.
- **Dashboard:** KPI summary cards, revenue and stock charts, alerts, and recent activity feed.
- **Products & Categories:** SKU catalog, pricing/margins, stock thresholds, and nested category/subcategory trees.
- **Suppliers:** Vendor directory, multiple contact persons, billing/shipping addresses, GSTIN/PAN details, and supplied products.
- **Purchases:** Purchase orders, CGST/SGST and IGST calculation, approvals, partial/full goods receiving, payments, and reports.
- **Sales & Invoicing:** Customer directory, sales orders with stock reservation and dispatch checks, GST invoices, payment collection, returns, and reports.
- **Inventory & Warehouses:** Multi-warehouse stock tracking (`Available`, `Reserved`, `Damaged`, `In Transit`), stock adjustments, inter-warehouse transfers, immutable movement ledger, alerts, and weighted average valuation.
- **User, Role & Access Management:** Employee directory, dynamic departments/designations, custom/system roles, role assignments, role permission matrix, templates, audit history, and route/action-level access control.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Available Scripts

- `npm run dev` — Start the local Vite development server
- `npm run build` — Build for production (`dist/`)
- `npm run lint` — Run ESLint checks
- `npm run preview` — Preview the production build locally

## Demo Login Credentials

All seeded demo accounts use the password `Password@123`:

- **Admin:** `admin@stockflow.io`
- **Manager:** `manager@stockflow.io`
- **Staff:** `staff@stockflow.io`
- **Inventory Auditor:** `auditor@stockflow.io`

## Project Structure

```text
src/
├── components/   # Reusable UI primitives and module-specific tables/modals/charts
├── config/       # Navigation menus and permission keys
├── data/         # Seed data and localStorage helpers
├── layouts/      # Application shell (sidebar, topbar, breadcrumbs)
├── pages/        # Route-level pages grouped by module
├── routes/       # Route definitions and auth/permission guards
├── services/     # State management and business logic per module
└── utils/        # Form validators, RBAC checks, and calculation helpers
```

