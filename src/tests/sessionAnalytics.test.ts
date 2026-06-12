import { describe, expect, it } from 'vitest';
import { Session, SessionPlayer } from '../types/poker';
import {
  buildSessionHistory,
  calculatePersonalSessionStats,
  calculatePlayerLeaderboardStats,
  filterSessionsForUser,
} from '../utils/sessionAnalytics';

const player = (userId: string, name: string, buyIn: number, cashOut: number): SessionPlayer => ({
  id: `session-player-${userId}`,
  userId,
  playerId: userId,
  name,
  buyIns: buyIn ? [{ id: `buy-${userId}`, playerId: userId, amount: buyIn, createdAt: '2026-01-01T00:00:00.000Z' }] : [],
  cashOuts: [{ id: `out-${userId}`, playerId: userId, amount: cashOut, createdAt: '2026-01-01T00:00:00.000Z' }],
});

const session = (
  id: string,
  overrides: Partial<Session> & { players: SessionPlayer[] },
): Session => ({
  id,
  userId: overrides.userId ?? 'host-user',
  groupId: overrides.groupId,
  name: overrides.name ?? 'Cash Game',
  type: overrides.type ?? 'cash',
  status: overrides.status ?? 'completed',
  currency: '€',
  smallBlind: overrides.smallBlind ?? 0.5,
  bigBlind: overrides.bigBlind ?? 1,
  startingStack: overrides.startingStack ?? 100,
  blindLevels: overrides.blindLevels ?? [],
  players: overrides.players,
  currentBlindLevelIndex: 0,
  createdAt: overrides.createdAt ?? '2026-01-01T00:00:00.000Z',
  completedAt: overrides.completedAt ?? '2026-01-01T02:00:00.000Z',
});

describe('session analytics', () => {
  it('filters history to sessions the user hosted or played in', () => {
    const hosted = session('hosted', {
      userId: 'user-a',
      players: [player('user-b', 'Ben', 100, 80)],
    });
    const played = session('played', {
      userId: 'user-b',
      completedAt: '2026-01-02T02:00:00.000Z',
      players: [player('user-a', 'Ada', 100, 150), player('user-c', 'Cam', 100, 50)],
    });
    const unrelated = session('unrelated', {
      userId: 'user-b',
      players: [player('user-c', 'Cam', 100, 130)],
    });

    expect(filterSessionsForUser([hosted, played, unrelated], 'user-a').map((nextSession) => nextSession.id)).toEqual(['played', 'hosted']);
  });

  it('includes active sessions in history summaries', () => {
    const active = session('active', {
      userId: 'user-a',
      status: 'active',
      completedAt: undefined,
      players: [player('user-a', 'Ada', 100, 125)],
    });

    const [entry] = buildSessionHistory([active], 'user-a');

    expect(entry.session.status).toBe('active');
    expect(entry.userProfitLoss).toBe(25);
    expect(entry.userBigBlinds).toBe(25);
  });

  it('excludes sessions the account deleted even if they are fetched again', () => {
    const kept = session('kept', {
      players: [player('user-a', 'Ada', 100, 130)],
    });
    const deleted = session('deleted', {
      players: [player('user-a', 'Ada', 100, 170)],
    });

    expect(filterSessionsForUser([kept, deleted], 'user-a', ['deleted']).map((nextSession) => nextSession.id)).toEqual(['kept']);
    expect(calculatePersonalSessionStats([kept, deleted], 'user-a', ['deleted']).totalProfitLoss).toBe(30);
  });

  it('does not treat legacy manual players stamped with the host id as the account player', () => {
    const contaminatedLegacy = session('legacy', {
      userId: 'user-a',
      players: [
        {
          ...player('user-a', 'Someone Else', 100, 200),
          playerId: 'player-legacy-guest',
        },
      ],
    });

    const [entry] = buildSessionHistory([contaminatedLegacy], 'user-a');
    const stats = calculatePersonalSessionStats([contaminatedLegacy], 'user-a');
    const leaderboard = calculatePlayerLeaderboardStats([contaminatedLegacy], 'user-a');

    expect(entry.userPlayer).toBeUndefined();
    expect(entry.userProfitLoss).toBe(0);
    expect(stats.sessionsPlayed).toBe(0);
    expect(stats.totalProfitLoss).toBe(0);
    expect(leaderboard).toEqual([]);
  });

  it('calculates personal profit, bb totals, averages, and best and worst sessions', () => {
    const cashWin = session('cash-win', {
      type: 'cash',
      bigBlind: 0.5,
      players: [player('user-a', 'Ada', 100, 150), player('user-b', 'Ben', 100, 50)],
    });
    const tournamentLoss = session('tournament-loss', {
      type: 'tournament',
      bigBlind: 2,
      players: [player('user-a', 'Ada', 100, 60), player('user-b', 'Ben', 100, 140)],
    });
    const activeIgnored = session('active', {
      status: 'active',
      players: [player('user-a', 'Ada', 100, 200)],
    });

    const stats = calculatePersonalSessionStats([cashWin, tournamentLoss, activeIgnored], 'user-a');

    expect(stats.sessionsPlayed).toBe(2);
    expect(stats.cashGameSessionsPlayed).toBe(1);
    expect(stats.tournamentSessionsPlayed).toBe(1);
    expect(stats.totalProfitLoss).toBe(10);
    expect(stats.totalBigBlinds).toBe(80);
    expect(stats.averageProfitLossPerSession).toBe(5);
    expect(stats.averageBigBlindsPerSession).toBe(40);
    expect(stats.biggestWin).toBe(50);
    expect(stats.biggestLoss).toBe(-40);
    expect(stats.bestSession?.sessionId).toBe('cash-win');
    expect(stats.worstSession?.sessionId).toBe('tournament-loss');
  });

  it('aggregates leaderboard stats across sessions involving the user', () => {
    const first = session('first', {
      bigBlind: 1,
      players: [player('user-a', 'Ada', 100, 130), player('user-b', 'Ben', 100, 70)],
    });
    const second = session('second', {
      bigBlind: 2,
      players: [player('user-a', 'Ada', 100, 50), player('user-b', 'Ben', 100, 150)],
    });
    const unrelated = session('unrelated', {
      players: [player('user-c', 'Cam', 100, 200)],
    });

    const leaderboard = calculatePlayerLeaderboardStats([first, second, unrelated], 'user-a');
    const ada = leaderboard.find((stat) => stat.playerId === 'user-a');
    const ben = leaderboard.find((stat) => stat.playerId === 'user-b');

    expect(ada).toMatchObject({
      sessionsPlayedTogether: 2,
      totalProfitLoss: -20,
      totalBigBlinds: 5,
      averageResultPerSession: -10,
      biggestWin: 30,
      biggestLoss: -50,
    });
    expect(ben).toMatchObject({
      sessionsPlayedTogether: 2,
      totalProfitLoss: 20,
      totalBigBlinds: -5,
      averageResultPerSession: 10,
      biggestWin: 50,
      biggestLoss: -30,
    });
  });
});
