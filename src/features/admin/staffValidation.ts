import type { StaffAccount, StaffRole } from '@/types/domain';

export type ManageableStaffRole = Extract<StaffRole, 'kitchen' | 'staff'>;

export interface StaffFormValues {
  name: string;
  email: string;
  password: string;
  role: ManageableStaffRole;
}

export interface StaffFormErrors {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}

export interface NormalizedStaffFormValues {
  name: string;
  email: string;
  password?: string;
  role: ManageableStaffRole;
}

export interface ValidateStaffFormOptions {
  mode: 'create' | 'edit';
  existingAccounts: readonly StaffAccount[];
  editingStaffId?: string;
}

export interface StaffFormValidationResult {
  errors: StaffFormErrors;
  normalized: NormalizedStaffFormValues | null;
}

const SIMPLE_EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_STAFF_PASSWORD_LENGTH = 6;

export function validateStaffForm(
  values: StaffFormValues,
  options: ValidateStaffFormOptions,
): StaffFormValidationResult {
  const errors: StaffFormErrors = {};

  const trimmedName = values.name.trim();
  if (trimmedName.length < 2) {
    errors.name = 'Saisissez un nom complet (au moins 2 caractères).';
  }

  const normalizedEmail = values.email.trim().toLowerCase();
  if (!normalizedEmail || !SIMPLE_EMAIL_PATTERN.test(normalizedEmail)) {
    errors.email = 'Saisissez une adresse email valide.';
  } else {
    const duplicate = options.existingAccounts.some(
      (account) =>
        account.id !== options.editingStaffId &&
        account.email.toLowerCase() === normalizedEmail,
    );
    if (duplicate) {
      errors.email = 'Un compte avec cet email existe déjà.';
    }
  }

  const rawPassword = values.password;
  if (options.mode === 'create') {
    if (rawPassword.length < MIN_STAFF_PASSWORD_LENGTH) {
      errors.password = `Le mot de passe doit contenir au moins ${MIN_STAFF_PASSWORD_LENGTH} caractères.`;
    }
  } else if (rawPassword.length > 0 && rawPassword.length < MIN_STAFF_PASSWORD_LENGTH) {
    errors.password = `Le mot de passe doit contenir au moins ${MIN_STAFF_PASSWORD_LENGTH} caractères.`;
  }

  if (values.role !== 'kitchen' && values.role !== 'staff') {
    errors.role = 'Sélectionnez un rôle valide (Cuisine ou Caisse / Serveur).';
  }

  if (Object.keys(errors).length > 0) {
    return { errors, normalized: null };
  }

  return {
    errors,
    normalized: {
      name: trimmedName,
      email: normalizedEmail,
      password: rawPassword.length > 0 ? rawPassword : undefined,
      role: values.role,
    },
  };
}
