export const INPUT_LIMITS = {
  username: 24,
  email: 254,
  password: 128,
  playerName: 40,
  currency: 4,
  numberText: 12,
  storedJsonBytes: 1024 * 1024,
  maxPlayersPerSession: 32,
  maxTransactionsPerPlayer: 200,
  maxSessions: 250,
  maxMoneyAmount: 1_000_000,
  maxStartingStack: 10_000_000,
};

const CONTROL_CHARS = /[\u0000-\u001f\u007f]/g;
const MULTIPLE_SPACES = /\s+/g;

export const sanitizePlainText = (value: string, maxLength: number) =>
  value.replace(CONTROL_CHARS, '').replace(MULTIPLE_SPACES, ' ').trim().slice(0, maxLength);

export const sanitizeInlineInput = (value: string, maxLength: number) =>
  value.replace(CONTROL_CHARS, '').slice(0, maxLength);

export const sanitizeCurrency = (value: string) => sanitizePlainText(value, INPUT_LIMITS.currency) || 'EUR';

export const sanitizeNumberText = (value: string) => {
  const normalized = value.replace(',', '.').replace(/[^\d.]/g, '').slice(0, INPUT_LIMITS.numberText);
  const [whole, ...fractionParts] = normalized.split('.');
  return fractionParts.length ? `${whole}.${fractionParts.join('').slice(0, 2)}` : whole;
};

export const parseBoundedNumber = (value: string | number, options: { min: number; max: number; fallback: number }) => {
  const sanitized = typeof value === 'number' ? value : sanitizeNumberText(value);
  const parsed = sanitized === '' ? Number.NaN : Number(sanitized);
  if (!Number.isFinite(parsed) || parsed < options.min || parsed > options.max) {
    return options.fallback;
  }
  return parsed;
};

export const isValidStoredJsonPayload = (value: string) => value.length <= INPUT_LIMITS.storedJsonBytes;

export const safeJsonParse = <T,>(value: string, fallback: T): T => {
  if (!isValidStoredJsonPayload(value)) {
    return fallback;
  }

  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

export const safeJsonStringify = (value: unknown) => {
  const serialized = JSON.stringify(value);
  if (!isValidStoredJsonPayload(serialized)) {
    throw new Error('Stored payload is too large.');
  }
  return serialized;
};

const allowedRoutes = new Set([
  '/',
  '/account',
  '/cash-ledger',
  '/finalize',
  '/history',
  '/login',
  '/new-session',
  '/players',
  '/settlement',
  '/shot-clock',
  '/signup',
  '/stats',
  '/tournament',
  '/welcome',
]);

export const sanitizeInternalRoute = (value: string | string[] | undefined, fallback: string) => {
  const route = Array.isArray(value) ? value[0] : value;
  return route && allowedRoutes.has(route) ? route : fallback;
};
