import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { AppIcon, Badge, BottomTabBar, Chevron, EmptyState, IconBubble, ScreenHeader, SectionHeader } from '../src/components/PremiumUI';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { acceptInvite, declineInvite, listGroupMembers, listMyGroups, listMyPendingInvites } from '../src/data/groupService';
import { listGroupSessions } from '../src/data/groupSessionService';
import { Group, GroupInvite } from '../src/types/poker';
import { getActiveSessionsByGroup } from '../src/utils/groups';

type GroupSummary = Group & {
  completedCount: number;
  memberCount: number;
};

export default function GroupsScreen() {
  const { user, isReady: isAuthReady } = useAuth();
  const { activeSession, sessions, isReady } = useAppState();
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [invites, setInvites] = useState<GroupInvite[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshGroups = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [loadedGroups, pendingInvites] = await Promise.all([listMyGroups(user.id), listMyPendingInvites()]);
      const summaries = await Promise.all(
        loadedGroups.map(async (group) => {
          const [members, completedSessions] = await Promise.all([listGroupMembers(group.id), listGroupSessions(group.id)]);
          return {
            ...group,
            completedCount: completedSessions.length,
            memberCount: members.length,
          };
        }),
      );
      setGroups(summaries);
      setInvites(pendingInvites);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not load groups.');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refreshGroups();
  }, [refreshGroups]);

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
  const totalCompleted = groups.reduce((sum, group) => sum + group.completedCount, 0);
  const totalLocalActive = groups.reduce(
    (sum, group) => sum + getActiveSessionsByGroup(sessions, group.id).length + (activeSession?.groupId === group.id ? 1 : 0),
    0,
  );

  if (!isAuthReady || !isReady || isLoading) {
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
          title="Groups"
          trailing={
            <Pressable accessibilityRole="button" onPress={() => router.push('/new-group')} style={styles.headerAction}>
              <AppIcon name="plus" color={colors.gold} size={19} />
            </Pressable>
          }
        />

        <Card style={styles.summaryCard}>
          <Text style={styles.metricLabel}>Every poker crew linked to {user?.username ?? 'your account'}</Text>
          <View style={styles.summaryStats}>
            <MiniStat label="Groups" value={`${groups.length}`} />
            <MiniStat label="Active" value={`${totalLocalActive}`} />
            <MiniStat label="Complete" value={`${totalCompleted}`} />
          </View>
        </Card>

        <Button title="New Group" onPress={() => router.push('/new-group')} icon={<AppIcon name="plus" color={colors.primaryForeground} size={18} />} />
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
          <SectionHeader title="Your Groups" />
          {groups.length === 0 ? (
            <EmptyState
              title="No groups yet"
              body="Create or join a group to track shared sessions, players, results, and settlements."
              action={<Button title="Create Group" onPress={() => router.push('/new-group')} />}
            />
          ) : null}
          {groups.map((group) => {
            const localActiveCount = getActiveSessionsByGroup(sessions, group.id).length + (activeSession?.groupId === group.id ? 1 : 0);
            const isOwner = group.ownerUserId === user?.id;

            return (
              <Pressable key={group.id} accessibilityRole="button" onPress={() => router.push(`/group/${group.id}`)}>
                <Card style={styles.groupCard}>
                  <IconBubble icon="groups" tone={isOwner ? 'gold' : 'green'} />
                  <View style={styles.groupBody}>
                    <View style={styles.groupHeader}>
                      <Text style={styles.groupName}>{group.name}</Text>
                      <Badge label={isOwner ? 'Owner' : 'Member'} tone={isOwner ? 'gold' : 'muted'} />
                    </View>
                    {group.description ? <Text style={styles.cardText}>{group.description}</Text> : null}
                    <Text style={styles.metaText}>
                      {group.memberCount} members · {localActiveCount} active · {group.completedCount} completed
                    </Text>
                  </View>
                  <Chevron />
                </Card>
              </Pressable>
            );
          })}
        </View>
      </Screen>

      <BottomTabBar
        items={[
          { label: 'Home', icon: 'home', route: '/' },
          { label: 'Groups', icon: 'groups', route: '/groups', active: true },
          { label: 'Clock', icon: 'clock', route: '/shot-clock' },
          { label: 'Account', icon: 'account', route: '/account' },
        ]}
      />
    </View>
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
  summaryCard: {
    gap: 16,
  },
  metricLabel: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
  },
  summaryStats: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 16,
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
  section: {
    gap: 12,
  },
  invite: {
    gap: 12,
  },
  groupCard: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
  },
  groupBody: {
    flex: 1,
    gap: 8,
  },
  groupHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
  },
  groupName: {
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
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
