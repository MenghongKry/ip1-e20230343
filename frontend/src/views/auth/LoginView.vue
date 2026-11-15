<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { errorMessage } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { validateEmail } from '@/utils/validation'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

// Form fields, field errors and the submitting flag belong to this form only.
const form = reactive({ email: '', password: '' })
const errors = reactive<{ email?: string; password?: string }>({})
const submitting = ref(false)
const serverError = ref<string | null>(null)

const DEMO_ACCOUNTS = [
  { label: 'Student', email: 'hong@student.itc.edu.kh' },
  { label: 'Student (at limit)', email: 'malis@student.itc.edu.kh' },
  { label: 'Student (no reservations)', email: 'new@student.itc.edu.kh' },
  { label: 'Lab staff', email: 'hong.staff@itc.edu.kh' },
  { label: 'Admin', email: 'hong.admin@itc.edu.kh' },
]

function validate(): boolean {
  errors.email = validateEmail(form.email)
  errors.password = form.password.length < 8 ? 'Password must be at least 8 characters' : undefined
  return !errors.email && !errors.password
}

function fillDemo(email: string) {
  form.email = email
  form.password = 'password123'
}

async function submit() {
  serverError.value = null
  if (!validate()) return
  submitting.value = true
  try {
    await auth.login(form.email, form.password)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    await router.push(redirect ?? (auth.isStaff ? '/staff/requests' : '/equipment'))
  } catch (e) {
    serverError.value = errorMessage(e)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="narrow">
    <h1>Log in</h1>
    <form class="panel form" novalidate @submit.prevent="submit">
      <div v-if="serverError" class="alert alert--error" role="alert">{{ serverError }}</div>

      <label class="field">
        <span class="field__label">Email</span>
        <input
          v-model="form.email"
          type="email"
          autocomplete="username"
          :aria-invalid="!!errors.email"
          @blur="errors.email = validateEmail(form.email)"
        />
        <span v-if="errors.email" class="field__error">{{ errors.email }}</span>
      </label>

      <label class="field">
        <span class="field__label">Password</span>
        <input
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          :aria-invalid="!!errors.password"
        />
        <span v-if="errors.password" class="field__error">{{ errors.password }}</span>
      </label>

      <button type="submit" class="btn btn--block" :disabled="submitting">
        {{ submitting ? 'Logging in…' : 'Log in' }}
      </button>
    </form>

    <p class="muted small">
      No account yet?
      <RouterLink :to="{ name: 'register', query: route.query }" class="link"
        >Create one</RouterLink
      >
    </p>

    <div class="demo">
      <p class="muted small">Demo accounts (mock API, password <code>password123</code>):</p>
      <div class="demo__buttons">
        <button
          v-for="a in DEMO_ACCOUNTS"
          :key="a.email"
          type="button"
          class="btn btn--ghost btn--sm"
          @click="fillDemo(a.email)"
        >
          {{ a.label }}
        </button>
      </div>
    </div>
  </section>
</template>

<style scoped>
.demo {
  margin-top: 16px;
}
.demo__buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}
</style>
