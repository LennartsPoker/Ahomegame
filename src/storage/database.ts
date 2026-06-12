import * as SQLite from 'expo-sqlite';
import { safeJsonParse, safeJsonStringify } from '../security/inputSecurity';
import { Session } from '../types/poker';

type Row = {
  key: string;
  value: string;
};

const databasePromise = SQLite.openDatabaseAsync('home-game-ledger.db');

const ensureDatabase = async () => {
  const database = await databasePromise;
  await database.execAsync('CREATE TABLE IF NOT EXISTS kv_store (key TEXT PRIMARY KEY NOT NULL, value TEXT NOT NULL);');
  return database;
};

const getValue = async <T,>(key: string, fallback: T): Promise<T> => {
  const database = await ensureDatabase();
  const row = await database.getFirstAsync<Row>('SELECT value FROM kv_store WHERE key = ?;', key);

  if (!row?.value) {
    return fallback;
  }

  return safeJsonParse(row.value, fallback);
};

const setValue = async (key: string, value: unknown) => {
  const database = await ensureDatabase();
  await database.runAsync('INSERT OR REPLACE INTO kv_store (key, value) VALUES (?, ?);', key, safeJsonStringify(value));
};

const userKey = (userId: string, key: string) => `${userId}:${key}`;

export const loadSessions = (userId: string) => getValue<Session[]>(userKey(userId, 'sessions'), []);

export const saveSessions = (userId: string, sessions: Session[]) => setValue(userKey(userId, 'sessions'), sessions);

export const loadDeletedSessionIds = (userId: string) => getValue<string[]>(userKey(userId, 'deletedSessionIds'), []);

export const saveDeletedSessionIds = (userId: string, sessionIds: string[]) => setValue(userKey(userId, 'deletedSessionIds'), sessionIds);

export const loadActiveSession = (userId: string) => getValue<Session | null>(userKey(userId, 'activeSession'), null);

export const saveActiveSession = (userId: string, session: Session | null) => setValue(userKey(userId, 'activeSession'), session);
