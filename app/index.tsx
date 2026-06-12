import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import {
  AppIcon,
  Avatar,
  Badge,
  BottomTabBar,
  Chevron,
  EmptyState,
  IconBubble,
  ListRow,
  ScreenHeader,
  SectionHeader,
} from '../src/components/PremiumUI';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { acceptInvite, declineInvite, listGroupMembers, listMyGroups, listMyPendingInvites } from '../src/data/groupService';
import { Group, GroupInvite } from '../src/types/poker';
import { getActiveSessionsByGroup, getCompletedSessionsByGroup } from '../src/utils/groups';

type GroupSummary = Group & {
  memberCount: number;
};

export default function HomeScreen() {
  const { user, isReady: isAuthReady } = useAuth();
  const { activeSession, sessions, isReady } = useAppState();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [isLoadingGroups, setIsLoadingGroups] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isAuthReady && !user) {
      router.replace('/welcome');
    }
  }, [isAuthReady, user]);

  const refreshGroups = useCallback(async () => {
    if (!user) {
      return;
    }

    setIsLoadingGroups(true);
    setError(null);
    try {
      const [loadedGroups, pendingInvites] = await Promise.all([listMyGroups(user.id), listMyPendingInvites()]);
      const summaries = await Promise.all(
        loadedGroups.map(async (group) => ({
          ...group,
          memberCount: (await listGroupMembers(group.id)).length,
        })),
      );
      setGroups(summaries);
      setInvites(pendingInvites);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not load groups.');
    } finally {
      setIsLoadingGroups(false);
    }
  }, [user]);

  useEffect(() => {
    refreshGroups();
  }, [refreshGroups]);

  const activeGroupName = useMemo(
    () => groups.find((group) => group.id === activeSession?.groupId)?.name ?? (activeSession?.groupId ? 'Group session' : 'Legacy session'),
    [activeSession?.groupId, groups],
  );
  const completedCount = useMemo(() => sessions.filter((session) => session.status === 'completed').length, [sessions]);
  const localActiveCount = useMemo(() => sessions.filter((session) => session.status === 'active').length + (activeSession ? 1 : 0), [activeSession, sessions]);

  const respondToInvite = async (invite: GroupInvite, response: 'accepted' | 'declined') => {
    setError(null);
    try {
      if (response === 'accepted') {
        await acceptInvite(invite.id);
      } else {
        await declineInvite(invite.id);
      }
      await refreshGroups();
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not update invite.');
    }
  };

  if (!isAuthReady || !user || !isReady || isLoadingGroups) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <View style={styles.shell}>
      <Screen>
        <ScreenHeader
          eyebrow="Vault"
          title="Home Game"
          trailing={
            <Pressable accessibilityRole="button" onPress={() => router.push('/new-group')} style={styles.headerAction}>
              <AppIcon name="plus" color={colors.gold} size={19} />
            </Pressable>
          }
        />

        <Card style={styles.vaultCard}>
          <View style={styles.vaultTopline}>
            <Text style={styles.metricLabel}>Signed in as</Text>
            <Avatar label={user.username} size={40} />
          </View>
          <Text style={styles.heroTitle}>{user.username}</Text>
          <Text style={styles.heroSubtitle}>Crews, sessions, history, and stats in one private poker vault.</Text>
          <View style={styles.heroStats}>
            <MiniStat label="Crews" value={`${groups.length}`} />
            <MiniStat label="Active" value={`${localActiveCount}`} />
            <MiniStat label="Complete" value={`${completedCount}`} />
          </View>
        </Card>

        {activeSession ? (
          <Pressable onPress={() => router.push(activeSession.type === 'tournament' ? '/tournament' : '/cash-ledger')}>
            <Card style={styles.continueCard}>
              <IconBubble icon="chip" tone="gold" />
              <View style={styles.continueText}>
                <Text style={styles.continueTitle}>Continue Session</Text>
                <Text style={styles.cardText}>Home Game with {activeGroupName}</Text>
                <Text style={styles.mutedText}>Tap to resume your active session</Text>
              </View>
              <Chevron />
            </Card>
          </Pressable>
        ) : null}

        <View style={styles.quickGrid}>
          <QuickAction icon="plus" title="New Group" subtitle="Create a new poker crew" onPress={() => router.push('/new-group')} />
          <QuickAction icon="clock" title="Shot Clock" subtitle="Manage the shot clock" onPress={() => router.push('/shot-clock')} />
          <QuickAction icon="history" title="History" subtitle="View completed sessions" onPress={() => router.push('/history')} />
          <QuickAction icon="stats" title="Stats" subtitle="View group statistics" onPress={() => router.push('/stats')} />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        {invites.length > 0 ? (
          <View style={styles.section}>
            <SectionHeader title="Pending Invites" />
            {invites.map((invite) => (
              <Card key={invite.id} style={styles.invite}>
                <Text style={styles.cardTitle}>Group invite</Text>
                <Text style={styles.cardText}>You were invited as {invite.invitedUsername}.</Text>
                <View style={styles.inlineActions}>
                  <Button title="Accept" onPress={() => respondToInvite(invite, 'accepted')} style={styles.inlineButton} />
                  <Button title="Decline" onPress={() => respondToInvite(invite, 'declined')} variant="secondary" style={styles.inlineButton} />
                </View>
              </Card>
            ))}
          </View>
        ) : null}

        <View style={styles.section}>
          <SectionHeader title="Your Crews" />
          {groups.length === 0 ? (
            <EmptyState
              title="No crews yet"
              body="Create a poker crew to track sessions, players, results, and settlements together."
              action={<Button title="Create Crew" onPress={() => router.push('/new-group')} />}
            />
          ) : null}
          {groups.map((group) => {
            const groupSessions = sessions.filter((session) => session.groupId === group.id);
            const activeCount = getActiveSessionsByGroup(sessions, group.id).length + (activeSession?.groupId === group.id ? 1 : 0);
            const completed = getCompletedSessionsByGroup(sessions, group.id);
            const lastSession = completed[0] ?? groupSessions[0];
            const isOwner = group.ownerUserId === user.id;

            return (
              <Pressable key={group.id} onPress={() => router.push(`/group/${group.id}`)}>
                <Card style={styles.crewCard}>
                  <IconBubble icon="chip" tone="gold" />
                  <View style={styles.crewBody}>
                    <View style={styles.crewHeader}>
                      <Text style={styles.crewName}>{group.name}</Text>
                      <Badge label={isOwner ? 'Owner' : 'Member'} tone={isOwner ? 'gold' : 'muted'} />
                    </View>
                    <Text style={styles.metaText}>
                      {group.memberCount} members    {activeCount} active
                    </Text>
                    <Text style={styles.cardText}>
                      Last game {lastSession ? new Date(lastSession.completedAt ?? lastSession.createdAt).toLocaleDateString() : 'not played yet'}
                    </Text>
                  </View>
                  <Chevron />
                </Card>
              </Pressable>
            );
          })}
        </View>

        {sessions.some((session) => !session.groupId) ? (
          <Card style={styles.legacyCard} tone="elevated">
            <SectionHeader title="Personal Sessions" />
            <ListRow title="Legacy History" subtitle="Open device-only completed sessions" left={<IconBubble icon="history" />} onPress={() => router.push('/history')} />
            <ListRow title="Legacy Stats" subtitle="Review device-only player stats" left={<IconBubble icon="stats" />} onPress={() => router.push('/stats')} />
          </Card>
        ) : null}
      </Screen>

      <BottomTabBar
        items={[
          { label: 'Home', icon: 'home', route: '/', active: true },
          { label: 'Groups', icon: 'groups', route: '/groups' },
          { label: 'Clock', icon: 'clock', route: '/shot-clock' },
          { label: 'Account', icon: 'account', route: '/account' },
        ]}
      />
    </View>
  );
}

