import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { ScreenHeader } from '../src/components/PremiumUI';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { getGroup, listMyGroups } from '../src/data/groupService';
import { deleteGroupSession, listGroupSessions } from '../src/data/groupSessionService';
import { Group, Session } from '../src/types/poker';
import { calculateSettlements } from '../src/utils/calculations';
import { formatBb, formatMoney } from '../src/utils/money';
import {
  buildSessionHistory,
  filterSessionsForUser,
  getPlayerResultDetail,
} from '../src/utils/sessionAnalytics';

export default function HistoryScreen() {
  const params = useLocalSearchParams<{ groupId?: string }>();
  const groupId = typeof params.groupId === 'string' ? params.groupId : undefined;
  const { user } = useAuth();
  const { activeSession, sessions, deletedSessionIds, isReady, deleteCompletedSession } = useAppState();
  const [sharedSessions, setSharedSessions] = useState<Session[]>([]);
  const [group, setGroup] = useState<Group | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isLoadingShared, setIsLoadingShared] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const localSessionIds = useMemo(() => new Set(sessions.map((session) => session.id)), [sessions]);
  const allSessions = useMemo(
    () => [...(activeSession ? [activeSession] : []), ...sessions, ...sharedSessions],
    [activeSession, sessions, sharedSessions],
  );
  const visibleSessions = user ? buildSessionHistory(groupId ? sharedSessions : allSessions, user.id, deletedSessionIds) : [];
  const canDeleteSharedSessions = Boolean(groupId && group?.ownerUserId === user?.id);
  const isLoading = !isReady || isLoadingShared;

  useEffect(() => {
    const load = async () => {
      if (!user) {
        setSharedSessions([]);
        setGroup(null);
        return;
      }

      setError(null);
      setIsLoadingShared(true);
      try {
        if (groupId) {
          const [loadedGroup, loadedSessions] = await Promise.all([getGroup(groupId), listGroupSessions(groupId)]);
          setGroup(loadedGroup);
          setSharedSessions(filterSessionsForUser(loadedSessions, user.id, deletedSessionIds));
          return;
        }

        setGroup(null);
        const groups = await listMyGroups(user.id);
        const groupedSessions = await Promise.all(groups.map((nextGroup) => listGroupSessions(nextGroup.id)));
        setSharedSessions(filterSessionsForUser(groupedSessions.flat(), user.id, deletedSessionIds));
      } catch (nextError) {
        setError(nextError instanceof Error ? nextError.message : 'Could not load session history.');
      } finally {
        setIsLoadingShared(false);
      }
    };

    load();
  }, [deletedSessionIds, groupId, user]);

  const removeSession = async (session: Session) => {
    setError(null);
    setDeletingId(session.id);
    try {
      if (groupId) {
        await deleteGroupSession(groupId, session.id);
        setSharedSessions((current) => current.filter((sharedSession) => sharedSession.id !== session.id));
      } else {
        deleteCompletedSession(session.id);
      }
      setConfirmingDeleteId(null);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not delete session.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Screen>
      <ScreenHeader eyebrow={groupId ? 'Group Vault' : 'Vault'} title={groupId ? 'Group History' : 'History'} />
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {isLoading ? <Text style={styles.empty}>Loading sessions...</Text> : null}
      {!isLoading && visibleSessions.length === 0 ? (
        <View style={styles.emptyBlock}>
          <Text style={styles.emptyTitle}>No poker sessions yet.</Text>
          <Text style={styles.empty}>Create your first session to see history and statistics here.</Text>
        </View>
      ) : null}
      {visibleSessions.map((entry) => {
        const { session } = entry;
        const canDelete = session.status === 'completed' && (groupId ? canDeleteSharedSessions : localSessionIds.has(session.id));
        const isConfirming = confirmingDeleteId === session.id;
        const isDeleting = deletingId === session.id;
        const isExpanded = expandedId === session.id;
        const settlements = session.status === 'completed' ? calculateSettlements(session.players) : [];

        return (
          <Card key={session.id} style={styles.session}>
            <Pressable onPress={() => setExpandedId(isExpanded ? null : session.id)} style={styles.sessionSummary}>
              <View style={styles.sessionHeader}>
                <View style={styles.sessionTitleWrap}>
                  <Text style={styles.sessionTitle}>{session.name}</Text>
                  <Text style={styles.meta}>
                    {new Date(session.completedAt ?? session.createdAt).toLocaleDateString()} · {session.type === 'cash' ? 'Cash Game' : 'Sit & Go / Tournament'} ·{' '}
                    {session.status === 'active' ? 'Active' : 'Completed'}
                  </Text>
                  <Text style={styles.meta}>
                    {formatMoney(session.smallBlind, session.currency)} / {formatMoney(session.bigBlind, session.currency)} · {session.players.length} players
                  </Text>
                </View>
                <View style={styles.resultBox}>
                  <Text style={[styles.result, entry.userProfitLoss >= 0 ? styles.win : styles.loss]}>
                    {formatMoney(entry.userProfitLoss, session.currency)}
                  </Text>
                  <Text style={[styles.bb, entry.userBigBlinds >= 0 ? styles.win : styles.loss]}>{formatBb(entry.userBigBlinds)}</Text>
                </View>
              </View>
              <View style={styles.totalsRow}>
                <Text style={styles.meta}>Buy-ins {formatMoney(entry.totalBuyIns, session.currency)}</Text>
                <Text style={styles.meta}>Cash-outs {formatMoney(entry.totalCashOuts, session.currency)}</Text>
              </View>
            </Pressable>

            {canDelete ? (
              <Button
                title={isConfirming ? 'Cancel Delete' : 'Delete'}
                onPress={() => setConfirmingDeleteId(isConfirming ? null : session.id)}
                variant="dangerOutline"
                style={styles.deleteButton}
              />
            ) : null}
            {groupId && !canDeleteSharedSessions ? <Text style={styles.meta}>Only the group owner can delete shared sessions.</Text> : null}
            {isConfirming ? (
              <View style={styles.confirmBox}>
                <Text style={styles.confirmText}>Delete this completed session from history?</Text>
                <View style={styles.confirmActions}>
                  <Button title="Keep" onPress={() => setConfirmingDeleteId(null)} variant="secondary" style={styles.confirmButton} />
                  <Button
                    title={isDeleting ? 'Deleting...' : 'Delete Session'}
                    onPress={() => removeSession(session)}
                    variant="dangerOutline"
                    disabled={isDeleting}
                    style={styles.confirmButton}
                  />
                </View>
              </View>
            ) : null}

            {isExpanded ? (
              <View style={styles.detail}>
                {session.type === 'tournament' ? (
                  <Text style={styles.meta}>
                    Starting stack {session.startingStack} · Blind levels {session.blindLevels.length}
                  </Text>
                ) : null}
                {session.players.map((player) => {
                  const result = getPlayerResultDetail(player, session.bigBlind);
                  return (
                    <View key={player.playerId} style={styles.playerRow}>
                      <Text style={styles.playerName}>{player.name}</Text>
                      <Text style={styles.meta}>Buy-ins {formatMoney(result.buyIns, session.currency)}</Text>
                      <Text style={styles.meta}>Cash-out {formatMoney(result.cashOut, session.currency)}</Text>
                      <Text style={[styles.metaStrong, result.net >= 0 ? styles.win : styles.loss]}>
                        Net {formatMoney(result.net, session.currency)} · {formatBb(result.bigBlinds)}
                      </Text>
                    </View>
                  );
                })}
                {session.status === 'completed' ? (
                  <View style={styles.settlementBlock}>
                    <Text style={styles.sectionTitle}>Settlement</Text>
                    {settlements.length === 0 ? <Text style={styles.meta}>No payments needed.</Text> : null}
                    {settlements.map((payment, index) => (
                      <Text key={`${payment.fromPlayerId}-${payment.toPlayerId}-${index}`} style={styles.meta}>
                        {payment.fromName} pays {payment.toName} {formatMoney(payment.amount, session.currency)}
                      </Text>
                    ))}
                  </View>
                ) : null}
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 32,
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
  session: {
    gap: 12,
    padding: 16,
  },
  sessionSummary: {
    gap: 10,
  },
  sessionHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'space-between',
  },
  sessionTitleWrap: {
    flex: 1,
    gap: 5,
  },
  sessionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 17,
  },
  metaStrong: {
    fontWeight: '900',
  },
  resultBox: {
    alignItems: 'flex-end',
    gap: 4,
  },
  result: {
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '900',
  },
  bb: {
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  totalsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  deleteButton: {
    alignSelf: 'flex-start',
    minHeight: 38,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  detail: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    gap: 10,
    paddingTop: 12,
  },
  playerRow: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
    padding: 12,
  },
  playerName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '900',
  },
  settlementBlock: {
    gap: 6,
  },
  confirmBox: {
    backgroundColor: colors.elevated,
    borderColor: 'rgba(239, 68, 68, 0.4)',
    borderRadius: 18,
    borderWidth: 1,
    gap: 12,
    padding: 12,
  },
  confirmText: {
    color: colors.text,
    fontWeight: '800',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmButton: {
    flex: 1,
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
  win: {
    color: colors.positive,
  },
  loss: {
    color: colors.loss,
  },
});
