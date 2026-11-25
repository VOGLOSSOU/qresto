const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Extracts local Benin phone digits (expects 10 digits, optionally prefixed by +229 or 229).
 */
function extractBeninLocalDigits(input: string): string | null {
  const cleaned = input.replace(/[\s\-().]/g, '');
  if (!cleaned) return null;

  let digits = cleaned;
  if (digits.startsWith('+229')) {
    digits = digits.slice(4);
  } else if (digits.startsWith('00229')) {
    digits = digits.slice(5);
  } else if (digits.startsWith('229') && digits.length === 13) {
    digits = digits.slice(3);
  }

  if (!/^\d{10}$/.test(digits)) {
    return null;
  }

  return digits;
}

export function isValidBeninPhone(input: string): boolean {
  return extractBeninLocalDigits(input) !== null;
}

export function normalizeBeninPhone(input: string): string {
  const localDigits = extractBeninLocalDigits(input);
  if (!localDigits) {
    throw new Error('Numéro béninois invalide : 10 chiffres attendus après +229.');
  }
  return `+229${localDigits}`;
}

export interface LoginFormErrors {
  email?: string;
  password?: string;
}

export function validateLoginForm(email: string, password: string): LoginFormErrors {
  const errors: LoginFormErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = 'Veuillez saisir votre adresse email.';
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Veuillez saisir une adresse email valide.';
  }

  if (!password) {
    errors.password = 'Veuillez saisir votre mot de passe.';
  }

  return errors;
}
