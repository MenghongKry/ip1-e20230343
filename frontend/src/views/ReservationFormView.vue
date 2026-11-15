<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import { useReservationStore } from '@/stores/reservations'
import { MAX_ACTIVE_RESERVATIONS, freeUnits } from '@/utils/availability'
import { defaultWindow } from '@/utils/format'
import {
  RULES,
  hasErrors,
  validateReservation,
  type ReservationFormErrors,
  type ReservationFormValues,
} from '@/utils/validation'

const equipment = useEquipmentStore()
const reservations = useReservationStore()
const route = useRoute()
const router = useRouter()

// The form draft is local: nothing else needs a half-filled form, and it should
// reset when the user leaves the page.
const query = (key: string) => (typeof route.query[key] === 'string' ? route.query[key] : '')
const initial = defaultWindow()
const form = reactive<ReservationFormValues>({
  start: query('start') || initial.start,
  end: query('end') || initial.end,
  purpose: '',
  items: [{ equipmentId: query('equipmentId'), quantity: 1 }],
})
const errors = ref<ReservationFormErrors>({})
const touched = ref(false) // show errors live only after the first submit
const submitting = ref(false)
const serverError = ref<string | null>(null)

const isLoading = computed(() => equipment.status !== 'success' && equipment.status !== 'error')
const loadError = computed(() => equipment.error ?? reservations.error)

function load(force = false) {
  equipment.fetchAll(force)
  reservations.fetchAll(force)
}
onMounted(() => load())

function revalidate() {
  if (touched.value) errors.value = validateReservation(form)
}

function addItem() {
  form.items.push({ equipmentId: '', quantity: 1 })
  revalidate()
}
function removeItem(index: number) {
  form.items.splice(index, 1)
  revalidate()
}

/** Live hint next to each item: how many units are free for the chosen window. */
function freeFor(equipmentId: string): number | null {
  const eq = equipment.byId(equipmentId)
  const start = new Date(form.start)
  const end = new Date(form.end)
  if (!eq || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    return null
  }
  return freeUnits(eq, reservations.all, start, end)
}

const purposeLength = computed(() => form.purpose.trim().length)

async function submit() {
  touched.value = true
  serverError.value = null
  errors.value = validateReservation(form)
  if (hasErrors(errors.value)) return

  submitting.value = true
  try {
    await reservations.create({
      startAt: new Date(form.start).toISOString(),
      endAt: new Date(form.end).toISOString(),
      purpose: form.purpose.trim(),
      items: form.items.map((i) => ({ equipmentId: i.equipmentId, quantity: i.quantity })),
    })
    await router.push({ name: 'my-reservations', query: { created: '1' } })
  } catch (e) {
    serverError.value = errorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="narrow narrow--wide">
    <h1>New reservation</h1>
    <p class="muted">
      Request 1–5 units of each item for up to 7 days. Lab staff approve requests before pick-up.
      You can have at most {{ MAX_ACTIVE_RESERVATIONS }} active reservations.
    </p>

    <LoadingState v-if="isLoading" label="Loading equipment…" :rows="2" />
    <ErrorState v-else-if="loadError" :message="loadError" @retry="load(true)" />

    <form v-else class="panel form" novalidate @submit.prevent="submit">
      <div v-if="serverError" class="alert alert--error" role="alert">{{ serverError }}</div>

      <fieldset class="row">
        <label class="field field--grow">
          <span class="field__label">Start</span>
          <input
            v-model="form.start"
            type="datetime-local"
            :aria-invalid="!!errors.start"
            @change="revalidate"
          />
          <span v-if="errors.start" class="field__error">{{ errors.start }}</span>
        </label>
        <label class="field field--grow">
          <span class="field__label">End</span>
          <input
            v-model="form.end"
            type="datetime-local"
            :aria-invalid="!!errors.end"
            @change="revalidate"
          />
          <span v-if="errors.end" class="field__error">{{ errors.end }}</span>
        </label>
      </fieldset>

      <fieldset class="items">
        <legend class="field__label">Items</legend>
        <div v-for="(item, index) in form.items" :key="index" class="item-row">
          <label class="field field--grow">
            <span class="sr-only">Equipment</span>
            <select
              v-model="item.equipmentId"
              :aria-invalid="!!errors.itemErrors?.[index]"
              @change="revalidate"
            >
              <option value="" disabled>Choose equipment…</option>
              <option
                v-for="eq in equipment.reservable"
                :key="eq.id"
                :value="eq.id"
                :disabled="eq.status !== 'ACTIVE'"
              >
                {{ eq.name }}{{ eq.status !== 'ACTIVE' ? ' (maintenance)' : '' }}
              </option>
            </select>
          </label>
          <label class="field field--qty">
            <span class="sr-only">Quantity</span>
            <input
              v-model.number="item.quantity"
              type="number"
              :min="RULES.minQuantity"
              :max="RULES.maxQuantity"
              :aria-invalid="!!errors.itemErrors?.[index]"
              @input="revalidate"
            />
          </label>
          <button
            type="button"
            class="btn btn--ghost btn--sm"
            :disabled="form.items.length === 1"
            aria-label="Remove item"
            @click="removeItem(index)"
          >
            ✕
          </button>
          <span v-if="errors.itemErrors?.[index]" class="field__error item-row__msg">
            {{ errors.itemErrors[index] }}
          </span>
          <span
            v-else-if="item.equipmentId && freeFor(item.equipmentId) !== null"
            class="muted small item-row__msg"
          >
            {{ freeFor(item.equipmentId) }} free for this window
          </span>
        </div>
        <span v-if="errors.items" class="field__error">{{ errors.items }}</span>
        <button type="button" class="btn btn--ghost btn--sm add" @click="addItem">
          + Add item
        </button>
      </fieldset>

      <label class="field">
        <span class="field__label">Purpose</span>
        <textarea
          v-model="form.purpose"
          rows="3"
          :maxlength="RULES.purposeMax + 50"
          placeholder="e.g. Signals and Systems lab 3: measuring RC circuit response"
          :aria-invalid="!!errors.purpose"
          @input="revalidate"
        />
        <span class="field__hint" :class="{ 'text-bad': purposeLength > RULES.purposeMax }">
          {{ purposeLength }} / {{ RULES.purposeMax }}
        </span>
        <span v-if="errors.purpose" class="field__error">{{ errors.purpose }}</span>
      </label>

      <div class="actions">
        <RouterLink to="/equipment" class="btn btn--ghost">Cancel</RouterLink>
        <button type="submit" class="btn" :disabled="submitting">
          {{ submitting ? 'Sending…' : 'Send request' }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
fieldset {
  border: 0;
  padding: 0;
  margin: 0;
  min-width: 0;
}
.row {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.items {
  display: grid;
  gap: 10px;
}
.item-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 80px auto;
  gap: 8px;
  align-items: center;
}
.item-row__msg {
  grid-column: 1 / -1;
  margin-top: -4px;
}
.field--qty input {
  width: 100%;
}
.add {
  justify-self: start;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
