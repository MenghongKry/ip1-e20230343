<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { type RegisterErrors, validateRegister } from '@/utils/validation'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

// Form state belongs to this page only.
const form = reactive({ email: '', name: '', studentId: '', password: '' })
const errors = ref<RegisterErrors>({})
const submitting = ref(false)
const serverError = ref<string | null>(null)

async function submit() {
  serverError.value = null
  errors.value = validateRegister(form)
  if (Object.keys(errors.value).length > 0) return
  submitting.value = true
  try {
    await auth.register({ ...form, studentId: form.studentId.trim().toLowerCase() })
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/equipment'
    await router.push(redirect)
  } catch (e) {
    // 409 "Email already in use" belongs under the email field.
    const message = errorMessage(e)
    if (message === 'Email already in use') errors.value = { email: message }
    else serverError.value = message
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="narrow">
    <h1>Create an account</h1>
    <p class="muted">For ITC students. Lab staff accounts are created by the admin.</p>
    <form class="panel form" novalidate @submit.prevent="submit">
      <div v-if="serverError" class="alert alert--error" role="alert">{{ serverError }}</div>

      <label class="field">
        <span class="field__label">Email</span>
        <input
          v-model="form.email"
          type="email"
          autocomplete="email"
          :aria-invalid="!!errors.email"
        />
        <span v-if="errors.email" class="field__error">{{ errors.email }}</span>
      </label>

      <label class="field">
        <span class="field__label">Full name</span>
        <input v-model="form.name" type="text" autocomplete="name" :aria-invalid="!!errors.name" />
        <span v-if="errors.name" class="field__error">{{ errors.name }}</span>
      </label>

      <label class="field">
        <span class="field__label">Student ID</span>
        <input
          v-model="form.studentId"
          type="text"
          placeholder="e20210001"
          :aria-invalid="!!errors.studentId"
        />
        <span v-if="errors.studentId" class="field__error">{{ errors.studentId }}</span>
      </label>

      <label class="field">
        <span class="field__label">Password</span>
        <input
          v-model="form.password"
          type="password"
          autocomplete="new-password"
          :aria-invalid="!!errors.password"
        />
        <span v-if="!errors.password" class="field__hint">At least 8 characters</span>
        <span v-else class="field__error">{{ errors.password }}</span>
      </label>

      <button type="submit" class="btn btn--block" :disabled="submitting">
        {{ submitting ? 'Creating account…' : 'Create account' }}
      </button>
    </form>
    <p class="muted small">
      Already have an account?
      <RouterLink :to="{ name: 'login', query: route.query }" class="link">Log in</RouterLink>
    </p>
  </section>
</template>
