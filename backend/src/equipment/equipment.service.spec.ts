import { NotFoundException } from '@nestjs/common';
import { EquipmentService } from './equipment.service.js';

describe('EquipmentService', () => {
  let service: EquipmentService;
  beforeEach(() => (service = new EquipmentService()));

  it('lists equipment sorted by name and hides archived items', () => {
    const all = service.findAll();
    expect(all).toHaveLength(15); // 16 seeded, 1 archived
    expect(all.some((e) => e.status === 'ARCHIVED')).toBe(false);
    expect(all[0].name).toBe('Arduino Uno Starter Kit');
    expect(service.findAll({ status: 'ARCHIVED' }).map((e) => e.name)).toEqual([
      'Wi-Fi Access Point',
    ]);
  });

  it('filters by lab, category and search (name or category, any case)', () => {
    expect(service.findAll({ labId: '3' })).toHaveLength(4);
    expect(service.findAll({ category: 'tools' })).toHaveLength(3);
    expect(service.findAll({ search: 'CISCO' }).map((e) => e.id)).toEqual([
      '8',
      '9',
    ]);
    expect(service.findAll({ labId: '1', search: 'measurement' })).toHaveLength(
      3,
    );
  });

  it('throws NotFoundException for an unknown id', () => {
    expect(() => service.findOne('99')).toThrow(NotFoundException);
  });

  it('creates equipment with a new id, ACTIVE and an empty description by default', () => {
    const item = service.create({
      labId: '3',
      name: 'Gimbal',
      category: 'Camera',
      totalUnits: 2,
    });
    expect(item).toMatchObject({ id: '17', status: 'ACTIVE', description: '' });
    expect(service.findOne('17').name).toBe('Gimbal');
  });

  it('updates only the fields sent, and removes', () => {
    expect(service.update('2', { totalUnits: 12 })).toMatchObject({
      totalUnits: 12,
      name: 'Digital Multimeter',
    });
    service.remove('2');
    expect(() => service.findOne('2')).toThrow(NotFoundException);
  });
});
