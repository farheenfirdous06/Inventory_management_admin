export const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Low-stock threshold triggered',
    message: 'SKU-PK-2081 (Corrugated Box) fell below reorder point at Central Hub - Mumbai.',
    time: '12m ago',
    category: 'Inventory',
    tone: 'warning',
    unread: true,
  },
  {
    id: 'notif-2',
    title: 'Inbound GRN verified',
    message: 'Shipment GRN-4092 (+420 units) was checked into Zone A-14.',
    time: '48m ago',
    category: 'Receiving',
    tone: 'success',
    unread: true,
  },
  {
    id: 'notif-3',
    title: 'Dynamic RBAC policy synced',
    message: 'Module permission definitions refreshed for workspace session.',
    time: '2h ago',
    category: 'Security',
    tone: 'info',
    unread: false,
  },
]
