<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import type { EquipmentStatus } from '@/types'

const equipment = useEquipmentStore()

// Page-only UI state.
const search = ref('')
const statusFilter = ref<'' | EquipmentStatus>('')
const busyId = ref<string | null>(null)
const rowErrors = reactive<Record<string, string>>({})

// Staff see every item, including archived ones (FR3).
const rows = computed(() => {
  const term = search.value.trim().toLowerCase()
  return equipment.items
    .filter((e) => !statusFilter.value || e.status === statusFilter.value)
    .filter(
      (e) =>
        !term || e.name.toLowerCase().includes(term) || e.category.toLowerCase().includes(term),
    )
    .sort((a, b) => a.name.localeCompare(b.name))
})

onMounted(() => equipment.fetchAll(true))

async function setStatus(id: string, next: EquipmentStatus) {
  busyId.value = id
  delete rowErrors[id]
  try {
    await equipment.setStatus(id, next)
  } catch (e) {
    rowErrors[id] = errorMessage(e)
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Manage equipment</h1>
        <p class="muted">Archived items are hidden from students but kept for old reservations.</p>
      </div>
      <RouterLink :to="{ name: 'staff-equipment-new' }" class="btn">Add equipment</RouterLink>
    </div>

    <div class="filters">
      <label class="field field--grow">
        <span class="field__label">Search</span>
        <input v-model="search" type="search" placeholder="Name or category" />
      </label>
      <label class="field">
        <span class="field__label">Status</span>
        <select v-model="statusFilter">
          <option value="">All</option>
          <option value="ACTIVE">Available</option>
          <option value="MAINTENANCE">Maintenance</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>
    </div>

    <LoadingState
      v-if="equipment.status === 'loading' || equipment.status === 'idle'"
      label="Loading equipment…"
    />
    <ErrorState
      v-else-if="equipment.error"
      :message="equipment.error"
      @retry="equipment.fetchAll(true)"
    />
    <EmptyState
      v-else-if="rows.length === 0"
      title="No equipment found"
      message="Try another search or status."
    />
    <div v-else class="panel table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Lab</th>
            <th>Category</th>
            <th>Units</th>
            <th>Status</th>
            <th><span class="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="e in rows" :key="e.id">
            <td>
              <RouterLink :to="{ name: 'equipment-detail', params: { id: e.id } }" class="link">{{
                e.name
              }}</RouterLink>
              <div v-if="rowErrors[e.id]" class="field__error">{{ rowErrors[e.id] }}</div>
            </td>
            <td>{{ equipment.labFor(e.labId)?.name ?? '—' }}</td>
            <td>{{ e.category }}</td>
            <td>{{ e.totalUnits }}</td>
            <td><StatusBadge :status="e.status" /></td>
            <td class="actions">
              <RouterLink
                :to="{ name: 'staff-equipment-edit', params: { id: e.id } }"
                class="btn btn--ghost btn--sm"
              >
                Edit
              </RouterLink>
              <button
                v-if="e.status === 'ARCHIVED' || e.status === 'MAINTENANCE'"
                type="button"
                class="btn btn--ghost btn--sm"
                :disabled="busyId === e.id"
                @click="setStatus(e.id, 'ACTIVE')"
              >
                {{ e.status === 'ARCHIVED' ? 'Reactivate' : 'Back in service' }}
              </button>
              <button
                v-else
                type="button"
                class="btn btn--danger btn--sm"
                :disabled="busyId === e.id"
                @click="setStatus(e.id, 'ARCHIVED')"
              >
                Archive
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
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
  display: flex;
  gap: 6px;
  justify-content: flex-end;
  white-space: nowrap;
}
</style>
