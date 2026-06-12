import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { createGroup } from '../src/data/groupService';
import { GROUP_LIMITS, sanitizeGroupDescription, sanitizeGroupName, validateGroupName } from '../src/utils/groups';

export default function NewGroupScreen() {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const save = async () => {
    const nameError = validateGroupName(name);
    if (nameError) {
      setError(nameError);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      const group = await createGroup(name, description);
      router.replace(`/group/${group.id}`);
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not create group.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Screen>
      <Text style={styles.title}>Create New Group</Text>
      <View style={styles.field}>
        <Text style={styles.label}>Group name</Text>
        <TextInput
          autoCapitalize="words"
          maxLength={GROUP_LIMITS.name}
          onChangeText={(next) => setName(sanitizeGroupName(next))}
          placeholder="Friday Cash Crew"
          placeholderTextColor={colors.muted}
          style={styles.input}
          value={name}
        />
      </View>
      <View style={styles.field}>
        <Text style={styles.label}>Description</Text>
        <TextInput
          maxLength={GROUP_LIMITS.description}
          multiline
          onChangeText={(next) => setDescription(sanitizeGroupDescription(next))}
          placeholder="Optional notes for this crew"
          placeholderTextColor={colors.muted}
          style={[styles.input, styles.textArea]}
          value={description}
        />
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isSaving ? 'Creating...' : 'Create Group'} onPress={save} disabled={isSaving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    flexShrink: 1,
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
    paddingVertical: 10,
  },
  textArea: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
