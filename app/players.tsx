import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { listGroupMembers } from '../src/data/groupService';
import { INPUT_LIMITS, sanitizeInlineInput, sanitizeInternalRoute } from '../src/security/inputSecurity';
import { GroupMember } from '../src/types/poker';

export default function PlayersScreen() {
  const { activeSession, addGroupMemberPlayer, addPlayer, removePlayer } = useAppState();
  const params = useLocalSearchParams<{ next?: string }>();
  const [name, setName] = useState('');
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [isLoadingMembers, setIsLoadingMembers] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const nextRoute = sanitizeInternalRoute(params.next, '/cash-ledger');
  const groupId = activeSession?.groupId;

  const selectedPlayerIds = useMemo(() => new Set(activeSession?.players.map((player) => player.playerId) ?? []), [activeSession?.players]);

  const loadMembers = useCallback(async () => {
    if (!groupId) {
      setMembers([]);
      return;
    }

    setIsLoadingMembers(true);
    setError(null);
    try {
      setMembers(await listGroupMembers(groupId));
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not load group members.');
    } finally {
      setIsLoadingMembers(false);
    }
  }, [groupId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const add = () => {
    addPlayer(name);
    setName('');
  };

  return (
    <Screen>
      <Text style={styles.title}>Players</Text>

      {groupId ? (
        <Card style={styles.section}>
          <Text style={styles.sectionTitle}>Group Members</Text>
          <Text style={styles.hintText}>Select the group members who are playing this session.</Text>
          {isLoadingMembers ? <ActivityIndicator color={colors.primary} /> : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          {!isLoadingMembers && members.length === 0 ? <Text style={styles.hintText}>No group members available yet.</Text> : null}
          {members.map((member) => {
            const isSelected = selectedPlayerIds.has(member.userId);
            return (
              <View key={member.id} style={styles.memberRow}>
                <View style={styles.memberText}>
                  <Text style={styles.name}>{member.username}</Text>
                  <Text style={styles.role}>{member.role}</Text>
                </View>
                <Button
                  title={isSelected ? 'Added' : 'Add'}
                  onPress={() => addGroupMemberPlayer(member)}
                  variant={isSelected ? 'secondary' : 'primary'}
                  disabled={isSelected}
                  style={styles.memberButton}
                />
              </View>
            );
          })}
        </Card>
      ) : null}

      <Card style={styles.section}>
        <Text style={styles.sectionTitle}>Guest Player</Text>
        <View style={styles.addRow}>
          <TextInput
            autoCapitalize="words"
            maxLength={INPUT_LIMITS.playerName}
            onChangeText={(next) => setName(sanitizeInlineInput(next, INPUT_LIMITS.playerName))}
            onSubmitEditing={add}
            placeholder="Player name"
            placeholderTextColor={colors.muted}
            style={styles.input}
            value={name}
          />
          <Button title="Add" onPress={add} style={styles.addButton} />
        </View>
      </Card>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Session Players</Text>
        {activeSession?.players.length === 0 ? <Text style={styles.hintText}>No players selected yet.</Text> : null}
        {activeSession?.players.map((player) => (
          <Card key={player.playerId} style={styles.player}>
            <Text style={styles.name}>{player.name}</Text>
            <Pressable onPress={() => removePlayer(player.playerId)}>
              <Text style={styles.remove}>Remove</Text>
            </Pressable>
          </Card>
        ))}
      </View>

      <Button title="Continue" onPress={() => router.replace(nextRoute)} disabled={(activeSession?.players.length ?? 0) < 2} />
      <Text style={styles.hint}>Add at least two players to begin tracking the game. You can return here mid-session to add more players.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  section: {
    gap: 12,
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  hintText: {
    color: colors.muted,
    lineHeight: 20,
  },
  addRow: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    color: colors.text,
    flex: 1,
    fontSize: 17,
    paddingHorizontal: 14,
  },
  addButton: {
    width: 92,
  },
  memberRow: {
    alignItems: 'center',
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'space-between',
    padding: 12,
  },
  memberText: {
    flex: 1,
    gap: 4,
  },
  memberButton: {
    minWidth: 96,
  },
  player: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  role: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
  },
  remove: {
    color: colors.danger,
    fontWeight: '800',
  },
  hint: {
    color: colors.muted,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
