import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { equipmentService } from '@/api/equipment.service'
import { ApiError, errorMessage } from '@/api/http'
import type { Equipment, EquipmentInput, EquipmentStatus, Lab, LabInput, LoadStatus } from '@/types'

/**
 * The equipment catalogue and the labs. Shared by the catalogue, the detail
 * page, the reservation form and the staff pages, so it is fetched once and
 * cached here instead of in each page.
 */
export const useEquipmentStore = defineStore('equipment', () => {
  const items = ref<Equipment[]>([])
  const labs = ref<Lab[]>([])
  const status = ref<LoadStatus>('idle')
  const error = ref<string | null>(null)

  const categories = computed(() => [...new Set(items.value.map((e) => e.category))].sort())
  /** Items a student can still ask for (not archived). */
  const reservable = computed(() => items.value.filter((e) => e.status !== 'ARCHIVED'))

  function byId(id: string): Equipment | undefined {
    return items.value.find((e) => e.id === id)
  }

  function labFor(labId: string): Lab | undefined {
    return labs.value.find((l) => l.id === labId)
  }

  /** Loads the catalogue once. Pass force=true to reload (e.g. the Retry button). */
  async function fetchAll(force = false): Promise<void> {
    if (status.value === 'loading') return
    if (status.value === 'success' && !force) return
    status.value = 'loading'
    error.value = null
    try {
      const [equipment, labList] = await Promise.all([
        equipmentService.list(),
        equipmentService.listLabs(),
      ])
      items.value = equipment
      labs.value = labList
      status.value = 'success'
    } catch (e) {
      error.value = errorMessage(e)
      status.value = 'error'
    }
  }

  /** Loads one item (for a deep link to /equipment/:id) and keeps it in the cache. */
  async function fetchOne(id: string): Promise<Equipment> {
    const cached = byId(id)
    if (cached) return cached
    const [item, labList] = await Promise.all([
      equipmentService.getById(id),
      labs.value.length ? Promise.resolve(labs.value) : equipmentService.listLabs(),
    ])
    labs.value = labList
    items.value = [...items.value.filter((e) => e.id !== item.id), item]
    return item
  }

  function replaceItem(updated: Equipment): void {
    items.value = [...items.value.filter((e) => e.id !== updated.id), updated]
  }

  /** Create (no id) or edit equipment (FR3). */
  async function save(data: EquipmentInput, id?: string): Promise<Equipment> {
    const saved = id ? await equipmentService.update(id, data) : await equipmentService.create(data)
    replaceItem(saved)
    return saved
  }

  /** Archive, reactivate, or move to maintenance (FR3, FR8). */
  async function setStatus(id: string, next: EquipmentStatus): Promise<void> {
    replaceItem(await equipmentService.update(id, { status: next }))
  }

  /** Lab names are unique (FR11). */
  function checkLabName(name: string, ignoreId?: string): void {
    const taken = labs.value.some(
      (l) => l.id !== ignoreId && l.name.trim().toLowerCase() === name.trim().toLowerCase(),
    )
    if (taken) throw new ApiError('Lab name already exists', 409)
  }

  async function saveLab(data: LabInput, id?: string): Promise<Lab> {
    checkLabName(data.name, id)
    const saved = id
      ? await equipmentService.updateLab(id, data)
      : await equipmentService.createLab(data)
    labs.value = [...labs.value.filter((l) => l.id !== saved.id), saved]
    return saved
  }

  /** A lab that still has equipment cannot be deleted (FR11). */
  async function deleteLab(id: string): Promise<void> {
    if (items.value.some((e) => e.labId === id)) {
      throw new ApiError('Move or delete its equipment first', 409)
    }
    await equipmentService.deleteLab(id)
    labs.value = labs.value.filter((l) => l.id !== id)
  }

  return {
    items,
    labs,
    status,
    error,
    categories,
    reservable,
    byId,
    labFor,
    fetchAll,
    fetchOne,
    save,
    setStatus,
    saveLab,
    deleteLab,
  }
})
