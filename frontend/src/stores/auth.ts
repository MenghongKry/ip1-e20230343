import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { authService, type RegisterInput } from '@/api/auth.service'
import type { Role, User } from '@/types'

const STORAGE_KEY = 'loanlylab.user'

function loadUser(): User | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? (JSON.parse(raw) as User) : null
  } catch {
    return null
  }
}

/** Who is logged in. Read by the header, the router guard and several pages. */
export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(loadUser())

  const isLoggedIn = computed(() => user.value !== null)
  const isStaff = computed(() => user.value?.role === 'STAFF' || user.value?.role === 'ADMIN')

  function hasRole(roles: Role[]): boolean {
    return user.value !== null && roles.includes(user.value.role)
  }

  function remember(next: User): void {
    user.value = next
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    } catch {
      // Private mode: stay logged in for this tab only.
    }
  }

  async function login(email: string, password: string): Promise<void> {
    remember(await authService.login(email.trim().toLowerCase(), password))
  }

  /** Registers a STUDENT and logs them in (FR2). */
  async function register(data: RegisterInput): Promise<void> {
    remember(await authService.register({ ...data, email: data.email.trim().toLowerCase() }))
  }

  function logout(): void {
    user.value = null
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // ignore
    }
  }

  return { user, isLoggedIn, isStaff, hasRole, login, register, logout }
})
