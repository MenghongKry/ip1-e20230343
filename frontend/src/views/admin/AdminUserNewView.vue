<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { errorMessage } from '@/api/http'
import { useUsersStore } from '@/stores/users'
import { validateEmail, validateName, validatePassword } from '@/utils/validation'

const users = useUsersStore()
const router = useRouter()

const form = reactive({ email: '', name: '', password: '' })
const errors = reactive<{ email?: string; name?: string; password?: string }>({})
const serverError = ref<string | null>(null)
const saving = ref(false)

async function submit() {
  serverError.value = null
  errors.email = validateEmail(form.email)
  errors.name = validateName(form.name)
  errors.password = validatePassword(form.password)
  if (errors.email || errors.name || errors.password) return
  saving.value = true
  try {
    await users.createStaff({
      email: form.email.trim().toLowerCase(),
      name: form.name.trim(),
      password: form.password,
    })
    await router.push({ name: 'admin-users' })
  } catch (e) {
    const message = errorMessage(e)
    if (message === 'Email already in use') errors.email = message
    else serverError.value = message
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <section class="narrow">
    <h1>Create staff account</h1>
    <p class="muted">The new lab staff member logs in with this temporary password.</p>
    <form class="panel form" novalidate @submit.prevent="submit">
      <div v-if="serverError" class="alert alert--error" role="alert">{{ serverError }}</div>
      <label class="field">
        <span class="field__label">Email</span>
        <input v-model="form.email" type="email" :aria-invalid="!!errors.email" />
        <span v-if="errors.email" class="field__error">{{ errors.email }}</span>
      </label>
      <label class="field">
        <span class="field__label">Full name</span>
        <input v-model="form.name" type="text" :aria-invalid="!!errors.name" />
        <span v-if="errors.name" class="field__error">{{ errors.name }}</span>
      </label>
      <label class="field">
        <span class="field__label">Temporary password</span>
        <input
          v-model="form.password"
          type="text"
          autocomplete="off"
          :aria-invalid="!!errors.password"
        />
        <span v-if="errors.password" class="field__error">{{ errors.password }}</span>
      </label>
      <div class="row__actions">
        <RouterLink :to="{ name: 'admin-users' }" class="btn btn--ghost">Cancel</RouterLink>
        <button type="submit" class="btn" :disabled="saving">
          {{ saving ? 'Creating…' : 'Create account' }}
        </button>
      </div>
    </form>
  </section>
</template>
