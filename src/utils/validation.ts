import { INPUT_LIMITS, sanitizePlainText } from '../security/inputSecurity';

export const normalizeEmail = (email: string) => email.trim().toLowerCase();

export const normalizeUsername = (username: string) => username.trim().toLowerCase();

export const validateUsername = (username: string) => {
  const normalized = normalizeUsername(username);
  if (normalized.length < 3) {
    return 'Username must be at least 3 characters.';
  }
  if (normalized.length > 24) {
    return 'Username must be 24 characters or fewer.';
  }
  if (!/^[a-z0-9_]+$/.test(normalized)) {
    return 'Use only letters, numbers, and underscores.';
  }
  return null;
};

export const validateEmail = (email: string) => {
  const normalized = normalizeEmail(email);
  if (!normalized) {
    return 'Enter your email address.';
  }
  if (normalized.length > INPUT_LIMITS.email) {
    return 'Email address is too long.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return 'Enter a valid email address.';
  }
  return null;
};

export const validatePassword = (password: string) => {
  if (password.length > INPUT_LIMITS.password) {
    return 'Password is too long.';
  }
  if (sanitizePlainText(password, INPUT_LIMITS.password) !== password.trim()) {
    return 'Password contains unsupported characters.';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include letters and numbers.';
  }
  return null;
};
