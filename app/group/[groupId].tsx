import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../../src/auth/AuthContext';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import {
  AppIcon,
  Avatar,
  Badge,
  BottomTabBar,
  Chevron,
  EmptyState,
  IconBubble,
  ListRow,
  SectionHeader,
} from '../../src/components/PremiumUI';
import { Screen } from '../../src/components/Screen';
import { StatCard } from '../../src/components/StatCard';
import { colors } from '../../src/constants/theme';
import { useAppState } from '../../src/data/AppState';
import { deleteGroup, getGroup, listGroupMembers } from '../../src/data/groupService';
import { listGroupSessions } from '../../src/data/groupSessionService';
import { Group, GroupMember, Session } from '../../src/types/poker';

export default function GroupDetailScreen() {
  const params = useLocalSearchParams<{ groupId?: string }>();
  const groupId = typeof params.groupId === 'string' ? params.groupId : '';
  const { user } = useAuth();
  const { activeSession, clearActiveSession, sessions } = useAppState();
  const [group, setGroup] = useState<Group | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [completedSessions, setCompletedSessions] = useState<Session[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!groupId) {
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const [loadedGroup, loadedMembers, loadedSessions] = await Promise.all([getGroup(groupId), listGroupMembers(groupId), listGroupSessions(groupId)]);
      setGroup(loadedGroup);
      setMembers(loadedMembers);
      setCompletedSessions(loadedSessions);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not load group.');
    } finally {
      setIsLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    load();
  }, [load]);

  const activeSessions = useMemo(
    () =>
      [activeSession, ...sessions].filter((session): session is Session => {
        if (!session) {
          return false;
        }
        return session.groupId === groupId && session.status === 'active';
      }),
    [activeSession, groupId, sessions],
  );
  const isOwner = group?.ownerUserId === user?.id;

  const removeGroup = async () => {
    if (!groupId || !isOwner) {
      return;
    }

    setIsDeleting(true);
    setError(null);
    try {
      await deleteGroup(groupId);
      if (activeSession?.groupId === groupId) {
        clearActiveSession();
      }
      router.replace('/');
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not delete group.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (!group) {
    return (
      <Screen>
        <Text style={styles.title}>Group unavailable</Text>
        <Text style={styles.empty}>{error ?? 'Only group members can view group content.'}</Text>
      </Screen>
    );
  }

  return (
    <View style={styles.shell}>
      <Screen>
        <View style={styles.header}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>{'<'}</Text>
          </Pressable>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.title}>{group.name}</Text>
            {group.description ? <Text style={styles.subtitle}>{group.description}</Text> : null}
          </View>
          <Badge label={isOwner ? 'Owner' : 'Member'} tone={isOwner ? 'gold' : 'muted'} />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Button title="Start New Session" onPress={() => router.push({ pathname: '/new-session', params: { groupId } })} icon={<AppIcon name="play" color={colors.primaryForeground} size={18} />} />

        <View style={styles.statGrid}>
          <StatCard label="Members" value={`${members.length}`} icon={<IconBubble icon="members" />} />
          <StatCard label="Active" value={`${activeSessions.length}`} icon={<IconBubble icon="active" />} />
          <StatCard label="Completed" value={`${completedSessions.length}`} icon={<IconBubble icon="trophy" tone="gold" />} />
        </View>

        <Card style={styles.section}>
          <SectionHeader
            title="Members"
            action={isOwner ? <Button title="Invite" onPress={() => router.push(`/group/${groupId}/invite`)} variant="ghost" style={styles.smallButton} /> : null}
          />
          {members.map((member) => (
            <ListRow
              key={member.id}
              title={member.username}
              left={<Avatar label={member.username} size={38} />}
              right={<Badge label={member.role === 'owner' ? 'Owner' : member.role === 'admin' ? 'Admin' : 'Member'} tone={member.role === 'owner' ? 'gold' : 'muted'} />}
            />
          ))}
        </Card>

        <Card style={styles.section}>
          <SectionHeader title="Completed Sessions" />
          {completedSessions.length === 0 ? (
            <EmptyState title="No completed sessions" body="Finished cash games and tournaments will appear here." />
          ) : (
            completedSessions.slice(0, 3).map((session) => (
              <View key={session.id} style={styles.sessionRow}>
                <IconBubble icon="chip" tone="gold" />
                <View style={styles.sessionTextWrap}>
                  <Text style={styles.sessionTitle}>
                    {session.name} · {new Date(session.completedAt ?? session.createdAt).toLocaleDateString()}
                  </Text>
                  <Text style={styles.cardText}>{session.players.length} players</Text>
                </View>
              </View>
            ))
          )}
          <View style={styles.inlineActions}>
            <Button title="History" onPress={() => router.push({ pathname: '/history', params: { groupId } })} variant="secondary" style={styles.inlineButton} />
            <Button title="Stats" onPress={() => router.push({ pathname: '/stats', params: { groupId } })} variant="secondary" style={styles.inlineButton} />
          </View>
        </Card>

        {activeSessions.length > 0 ? (
          <Card style={styles.section}>
            <SectionHeader title="Active Sessions" />
            {activeSessions.map((session) => (
              <ListRow
                key={session.id}
                title={session.name}
                subtitle={`${session.players.length} players`}
                left={<IconBubble icon="play" />}
                right={<Chevron />}
                onPress={() => router.push(session.type === 'tournament' ? '/tournament' : '/cash-ledger')}
              />
            ))}
          </Card>
        ) : null}

        {isOwner ? (
          <Card style={styles.dangerSection}>
            <SectionHeader title="Danger Zone" />
            <Text style={styles.empty}>Deleting a group removes its members and pending invites. Local session records stay on this device.</Text>
            {isConfirmingDelete ? (
              <View style={styles.confirmActions}>
                <Button title="Cancel" onPress={() => setIsConfirmingDelete(false)} variant="secondary" style={styles.confirmButton} />
                <Button
                  title={isDeleting ? 'Deleting...' : 'Delete Permanently'}
                  onPress={removeGroup}
                  variant="dangerOutline"
                  disabled={isDeleting}
                  style={styles.confirmButton}
                />
              </View>
            ) : (
              <Button title="Delete Group" onPress={() => setIsConfirmingDelete(true)} variant="dangerOutline" />
            )}
          </Card>
        ) : null}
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
    gap: 12,
    paddingTop: 10,
  },
  backButton: {
    alignItems: 'center',
    backgroundColor: colors.glass,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  backText: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '700',
  },
  headerTitleWrap: {
    alignItems: 'center',
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: 0,
  },
  subtitle: {
    color: colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
    textAlign: 'center',
  },
  statGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  section: {
    gap: 12,
  },
  smallButton: {
    minHeight: 36,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  sessionRow: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 62,
    padding: 14,
  },
  sessionTextWrap: {
    flex: 1,
    gap: 3,
  },
  sessionTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  cardText: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  inlineActions: {
    flexDirection: 'row',
    gap: 10,
  },
  inlineButton: {
    flex: 1,
  },
  dangerSection: {
    borderColor: 'rgba(239, 68, 68, 0.45)',
    gap: 12,
  },
  empty: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
  confirmActions: {
    flexDirection: 'row',
    gap: 10,
  },
  confirmButton: {
    flex: 1,
  },
});
