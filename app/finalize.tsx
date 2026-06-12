import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../src/components/Button';
import { PlayerRow } from '../src/components/PlayerRow';
import { Screen } from '../src/components/Screen';
import { StatCard } from '../src/components/StatCard';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { publishCompletedGroupSession } from '../src/data/groupSessionService';
import { Session } from '../src/types/poker';
import { getSessionTotals } from '../src/utils/calculations';
import { formatMoney } from '../src/utils/money';
import { useState } from 'react';

export default function FinalizeSessionScreen() {
  const { activeSession, finalizeSession } = useAppState();
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (!activeSession) {
    return (
      <Screen>
        <Text style={styles.title}>No active session</Text>
        <Button title="Home" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const totals = getSessionTotals(activeSession);
  const complete = async () => {
    setIsSaving(true);
    setError(null);
    const completedAt = new Date().toISOString();
    const completed: Session = { ...activeSession, status: 'completed', completedAt };

    try {
      await publishCompletedGroupSession(completed);
      finalizeSession(completedAt);
      router.replace('/settlement');
    } catch (nextError) {
      setError(nextError instanceof Error ? nextError.message : 'Could not share completed session.');
      setIsSaving(false);
    }
  };

  return (
    <Screen>
      <Text style={styles.title}>Finalize</Text>
      <View style={styles.grid}>
        <StatCard label="Buy-ins" value={formatMoney(totals.totalBuyIns, activeSession.currency)} />
        <StatCard label="Cash-outs" value={formatMoney(totals.totalCashOuts, activeSession.currency)} />
      </View>
      <StatCard label="Difference" value={formatMoney(totals.difference, activeSession.currency)} tone={totals.difference === 0 ? 'win' : 'loss'} />
      <Text style={styles.note}>
        Cash-outs should match buy-ins before closing the ledger. You can still finalize when there is a difference, but the settlement will reflect
        entered cash-outs exactly.
      </Text>
      {activeSession.players.map((player) => (
        <PlayerRow key={player.playerId} player={player} currency={activeSession.currency} bigBlind={activeSession.bigBlind} />
      ))}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      <Button title={isSaving ? 'Saving...' : 'Finalize and Save'} onPress={complete} disabled={isSaving} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  note: {
    color: colors.textSecondary,
    lineHeight: 21,
  },
  error: {
    color: colors.danger,
    fontWeight: '700',
  },
});
