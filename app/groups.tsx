import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Avatar, Badge, BottomTabBar, Chevron, EmptyState, IconBubble, SectionHeader } from '../src/components/PremiumUI';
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
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title}>Groups</Text>
            <Text style={styles.subtitle}>Every poker crew linked to {user?.username ?? 'your account'}</Text>
          </View>
          {user ? <Avatar label={user.username} /> : null}
        </View>

        <Button title="New Group" onPress={() => router.push('/new-group')} icon={<IconBubble icon="plus" />} />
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
  header: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 14,
    justifyContent: 'space-between',
    paddingTop: 10,
  },
  headerText: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 38,
    fontWeight: '900',
    letterSpacing: 0,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 15,
    lineHeight: 22,
    marginTop: 4,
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
    fontSize: 20,
    fontWeight: '900',
  },
  cardTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '900',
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
