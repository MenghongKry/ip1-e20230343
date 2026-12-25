<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import type { EquipmentStatus } from '@/types'
import { HOLDING_STATUSES } from '@/utils/availability'
import { type EquipmentErrors, validateEquipment } from '@/utils/validation'

// Used for both /staff/equipment/new and /staff/equipment/:id/edit.
const props = defineProps<{ id?: string }>()

const equipment = useEquipmentStore()
const reservations = useReservationStore()
const router = useRouter()

const isEdit = computed(() => !!props.id)
const form = reactive({ name: '', category: '', labId: '', totalUnits: 1, description: '' })
const status = ref<EquipmentStatus>('ACTIVE')
const errors = ref<EquipmentErrors>({})
const serverError = ref<string | null>(null)
const loadError = ref<string | null>(null)
const loading = ref(true)
const saving = ref(false)

/** Units approved or checked out that have not ended yet (FR3: total cannot go below this). */
const unitsReserved = computed(() => {
  if (!props.id) return 0
  const now = new Date().toISOString()
  return reservations.all
    .filter((r) => HOLDING_STATUSES.includes(r.status) && r.endAt > now)
    .flatMap((r) => r.items)
    .filter((i) => i.equipmentId === props.id)
    .reduce((sum, i) => sum + i.quantity, 0)
})

async function load() {
  loading.value = true
  loadError.value = null
  try {
    await Promise.all([equipment.fetchAll(), reservations.fetchAll()])
    if (props.id) {
      const item = await equipment.fetchOne(props.id)
      Object.assign(form, {
        name: item.name,
        category: item.category,
        labId: item.labId,
        totalUnits: item.totalUnits,
        description: item.description,
      })
      status.value = item.status
    }
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}
onMounted(load)

async function submit() {
  serverError.value = null
  errors.value = validateEquipment(form)
  if (!errors.value.totalUnits && form.totalUnits < unitsReserved.value) {
    errors.value.totalUnits = `${unitsReserved.value} units are currently reserved`
  }
  if (Object.keys(errors.value).length > 0) return
  saving.value = true
  try {
    await equipment.save(
      { ...form, name: form.name.trim(), category: form.category.trim(), status: status.value },
      props.id,
    )
    await router.push({ name: 'staff-equipment' })
  } catch (e) {
    serverError.value = errorMessage(e)
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="narrow narrow--wide">
    <h1>{{ isEdit ? 'Edit equipment' : 'Add equipment' }}</h1>

    <LoadingState v-if="loading" label="Loading…" :rows="2" />
    <ErrorState v-else-if="loadError" :message="loadError" @retry="load" />
    <form v-else class="panel form" novalidate @submit.prevent="submit">
      <div v-if="serverError" class="alert alert--error" role="alert">{{ serverError }}</div>

      <label class="field">
        <span class="field__label">Name</span>
        <input v-model="form.name" type="text" :aria-invalid="!!errors.name" />
        <span v-if="errors.name" class="field__error">{{ errors.name }}</span>
      </label>

      <label class="field">
        <span class="field__label">Category</span>
        <input
          v-model="form.category"
          type="text"
          list="categories"
          :aria-invalid="!!errors.category"
        />
        <datalist id="categories">
          <option v-for="c in equipment.categories" :key="c" :value="c" />
        </datalist>
        <span v-if="errors.category" class="field__error">{{ errors.category }}</span>
      </label>

      <label class="field">
        <span class="field__label">Lab</span>
        <select v-model="form.labId" :aria-invalid="!!errors.labId">
          <option value="" disabled>Choose a lab</option>
          <option v-for="lab in equipment.labs" :key="lab.id" :value="lab.id">
            {{ lab.name }}
          </option>
        </select>
        <span v-if="errors.labId" class="field__error">{{ errors.labId }}</span>
      </label>

      <label class="field">
        <span class="field__label">Total units</span>
        <input
          v-model.number="form.totalUnits"
          type="number"
          min="1"
          max="100"
          :aria-invalid="!!errors.totalUnits"
        />
        <span v-if="errors.totalUnits" class="field__error">{{ errors.totalUnits }}</span>
        <span v-else-if="unitsReserved > 0" class="field__hint"
          >{{ unitsReserved }} units are reserved right now</span
        >
      </label>

      <label class="field">
        <span class="field__label">Description</span>
        <textarea v-model="form.description" rows="3" />
      </label>

      <label v-if="isEdit" class="field">
        <span class="field__label">Status</span>
        <select v-model="status">
          <option value="ACTIVE">Available</option>
          <option value="MAINTENANCE">Maintenance</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </label>

      <div class="row__actions">
        <RouterLink :to="{ name: 'staff-equipment' }" class="btn btn--ghost">Cancel</RouterLink>
        <button type="submit" class="btn" :disabled="saving">
          {{ saving ? 'Saving…' : isEdit ? 'Save changes' : 'Add equipment' }}
        </button>
      </div>
    </form>
  </section>
</template>
