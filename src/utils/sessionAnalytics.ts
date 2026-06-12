import { Session, SessionPlayer } from '../types/poker';
import {
  calculateBigBlindResult,
  calculateNetResult,
  getPlayerBuyInTotal,
  getPlayerCashOutTotal,
  getSessionTotals,
} from './calculations';
import { roundCurrency } from './money';

export type SessionHistoryEntry = {
  session: Session;
  userPlayer?: SessionPlayer;
  userProfitLoss: number;
  userBigBlinds: number;
  totalBuyIns: number;
  totalCashOuts: number;
};

export type SessionResultSummary = {
  sessionId: string;
  sessionName: string;
  date: string;
  profitLoss: number;
  bigBlinds: number;
};

export type PersonalSessionStats = {
  totalProfitLoss: number;
  totalBigBlinds: number;
  sessionsPlayed: number;
  cashGameSessionsPlayed: number;
  tournamentSessionsPlayed: number;
  averageProfitLossPerSession: number;
  averageBigBlindsPerSession: number;
  biggestWin: number;
  biggestLoss: number;
  bestSession?: SessionResultSummary;
  worstSession?: SessionResultSummary;
  sessionResults: SessionResultSummary[];
};

export type PlayerLeaderboardStat = {
  playerId: string;
  userId: string;
  name: string;
  sessionsPlayedTogether: number;
  totalProfitLoss: number;
  totalBigBlinds: number;
  averageResultPerSession: number;
  biggestWin: number;
  biggestLoss: number;
};

const sessionTime = (session: Session) => new Date(session.completedAt ?? session.createdAt).getTime();

export const isAccountLinkedPlayer = (player: SessionPlayer, userId: string) =>
  player.userId === userId && player.playerId === userId;

export const isUserInvolvedInSession = (session: Session, userId: string) =>
  session.userId === userId || session.players.some((player) => isAccountLinkedPlayer(player, userId));

export const findUserSessionPlayer = (session: Session, userId: string) =>
  session.players.find((player) => isAccountLinkedPlayer(player, userId));

export const dedupeSessions = (sessions: Session[]) => {
  const byId = new Map<string, Session>();
  sessions.forEach((session) => {
    const existing = byId.get(session.id);
    if (!existing || sessionTime(session) >= sessionTime(existing)) {
      byId.set(session.id, session);
    }
  });

  return [...byId.values()].sort((a, b) => sessionTime(b) - sessionTime(a));
};

export const filterSessionsForUser = (sessions: Session[], userId?: string | null, deletedSessionIds: string[] = []) => {
  if (!userId) {
    return [];
  }

  const deleted = new Set(deletedSessionIds);
  return dedupeSessions(sessions).filter((session) => !deleted.has(session.id) && isUserInvolvedInSession(session, userId));
};

export const filterSessionsPlayedByAccount = (sessions: Session[], userId?: string | null, deletedSessionIds: string[] = []) => {
  if (!userId) {
    return [];
  }

  const deleted = new Set(deletedSessionIds);
  return dedupeSessions(sessions).filter((session) => !deleted.has(session.id) && Boolean(findUserSessionPlayer(session, userId)));
};

export const buildSessionHistory = (sessions: Session[], userId: string, deletedSessionIds: string[] = []): SessionHistoryEntry[] =>
  filterSessionsForUser(sessions, userId, deletedSessionIds).map((session) => {
    const userPlayer = findUserSessionPlayer(session, userId);
    const userProfitLoss = userPlayer ? calculateNetResult(userPlayer) : 0;
    const totals = getSessionTotals(session);

    return {
      session,
      userPlayer,
      userProfitLoss,
      userBigBlinds: calculateBigBlindResult(userProfitLoss, session.bigBlind),
      totalBuyIns: totals.totalBuyIns,
      totalCashOuts: totals.totalCashOuts,
    };
  });

