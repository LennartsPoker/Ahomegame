import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { NumberInput } from '../src/components/NumberInput';
import { PlayerRow } from '../src/components/PlayerRow';
import { Screen } from '../src/components/Screen';
import { StatCard } from '../src/components/StatCard';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { INPUT_LIMITS, parseBoundedNumber } from '../src/security/inputSecurity';
import { getSessionTotals } from '../src/utils/calculations';
import { formatMoney } from '../src/utils/money';

export default function CashLedgerScreen() {
  const { activeSession, addBuyIn, addCashOut } = useAppState();
  const [amounts, setAmounts] = useState<Record<string, string>>({});

  if (!activeSession) {
    return (
      <Screen>
        <Text style={styles.title}>No active session</Text>
        <Button title="Choose Group" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const totals = getSessionTotals(activeSession);

  return (
    <Screen>
      <Text style={styles.title}>Cash Ledger</Text>
      <View style={styles.grid}>
        <StatCard label="Buy-ins" value={formatMoney(totals.totalBuyIns, activeSession.currency)} />
        <StatCard label="Cash-outs" value={formatMoney(totals.totalCashOuts, activeSession.currency)} />
      </View>
      <StatCard
        label="Balance Check"
        value={formatMoney(totals.difference, activeSession.currency)}
        tone={totals.difference === 0 ? 'win' : 'loss'}
      />

      {activeSession.players.map((player) => {
        const value = amounts[player.playerId] ?? '';
        const numeric = parseBoundedNumber(value, { min: 0, max: INPUT_LIMITS.maxMoneyAmount, fallback: 0 });
        return (
          <Card key={player.playerId} style={styles.playerCard}>
            <PlayerRow player={player} currency={activeSession.currency} bigBlind={activeSession.bigBlind} />
            <NumberInput label="Amount" value={value} onChangeText={(next) => setAmounts((current) => ({ ...current, [player.playerId]: next }))} />
            <View style={styles.row}>
              <Button title="Buy-in" onPress={() => addBuyIn(player.playerId, numeric)} variant="secondary" style={styles.flex} />
              <Button title="Cash-out" onPress={() => addCashOut(player.playerId, numeric)} variant="secondary" style={styles.flex} />
            </View>
          </Card>
        );
      })}

      <Button title="Add / Edit Players" onPress={() => router.push({ pathname: '/players', params: { next: '/cash-ledger' } })} variant="secondary" />
      <Button title="Finalize Session" onPress={() => router.push('/finalize')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
  },
  grid: {
    flexDirection: 'row',
    gap: 10,
  },
  playerCard: {
    gap: 12,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
