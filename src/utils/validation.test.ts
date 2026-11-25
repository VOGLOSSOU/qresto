import { describe, expect, it } from 'vitest';
import {
  isValidBeninPhone,
  isValidEmail,
  normalizeBeninPhone,
  validateLoginForm,
} from './validation';

describe('isValidEmail', () => {
  it('accepts standard email addresses', () => {
    expect(isValidEmail('gerant@chezawa.bj')).toBe(true);
    expect(isValidEmail('  cuisine@chezawa.bj ')).toBe(true);
  });

  it('rejects malformed email addresses', () => {
    expect(isValidEmail('')).toBe(false);
    expect(isValidEmail('gerant')).toBe(false);
    expect(isValidEmail('gerant@')).toBe(false);
    expect(isValidEmail('gerant@chezawa')).toBe(false);
  });
});

describe('Benin +229 phone validation', () => {
  it('accepts 10 local digits with or without +229 prefix and spaces', () => {
    expect(isValidBeninPhone('+229 01 97 12 34 56')).toBe(true);
    expect(isValidBeninPhone('+2290197123456')).toBe(true);
    expect(isValidBeninPhone('0197123456')).toBe(true);
    expect(isValidBeninPhone('229 0197123456')).toBe(true);
  });

  it('rejects numbers that do not have 10 local digits', () => {
    expect(isValidBeninPhone('+229 97 12 34 56')).toBe(false);
    expect(isValidBeninPhone('+229 01 97 12 34 56 7')).toBe(false);
    expect(isValidBeninPhone('abc')).toBe(false);
    expect(isValidBeninPhone('')).toBe(false);
  });

  it('normalizes valid phone numbers to +229XXXXXXXXXX', () => {
    expect(normalizeBeninPhone('01 97 12 34 56')).toBe('+2290197123456');
    expect(normalizeBeninPhone('+229 01 97 12 34 56')).toBe('+2290197123456');
  });
});

describe('validateLoginForm', () => {
  it('returns field errors when email or password is missing or invalid', () => {
    expect(validateLoginForm('', '')).toEqual({
      email: 'Veuillez saisir votre adresse email.',
      password: 'Veuillez saisir votre mot de passe.',
    });

    expect(validateLoginForm('invalide', 'secret')).toEqual({
      email: 'Veuillez saisir une adresse email valide.',
    });
  });

  it('returns an empty error object when inputs are valid', () => {
    expect(validateLoginForm('gerant@chezawa.bj', 'gerant123')).toEqual({});
  });
});
