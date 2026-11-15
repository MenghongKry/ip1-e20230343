<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useThemeStore } from '@/stores/theme'

const auth = useAuthStore()
const themeStore = useThemeStore()
const route = useRoute()
const router = useRouter()

// On phones the sidebar is a drawer opened from the top bar.
const menuOpen = ref(false)
watch(
  () => route.fullPath,
  () => (menuOpen.value = false),
)

function logout() {
  auth.logout()
  router.push({ name: 'equipment' })
}
</script>

<template>
  <div class="shell" :class="{ 'shell--open': menuOpen }" @keydown.esc="menuOpen = false">
    <header class="mobilebar">
      <RouterLink to="/" class="brand">Loanly<span>Lab</span></RouterLink>
      <button
        type="button"
        class="btn btn--ghost btn--sm"
        aria-controls="sidebar"
        :aria-expanded="menuOpen"
        @click="menuOpen = !menuOpen"
      >
        {{ menuOpen ? 'Close' : 'Menu' }}
      </button>
    </header>

    <aside id="sidebar" class="sidebar">
      <RouterLink to="/" class="brand sidebar__brand">Loanly<span>Lab</span></RouterLink>

      <nav class="sidenav" aria-label="Main">
        <p class="sidenav__label">Browse</p>
        <RouterLink to="/equipment">Equipment</RouterLink>

        <template v-if="auth.user?.role === 'STUDENT'">
          <p class="sidenav__label">My bookings</p>
          <RouterLink :to="{ name: 'reservation-new' }">Reserve</RouterLink>
          <RouterLink :to="{ name: 'my-reservations' }">My reservations</RouterLink>
        </template>

        <template v-if="auth.isStaff">
          <p class="sidenav__label">Lab staff</p>
          <RouterLink :to="{ name: 'staff-requests' }">Requests</RouterLink>
          <RouterLink :to="{ name: 'staff-reservations' }">Reservations</RouterLink>
          <RouterLink :to="{ name: 'staff-overdue' }">Overdue</RouterLink>
          <RouterLink :to="{ name: 'staff-equipment' }">Manage equipment</RouterLink>
        </template>

        <template v-if="auth.user?.role === 'ADMIN'">
          <p class="sidenav__label">Admin</p>
          <RouterLink :to="{ name: 'admin-labs' }">Labs</RouterLink>
          <RouterLink :to="{ name: 'admin-users' }">Users</RouterLink>
        </template>
      </nav>

      <div class="sidebar__account">

        <template v-if="auth.user">
          <div class="account">
            <span class="account__avatar" aria-hidden="true">{{ auth.user.name.charAt(0) }}</span>
            <div class="account__text">
              <strong>{{ auth.user.name }}</strong>
              <span class="muted small">{{ auth.user.role.toLowerCase() }}</span>
            </div>
          </div>
          <button
          type="button"
          class="btn btn--ghost btn--sm btn--block theme-toggle"
          @click="themeStore.toggle()"
        >
          <span class="theme-toggle__icon" aria-hidden="true">{{
            themeStore.theme === 'dark' ? '☀' : '☾'
          }}</span>
          {{ themeStore.theme === 'dark' ? 'Light mode' : 'Dark mode' }}
        </button>
          <button type="button" class="btn btn--ghost btn--sm btn--block" @click="logout">
            Log out
          </button>
        </template>
        <template v-else>
          <RouterLink :to="{ name: 'login' }" class="btn btn--sm btn--block">Log in</RouterLink>
          <RouterLink :to="{ name: 'register' }" class="btn btn--ghost btn--sm btn--block"
            >Register</RouterLink
          >
        </template>
      </div>
    </aside>

    <div v-if="menuOpen" class="backdrop" aria-hidden="true" @click="menuOpen = false"></div>

    <main class="page">
      <RouterView />
    </main>
  </div>
</template>
