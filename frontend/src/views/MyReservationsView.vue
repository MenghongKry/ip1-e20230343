<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { formatWindow } from '@/utils/format'

const reservations = useReservationStore()
const equipment = useEquipmentStore()
const route = useRoute()

const justCreated = ref(route.query.created === '1')
// Which row is busy and the last action error are UI details of this page.
const busyId = ref<string | null>(null)
const actionError = ref<string | null>(null)

function load(force = false) {
  reservations.fetchAll(force)
  equipment.fetchAll(force)
}
onMounted(() => load(true))

async function cancel(id: string) {
  busyId.value = id
  actionError.value = null
  try {
    await reservations.cancel(id)
  } catch (e) {
    actionError.value = errorMessage(e)
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>My reservations</h1>
        <p class="muted">{{ reservations.myActiveCount }} of 3 active reservations used.</p>
      </div>
      <RouterLink :to="{ name: 'reservation-new' }" class="btn">New reservation</RouterLink>
    </div>

    <div v-if="justCreated" class="alert alert--ok" role="status">
      Request sent. It is pending until lab staff approve it.
      <button type="button" class="link" @click="justCreated = false">Dismiss</button>
    </div>
    <div v-if="actionError" class="alert alert--error" role="alert">{{ actionError }}</div>

    <LoadingState v-if="reservations.status === 'loading' || reservations.status === 'idle'" />
    <ErrorState v-else-if="reservations.error" :message="reservations.error" @retry="load(true)" />
    <EmptyState
      v-else-if="reservations.mine.length === 0"
      title="No reservations yet"
      message="Find an item in the catalogue and reserve it for your lab work."
    >
      <RouterLink to="/equipment" class="btn btn--ghost">Browse equipment</RouterLink>
    </EmptyState>

    <ul v-else class="list">
      <li v-for="r in reservations.mine" :key="r.id" class="panel row">
        <div class="row__main">
          <div class="row__title">
            <StatusBadge :status="r.status" />
            <span class="muted small">{{ formatWindow(r.startAt, r.endAt) }}</span>
          </div>
          <p class="row__items">
            <span v-for="item in r.items" :key="item.equipmentId">
              {{ item.quantity }} ×
              {{ equipment.byId(item.equipmentId)?.name ?? `Item #${item.equipmentId}` }}
            </span>
          </p>
          <p class="muted small">{{ r.purpose }}</p>
          <p v-if="r.status === 'REJECTED' && r.rejectReason" class="small text-bad">
            Rejected: {{ r.rejectReason }}
          </p>
        </div>
        <button
          v-if="r.status === 'PENDING' || r.status === 'APPROVED'"
          type="button"
          class="btn btn--ghost btn--sm"
          :disabled="busyId === r.id"
          @click="cancel(r.id)"
        >
          {{ busyId === r.id ? 'Cancelling…' : 'Cancel' }}
        </button>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.row__items {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 14px;
  margin: 8px 0 4px;
  font-weight: 600;
}
</style>
