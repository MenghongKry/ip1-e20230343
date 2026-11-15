<script setup lang="ts">
import StatusBadge from './StatusBadge.vue'
import type { Equipment, Lab } from '@/types'

defineProps<{ equipment: Equipment; lab?: Lab; free: number }>()
</script>

<template>
  <RouterLink :to="{ name: 'equipment-detail', params: { id: equipment.id } }" class="card">
    <div class="card__top">
      <span class="chip">{{ equipment.category }}</span>
      <StatusBadge :status="equipment.status" />
    </div>
    <h3 class="card__title">{{ equipment.name }}</h3>
    <p class="muted card__lab">{{ lab?.name ?? '—' }}</p>
    <p class="card__free">
      <strong :class="{ 'text-bad': free === 0 }">{{ free }}</strong>
      <span class="muted"> / {{ equipment.totalUnits }} free tomorrow</span>
    </p>
  </RouterLink>
</template>

<style scoped>
.card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 16px;
  background: var(--surface);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: inherit;
  text-decoration: none;
  transition:
    border-color 0.15s,
    transform 0.15s;
}
.card:hover,
.card:focus-visible {
  border-color: var(--accent);
  transform: translateY(-1px);
}
.card__top {
  display: flex;
  justify-content: space-between;
  gap: 8px;
}
.card__title {
  margin: 4px 0 0;
  font-size: 1rem;
}
.card__lab {
  margin: 0;
  font-size: 0.85rem;
}
.card__free {
  margin: auto 0 0;
  padding-top: 8px;
}
</style>
