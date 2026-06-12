import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { defaultBlindLevels } from './defaultBlindLevels';
import { useAuth } from '../auth/AuthContext';
import { INPUT_LIMITS, parseBoundedNumber, sanitizeCurrency, sanitizePlainText } from '../security/inputSecurity';
import { BuyInTransaction, CashOutTransaction, Session, SessionPlayer, SessionType } from '../types/poker';
import {
  loadActiveSession,
  loadDeletedSessionIds,
  loadSessions,
  saveActiveSession,
  saveDeletedSessionIds,
  saveSessions,
} from '../storage/database';

type CreateSessionInput = {
  groupId: string;
  type: SessionType;
  currency: string;
  smallBlind: number;
  bigBlind: number;
  startingStack: number;
};

type AddGroupMemberPlayerInput = {
  userId: string;
  username: string;
};

type AppStateValue = {
  activeSession: Session | null;
  sessions: Session[];
  deletedSessionIds: string[];
  isReady: boolean;
  createSession: (input: CreateSessionInput) => Session;
  addPlayer: (name: string) => void;
  addGroupMemberPlayer: (member: AddGroupMemberPlayerInput) => void;
  removePlayer: (playerId: string) => void;
  addBuyIn: (playerId: string, amount: number) => void;
  addCashOut: (playerId: string, amount: number) => void;
  toggleEliminated: (playerId: string) => void;
  setBlindLevelIndex: (index: number) => void;
  finalizeSession: (completedAt?: string) => Session | null;
  deleteCompletedSession: (sessionId: string) => void;
  clearActiveSession: () => void;
};

const AppStateContext = createContext<AppStateValue | null>(null);

const now = () => new Date().toISOString();
const id = (prefix: string) => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const isSessionType = (value: string): value is SessionType => value === 'cash' || value === 'tournament';

