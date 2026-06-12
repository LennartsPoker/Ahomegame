type RateLimitBucket = {
  count: number;
  resetAt: number;
};

type RateLimitOptions = {
  maxAttempts: number;
  windowMs: number;
  bucket: string;
  now?: () => number;
};

type RateLimitResult = {
  allowed: boolean;
  remaining: number;
  resetAt: number;
  retryAfterMs: number;
};

const memoryBuckets = new Map<string, RateLimitBucket>();

const AUTH_LIMIT_MESSAGE = 'Too many authentication attempts. Try again in 15 minutes.';

export const AUTH_RATE_LIMIT = {
  maxAttempts: 5,
  windowMs: 15 * 60 * 1000,
};

export const ENDPOINT_RATE_LIMIT = {
  maxAttempts: 120,
  windowMs: 60 * 1000,
};

const storageKey = (bucket: string) => `home-game:rate-limit:${bucket}`;

const readStoredBucket = (bucket: string): RateLimitBucket | null => {
  const key = storageKey(bucket);
  if (typeof localStorage !== 'undefined') {
    const value = localStorage.getItem(key);
    if (!value) {
      return memoryBuckets.get(key) ?? null;
    }

    try {
      const parsed = JSON.parse(value) as RateLimitBucket;
      return typeof parsed.count === 'number' && typeof parsed.resetAt === 'number' ? parsed : null;
    } catch {
      localStorage.removeItem(key);
      return null;
    }
  }

  return memoryBuckets.get(key) ?? null;
};

const writeStoredBucket = (bucket: string, value: RateLimitBucket) => {
  const key = storageKey(bucket);
  if (typeof localStorage !== 'undefined') {
    localStorage.setItem(key, JSON.stringify(value));
    return;
  }

  memoryBuckets.set(key, value);
};

export const clearRateLimitBucket = (bucket: string) => {
  const key = storageKey(bucket);
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(key);
  }
  memoryBuckets.delete(key);
};

export const checkRateLimit = ({ maxAttempts, windowMs, bucket, now = Date.now }: RateLimitOptions): RateLimitResult => {
  const currentTime = now();
  const stored = readStoredBucket(bucket);
  const activeBucket = stored && stored.resetAt > currentTime ? stored : { count: 0, resetAt: currentTime + windowMs };

  if (activeBucket.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: activeBucket.resetAt,
      retryAfterMs: Math.max(activeBucket.resetAt - currentTime, 0),
    };
  }

  const updatedBucket = {
    count: activeBucket.count + 1,
    resetAt: activeBucket.resetAt,
  };

  writeStoredBucket(bucket, updatedBucket);

  return {
    allowed: true,
    remaining: Math.max(maxAttempts - updatedBucket.count, 0),
    resetAt: updatedBucket.resetAt,
    retryAfterMs: Math.max(updatedBucket.resetAt - currentTime, 0),
  };
};

export const authRateLimitBucket = (route: 'login' | 'signup', identifier: string) =>
  `auth:${route}:${identifier.trim().toLowerCase() || 'anonymous'}`;

export const endpointRateLimitBucket = (method: string, url: string) => {
  try {
    const parsed = new URL(url);
    return `endpoint:${method.toUpperCase()}:${parsed.origin}${parsed.pathname}`;
  } catch {
    return `endpoint:${method.toUpperCase()}:${url}`;
  }
};

export const authRateLimitExceededMessage = (retryAfterMs: number) => {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60000));
  return minutes >= 15 ? AUTH_LIMIT_MESSAGE : `Too many authentication attempts. Try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
};

const isSupabaseAuthAttempt = (method: string, url: string) => {
  try {
    const parsed = new URL(url);
    const path = parsed.pathname;
    return (
      method.toUpperCase() === 'POST' &&
      (path.endsWith('/auth/v1/token') || path.endsWith('/auth/v1/signup') || path.endsWith('/auth/v1/recover'))
    );
  } catch {
    return false;
  }
};

const rateLimitedResponse = (message: string, retryAfterMs: number) =>
  new Response(JSON.stringify({ error: 'rate_limit_exceeded', message }), {
    status: 429,
    headers: {
      'Content-Type': 'application/json',
      'Retry-After': String(Math.ceil(retryAfterMs / 1000)),
    },
  });

export const createRateLimitedFetch =
  (baseFetch: typeof fetch = fetch): typeof fetch =>
  async (input, init) => {
    const request = typeof Request !== 'undefined' && input instanceof Request ? input : null;
    const url = request?.url ?? String(input);
    const method = init?.method ?? request?.method ?? 'GET';

    const endpointLimit = checkRateLimit({
      ...ENDPOINT_RATE_LIMIT,
      bucket: endpointRateLimitBucket(method, url),
    });

    if (!endpointLimit.allowed) {
      return rateLimitedResponse('Too many requests. Try again shortly.', endpointLimit.retryAfterMs);
    }

    if (isSupabaseAuthAttempt(method, url)) {
      const authLimit = checkRateLimit({
        ...AUTH_RATE_LIMIT,
        bucket: 'auth:supabase-endpoint',
      });

      if (!authLimit.allowed) {
        return rateLimitedResponse(authRateLimitExceededMessage(authLimit.retryAfterMs), authLimit.retryAfterMs);
      }
    }

    return baseFetch(input, init);
  };
