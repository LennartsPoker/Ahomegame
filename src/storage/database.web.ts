import { safeJsonParse, safeJsonStringify } from '../security/inputSecurity';
import { Session } from '../types/poker';

const webPrefix = 'home-game-ledger:';

const getWebStorage = () => {
  const storage = globalThis.localStorage;
  if (!storage) {
    throw new Error('localStorage is unavailable in this web runtime.');
  }
  return storage;
};

const getValue = async <T,>(key: string, fallback: T): Promise<T> => {
  const value = getWebStorage().getItem(`${webPrefix}${key}`);
  return value ? safeJsonParse(value, fallback) : fallback;
};

const setValue = async (key: string, value: unknown) => {
  getWebStorage().setItem(`${webPrefix}${key}`, safeJsonStringify(value));
};

const userKey = (userId: string, key: string) => `${userId}:${key}`;

export const loadSessions = (userId: string) => getValue<Session[]>(userKey(userId, 'sessions'), []);

export const saveSessions = (userId: string, sessions: Session[]) => setValue(userKey(userId, 'sessions'), sessions);

export const loadDeletedSessionIds = (userId: string) => getValue<string[]>(userKey(userId, 'deletedSessionIds'), []);

export const saveDeletedSessionIds = (userId: string, sessionIds: string[]) => setValue(userKey(userId, 'deletedSessionIds'), sessionIds);

export const loadActiveSession = (userId: string) => getValue<Session | null>(userKey(userId, 'activeSession'), null);

export const saveActiveSession = (userId: string, session: Session | null) => setValue(userKey(userId, 'activeSession'), session);
