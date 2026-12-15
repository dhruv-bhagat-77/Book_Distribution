import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import { APP_NAME } from '@/core/constants'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: AppLayout,
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/features/dashboard/views/DashboardView.vue'),
        meta: { title: 'Dashboard' },
      },
      {
        path: 'sales',
        name: 'sales',
        component: () => import('@/features/sales/views/SalesView.vue'),
        meta: { title: 'Sell' },
      },
      {
        path: 'purchases',
        name: 'purchases',
        component: () => import('@/features/purchases/views/PurchasesView.vue'),
        meta: { title: 'Buy stock' },
      },
      {
        path: 'items',
        name: 'items',
        component: () => import('@/features/items/views/ItemsView.vue'),
        meta: { title: 'Items' },
      },
      {
        path: 'cash-counter',
        name: 'cash-counter',
        component: () => import('@/features/cash/views/CashCounterView.vue'),
        meta: { title: 'Cash counter' },
      },
      {
        path: 'reports/stock',
        name: 'stock-report',
        component: () => import('@/features/reports/views/StockReportView.vue'),
        meta: { title: 'Stock report' },
      },
      {
        path: 'reports/sales',
        name: 'sales-report',
        component: () => import('@/features/reports/views/SalesReportView.vue'),
        meta: { title: 'Sales report' },
      },
      {
        path: 'daily-pin',
        name: 'daily-pin',
        component: () => import('@/features/session/DailyPinView.vue'),
        meta: { title: 'Daily PIN' },
      },
      {
        path: 'payment-qr',
        name: 'payment-qr',
        component: () => import('@/features/payments/views/PaymentQrView.vue'),
        meta: { title: 'Payment QR' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

export const router = createRouter({
  // hash history works from any static host or file share without server rewrites
  history: createWebHashHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · ${APP_NAME}` : APP_NAME
})
