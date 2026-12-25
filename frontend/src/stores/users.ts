import { ref } from 'vue'
import { defineStore } from 'pinia'
import { authService, type NewStaffInput } from '@/api/auth.service'
import { ApiError, errorMessage } from '@/api/http'
import { useAuthStore } from './auth'
import type { LoadStatus, Role, User } from '@/types'

/** Users: names for the staff pages, and the admin user management (FR12). */
export const useUsersStore = defineStore('users', () => {
  const users = ref<User[]>([])
  const status = ref<LoadStatus>('idle')
  const error = ref<string | null>(null)

  async function fetchAll(force = false): Promise<void> {
    if (status.value === 'loading') return
    if (status.value === 'success' && !force) return
    status.value = 'loading'
    error.value = null
    try {
      users.value = await authService.listUsers()
      status.value = 'success'
    } catch (e) {
      error.value = errorMessage(e)
      status.value = 'error'
      throw e
    }
  }

  function nameOf(id: string): string {
    return users.value.find((u) => u.id === id)?.name ?? `User #${id}`
  }

  function replace(updated: User): void {
    users.value = users.value.map((u) => (u.id === updated.id ? updated : u))
  }

  /** An admin cannot change their own role or deactivate themselves (FR12). */
  function checkNotSelf(id: string): void {
    if (useAuthStore().user?.id === id) {
      throw new ApiError('You cannot change your own account', 409)
    }
  }

  async function setRole(id: string, role: Role): Promise<void> {
    checkNotSelf(id)
    replace(await authService.updateUser(id, { role }))
  }

  async function setActive(id: string, isActive: boolean): Promise<void> {
    checkNotSelf(id)
    replace(await authService.updateUser(id, { isActive }))
  }

  async function createStaff(data: NewStaffInput): Promise<User> {
    const created = await authService.createStaff(data)
    users.value = [...users.value, created]
    return created
  }

  return { users, status, error, fetchAll, nameOf, setRole, setActive, createStaff }
})
