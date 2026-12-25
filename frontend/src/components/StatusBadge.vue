<script setup lang="ts">
import { computed } from 'vue'
import type { EquipmentStatus, ReservationStatus } from '@/types'

// Same colour and label for a status everywhere in the app (NFR8).
const props = defineProps<{ status: ReservationStatus | EquipmentStatus }>()

const LABELS: Record<ReservationStatus | EquipmentStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
  CHECKED_OUT: 'Checked out',
  RETURNED: 'Returned',
  ACTIVE: 'Available',
  MAINTENANCE: 'Maintenance',
  ARCHIVED: 'Archived',
}

const label = computed(() => LABELS[props.status])
const tone = computed(() => `badge--${props.status.toLowerCase().replace('_', '-')}`)
</script>

<template>
  <span class="badge" :class="tone">{{ label }}</span>
</template>

<style scoped>
.badge {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
  white-space: nowrap;
  background: var(--tone-neutral-bg);
  color: var(--tone-neutral-fg);
}
.badge--pending,
.badge--maintenance {
  background: var(--tone-warn-bg);
  color: var(--tone-warn-fg);
}
.badge--approved,
.badge--active,
.badge--returned {
  background: var(--tone-ok-bg);
  color: var(--tone-ok-fg);
}
.badge--checked-out {
  background: var(--tone-info-bg);
  color: var(--tone-info-fg);
}
.badge--rejected {
  background: var(--tone-bad-bg);
  color: var(--tone-bad-fg);
}
</style>
