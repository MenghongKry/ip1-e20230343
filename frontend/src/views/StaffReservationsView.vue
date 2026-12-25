<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { useUsersStore } from '@/stores/users'
import type { ReservationStatus } from '@/types'
import { formatWindow } from '@/utils/format'

const PAGE_SIZE = 20
const STATUSES: ReservationStatus[] = [
  'PENDING',
  'APPROVED',
  'CHECKED_OUT',
  'RETURNED',
  'REJECTED',
  'CANCELLED',
]

const reservations = useReservationStore()
const equipment = useEquipmentStore()
const users = useUsersStore()

// Filters and paging are only used here (FR10).
const filters = reactive({ status: '', labId: '' })
const page = ref(1)
const loadingUsers = ref(true)
const busyId = ref<string | null>(null)
const rowErrors = reactive<Record<string, string>>({})
// Return form for one row at a time.
const returningId = ref<string | null>(null)
const returnForm = reactive<{ condition: 'OK' | 'DAMAGED'; note: string }>({
  condition: 'OK',
  note: '',
})

const isLoading = computed(
  () => loadingUsers.value || reservations.status === 'loading' || reservations.status === 'idle',
)

const filtered = computed(() =>
  reservations.all
    .filter((r) => !filters.status || r.status === filters.status)
    .filter(
      (r) =>
        !filters.labId ||
        r.items.some((i) => equipment.byId(i.equipmentId)?.labId === filters.labId),
    )
    .sort((a, b) => b.startAt.localeCompare(a.startAt)),
)
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const visible = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)
watch(filters, () => (page.value = 1))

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

async function run(id: string, action: () => Promise<void>) {
  busyId.value = id
  delete rowErrors[id]
  try {
    await action()
    return true
  } catch (e) {
    rowErrors[id] = errorMessage(e)
    return false
  } finally {
    busyId.value = null
  }
}

function openReturn(id: string) {
  returningId.value = id
  returnForm.condition = 'OK'
  returnForm.note = ''
}

async function confirmReturn(id: string) {
  const ok = await run(id, () =>
    reservations.returnItems(id, returnForm.condition, returnForm.note),
  )
  if (ok) returningId.value = null
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>All reservations</h1>
        <p class="muted">Record pick-up and return here. Newest first.</p>
      </div>
      <div class="filters">
        <label class="field">
          <span class="field__label">Status</span>
          <select v-model="filters.status">
            <option value="">All statuses</option>
            <option v-for="s in STATUSES" :key="s" :value="s">
              {{ s.replace('_', ' ').toLowerCase() }}
            </option>
          </select>
        </label>
        <label class="field">
          <span class="field__label">Lab</span>
          <select v-model="filters.labId">
            <option value="">All labs</option>
            <option v-for="lab in equipment.labs" :key="lab.id" :value="lab.id">
              {{ lab.name }}
            </option>
          </select>
        </label>
      </div>
    </div>

    <LoadingState v-if="isLoading" label="Loading reservations…" />
    <ErrorState v-else-if="reservations.error" :message="reservations.error" @retry="load(true)" />
    <EmptyState
      v-else-if="filtered.length === 0"
      title="No reservations"
      message="Nothing matches these filters."
    />
    <template v-else>
      <ul class="list">
        <li v-for="r in visible" :key="r.id" class="panel">
          <div class="row">
            <div class="row__main">
              <div class="row__title">
                <strong>{{ users.nameOf(r.studentId) }}</strong>
                <StatusBadge :status="r.status" />
              </div>
              <p class="muted small">{{ formatWindow(r.startAt, r.endAt) }}</p>
              <p>
                <span v-for="item in r.items" :key="item.equipmentId" class="chip">
                  {{ item.quantity }} ×
                  {{ equipment.byId(item.equipmentId)?.name ?? `Item #${item.equipmentId}` }}
                </span>
              </p>
              <p v-if="r.returnCondition" class="small">
                Returned: {{ r.returnCondition === 'OK' ? 'OK' : 'Damaged'
                }}<span v-if="r.returnNote"> · {{ r.returnNote }}</span>
              </p>
              <p v-if="rowErrors[r.id]" class="field__error">{{ rowErrors[r.id] }}</p>
            </div>
            <div class="row__actions">
              <button
                v-if="r.status === 'APPROVED'"
                type="button"
                class="btn btn--sm"
                :disabled="busyId === r.id"
                @click="run(r.id, () => reservations.pickUp(r.id))"
              >
                Record pick-up
              </button>
              <button
                v-if="r.status === 'CHECKED_OUT' && returningId !== r.id"
                type="button"
                class="btn btn--sm"
                @click="openReturn(r.id)"
              >
                Record return
              </button>
            </div>
          </div>

          <form
            v-if="returningId === r.id"
            class="form return-form"
            novalidate
            @submit.prevent="confirmReturn(r.id)"
          >
            <fieldset class="field">
              <legend class="field__label">Condition</legend>
              <label class="check"
                ><input v-model="returnForm.condition" type="radio" value="OK" /> OK</label
              >
              <label class="check"
                ><input v-model="returnForm.condition" type="radio" value="DAMAGED" />
                Damaged</label
              >
            </fieldset>
            <label v-if="returnForm.condition === 'DAMAGED'" class="field">
              <span class="field__label">What is damaged?</span>
              <textarea v-model="returnForm.note" rows="2" />
              <span class="field__hint">The equipment will be moved to maintenance.</span>
            </label>
            <div class="row__actions">
              <button type="button" class="btn btn--ghost btn--sm" @click="returningId = null">
                Cancel
              </button>
              <button type="submit" class="btn btn--sm" :disabled="busyId === r.id">
                Confirm return
              </button>
            </div>
          </form>
        </li>
      </ul>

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
}
.chip {
  margin-right: 6px;
}
.return-form {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
fieldset {
  border: 0;
  padding: 0;
  margin: 0;
}
.pager {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 12px;
  margin-top: 16px;
}
</style>
