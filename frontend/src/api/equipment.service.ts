import type { Equipment, EquipmentInput, Lab, LabInput } from '@/types'
import { http } from './http'

const id = (value: string) => encodeURIComponent(value)

export const equipmentService = {
  list: () => http.get<Equipment[]>('/equipment'),
  getById: (equipmentId: string) => http.get<Equipment>(`/equipment/${id(equipmentId)}`),
  create: (data: EquipmentInput) => http.post<Equipment>('/equipment', data),
  update: (equipmentId: string, data: Partial<EquipmentInput>) =>
    http.patch<Equipment>(`/equipment/${id(equipmentId)}`, data),

  listLabs: () => http.get<Lab[]>('/labs'),
  createLab: (data: LabInput) => http.post<Lab>('/labs', data),
  updateLab: (labId: string, data: Partial<LabInput>) =>
    http.patch<Lab>(`/labs/${id(labId)}`, data),
  deleteLab: (labId: string) => http.del<Lab>(`/labs/${id(labId)}`),
}
