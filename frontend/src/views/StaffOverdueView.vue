<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { useUsersStore } from '@/stores/users'
import { formatDateTime, hoursBetween } from '@/utils/format'

const reservations = useReservationStore()
const equipment = useEquipmentStore()
const users = useUsersStore()
const loadingUsers = ref(true)

const isLoading = computed(
  () => loadingUsers.value || reservations.status === 'loading' || reservations.status === 'idle',
)

async function load(force = false) {
  loadingUsers.value = true
  await Promise.all([
    reservations.fetchAll(force),
    equipment.fetchAll(force),
    users.fetchAll().catch(() => undefined),
  ])
  loadingUsers.value = false
}
onMounted(() => load(true))
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Overdue</h1>
        <p class="muted">Checked out and past the return time. Most overdue first.</p>
      </div>
    </div>

    <LoadingState v-if="isLoading" label="Loading overdue items…" />
    <ErrorState v-else-if="reservations.error" :message="reservations.error" @retry="load(true)" />
    <EmptyState
      v-else-if="reservations.overdue.length === 0"
      title="Nothing is overdue"
      message="Every checked-out item is still within its time."
    />
    <div v-else class="panel table-wrap">
      <table>
        <thead>
          <tr>
            <th>Student</th>
            <th>Items</th>
            <th>Due</th>
            <th>Late</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in reservations.overdue" :key="r.id">
            <td>{{ users.nameOf(r.studentId) }}</td>
            <td>
              <div v-for="item in r.items" :key="item.equipmentId">
                {{ item.quantity }} ×
                {{ equipment.byId(item.equipmentId)?.name ?? `Item #${item.equipmentId}` }}
              </div>
            </td>
            <td>{{ formatDateTime(r.endAt) }}</td>
            <td class="text-bad">
              <strong>{{ hoursBetween(r.endAt) }} h</strong>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </section>
</template>