export const AppStateProvider = ({ children }: PropsWithChildren) => {
  const { user, isReady: isAuthReady } = useAuth();
  const [activeSession, setActiveSessionState] = useState<Session | null>(null);
  const [sessions, setSessionsState] = useState<Session[]>([]);
  const [deletedSessionIds, setDeletedSessionIdsState] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      if (!isAuthReady) {
        return;
      }
      if (!user) {
        setSessionsState([]);
        setActiveSessionState(null);
        setDeletedSessionIdsState([]);
        setIsReady(true);
        return;
      }

      setIsReady(false);
      const [storedSessions, storedActiveSession, storedDeletedSessionIds] = await Promise.all([
        loadSessions(user.id),
        loadActiveSession(user.id),
        loadDeletedSessionIds(user.id),
      ]);
      setSessionsState(storedSessions);
      setActiveSessionState(storedActiveSession);
      setDeletedSessionIdsState(storedDeletedSessionIds);
      setIsReady(true);
    };

    hydrate();
  }, [isAuthReady, user]);

  const setActiveSession = useCallback((session: Session | null) => {
    if (!user) {
      return;
    }
    setActiveSessionState(session);
    saveActiveSession(user.id, session);
  }, [user]);

  const setSessions = useCallback((nextSessions: Session[]) => {
    if (!user) {
      return;
    }
    const boundedSessions = nextSessions.slice(0, INPUT_LIMITS.maxSessions);
    setSessionsState(boundedSessions);
    saveSessions(user.id, boundedSessions);
  }, [user]);

  const setDeletedSessionIds = useCallback((nextDeletedSessionIds: string[]) => {
    if (!user) {
      return;
    }
    const deduped = [...new Set(nextDeletedSessionIds)];
    setDeletedSessionIdsState(deduped);
    saveDeletedSessionIds(user.id, deduped);
  }, [user]);

  const updateActiveSession = useCallback(
    (updater: (session: Session) => Session) => {
      setActiveSessionState((current) => {
        if (!current) {
          return current;
        }
        const next = updater(current);
        if (user) {
          saveActiveSession(user.id, next);
        }
        return next;
      });
    },
    [user],
  );

  const createSession = useCallback(
    (input: CreateSessionInput) => {
      const type = isSessionType(input.type) ? input.type : 'cash';
      const session: Session = {
        id: id('session'),
        userId: user?.id ?? 'anonymous',
        groupId: sanitizePlainText(input.groupId, 80),
        name: type === 'tournament' ? 'Sit & Go' : 'Cash Game',
        type,
        status: 'active',
        currency: sanitizeCurrency(input.currency),
        smallBlind: parseBoundedNumber(input.smallBlind, { min: 0, max: INPUT_LIMITS.maxMoneyAmount, fallback: 0 }),
        bigBlind: parseBoundedNumber(input.bigBlind, { min: 0.01, max: INPUT_LIMITS.maxMoneyAmount, fallback: 1 }),
        startingStack: parseBoundedNumber(input.startingStack, { min: 0, max: INPUT_LIMITS.maxStartingStack, fallback: 0 }),
        blindLevels: type === 'tournament' ? defaultBlindLevels : [],
        players: [],
        currentBlindLevelIndex: 0,
        createdAt: now(),
      };
      setActiveSession(session);
      return session;
    },
    [setActiveSession],
  );

  const addPlayer = useCallback(
    (name: string) => {
      const trimmed = sanitizePlainText(name, INPUT_LIMITS.playerName);
      if (!trimmed || (activeSession?.players.length ?? 0) >= INPUT_LIMITS.maxPlayersPerSession) {
        return;
      }

      updateActiveSession((session) => {
        if (session.players.length >= INPUT_LIMITS.maxPlayersPerSession) {
          return session;
        }

        const playerId = id('player');
        const player: SessionPlayer = {
          id: id('session-player'),
          userId: playerId,
          playerId,
          name: trimmed,
          buyIns: [],
          cashOuts: [],
          startingStack: session.startingStack,
        };

        return { ...session, players: [...session.players, player] };
      });
    },
    [activeSession?.players.length, updateActiveSession],
  );

  const addGroupMemberPlayer = useCallback(
    (member: AddGroupMemberPlayerInput) => {
      const playerId = sanitizePlainText(member.userId, 80);
      const name = sanitizePlainText(member.username, INPUT_LIMITS.playerName);
      if (!playerId || !name || (activeSession?.players.length ?? 0) >= INPUT_LIMITS.maxPlayersPerSession) {
        return;
      }

      updateActiveSession((session) => {
        if (session.players.length >= INPUT_LIMITS.maxPlayersPerSession || session.players.some((player) => player.playerId === playerId)) {
          return session;
        }

        const player: SessionPlayer = {
          id: id('session-player'),
          userId: playerId,
          playerId,
          name,
          buyIns: [],
          cashOuts: [],
          startingStack: session.startingStack,
        };

        return { ...session, players: [...session.players, player] };
      });
    },
    [activeSession?.players.length, updateActiveSession],
  );

  const removePlayer = useCallback(
    (playerId: string) => {
      updateActiveSession((session) => ({ ...session, players: session.players.filter((player) => player.playerId !== playerId) }));
    },
    [updateActiveSession],
  );

  const addBuyIn = useCallback(
    (playerId: string, amount: number) => {
      const safeAmount = parseBoundedNumber(amount, { min: 0.01, max: INPUT_LIMITS.maxMoneyAmount, fallback: 0 });
      if (safeAmount <= 0) {
        return;
      }
      updateActiveSession((session) => ({
        ...session,
        players: session.players.map((player) =>
          player.playerId === playerId && player.buyIns.length < INPUT_LIMITS.maxTransactionsPerPlayer
            ? {
                ...player,
                buyIns: [...player.buyIns, { id: id('buyin'), playerId, amount: safeAmount, createdAt: now() } satisfies BuyInTransaction],
              }
            : player,
        ),
      }));
    },
    [updateActiveSession],
  );

  const addCashOut = useCallback(
    (playerId: string, amount: number) => {
      const safeAmount = parseBoundedNumber(amount, { min: 0, max: INPUT_LIMITS.maxMoneyAmount, fallback: -1 });
      if (safeAmount < 0) {
        return;
      }
      updateActiveSession((session) => ({
        ...session,
        players: session.players.map((player) =>
          player.playerId === playerId
            ? {
                ...player,
                cashOuts: [{ id: id('cashout'), playerId, amount: safeAmount, createdAt: now() } satisfies CashOutTransaction],
              }
            : player,
        ),
      }));
    },
    [updateActiveSession],
  );

  const toggleEliminated = useCallback(
    (playerId: string) => {
      updateActiveSession((session) => ({
        ...session,
        players: session.players.map((player) =>
          player.playerId === playerId ? { ...player, isEliminated: !player.isEliminated } : player,
        ),
      }));
    },
    [updateActiveSession],
  );

  const setBlindLevelIndex = useCallback(
    (index: number) => {
      updateActiveSession((session) => ({
        ...session,
        currentBlindLevelIndex: Math.min(Math.max(index, 0), Math.max(session.blindLevels.length - 1, 0)),
      }));
    },
    [updateActiveSession],
  );

  const finalizeSession = useCallback((completedAt?: string) => {
    if (!activeSession) {
      return null;
    }

    const completed: Session = { ...activeSession, status: 'completed', completedAt: completedAt ?? now() };
    const nextSessions = [completed, ...sessions.filter((session) => session.id !== completed.id)];
    setSessions(nextSessions);
    setActiveSession(null);
    return completed;
  }, [activeSession, sessions, setActiveSession, setSessions]);

  const deleteCompletedSession = useCallback(
    (sessionId: string) => {
      setSessions(sessions.filter((session) => session.id !== sessionId));
      setDeletedSessionIds([...deletedSessionIds, sessionId]);
    },
    [deletedSessionIds, sessions, setDeletedSessionIds, setSessions],
  );

  const value = useMemo(
    () => ({
      activeSession,
      sessions,
      deletedSessionIds,
      isReady,
      createSession,
      addPlayer,
      addGroupMemberPlayer,
      removePlayer,
      addBuyIn,
      addCashOut,
      toggleEliminated,
      setBlindLevelIndex,
      finalizeSession,
      deleteCompletedSession,
      clearActiveSession: () => setActiveSession(null),
    }),
    [
      activeSession,
      sessions,
      deletedSessionIds,
      isReady,
      createSession,
      addPlayer,
      addGroupMemberPlayer,
      removePlayer,
      addBuyIn,
      addCashOut,
      toggleEliminated,
      setBlindLevelIndex,
      finalizeSession,
      deleteCompletedSession,
      setActiveSession,
    ],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
};

export const useAppState = () => {
  const context = useContext(AppStateContext);
  if (!context) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return context;
};
