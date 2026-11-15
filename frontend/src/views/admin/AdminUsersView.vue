<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { errorMessage } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { useUsersStore } from '@/stores/users'
import type { Role } from '@/types'

const PAGE_SIZE = 20
const ROLES: Role[] = ['STUDENT', 'STAFF', 'ADMIN']

const users = useUsersStore()
const auth = useAuthStore()

// Search, filter and paging belong to this page (FR12).
const search = ref('')
const roleFilter = ref<'' | Role>('')
const page = ref(1)
const busyId = ref<string | null>(null)
const rowErrors = reactive<Record<string, string>>({})

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return users.users
    .filter((u) => !roleFilter.value || u.role === roleFilter.value)
    .filter(
      (u) => !term || u.name.toLowerCase().includes(term) || u.email.toLowerCase().includes(term),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
})
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)
watch([search, roleFilter], () => (page.value = 1))

onMounted(() => users.fetchAll(true).catch(() => undefined))

async function run(id: string, action: () => Promise<void>) {
  busyId.value = id
  delete rowErrors[id]
  try {
    await action()
  } catch (e) {
    rowErrors[id] = errorMessage(e)
  } finally {
    busyId.value = null
  }
}

function onRoleChange(id: string, event: Event) {
  const role = (event.target as HTMLSelectElement).value as Role
  run(id, () => users.setRole(id, role))
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Users</h1>
        <p class="muted">
          Change roles and deactivate accounts. You cannot change your own account.
        </p>
      </div>
      <RouterLink :to="{ name: 'admin-user-new' }" class="btn">Create staff account</RouterLink>
    </div>

    <div class="filters">
      <label class="field field--grow">
        <span class="field__label">Search</span>
        <input v-model="search" type="search" placeholder="Name or email" />
      </label>
      <label class="field">
        <span class="field__label">Role</span>
        <select v-model="roleFilter">
          <option value="">All roles</option>
          <option v-for="r in ROLES" :key="r" :value="r">{{ r.toLowerCase() }}</option>
        </select>
      </label>
    </div>

    <LoadingState
      v-if="users.status === 'loading' || users.status === 'idle'"
      label="Loading users…"
    />
    <ErrorState
      v-else-if="users.error"
      :message="users.error"
      @retry="users.fetchAll(true).catch(() => undefined)"
    />
    <EmptyState
      v-else-if="filtered.length === 0"
      title="No users found"
      message="Try another search or role."
    />
    <template v-else>
      <div class="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in visible" :key="u.id">
              <td>
                {{ u.name }}
                <span v-if="u.id === auth.user?.id" class="chip">you</span>
                <div v-if="u.studentId" class="muted small">{{ u.studentId }}</div>
                <div v-if="rowErrors[u.id]" class="field__error">{{ rowErrors[u.id] }}</div>
              </td>
              <td>{{ u.email }}</td>
              <td>
                <select
                  :value="u.role"
                  :disabled="busyId === u.id"
                  :aria-label="`Role of ${u.name}`"
                  @change="onRoleChange(u.id, $event)"
                >
                  <option v-for="r in ROLES" :key="r" :value="r">{{ r.toLowerCase() }}</option>
                </select>
              </td>
              <td>
                <span :class="u.isActive ? 'text-ok' : 'text-bad'">{{
                  u.isActive ? 'Active' : 'Deactivated'
                }}</span>
              </td>
              <td class="actions">
                <button
                  type="button"
                  class="btn btn--sm"
                  :class="u.isActive ? 'btn--danger' : 'btn--ghost'"
                  :disabled="busyId === u.id"
                  @click="run(u.id, () => users.setActive(u.id, !u.isActive))"
                >
                  {{ u.isActive ? 'Deactivate' : 'Reactivate' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="pageCount > 1" class="pager" aria-label="Pages">
        <button type="button" class="btn btn--ghost btn--sm" :disabled="page === 1" @click="page--">
          Previous
        </button>
        <span class="muted small">Page {{ page }} of {{ pageCount }}</span>
        <button
          type="button"
          class="btn btn--ghost btn--sm"
          :disabled="page === pageCount"
          @click="page++"
        >
          Next
        </button>
      </nav>
    </template>
  </section>
</template>

<style scoped>
.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 16px;
}
.actions {
  text-align: right;
  white-space: nowrap;
}
.text-ok {
  color: var(--tone-ok-fg);
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
}
</style>
