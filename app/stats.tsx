import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { DimensionValue, StyleSheet, Text, View } from 'react-native';
import { Card } from '../src/components/Card';
import { ScreenHeader } from '../src/components/PremiumUI';
import { Screen } from '../src/components/Screen';
import { StatCard } from '../src/components/StatCard';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { listMyGroups } from '../src/data/groupService';
import { listGroupSessions } from '../src/data/groupSessionService';
import { useAuth } from '../src/auth/AuthContext';
import { Session } from '../src/types/poker';
import { formatBb, formatMoney } from '../src/utils/money';
import {
  calculatePersonalSessionStats,
  calculatePlayerLeaderboardStats,
  filterSessionsPlayedByAccount,
  filterSessionsForUser,
} from '../src/utils/sessionAnalytics';

export default function StatsScreen() {
  const params = useLocalSearchParams<{ groupId?: string }>();
  const groupId = typeof params.groupId === 'string' ? params.groupId : undefined;
  const { user } = useAuth();
  const { sessions, deletedSessionIds, isReady } = useAppState();
  const [sharedSessions, setSharedSessions] = useState<Session[]>([]);
  const [isLoadingShared, setIsLoadingShared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const allSessions = useMemo(() => [...sessions, ...sharedSessions], [sessions, sharedSessions]);
  const visibleSessions = user ? filterSessionsPlayedByAccount(groupId ? sharedSessions : allSessions, user.id, deletedSessionIds) : [];
  const personalStats = user ? calculatePersonalSessionStats(visibleSessions, user.id, deletedSessionIds) : calculatePersonalSessionStats([], '');
  const leaderboard = user ? calculatePlayerLeaderboardStats(visibleSessions, user.id, deletedSessionIds) : [];
  const displayCurrency = visibleSessions[0]?.currency ?? '€';
  const maxAbsBb = Math.max(1, ...leaderboard.map((stat) => Math.abs(stat.totalBigBlinds)));
  const maxAbsSessionProfit = Math.max(1, ...personalStats.sessionResults.map((result) => Math.abs(result.profitLoss)));
  const isLoading = !isReady || isLoadingShared;

  useEffect(() => {
    const load = async () => {
      if (!user) {
        setSharedSessions([]);
        return;
      }

      setError(null);
      setIsLoadingShared(true);
      try {
        if (groupId) {
          setSharedSessions(filterSessionsForUser(await listGroupSessions(groupId), user.id, deletedSessionIds));
          return;
        }

        const groups = await listMyGroups(user.id);
        const groupedSessions = await Promise.all(groups.map((group) => listGroupSessions(group.id)));
        setSharedSessions(filterSessionsForUser(groupedSessions.flat(), user.id, deletedSessionIds));
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : 'Could not load statistics.');
      } finally {
        setIsLoadingShared(false);
      }
    };

    load();
  }, [deletedSessionIds, groupId, user]);

  return (
    <Screen>
      <ScreenHeader eyebrow={groupId ? 'Group Vault' : 'Player Profile'} title={groupId ? 'Group Stats' : 'Statistics'} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {isLoading ? <Text style={styles.empty}>Loading statistics...</Text> : null}
      {!isLoading && personalStats.sessionsPlayed === 0 ? (
        <View style={styles.emptyBlock}>
          <Text style={styles.emptyTitle}>No poker sessions yet.</Text>
          <Text style={styles.empty}>Create your first session to see history and statistics here.</Text>
        </View>
      ) : null}

      {personalStats.sessionsPlayed > 0 ? (
        <>
          <Card style={styles.lifetimeCard}>
            <Text style={styles.metricLabel}>Lifetime Profit</Text>
            <Text style={[styles.heroProfit, personalStats.totalProfitLoss >= 0 ? styles.win : styles.loss]}>
              {formatMoney(personalStats.totalProfitLoss, displayCurrency)}
            </Text>
            <View style={styles.heroStats}>
              <MiniStat label="BB Result" value={formatBb(personalStats.totalBigBlinds)} tone={personalStats.totalBigBlinds >= 0 ? 'win' : 'loss'} />
              <MiniStat label="Sessions" value={`${personalStats.sessionsPlayed}`} />
              <MiniStat label="Average" value={formatMoney(personalStats.averageProfitLossPerSession, displayCurrency)} />
            </View>
          </Card>
          <View style={styles.grid}>
            <StatCard label="Sessions" value={`${personalStats.sessionsPlayed}`} />
            <StatCard label="Cash Games" value={`${personalStats.cashGameSessionsPlayed}`} />
          </View>
          <View style={styles.grid}>
            <StatCard label="Tournaments" value={`${personalStats.tournamentSessionsPlayed}`} />
            <StatCard label="Avg / Session" value={formatMoney(personalStats.averageProfitLossPerSession, displayCurrency)} />
          </View>
          <View style={styles.grid}>
            <StatCard label="Avg BB" value={formatBb(personalStats.averageBigBlindsPerSession)} />
            <StatCard label="Biggest Win" value={formatMoney(personalStats.biggestWin, displayCurrency)} tone="win" />
          </View>
          <View style={styles.grid}>
            <StatCard label="Biggest Loss" value={formatMoney(personalStats.biggestLoss, displayCurrency)} tone="loss" />
            <StatCard label="Best Session" value={personalStats.bestSession ? formatMoney(personalStats.bestSession.profitLoss, displayCurrency) : '-'} />
          </View>
          <Text style={styles.meta}>
            Worst session {personalStats.worstSession ? formatMoney(personalStats.worstSession.profitLoss, displayCurrency) : '-'}
          </Text>

          <Card style={styles.chartCard}>
            <Text style={styles.chartTitle}>Profit/Loss by Session</Text>
            {personalStats.sessionResults.map((result) => {
              const width = `${Math.max(8, (Math.abs(result.profitLoss) / maxAbsSessionProfit) * 100)}%` as DimensionValue;
              return (
                <View key={result.sessionId} style={styles.chartRow}>
                  <View style={styles.chartLabelWrap}>
                    <Text style={styles.chartLabel}>{new Date(result.date).toLocaleDateString()}</Text>
                    <Text style={styles.meta}>{result.sessionName}</Text>
                  </View>
                  <View style={styles.chartTrack}>
                    <View style={[styles.chartBar, { width }, result.profitLoss >= 0 ? styles.chartWin : styles.chartLoss]} />
                  </View>
                  <Text style={[styles.chartValue, result.profitLoss >= 0 ? styles.win : styles.loss]}>
                    {formatMoney(result.profitLoss, displayCurrency)}
                  </Text>
                </View>
              );
            })}
          </Card>

          <Text style={styles.sectionTitle}>Player Leaderboard</Text>
          <Card style={styles.chartCard}>
            <Text style={styles.chartTitle}>BB Won/Lost by Player</Text>
            {leaderboard.map((stat) => {
              const width = `${Math.max(8, (Math.abs(stat.totalBigBlinds) / maxAbsBb) * 100)}%` as DimensionValue;
              return (
                <View key={stat.playerId} style={styles.chartRow}>
                  <View style={styles.chartLabelWrap}>
                    <Text style={styles.chartLabel}>{stat.name}</Text>
                    <Text style={styles.meta}>{stat.sessionsPlayedTogether} together</Text>
                  </View>
                  <View style={styles.chartTrack}>
                    <View style={[styles.chartBar, { width }, stat.totalBigBlinds >= 0 ? styles.chartWin : styles.chartLoss]} />
                  </View>
                  <Text style={[styles.chartValue, stat.totalBigBlinds >= 0 ? styles.win : styles.loss]}>{formatBb(stat.totalBigBlinds)}</Text>
                </View>
              );
            })}
          </Card>

          {leaderboard.map((stat) => (
            <Card key={stat.playerId} style={styles.player}>
              <Text style={styles.name}>{stat.name}</Text>
              <View style={styles.grid}>
                <StatCard
                  label="Profit/Loss"
                  value={formatMoney(stat.totalProfitLoss, displayCurrency)}
                  tone={stat.totalProfitLoss >= 0 ? 'win' : 'loss'}
                />
                <StatCard label="BB Result" value={formatBb(stat.totalBigBlinds)} tone={stat.totalBigBlinds >= 0 ? 'win' : 'loss'} />
              </View>
              <View style={styles.grid}>
                <StatCard label="Together" value={`${stat.sessionsPlayedTogether}`} />
                <StatCard label="Average" value={formatMoney(stat.averageResultPerSession, displayCurrency)} />
              </View>
              <Text style={styles.meta}>
                Biggest win {formatMoney(stat.biggestWin, displayCurrency)} · Biggest loss {formatMoney(stat.biggestLoss, displayCurrency)}
              </Text>
            </Card>
          ))}
        </>
      ) : null}
    </Screen>
  );
}

