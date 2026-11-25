import type { RestaurantTable } from '@/types/domain';

export const MIN_TABLE_NUMBER = 1;
export const MAX_TABLE_NUMBER = 999;

export interface ValidateTableNumberOptions {
  existingTables: ReadonlyArray<RestaurantTable>;
  editingTableId?: string;
}

export function validateTableNumberInput(
  rawValue: string,
  options: ValidateTableNumberOptions,
): string | undefined {
  const trimmed = rawValue.trim();
  if (!trimmed) {
    return 'Veuillez saisir un numéro de table.';
  }

  if (!/^\d+$/.test(trimmed)) {
    return `Le numéro de table doit être un entier entre ${MIN_TABLE_NUMBER} et ${MAX_TABLE_NUMBER}.`;
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (
    !Number.isInteger(parsed) ||
    parsed < MIN_TABLE_NUMBER ||
    parsed > MAX_TABLE_NUMBER
  ) {
    return `Le numéro de table doit être un entier entre ${MIN_TABLE_NUMBER} et ${MAX_TABLE_NUMBER}.`;
  }

  const duplicate = options.existingTables.find(
    (table) =>
      table.tableNumber === parsed && table.id !== options.editingTableId,
  );
  if (duplicate) {
    return `La table ${parsed} existe déjà.`;
  }

  return undefined;
}

export function getSuggestedNextTableNumber(
  tables: ReadonlyArray<RestaurantTable>,
): number {
  if (tables.length === 0) return MIN_TABLE_NUMBER;

  const usedNumbers = new Set(tables.map((table) => table.tableNumber));
  const maxNumber = tables.reduce(
    (max, table) => Math.max(max, table.tableNumber),
    0,
  );

  if (maxNumber + 1 <= MAX_TABLE_NUMBER && !usedNumbers.has(maxNumber + 1)) {
    return maxNumber + 1;
  }

  for (let candidate = MIN_TABLE_NUMBER; candidate <= MAX_TABLE_NUMBER; candidate += 1) {
    if (!usedNumbers.has(candidate)) {
      return candidate;
    }
  }

  return MIN_TABLE_NUMBER;
}
