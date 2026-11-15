<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import EquipmentCard from '@/components/EquipmentCard.vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { freeUnits } from '@/utils/availability'
import { defaultWindow } from '@/utils/format'

const PAGE_SIZE = 12

const equipment = useEquipmentStore()
const reservations = useReservationStore()
const route = useRoute()
const router = useRouter()

// Filters are page state, kept in the URL query so a filtered list can be shared
// or bookmarked. No other page needs them, so they are not in a store.
const q = (key: string) => (typeof route.query[key] === 'string' ? route.query[key] : '')
const search = ref(q('q'))
const labId = ref(q('lab'))
const category = ref(q('category'))
const onlyAvailable = ref(q('available') === '1')
const page = ref(Number(q('page')) || 1)

watch([search, labId, category, onlyAvailable], () => {
  page.value = 1
})
watch([search, labId, category, onlyAvailable, page], () => {
  router.replace({
    query: {
      q: search.value || undefined,
      lab: labId.value || undefined,
      category: category.value || undefined,
      available: onlyAvailable.value ? '1' : undefined,
      page: page.value > 1 ? String(page.value) : undefined,
    },
  })
})

const tomorrow = defaultWindow()
const windowStart = new Date(tomorrow.start)
const windowEnd = new Date(tomorrow.end)

function free(id: string): number {
  const eq = equipment.byId(id)
  return eq ? freeUnits(eq, reservations.all, windowStart, windowEnd) : 0
}

const filtered = computed(() => {
  const term = search.value.trim().toLowerCase()
  return equipment.items
    .filter((e) => e.status !== 'ARCHIVED')
    .filter((e) => !term || `${e.name} ${e.description}`.toLowerCase().includes(term))
    .filter((e) => !labId.value || e.labId === labId.value)
    .filter((e) => !category.value || e.category === category.value)
    .filter((e) => !onlyAvailable.value || free(e.id) > 0)
})
const pageCount = computed(() => Math.max(1, Math.ceil(filtered.value.length / PAGE_SIZE)))
const pageItems = computed(() =>
  filtered.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)
const hasFilters = computed(
  () => !!search.value || !!labId.value || !!category.value || onlyAvailable.value,
)

const isLoading = computed(
  () =>
    equipment.status === 'loading' ||
    equipment.status === 'idle' ||
    reservations.status === 'loading',
)
const loadError = computed(() => equipment.error ?? reservations.error)

function load(force = false) {
  equipment.fetchAll(force)
  reservations.fetchAll(force)
}

function clearFilters() {
  search.value = ''
  labId.value = ''
  category.value = ''
  onlyAvailable.value = false
}

onMounted(() => load())
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Equipment</h1>
        <p class="muted">Browse what the faculty labs lend out and check what is free.</p>
      </div>
    </div>

    <form class="filters" role="search" @submit.prevent>
      <label class="field field--grow">
        <span class="field__label">Search</span>
        <input v-model.trim="search" type="search" placeholder="e.g. oscilloscope, Arduino" />
      </label>
      <label class="field">
        <span class="field__label">Lab</span>
        <select v-model="labId">
          <option value="">All labs</option>
          <option v-for="lab in equipment.labs" :key="lab.id" :value="lab.id">
            {{ lab.name }}
          </option>
        </select>
      </label>
      <label class="field">
        <span class="field__label">Category</span>
        <select v-model="category">
          <option value="">All categories</option>
          <option v-for="c in equipment.categories" :key="c" :value="c">{{ c }}</option>
        </select>
      </label>
      <label class="check">
        <input v-model="onlyAvailable" type="checkbox" />
        Free tomorrow only
      </label>
    </form>

    <LoadingState v-if="isLoading" label="Loading equipment…" :rows="4" />
    <ErrorState v-else-if="loadError" :message="loadError" @retry="load(true)" />
    <EmptyState
      v-else-if="filtered.length === 0"
      title="No equipment matches"
      :message="
        hasFilters ? 'Try another search or clear the filters.' : 'No equipment has been added yet.'
      "
    >
      <button v-if="hasFilters" type="button" class="btn btn--ghost" @click="clearFilters">
        Clear filters
      </button>
    </EmptyState>
    <template v-else>
      <p class="muted result-count">{{ filtered.length }} items</p>
      <div class="grid">
        <EquipmentCard
          v-for="item in pageItems"
          :key="item.id"
          :equipment="item"
          :lab="equipment.labFor(item.labId)"
          :free="free(item.id)"
        />
      </div>
      <nav v-if="pageCount > 1" class="pager" aria-label="Pages">
        <button type="button" class="btn btn--ghost btn--sm" :disabled="page <= 1" @click="page--">
          ← Previous
        </button>
        <span class="muted">Page {{ page }} of {{ pageCount }}</span>
        <button
          type="button"
          class="btn btn--ghost btn--sm"
          :disabled="page >= pageCount"
          @click="page++"
        >
          Next →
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
  align-items: flex-end;
  margin-bottom: 20px;
}
.result-count {
  margin: 0 0 10px;
  font-size: 0.85rem;
}
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(230px, 1fr));
  gap: 14px;
}
.pager {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-top: 20px;
}
</style>
