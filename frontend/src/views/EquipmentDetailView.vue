<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { ApiError, errorMessage } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { freeUnits } from '@/utils/availability'
import { defaultWindow } from '@/utils/format'
import type { Equipment } from '@/types'

// `id` comes from the route parameter /equipment/:id (props: true in the router).
const props = defineProps<{ id: string }>()

const auth = useAuthStore()
const equipmentStore = useEquipmentStore()
const reservations = useReservationStore()

// Local state: only this page shows one item and its own loading/error.
const item = ref<Equipment | null>(null)
const loading = ref(true)
const error = ref<string | null>(null)
const notFound = ref(false)

// The availability window is a "what if" input for this page only (US3).
const initial = defaultWindow()
const start = ref(initial.start)
const end = ref(initial.end)

async function load() {
  loading.value = true
  error.value = null
  notFound.value = false
  try {
    const [eq] = await Promise.all([equipmentStore.fetchOne(props.id), reservations.fetchAll()])
    item.value = eq
    if (reservations.error) throw new Error(reservations.error)
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) notFound.value = true
    else error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

watch(() => props.id, load, { immediate: true })

const lab = computed(() => (item.value ? equipmentStore.labFor(item.value.labId) : undefined))
const windowError = computed(() => {
  if (!start.value || !end.value) return 'Choose both dates'
  if (new Date(end.value) <= new Date(start.value)) return 'End must be after the start'
  return null
})
const free = computed(() => {
  if (!item.value || windowError.value) return null
  return freeUnits(item.value, reservations.all, new Date(start.value), new Date(end.value))
})
const reserveLink = computed(() => ({
  name: 'reservation-new',
  query: { equipmentId: props.id, start: start.value, end: end.value },
}))
</script>

<template>
  <section>
    <RouterLink to="/equipment" class="back">← All equipment</RouterLink>

    <LoadingState v-if="loading" label="Loading item…" :rows="2" />
    <div v-else-if="notFound" class="state state--empty">
      <div class="state__icon" aria-hidden="true">?</div>
      <h3>Equipment not found</h3>
      <p class="muted">There is no item with id “{{ id }}”. It may have been removed.</p>
      <RouterLink to="/equipment" class="btn btn--ghost">Back to the catalogue</RouterLink>
    </div>
    <ErrorState v-else-if="error" :message="error" @retry="load" />

    <div v-else-if="item" class="detail">
      <div class="panel">
        <div class="detail__head">
          <span class="chip">{{ item.category }}</span>
          <StatusBadge :status="item.status" />
        </div>
        <h1>{{ item.name }}</h1>
        <p>{{ item.description }}</p>
        <dl class="facts">
          <div>
            <dt>Lab</dt>
            <dd>{{ lab?.name ?? '—' }}</dd>
          </div>
          <div>
            <dt>Room</dt>
            <dd>{{ lab ? `${lab.building}, ${lab.room}` : '—' }}</dd>
          </div>
          <div>
            <dt>Total units</dt>
            <dd>{{ item.totalUnits }}</dd>
          </div>
        </dl>
      </div>

      <aside class="panel">
        <h2>Check availability</h2>
        <label class="field">
          <span class="field__label">From</span>
          <input v-model="start" type="datetime-local" />
        </label>
        <label class="field">
          <span class="field__label">To</span>
          <input v-model="end" type="datetime-local" />
        </label>
        <p v-if="windowError" class="field__error">{{ windowError }}</p>
        <p v-else-if="item.status !== 'ACTIVE'" class="availability availability--none">
          Not lendable right now ({{ item.status.toLowerCase() }}).
        </p>
        <p v-else class="availability" :class="{ 'availability--none': free === 0 }">
          <strong>{{ free }}</strong> of {{ item.totalUnits }} units free
        </p>

        <RouterLink
          v-if="auth.user?.role === 'STUDENT' && item.status === 'ACTIVE' && free"
          :to="reserveLink"
          class="btn btn--block"
        >
          Reserve this item
        </RouterLink>
        <p v-else-if="!auth.isLoggedIn" class="muted small">
          <RouterLink :to="{ name: 'login', query: { redirect: `/equipment/${id}` } }"
            >Log in</RouterLink
          >
          as a student to reserve.
        </p>
      </aside>
    </div>
  </section>
</template>

<style scoped>
.back {
  display: inline-block;
  margin-bottom: 16px;
}
.detail {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(260px, 1fr);
  gap: 20px;
  align-items: start;
}
.detail__head {
  display: flex;
  gap: 8px;
  justify-content: space-between;
}
aside {
  display: grid;
  gap: 12px;
}
aside h2 {
  margin: 0;
  font-size: 1.05rem;
}
.facts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 12px;
  margin: 20px 0 0;
}
.facts dt {
  color: var(--muted);
  font-size: 0.8rem;
}
.facts dd {
  margin: 2px 0 0;
  font-weight: 600;
}
.availability {
  margin: 0;
  padding: 12px;
  border-radius: var(--radius);
  background: var(--tone-ok-bg);
  color: var(--tone-ok-fg);
}
.availability--none {
  background: var(--tone-bad-bg);
  color: var(--tone-bad-fg);
}
@media (max-width: 720px) {
  .detail {
    grid-template-columns: 1fr;
  }
}
</style>
