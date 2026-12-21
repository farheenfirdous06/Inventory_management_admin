import {
  ArrowUpRight,
  BarChart3,
  Boxes,
  CheckCircle2,
  ClipboardList,
  KeyRound,
  Layers,
  Package,
  ShieldCheck,
  Warehouse,
} from 'lucide-react'

const KPI_CARDS = [
  { label: 'Total Valuation', value: '₹48.2L', delta: '+8.4%' },
  { label: 'Inventory Accuracy', value: '99.94%', delta: 'SLA Met' },
  { label: 'Active Facilities', value: '04 Hubs', delta: 'Synced' },
]

const SKU_ROWS = [
  {
    sku: 'SKU-EL-1042',
    name: 'Industrial Barcode Scanner Pro',
    hub: 'Mumbai Hub',
    qty: '142 units',
    status: 'Healthy',
  },
  {
    sku: 'SKU-CM-5021',
    name: 'RFID Inventory Smart Tags',
    hub: 'Bengaluru Hub',
    qty: '310 packs',
    status: 'Healthy',
  },
  {
    sku: 'SKU-PK-2081',
    name: 'Heavy-Duty Corrugated Box',
    hub: 'Delhi Depot',
    qty: '38 units',
    status: 'Reorder',
  },
]

export function AuthBrandPanel() {
  return (
    <aside className="relative hidden lg:flex flex-1 flex-col justify-between overflow-hidden bg-[#090d16] p-7 xl:p-10 text-white">
      {/* Subtle layered radial glow & engineering dot grid */}
      <div className="pointer-events-none absolute -right-28 -top-24 h-[460px] w-[460px] rounded-full bg-teal-500/15 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 left-10 h-[380px] w-[380px] rounded-full bg-indigo-500/12 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 1px 1px, rgba(226,232,240,0.65) 1px, transparent 0)',
          backgroundSize: '28px 28px',
        }}
      />

      {/* Top Status Header */}
      <div className="relative z-10 flex items-center justify-between gap-4">
        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-slate-300">
          <Layers className="h-3.5 w-3.5 text-teal-400" />
          <span>StockFlow Cloud Architecture • v2.4</span>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
          All Services Operational
        </div>
      </div>

      {/* Center Product Showcase */}
      <div className="relative z-10 my-auto py-5 space-y-5 max-w-2xl mx-auto w-full">
        <div className="space-y-2.5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-teal-400">
            Enterprise Supply Chain Control
          </p>
          <h2 className="text-[clamp(1.45rem,2.1vw,2.1rem)] font-semibold leading-[1.15] tracking-[-0.025em] text-white">
            One unified ledger for every warehouse, SKU, and operator.
          </h2>
          <p className="max-w-xl text-sm leading-relaxed text-slate-400">
            Eliminate stockouts and manual reconciliation with real-time bin visibility, verified inbound receipts, and administrator-governed dynamic roles.
          </p>
        </div>

        {/* Miniature App Shell Preview */}
        <div className="rounded-2xl border border-white/12 bg-[#0f1523]/95 shadow-[0_30px_70px_-15px_rgba(0,0,0,0.65)] overflow-hidden">
          {/* App Window Top Bar */}
          <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-4 py-3">
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-md bg-teal-600 text-white">
                <Boxes className="h-3.5 w-3.5" />
              </div>
              <span className="text-xs font-semibold text-white">
                StockFlow Control Tower
              </span>
              <span className="text-xs text-slate-500">/</span>
              <span className="text-xs text-slate-400">Network Overview</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[11px] font-medium text-slate-300">
              <KeyRound className="h-3 w-3 text-teal-400" />
              Dynamic RBAC
            </span>
          </div>

          <div className="grid grid-cols-12">
            {/* Miniature Sidebar */}
            <div className="col-span-3 hidden xl:flex flex-col gap-1 border-r border-white/10 bg-white/[0.02] p-3 text-[11px] text-slate-400">
              <div className="flex items-center gap-2 rounded-lg bg-teal-500/15 px-2.5 py-2 font-medium text-teal-300">
                <BarChart3 className="h-3.5 w-3.5" />
                Overview
              </div>
              <div className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-slate-400">
                <Package className="h-3.5 w-3.5" />
                Inventory
              </div>
              <div className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-slate-400">
                <Warehouse className="h-3.5 w-3.5" />
                Facilities
              </div>
              <div className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-slate-400">
                <ClipboardList className="h-3.5 w-3.5" />
                Orders
              </div>
            </div>

            {/* Miniature Main Workspace */}
            <div className="col-span-12 xl:col-span-9 p-4 space-y-4">
              {/* KPI Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                {KPI_CARDS.map((kpi) => (
                  <div
                    key={kpi.label}
                    className="rounded-xl border border-white/10 bg-white/[0.04] p-3"
                  >
                    <p className="text-[11px] text-slate-400">{kpi.label}</p>
                    <div className="mt-1.5 flex items-baseline justify-between gap-1">
                      <span className="text-base font-semibold tabular-nums text-white">
                        {kpi.value}
                      </span>
                      <span className="inline-flex items-center text-[10px] font-semibold text-emerald-400">
                        {kpi.delta}
                        <ArrowUpRight className="ml-0.5 h-3 w-3" />
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Velocity Chart */}
              <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="font-medium text-slate-200">
                    Inbound GRN vs Outbound Dispatch
                  </span>
                  <div className="flex items-center gap-3 text-[10px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-400" />
                      Inbound
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                      Outbound
                    </span>
                  </div>
                </div>
                <svg
                  viewBox="0 0 380 68"
                  className="h-14 w-full overflow-visible"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="sfTealArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14b8a6" stopOpacity="0.34" />
                      <stop offset="100%" stopColor="#14b8a6" stopOpacity="0" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M0 54 C50 48, 85 38, 130 40 C175 42, 205 22, 250 25 C295 28, 330 10, 380 12 L380 68 L0 68 Z"
                    fill="url(#sfTealArea)"
                  />
                  <path
                    d="M0 54 C50 48, 85 38, 130 40 C175 42, 205 22, 250 25 C295 28, 330 10, 380 12"
                    fill="none"
                    stroke="#2dd4bf"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <path
                    d="M0 58 C55 54, 95 49, 140 46 C185 43, 215 34, 260 36 C305 38, 340 24, 380 22"
                    fill="none"
                    stroke="#818cf8"
                    strokeWidth="1.6"
                    strokeDasharray="4 4"
                    strokeLinecap="round"
                  />
                  <circle cx="380" cy="12" r="3" fill="#5eead4" />
                </svg>
              </div>

              {/* Miniature SKU Health Table */}
              <div className="rounded-xl border border-white/10 bg-white/[0.02] divide-y divide-white/8">
                {SKU_ROWS.map((row) => (
                  <div
                    key={row.sku}
                    className="flex items-center justify-between gap-3 px-3.5 py-2 text-xs"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <span className="font-mono text-[10px] font-medium text-slate-400">
                        {row.sku}
                      </span>
                      <span className="truncate font-medium text-slate-200">
                        {row.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="hidden sm:inline text-[11px] text-slate-400">
                        {row.qty}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                          row.status === 'Healthy'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {row.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Trust & Security Row */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-5 text-xs text-slate-400">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-teal-400" />
            Admin-Controlled RBAC
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-4 w-4 text-teal-400" />
            Verified Onboarding
          </span>
        </div>
        <span className="text-slate-500">Multi-Warehouse Enterprise Platform</span>
      </div>
    </aside>
  )
}
