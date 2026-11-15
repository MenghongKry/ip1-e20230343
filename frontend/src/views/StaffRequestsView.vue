<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { useUsersStore } from '@/stores/users'
import { formatWindow } from '@/utils/format'
import { RULES } from '@/utils/validation'

const reservations = useReservationStore()
const equipment = useEquipmentStore()
const users = useUsersStore()

// UI state for this page only: which request has the reject box open, its text,
// which row is busy, and messages.
const rejectingId = ref<string | null>(null)
const rejectReason = ref('')
const rejectError = ref<string | null>(null)
const busyId = ref<string | null>(null)
const rowErrors = reactive<Record<string, string>>({})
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

async function approve(id: string) {
  busyId.value = id
  delete rowErrors[id]
  try {
    await reservations.approve(id)
  } catch (e) {
    rowErrors[id] = errorMessage(e)
  } finally {
    busyId.value = null
  }
}

function openReject(id: string) {
  rejectingId.value = id
  rejectReason.value = ''
  rejectError.value = null
}

async function confirmReject(id: string) {
  const reason = rejectReason.value.trim()
  if (reason.length < RULES.rejectReasonMin || reason.length > RULES.rejectReasonMax) {
    rejectError.value = `Reason must be ${RULES.rejectReasonMin}–${RULES.rejectReasonMax} characters`
    return
  }
  busyId.value = id
  try {
    await reservations.reject(id, reason)
    rejectingId.value = null
  } catch (e) {
    rejectError.value = errorMessage(e)
  } finally {
    busyId.value = null
  }
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Pending requests</h1>
        <p class="muted">Approve or reject what students asked for. Earliest start first.</p>
      </div>
    </div>

    <LoadingState v-if="isLoading" label="Loading requests…" />
    <ErrorState v-else-if="reservations.error" :message="reservations.error" @retry="load(true)" />
    <EmptyState
      v-else-if="reservations.pending.length === 0"
      title="No pending requests"
      message="New requests from students will show up here."
    />

    <ul v-else class="list">
      <li v-for="r in reservations.pending" :key="r.id" class="panel">
        <div class="row">
          <div class="row__main">
            <strong>{{ users.nameOf(r.studentId) }}</strong>
            <span class="muted small"> · {{ formatWindow(r.startAt, r.endAt) }}</span>
            <ul class="items">
              <li v-for="item in r.items" :key="item.equipmentId">
                {{ item.quantity }} ×
                {{ equipment.byId(item.equipmentId)?.name ?? `Item #${item.equipmentId}` }}
              </li>
            </ul>
            <p class="muted small">“{{ r.purpose }}”</p>
          </div>
          <div v-if="rejectingId !== r.id" class="row__actions">
            <button
              type="button"
              class="btn btn--sm"
              :disabled="busyId === r.id"
              @click="approve(r.id)"
            >
              Approve
            </button>
            <button
              type="button"
              class="btn btn--ghost btn--sm"
              :disabled="busyId === r.id"
              @click="openReject(r.id)"
            >
              Reject
            </button>
          </div>
        </div>
        <p v-if="rowErrors[r.id]" class="field__error">{{ rowErrors[r.id] }}</p>

        <form
          v-if="rejectingId === r.id"
          class="reject"
          novalidate
          @submit.prevent="confirmReject(r.id)"
        >
          <label class="field">
            <span class="field__label">Reason (the student will see this)</span>
            <input v-model="rejectReason" type="text" :aria-invalid="!!rejectError" />
            <span v-if="rejectError" class="field__error">{{ rejectError }}</span>
          </label>
          <div class="row__actions">
            <button type="button" class="btn btn--ghost btn--sm" @click="rejectingId = null">
              Back
            </button>
            <button type="submit" class="btn btn--danger btn--sm" :disabled="busyId === r.id">
              Confirm reject
            </button>
          </div>
        </form>
      </li>
    </ul>
  </section>
</template>

<style scoped>
.items {
  margin: 8px 0 4px;
  padding-left: 18px;
}
.reject {
  display: grid;
  gap: 10px;
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
</style>
