<script setup lang="ts">
defineProps<{ message: string; title?: string }>()
defineEmits<{ retry: [] }>()
</script>

<template>
  <div class="state state--error" role="alert">
    <div class="state__icon" aria-hidden="true">!</div>
    <h3>{{ title ?? 'Could not load data' }}</h3>
    <p class="muted">{{ message }}</p>
    <button type="button" class="btn" @click="$emit('retry')">Try again</button>
  </div>
</template>