export const calculatePersonalSessionStats = (sessions: Session[], userId: string, deletedSessionIds: string[] = []): PersonalSessionStats => {
  const completed = filterSessionsPlayedByAccount(sessions, userId, deletedSessionIds).filter((session) => session.status === 'completed');
  const sessionResults = completed.map((session) => {
    const userPlayer = findUserSessionPlayer(session, userId);
    const profitLoss = userPlayer ? calculateNetResult(userPlayer) : 0;

    return {
      sessionId: session.id,
      sessionName: session.name,
      date: session.completedAt ?? session.createdAt,
      profitLoss,
      bigBlinds: calculateBigBlindResult(profitLoss, session.bigBlind),
    };
  });

  const totalProfitLoss = roundCurrency(sessionResults.reduce((total, result) => total + result.profitLoss, 0));
  const totalBigBlinds = Math.round(sessionResults.reduce((total, result) => total + result.bigBlinds, 0) * 10) / 10;
  const sessionsPlayed = sessionResults.length;
  const bestSession = sessionResults.reduce<SessionResultSummary | undefined>(
    (best, result) => (!best || result.profitLoss > best.profitLoss ? result : best),
    undefined,
  );
  const worstSession = sessionResults.reduce<SessionResultSummary | undefined>(
    (worst, result) => (!worst || result.profitLoss < worst.profitLoss ? result : worst),
    undefined,
  );

  return {
    totalProfitLoss,
    totalBigBlinds,
    sessionsPlayed,
    cashGameSessionsPlayed: completed.filter((session) => session.type === 'cash').length,
    tournamentSessionsPlayed: completed.filter((session) => session.type === 'tournament').length,
    averageProfitLossPerSession: sessionsPlayed ? roundCurrency(totalProfitLoss / sessionsPlayed) : 0,
    averageBigBlindsPerSession: sessionsPlayed ? Math.round((totalBigBlinds / sessionsPlayed) * 10) / 10 : 0,
    biggestWin: bestSession?.profitLoss ?? 0,
    biggestLoss: worstSession?.profitLoss ?? 0,
    bestSession,
    worstSession,
    sessionResults,
  };
};

export const calculatePlayerLeaderboardStats = (sessions: Session[], userId: string, deletedSessionIds: string[] = []): PlayerLeaderboardStat[] => {
  const completed = filterSessionsPlayedByAccount(sessions, userId, deletedSessionIds).filter((session) => session.status === 'completed');
  const byPlayer = new Map<string, PlayerLeaderboardStat>();

  completed.forEach((session) => {
    session.players.forEach((player) => {
      const net = calculateNetResult(player);
      const bb = calculateBigBlindResult(net, session.bigBlind);
      const existing =
        byPlayer.get(player.playerId) ??
        ({
          playerId: player.playerId,
          userId: player.userId,
          name: player.name,
          sessionsPlayedTogether: 0,
          totalProfitLoss: 0,
          totalBigBlinds: 0,
          averageResultPerSession: 0,
          biggestWin: net,
          biggestLoss: net,
        } satisfies PlayerLeaderboardStat);

      existing.totalProfitLoss = roundCurrency(existing.totalProfitLoss + net);
      existing.totalBigBlinds = Math.round((existing.totalBigBlinds + bb) * 10) / 10;
      existing.sessionsPlayedTogether += 1;
      existing.averageResultPerSession = roundCurrency(existing.totalProfitLoss / existing.sessionsPlayedTogether);
      existing.biggestWin = Math.max(existing.biggestWin, net);
      existing.biggestLoss = Math.min(existing.biggestLoss, net);
      byPlayer.set(player.playerId, existing);
    });
  });

  return [...byPlayer.values()].sort((a, b) => b.totalProfitLoss - a.totalProfitLoss);
};

export const getPlayerResultDetail = (player: SessionPlayer, bigBlind: number) => {
  const buyIns = getPlayerBuyInTotal(player);
  const cashOut = getPlayerCashOutTotal(player);
  const net = calculateNetResult(player);

  return {
    buyIns,
    cashOut,
    net,
    bigBlinds: calculateBigBlindResult(net, bigBlind),
  };
};
