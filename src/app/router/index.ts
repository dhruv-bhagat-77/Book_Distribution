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
        path: 'returns',
        name: 'returns',
        component: () => import('@/features/returns/views/ReturnsView.vue'),
        meta: { title: 'Return stock' },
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
        path: 'admin',
        name: 'admin',
        component: () => import('@/features/admin/AdminView.vue'),
        meta: { title: 'Admin' },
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
