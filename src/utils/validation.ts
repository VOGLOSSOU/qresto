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

export interface RegisterFormErrors {
  restaurantName?: string;
  adminName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function validateRegisterForm(input: {
  restaurantName: string;
  adminName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): RegisterFormErrors {
  const errors: RegisterFormErrors = {};

  if (!input.restaurantName.trim()) {
    errors.restaurantName = 'Veuillez saisir le nom de votre restaurant.';
  } else if (input.restaurantName.trim().length < 2) {
    errors.restaurantName = 'Minimum 2 caractères.';
  }

  if (!input.adminName.trim()) {
    errors.adminName = 'Veuillez saisir votre nom.';
  } else if (input.adminName.trim().length < 2) {
    errors.adminName = 'Minimum 2 caractères.';
  }

  const trimmedEmail = input.email.trim();
  if (!trimmedEmail) {
    errors.email = 'Veuillez saisir votre adresse email.';
  } else if (!isValidEmail(trimmedEmail)) {
    errors.email = 'Veuillez saisir une adresse email valide.';
  }

  if (!input.password) {
    errors.password = 'Veuillez choisir un mot de passe.';
  } else if (input.password.length < 6) {
    errors.password = 'Minimum 6 caractères.';
  }

  if (input.confirmPassword !== input.password) {
    errors.confirmPassword = 'Les mots de passe ne correspondent pas.';
  }

  return errors;
}
