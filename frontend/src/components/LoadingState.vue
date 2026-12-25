<script setup lang="ts">
withDefaults(defineProps<{ label?: string; rows?: number }>(), { label: 'Loading…', rows: 3 })
</script>

<template>
  <div class="loading" role="status" aria-live="polite">
    <span class="sr-only">{{ label }}</span>
    <div class="spinner-row" aria-hidden="true">
      <span class="spinner" />
      <span>{{ label }}</span>
    </div>
    <div v-for="n in rows" :key="n" class="skeleton" aria-hidden="true" />
  </div>
</template>

<style scoped>
.loading {
  display: grid;
  gap: 12px;
}
.spinner-row {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--muted);
}
.spinner {
  width: 18px;
  height: 18px;
  border: 2px solid var(--border);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.8s linear infinite;
}
.skeleton {
  height: 72px;
  border-radius: var(--radius);
  background: linear-gradient(
    90deg,
    var(--surface-2) 25%,
    var(--surface) 50%,
    var(--surface-2) 75%
  );
  background-size: 200% 100%;
  animation: shimmer 1.2s ease-in-out infinite;
}
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
@keyframes shimmer {
  from {
    background-position: 200% 0;
  }
  to {
    background-position: -200% 0;
  }
}
</style>
