import { describe, expect, it } from 'vitest';
import {
  INPUT_LIMITS,
  parseBoundedNumber,
  safeJsonParse,
  safeJsonStringify,
  sanitizeInternalRoute,
  sanitizeNumberText,
  sanitizePlainText,
} from '../security/inputSecurity';

describe('input security', () => {
  it('removes control characters and limits plain text', () => {
    expect(sanitizePlainText('  Alice\u0000   Bob  ', 10)).toBe('Alice Bob');
    expect(sanitizePlainText('abcdefghijklmnopqrstuvwxyz', 5)).toBe('abcde');
  });

  it('normalizes numeric input and rejects malformed bounds', () => {
    expect(sanitizeNumberText('12,3abc.45')).toBe('12.34');
    expect(parseBoundedNumber('12.50', { min: 0, max: 20, fallback: 1 })).toBe(12.5);
    expect(parseBoundedNumber('999', { min: 0, max: 20, fallback: 1 })).toBe(1);
    expect(parseBoundedNumber('not-a-number', { min: 0, max: 20, fallback: 1 })).toBe(1);
  });

  it('falls back on malformed or oversized persisted JSON', () => {
    expect(safeJsonParse('{bad', { ok: false })).toEqual({ ok: false });
    expect(safeJsonParse('{"ok":true}', { ok: false })).toEqual({ ok: true });
    expect(safeJsonParse('x'.repeat(INPUT_LIMITS.storedJsonBytes + 1), { ok: false })).toEqual({ ok: false });
    expect(() => safeJsonStringify('x'.repeat(INPUT_LIMITS.storedJsonBytes + 1))).toThrow('Stored payload is too large.');
  });

  it('allows only known internal routes from route params', () => {
    expect(sanitizeInternalRoute('/cash-ledger', '/')).toBe('/cash-ledger');
    expect(sanitizeInternalRoute('https://example.com', '/')).toBe('/');
    expect(sanitizeInternalRoute(['//evil.example', '/cash-ledger'], '/')).toBe('/');
  });
});
