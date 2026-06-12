import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { NumberInput } from '../src/components/NumberInput';
import { PlayerRow } from '../src/components/PlayerRow';
import { ScreenHeader } from '../src/components/PremiumUI';
import { Screen } from '../src/components/Screen';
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
  const moneyInPlay = Math.max(0, totals.totalBuyIns - totals.totalCashOuts);

  return (
    <Screen>
      <ScreenHeader eyebrow="Live Session" title={activeSession.name} />
      <Card style={styles.potCard}>
        <Text style={styles.metricLabel}>Money in play</Text>
        <Text style={styles.potValue}>{formatMoney(moneyInPlay, activeSession.currency)}</Text>
        <View style={styles.heroStats}>
          <MiniStat label="Players" value={`${activeSession.players.length}`} />
          <MiniStat label="Buy-ins" value={formatMoney(totals.totalBuyIns, activeSession.currency)} />
          <MiniStat label="Balance" value={formatMoney(totals.difference, activeSession.currency)} tone={totals.difference === 0 ? 'win' : 'loss'} />
        </View>
      </Card>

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

function MiniStat({ label, value, tone = 'neutral' }: { label: string; value: string; tone?: 'neutral' | 'win' | 'loss' }) {
  return (
    <View style={styles.miniStat}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={[styles.miniValue, tone === 'win' && styles.win, tone === 'loss' && styles.loss]}>{value}</Text>
    </View>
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
  potCard: {
    alignItems: 'center',
    gap: 14,
    padding: 24,
  },
  metricLabel: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    textTransform: 'uppercase',
  },
  potValue: {
    color: colors.gold,
    fontSize: 42,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: 0,
  },
  heroStats: {
    alignSelf: 'stretch',
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 12,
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
    letterSpacing: 1.2,
    textTransform: 'uppercase',
  },
  miniValue: {
    color: colors.text,
    fontSize: 13,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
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
  win: {
    color: colors.positive,
  },
  loss: {
    color: colors.loss,
  },
});