function MiniStat({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'neutral' | 'win' | 'loss' }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={[styles.miniValue, tone === 'win' && styles.win, tone === 'loss' && styles.loss]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  emptyBlock: {
    gap: 6,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
  },
  empty: {
    color: colors.muted,
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  lifetimeCard: {
    gap: 14,
    padding: 24,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  heroProfit: {
    color: colors.text,
    fontSize: 42,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: 0,
  },
  heroStats: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 12,
    paddingTop: 16,
  },
  miniStat: {
    flex: 1,
    gap: 4,
  },
  miniLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  miniValue: {
    color: colors.text,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  player: {
    gap: 12,
  },
  name: {
    color: colors.text,
    fontSize: 22,
    fontWeight: '900',
  },
  meta: {
    color: colors.muted,
  },
  chartCard: {
    gap: 12,
  },
  chartTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  chartRow: {
    gap: 8,
  },
  chartLabelWrap: {
    gap: 2,
  },
  chartLabel: {
    color: colors.text,
    fontWeight: '900',
  },
  chartTrack: {
    backgroundColor: colors.surfaceSoft,
    borderRadius: 8,
    height: 14,
    overflow: 'hidden',
  },
  chartBar: {
    borderRadius: 8,
    height: 14,
  },
  chartValue: {
    fontVariant: ['tabular-nums'],
    fontWeight: '900',
  },
  chartWin: {
    backgroundColor: colors.positive,
  },
  chartLoss: {
    backgroundColor: colors.danger,
  },
  win: {
    color: colors.positive,
  },
  loss: {
    color: colors.loss,
  },
});
