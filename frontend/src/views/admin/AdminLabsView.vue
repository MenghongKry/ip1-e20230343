<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import EmptyState from '@/components/EmptyState.vue'
import ErrorState from '@/components/ErrorState.vue'
import LoadingState from '@/components/LoadingState.vue'
import { errorMessage } from '@/api/http'
import { useEquipmentStore } from '@/stores/equipment'
import type { Lab } from '@/types'
import { validateLabName } from '@/utils/validation'

const equipment = useEquipmentStore()

// One form for both "add" and "edit"; editingId is null when adding.
const editingId = ref<string | null>(null)
const form = reactive({ name: '', building: '', room: '' })
const nameError = ref<string | undefined>()
const formError = ref<string | null>(null)
const saving = ref(false)
const rowErrors = reactive<Record<string, string>>({})

onMounted(() => equipment.fetchAll(true))

function itemCount(labId: string): number {
  return equipment.items.filter((e) => e.labId === labId).length
}

function startEdit(lab: Lab) {
  editingId.value = lab.id
  Object.assign(form, { name: lab.name, building: lab.building, room: lab.room })
  nameError.value = undefined
  formError.value = null
}

function resetForm() {
  editingId.value = null
  Object.assign(form, { name: '', building: '', room: '' })
  nameError.value = undefined
  formError.value = null
}

async function submit() {
  formError.value = null
  nameError.value = validateLabName(form.name)
  if (nameError.value) return
  saving.value = true
  try {
    await equipment.saveLab(
      { name: form.name.trim(), building: form.building.trim(), room: form.room.trim() },
      editingId.value ?? undefined,
    )
    resetForm()
  } catch (e) {
    const message = errorMessage(e)
    if (message === 'Lab name already exists') nameError.value = message
    else formError.value = message
  } finally {
    saving.value = false
  }
}

async function remove(id: string) {
  delete rowErrors[id]
  try {
    await equipment.deleteLab(id)
    if (editingId.value === id) resetForm()
  } catch (e) {
    rowErrors[id] = errorMessage(e)
  }
}
</script>

<template>
  <section>
    <div class="page-head">
      <div>
        <h1>Labs</h1>
        <p class="muted">A lab can only be deleted when it has no equipment.</p>
      </div>
    </div>

    <div class="layout">
      <div>
        <LoadingState
          v-if="equipment.status === 'loading' || equipment.status === 'idle'"
          label="Loading labs…"
        />
        <ErrorState
          v-else-if="equipment.error"
          :message="equipment.error"
          @retry="equipment.fetchAll(true)"
        />
        <EmptyState
          v-else-if="equipment.labs.length === 0"
          title="No labs yet"
          message="Add the first lab with the form."
        />
        <ul v-else class="list">
          <li v-for="lab in equipment.labs" :key="lab.id" class="panel">
            <div class="row">
              <div class="row__main">
                <strong>{{ lab.name }}</strong>
                <p class="muted small">
                  {{ lab.building }} · {{ lab.room }} · {{ itemCount(lab.id) }} items
                </p>
                <p v-if="rowErrors[lab.id]" class="field__error">{{ rowErrors[lab.id] }}</p>
              </div>
              <div class="row__actions">
                <button type="button" class="btn btn--ghost btn--sm" @click="startEdit(lab)">
                  Edit
                </button>
                <button type="button" class="btn btn--danger btn--sm" @click="remove(lab.id)">
                  Delete
                </button>
              </div>
            </div>
          </li>
        </ul>
      </div>

      <form class="panel form" novalidate @submit.prevent="submit">
        <h2>{{ editingId ? 'Edit lab' : 'Add a lab' }}</h2>
        <div v-if="formError" class="alert alert--error" role="alert">{{ formError }}</div>
        <label class="field">
          <span class="field__label">Name</span>
          <input v-model="form.name" type="text" :aria-invalid="!!nameError" />
          <span v-if="nameError" class="field__error">{{ nameError }}</span>
        </label>
        <label class="field">
          <span class="field__label">Building</span>
          <input v-model="form.building" type="text" placeholder="Building F" />
        </label>
        <label class="field">
          <span class="field__label">Room</span>
          <input v-model="form.room" type="text" placeholder="F-201" />
        </label>
        <div class="row__actions">
          <button v-if="editingId" type="button" class="btn btn--ghost" @click="resetForm">
            Cancel
          </button>
          <button type="submit" class="btn" :disabled="saving">
            {{ editingId ? 'Save' : 'Add lab' }}
          </button>
        </div>
      </form>
    </div>
  </section>
</template>

<style scoped>
.layout {
  display: grid;
  gap: 20px;
  grid-template-columns: 1fr;
  align-items: start;
}
@media (min-width: 800px) {
  .layout {
    grid-template-columns: 1fr 320px;
  }
}
h2 {
  margin: 0;
  font-size: 1.1rem;
}
</style>
