import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/components/ui';
import { getTableStatusMeta } from '@/domain/stateMachine';
import type { RestaurantTable } from '@/types/domain';
import {
  getSuggestedNextTableNumber,
  MAX_TABLE_NUMBER,
  MIN_TABLE_NUMBER,
  validateTableNumberInput,
} from './tableValidation';

export interface TableFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingTables: RestaurantTable[];
  editingTable: RestaurantTable | null;
  isSubmitting: boolean;
  onSubmit: (tableNumber: number) => Promise<void>;
}

export function TableFormModal({
  isOpen,
  onClose,
  existingTables,
  editingTable,
  isSubmitting,
  onSubmit,
}: TableFormModalProps) {
  const formId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const existingTablesRef = useRef(existingTables);
  existingTablesRef.current = existingTables;

  const [tableNumberValue, setTableNumberValue] = useState('');
  const [error, setError] = useState<string | undefined>(undefined);
  const [touched, setTouched] = useState(false);

  const isEditing = editingTable !== null;
  const isBlockedActive = isEditing && editingTable.status !== 'free';
  const activeStatusLabel = isEditing
    ? getTableStatusMeta(editingTable.status).label
    : null;

  useEffect(() => {
    if (!isOpen) return;
    if (editingTable) {
      setTableNumberValue(String(editingTable.tableNumber));
    } else {
      setTableNumberValue(String(getSuggestedNextTableNumber(existingTablesRef.current)));
    }
    setError(undefined);
    setTouched(false);
  }, [isOpen, editingTable]);

  const runValidation = (nextValue: string) =>
    validateTableNumberInput(nextValue, {
      existingTables,
      editingTableId: editingTable?.id,
    });

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isBlockedActive) return;

    setTouched(true);
    const nextError = runValidation(tableNumberValue);
    setError(nextError);

    if (nextError) {
      inputRef.current?.focus();
      return;
    }

    await onSubmit(Number.parseInt(tableNumberValue.trim(), 10));
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? `Renuméroter la Table ${editingTable.tableNumber}` : 'Nouvelle table'}
      footer={
        <div className="flex flex-wrap justify-end gap-sm">
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            disabled={isBlockedActive}
            isLoading={isSubmitting}
          >
            {isEditing ? 'Enregistrer' : 'Créer la table'}
          </Button>
        </div>
      }
    >
      {isBlockedActive ? (
        <div className="rounded-lg border border-warning/40 bg-warning/10 p-md text-body-medium text-text-primary">
          <p className="font-semibold">Renumérotation impossible</p>
          <p className="mt-xs text-text-secondary">
            La table {editingTable.tableNumber} a actuellement une session active (
            <strong className="text-text-primary">{activeStatusLabel}</strong>). Libérez la
            table avant de modifier son numéro.
          </p>
        </div>
      ) : (
        <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-md">
          <Input
            ref={inputRef}
            label="Numéro de table"
            type="text"
            inputMode="numeric"
            placeholder="Ex. 13"
            helperText={`Entier unique entre ${MIN_TABLE_NUMBER} et ${MAX_TABLE_NUMBER}.`}
            value={tableNumberValue}
            error={error}
            onChange={(event) => {
              const nextValue = event.target.value;
              setTableNumberValue(nextValue);
              if (touched) {
                setError(runValidation(nextValue));
              }
            }}
            onBlur={() => {
              setTouched(true);
              setError(runValidation(tableNumberValue));
            }}
            disabled={isSubmitting}
            required
          />
        </form>
      )}
    </Modal>
  );
}