function QuickAction({ icon, title, subtitle, onPress }: { icon: 'plus' | 'clock' | 'history' | 'stats'; title: string; subtitle: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.quickAction, pressed && styles.pressed]}>
      <IconBubble icon={icon} />
      <Text style={styles.quickTitle}>{title}</Text>
      <Text style={styles.quickSubtitle}>{subtitle}</Text>
    </Pressable>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={styles.miniValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    backgroundColor: colors.background,
    flex: 1,
  },
  loading: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  headerAction: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  vaultCard: {
    gap: 10,
    overflow: 'hidden',
    padding: 22,
  },
  vaultTopline: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: colors.text,
    fontSize: 34,
    fontWeight: '800',
    letterSpacing: 0,
  },
  heroSubtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    maxWidth: 320,
  },
  heroStats: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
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
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  miniValue: {
    color: colors.text,
    fontSize: 17,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
  },
  continueCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    padding: 16,
  },
  continueText: {
    flex: 1,
    gap: 3,
  },
  continueTitle: {
    color: colors.gold,
    fontSize: 16,
    fontWeight: '800',
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  quickAction: {
    backgroundColor: colors.glass,
    borderColor: colors.border,
    borderRadius: 20,
    borderWidth: 1,
    flexBasis: '48%',
    flexGrow: 1,
    gap: 8,
    minHeight: 124,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
  },
  pressed: {
    opacity: 0.78,
  },
  quickTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  quickSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  section: {
    gap: 12,
  },
  invite: {
    gap: 12,
  },
  crewCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  crewBody: {
    flex: 1,
    gap: 8,
  },
  crewHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  crewName: {
    color: colors.text,
    flex: 1,
    fontSize: 17,
    fontWeight: '800',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  cardText: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  mutedText: {
    color: colors.muted,
    fontSize: 12,
  },
  metaText: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 10,
  },
  inlineButton: {
    flex: 1,
  },
  legacyCard: {
    gap: 10,
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
