import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Button, Input, Modal } from '@/components/ui';
import type { StaffAccount } from '@/types/domain';
import {
  MIN_STAFF_PASSWORD_LENGTH,
  validateStaffForm,
  type ManageableStaffRole,
  type NormalizedStaffFormValues,
  type StaffFormErrors,
} from './staffValidation';

export interface StaffFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingAccounts: readonly StaffAccount[];
  editingAccount: StaffAccount | null;
  isSubmitting: boolean;
  onSubmit: (values: NormalizedStaffFormValues) => Promise<void> | void;
}

const ROLE_OPTIONS: ReadonlyArray<{
  value: ManageableStaffRole;
  label: string;
  description: string;
}> = [
  {
    value: 'kitchen',
    label: 'Cuisine',
    description: 'Accès à /cuisine (file des tournées et suivi de préparation).',
  },
  {
    value: 'staff',
    label: 'Caisse / Serveur',
    description: 'Accès à /salle (tables, service, annulations, encaissement et libération).',
  },
];

export function StaffFormModal({
  isOpen,
  onClose,
  existingAccounts,
  editingAccount,
  isSubmitting,
  onSubmit,
}: StaffFormModalProps) {
  const isEditing = editingAccount !== null;
  const formId = useId();

  const nameInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<ManageableStaffRole>('staff');
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<StaffFormErrors>({});

  useEffect(() => {
    if (!isOpen) return;
    if (editingAccount) {
      setName(editingAccount.name);
      setEmail(editingAccount.email);
      setPassword('');
      setRole(editingAccount.role === 'kitchen' ? 'kitchen' : 'staff');
    } else {
      setName('');
      setEmail('');
      setPassword('');
      setRole('staff');
    }
    setShowPassword(false);
    setErrors({});
  }, [isOpen, editingAccount]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = validateStaffForm(
      { name, email, password, role },
      {
        mode: isEditing ? 'edit' : 'create',
        existingAccounts,
        editingStaffId: editingAccount?.id,
      },
    );

    if (!result.normalized) {
      setErrors(result.errors);
      if (result.errors.name) {
        nameInputRef.current?.focus();
      } else if (result.errors.email) {
        emailInputRef.current?.focus();
      } else if (result.errors.password) {
        passwordInputRef.current?.focus();
      }
      return;
    }

    setErrors({});
    await onSubmit(result.normalized);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? 'Modifier le compte personnel' : 'Nouveau compte personnel'}
      footer={
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Annuler
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            isLoading={isSubmitting}
          >
            {isEditing ? 'Enregistrer' : 'Créer le compte'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-lg" noValidate>
        <Input
          ref={nameInputRef}
          name="staffName"
          label="Nom complet"
          type="text"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            if (errors.name) setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          placeholder="Ex. Sèna Agossou"
          autoComplete="name"
          enterKeyHint="next"
          required
          error={errors.name}
        />

        <Input
          ref={emailInputRef}
          name="staffEmail"
          label="Adresse email"
          type="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }));
          }}
          placeholder="Ex. sena@chezawa.bj"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          helperText="Utilisée comme identifiant de connexion sur /login."
          error={errors.email}
        />

        <Input
          ref={passwordInputRef}
          name="staffPassword"
          label={isEditing ? 'Nouveau mot de passe (optionnel)' : 'Mot de passe'}
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            if (errors.password) {
              setErrors((prev) => ({ ...prev, password: undefined }));
            }
          }}
          autoComplete="new-password"
          enterKeyHint="done"
          minLength={MIN_STAFF_PASSWORD_LENGTH}
          required={!isEditing}
          className="pr-24"
          helperText={
            isEditing
              ? 'Laissez vide pour conserver le mot de passe actuel.'
              : `Au moins ${MIN_STAFF_PASSWORD_LENGTH} caractères.`
          }
          error={errors.password}
          rightIcon={
            <button
              type="button"
              aria-pressed={showPassword}
              aria-label={
                showPassword
                  ? 'Masquer le mot de passe'
                  : 'Afficher le mot de passe'
              }
              onClick={() => setShowPassword((prev) => !prev)}
              className="rounded px-xs py-1 text-body-small font-semibold text-primary hover:bg-primary-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              {showPassword ? 'Masquer' : 'Afficher'}
            </button>
          }
        />

        <fieldset className="space-y-sm">
          <legend className="text-label-large text-text-primary">
            Rôle et accès
          </legend>
          <div className="space-y-sm">
            {ROLE_OPTIONS.map((option) => {
              const radioId = `${formId}-role-${option.value}`;
              const isSelected = role === option.value;
              return (
                <label
                  key={option.value}
                  htmlFor={radioId}
                  className={[
                    'flex min-h-[48px] cursor-pointer items-start gap-sm rounded-lg border p-md transition-colors duration-200',
                    isSelected
                      ? 'border-primary bg-primary-surface'
                      : 'border-border bg-surface hover:bg-surface-grey',
                  ].join(' ')}
                >
                  <input
                    id={radioId}
                    type="radio"
                    name="staffRole"
                    value={option.value}
                    checked={isSelected}
                    onChange={() => setRole(option.value)}
                    className="mt-1 h-4 w-4 accent-primary"
                  />
                  <span className="flex flex-col">
                    <span className="text-body-medium font-semibold text-text-primary">
                      {option.label}
                    </span>
                    <span className="text-body-small text-text-secondary">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {errors.role && (
            <p role="alert" className="text-body-small text-error">
              {errors.role}
            </p>
          )}
        </fieldset>
      </form>
    </Modal>
  );
}
