import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { useAuth } from '../../../src/auth/AuthContext';
import { Button } from '../../../src/components/Button';
import { Screen } from '../../../src/components/Screen';
import { colors } from '../../../src/constants/theme';
import { inviteUserToGroup } from '../../../src/data/groupService';
import { INPUT_LIMITS, sanitizeInlineInput } from '../../../src/security/inputSecurity';
import { normalizeInviteUsername, validateInviteUsername } from '../../../src/utils/groups';

export default function InvitePlayerScreen() {
  const params = useLocalSearchParams<{ groupId?: string }>();
  const groupId = typeof params.groupId === 'string' ? params.groupId : '';
  const { user } = useAuth();
  const [username, setUsername] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const sendInvite = async () => {
    const usernameError = validateInviteUsername(username, user?.username);
    if (usernameError) {
      setError(usernameError);
      return;
    }

    setIsSending(true);
    setError(null);
    setMessage(null);
    try {
      await inviteUserToGroup(groupId, username);
      setMessage(`Invite sent to ${normalizeInviteUsername(username)}.`);
      setUsername('');
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not send invite.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Screen>
      <Text style={styles.title}>Invite Player</Text>
      <View style={styles.field}>
        <Text style={styles.label}>Username</Text>
        <TextInput
          autoCapitalize="none"
          autoCorrect={false}
          maxLength={INPUT_LIMITS.username}
          onChangeText={(next) => setUsername(sanitizeInlineInput(next, INPUT_LIMITS.username))}
          onSubmitEditing={sendInvite}
          placeholder="player_username"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={username}
        />
      </View>
      {message ? <Text style={styles.success}>{message}</Text> : null}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isSending ? 'Sending...' : 'Send Invite'} onPress={sendInvite} disabled={isSending || !groupId} />
      <Button title="Back to Group" onPress={() => router.back()} variant="secondary" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  field: {
    gap: 6,
  },
  label: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    color: colors.text,
    fontSize: 17,
    minHeight: 52,
    paddingHorizontal: 14,
  },
  success: {
    color: colors.positive,
    fontWeight: '800',
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
