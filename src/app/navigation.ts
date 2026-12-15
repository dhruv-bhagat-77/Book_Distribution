import type { IconName } from '@/components/ui/icons'

export interface NavItem {
  to: string
  label: string
  icon: IconName
}
export interface NavGroup {
  title: string
  items: NavItem[]
}

export const NAVIGATION: NavGroup[] = [
  { title: 'Overview', items: [{ to: '/', label: 'Dashboard', icon: 'dashboard' }] },
  {
    title: 'Transactions',
    items: [
      { to: '/sales', label: 'Sell', icon: 'sell' },
      { to: '/purchases', label: 'Buy stock', icon: 'buy' },
      { to: '/cash-counter', label: 'Cash counter', icon: 'calculator' },
    ],
  },
  { title: 'Catalog', items: [{ to: '/items', label: 'Items', icon: 'tag' }] },
  {
    title: 'Reports',
    items: [
      { to: '/reports/stock', label: 'Stock report', icon: 'layers' },
      { to: '/reports/sales', label: 'Sales report', icon: 'chart' },
    ],
  },
  {
    title: 'Admin',
    items: [
      { to: '/daily-pin', label: 'Daily PIN', icon: 'key' },
      { to: '/payment-qr', label: 'Payment QR', icon: 'qr' },
    ],
  },
]
