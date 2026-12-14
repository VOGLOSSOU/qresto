import { describe, expect, it } from 'vitest';
import type { StaffAccount } from '@/types/domain';
import { validateStaffForm } from './staffValidation';

const EXISTING_ACCOUNTS: StaffAccount[] = [
  {
    id: 'staff-kitchen-1',
    restaurantId: 'resto-chez-awa',
    name: 'Koffi Mensah',
    email: 'cuisine@chezawa.bj',
    role: 'kitchen',
    active: true,
    createdAt: '2026-11-25T09:00:00.000Z',
  },
  {
    id: 'staff-server-1',
    restaurantId: 'resto-chez-awa',
    name: 'Nadège Dossou',
    email: 'salle@chezawa.bj',
    role: 'staff',
    active: true,
    createdAt: '2026-11-25T09:00:00.000Z',
  },
];

describe('validateStaffForm', () => {
  it('accepts a valid new staff account and normalizes fields', () => {
    const result = validateStaffForm(
      {
        name: '  Sèna Agossou  ',
        email: '  SENA@chezawa.bj ',
        password: 'password123',
        role: 'staff',
      },
      { mode: 'create', existingAccounts: EXISTING_ACCOUNTS },
    );

    expect(result.errors).toEqual({});
    expect(result.normalized).toEqual({
      name: 'Sèna Agossou',
      email: 'sena@chezawa.bj',
      password: 'password123',
      role: 'staff',
    });
  });

  it('rejects missing name, invalid email, duplicate email, and short password on create', () => {
    const emptyResult = validateStaffForm(
      { name: ' ', email: 'not-an-email', password: '123', role: 'kitchen' },
      { mode: 'create', existingAccounts: EXISTING_ACCOUNTS },
    );

    expect(emptyResult.normalized).toBeNull();
    expect(emptyResult.errors.name).toMatch(/nom/i);
    expect(emptyResult.errors.email).toMatch(/email valide/i);
    expect(emptyResult.errors.password).toMatch(/6 caractères/i);

    const duplicateResult = validateStaffForm(
      {
        name: 'Autre Cuisinier',
        email: 'CUISINE@chezawa.bj',
        password: 'secret123',
        role: 'kitchen',
      },
      { mode: 'create', existingAccounts: EXISTING_ACCOUNTS },
    );

    expect(duplicateResult.normalized).toBeNull();
    expect(duplicateResult.errors.email).toMatch(/existe déjà/i);
  });

  it('allows keeping the same email and omitting password when editing an existing account', () => {
    const result = validateStaffForm(
      {
        name: 'Koffi Mensah Chef',
        email: 'cuisine@chezawa.bj',
        password: '',
        role: 'kitchen',
      },
      {
        mode: 'edit',
        existingAccounts: EXISTING_ACCOUNTS,
        editingStaffId: 'staff-kitchen-1',
      },
    );

    expect(result.errors).toEqual({});
    expect(result.normalized).toEqual({
      name: 'Koffi Mensah Chef',
      email: 'cuisine@chezawa.bj',
      password: undefined,
      role: 'kitchen',
    });
  });

  it('rejects duplicate email of another account and short optional password on edit', () => {
    const result = validateStaffForm(
      {
        name: 'Koffi Mensah',
        email: 'salle@chezawa.bj',
        password: 'abc',
        role: 'staff',
      },
      {
        mode: 'edit',
        existingAccounts: EXISTING_ACCOUNTS,
        editingStaffId: 'staff-kitchen-1',
      },
    );

    expect(result.normalized).toBeNull();
    expect(result.errors.email).toMatch(/existe déjà/i);
    expect(result.errors.password).toMatch(/6 caractères/i);
  });
});
