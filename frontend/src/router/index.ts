import { createRouter, createWebHistory } from 'vue-router'
import type { Role } from '@/types'
import { useAuthStore } from '@/stores/auth'
import EquipmentListView from '@/views/EquipmentListView.vue'

declare module 'vue-router' {
  interface RouteMeta {
    /** Page title shown in the browser tab. */
    title?: string
    /** If set, only these roles may open the page. */
    roles?: Role[]
  }
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/equipment' },
    {
      path: '/equipment',
      name: 'equipment',
      component: EquipmentListView,
      meta: { title: 'Equipment' },
    },
    {
      // Detail page with a route parameter.
      path: '/equipment/:id',
      name: 'equipment-detail',
      component: () => import('@/views/EquipmentDetailView.vue'),
      props: true,
      meta: { title: 'Equipment details' },
    },
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/auth/LoginView.vue'),
      meta: { title: 'Log in' },
    },
    {
      path: '/reservations/new',
      name: 'reservation-new',
      component: () => import('@/views/ReservationFormView.vue'),
      meta: { title: 'New reservation', roles: ['STUDENT'] },
    },
    {
      path: '/reservations',
      name: 'my-reservations',
      component: () => import('@/views/MyReservationsView.vue'),
      meta: { title: 'My reservations', roles: ['STUDENT'] },
    },
    {
      path: '/staff/requests',
      name: 'staff-requests',
      component: () => import('@/views/StaffRequestsView.vue'),
      meta: { title: 'Pending requests', roles: ['STAFF', 'ADMIN'] },
    },
    {
      path: '/staff/overdue',
      name: 'staff-overdue',
      component: () => import('@/views/StaffOverdueView.vue'),
      meta: { title: 'Overdue', roles: ['STAFF', 'ADMIN'] },
    },
    {
      path: '/register',
      name: 'register',
      component: () => import('@/views/auth/RegisterView.vue'),
      meta: { title: 'Create an account' },
    },
    {
      path: '/staff/reservations',
      name: 'staff-reservations',
      component: () => import('@/views/StaffReservationsView.vue'),
      meta: { title: 'All reservations', roles: ['STAFF', 'ADMIN'] },
    },
    {
      path: '/staff/equipment',
      name: 'staff-equipment',
      component: () => import('@/views/StaffEquipmentView.vue'),
      meta: { title: 'Manage equipment', roles: ['STAFF', 'ADMIN'] },
    },
    {
      path: '/staff/equipment/new',
      name: 'staff-equipment-new',
      component: () => import('@/views/EquipmentFormView.vue'),
      meta: { title: 'Add equipment', roles: ['STAFF', 'ADMIN'] },
    },
    {
      path: '/staff/equipment/:id/edit',
      name: 'staff-equipment-edit',
      component: () => import('@/views/EquipmentFormView.vue'),
      props: true,
      meta: { title: 'Edit equipment', roles: ['STAFF', 'ADMIN'] },
    },
    {
      path: '/admin/labs',
      name: 'admin-labs',
      component: () => import('@/views/admin/AdminLabsView.vue'),
      meta: { title: 'Labs', roles: ['ADMIN'] },
    },
    {
      path: '/admin/users',
      name: 'admin-users',
      component: () => import('@/views/admin/AdminUsersView.vue'),
      meta: { title: 'Users', roles: ['ADMIN'] },
    },
    {
      path: '/admin/users/new',
      name: 'admin-user-new',
      component: () => import('@/views/admin/AdminUserNewView.vue'),
      meta: { title: 'Create staff account', roles: ['ADMIN'] },
    },
    {
      path: '/:pathMatch(.*)*',
      name: 'not-found',
      component: () => import('@/views/NotFoundView.vue'),
      meta: { title: 'Page not found' },
    },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

// Frontend guard. The NestJS API will enforce the same roles with guards.
router.beforeEach((to) => {
  const roles = to.meta.roles
  if (!roles) return true
  const auth = useAuthStore()
  if (!auth.isLoggedIn) return { name: 'login', query: { redirect: to.fullPath } }
  if (!auth.hasRole(roles)) return { name: 'equipment' }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · LoanlyLab` : 'LoanlyLab'
})

export default router
