import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { NumberInput } from '../src/components/NumberInput';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { INPUT_LIMITS, parseBoundedNumber, sanitizeCurrency, sanitizeInlineInput } from '../src/security/inputSecurity';
import { SessionType } from '../src/types/poker';

export default function NewSessionScreen() {
  const { createSession } = useAppState();
  const params = useLocalSearchParams<{ groupId?: string }>();
  const [type, setType] = useState<SessionType>('cash');
  const [currency, setCurrency] = useState('€');
  const [smallBlind, setSmallBlind] = useState('0.25');
  const [bigBlind, setBigBlind] = useState('0.50');
  const [startingStack, setStartingStack] = useState('10000');

  const start = () => {
    const groupId = typeof params.groupId === 'string' ? params.groupId : '';
    if (!groupId) {
      router.replace('/');
      return;
    }

    const session = createSession({
      groupId,
      type,
      currency: sanitizeCurrency(currency),
      smallBlind: parseBoundedNumber(smallBlind, { min: 0, max: INPUT_LIMITS.maxMoneyAmount, fallback: 0 }),
      bigBlind: parseBoundedNumber(bigBlind, { min: 0.01, max: INPUT_LIMITS.maxMoneyAmount, fallback: 1 }),
      startingStack: parseBoundedNumber(startingStack, { min: 0, max: INPUT_LIMITS.maxStartingStack, fallback: 0 }),
    });
    router.replace({ pathname: '/players', params: { next: session.type === 'tournament' ? '/tournament' : '/cash-ledger' } });
  };

  return (
    <Screen>
      <Text style={styles.title}>New Session</Text>
      {!params.groupId ? <Text style={styles.error}>Choose a group before starting a session.</Text> : null}
      <Card style={styles.segment}>
        <Button title="Cash Game" onPress={() => setType('cash')} variant={type === 'cash' ? 'primary' : 'secondary'} style={styles.segmentButton} />
        <Button
          title="Sit & Go"
          onPress={() => setType('tournament')}
          variant={type === 'tournament' ? 'primary' : 'secondary'}
          style={styles.segmentButton}
        />
      </Card>

      <View style={styles.field}>
        <Text style={styles.label}>Currency</Text>
        <TextInput
          value={currency}
          maxLength={INPUT_LIMITS.currency}
          onChangeText={(next) => setCurrency(sanitizeInlineInput(next, INPUT_LIMITS.currency))}
          style={styles.input}
          placeholderTextColor={colors.muted}
        />
      </View>

      {type === 'cash' ? (
        <>
          <NumberInput label="Small Blind" value={smallBlind} onChangeText={setSmallBlind} />
          <NumberInput label="Big Blind" value={bigBlind} onChangeText={setBigBlind} />
        </>
      ) : (
        <NumberInput label="Starting Stack" value={startingStack} onChangeText={setStartingStack} />
      )}

      <Button title="Add Players" onPress={start} disabled={!params.groupId} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  segment: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentButton: {
    flex: 1,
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
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
