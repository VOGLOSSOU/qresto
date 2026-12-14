import { describe, expect, it } from 'vitest';
import type { RestaurantTable } from '@/types/domain';
import {
  getSuggestedNextTableNumber,
  validateTableNumberInput,
} from './tableValidation';

const SAMPLE_TABLES: RestaurantTable[] = [
  { id: 'table-1', restaurantId: 'rest-1', tableNumber: 1, status: 'free', activeSessionId: null },
  { id: 'table-2', restaurantId: 'rest-1', tableNumber: 2, status: 'occupied', activeSessionId: 'sess-1' },
  { id: 'table-5', restaurantId: 'rest-1', tableNumber: 5, status: 'free', activeSessionId: null },
];

describe('tableValidation', () => {
  it('rejects empty, non-integer, zero, negative, and out-of-range table numbers', () => {
    expect(validateTableNumberInput('', { existingTables: SAMPLE_TABLES })).toBe(
      'Veuillez saisir un numéro de table.',
    );
    expect(validateTableNumberInput('   ', { existingTables: SAMPLE_TABLES })).toBe(
      'Veuillez saisir un numéro de table.',
    );
    expect(validateTableNumberInput('0', { existingTables: SAMPLE_TABLES })).toBe(
      'Le numéro de table doit être un entier entre 1 et 999.',
    );
    expect(validateTableNumberInput('-3', { existingTables: SAMPLE_TABLES })).toBe(
      'Le numéro de table doit être un entier entre 1 et 999.',
    );
    expect(validateTableNumberInput('12.5', { existingTables: SAMPLE_TABLES })).toBe(
      'Le numéro de table doit être un entier entre 1 et 999.',
    );
    expect(validateTableNumberInput('abc', { existingTables: SAMPLE_TABLES })).toBe(
      'Le numéro de table doit être un entier entre 1 et 999.',
    );
    expect(validateTableNumberInput('1000', { existingTables: SAMPLE_TABLES })).toBe(
      'Le numéro de table doit être un entier entre 1 et 999.',
    );
  });

  it('rejects duplicate table numbers and allows keeping the same number when editing', () => {
    expect(validateTableNumberInput('2', { existingTables: SAMPLE_TABLES })).toBe(
      'La table 2 existe déjà.',
    );
    expect(
      validateTableNumberInput('5', {
        existingTables: SAMPLE_TABLES,
        editingTableId: 'table-1',
      }),
    ).toBe('La table 5 existe déjà.');
    expect(
      validateTableNumberInput('1', {
        existingTables: SAMPLE_TABLES,
        editingTableId: 'table-1',
      }),
    ).toBeUndefined();
    expect(validateTableNumberInput('13', { existingTables: SAMPLE_TABLES })).toBeUndefined();
  });

  it('suggests the next available table number', () => {
    expect(getSuggestedNextTableNumber([])).toBe(1);
    expect(getSuggestedNextTableNumber(SAMPLE_TABLES)).toBe(6);
  });
});
