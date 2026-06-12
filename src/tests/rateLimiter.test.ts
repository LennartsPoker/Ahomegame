import { describe, expect, it } from 'vitest';
import {
  authRateLimitBucket,
  authRateLimitExceededMessage,
  checkRateLimit,
  clearRateLimitBucket,
} from '../security/rateLimiter';

describe('rate limiter', () => {
  it('blocks attempts after the configured limit until the window resets', () => {
    const bucket = 'test:auth-window';
    clearRateLimitBucket(bucket);

    const options = {
      bucket,
      maxAttempts: 5,
      windowMs: 15 * 60 * 1000,
      now: () => 1000,
    };

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const result = checkRateLimit(options);
      expect(result.allowed).toBe(true);
      expect(result.remaining).toBe(5 - attempt);
    }

    const blocked = checkRateLimit(options);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterMs).toBe(15 * 60 * 1000);

    const afterWindow = checkRateLimit({ ...options, now: () => 1000 + 15 * 60 * 1000 + 1 });
    expect(afterWindow.allowed).toBe(true);

    clearRateLimitBucket(bucket);
  });

  it('normalizes auth buckets and reports retry windows in minutes', () => {
    expect(authRateLimitBucket('login', ' PlayerOne ')).toBe('auth:login:playerone');
    expect(authRateLimitExceededMessage(61_000)).toBe('Too many authentication attempts. Try again in 2 minutes.');
  });
});
