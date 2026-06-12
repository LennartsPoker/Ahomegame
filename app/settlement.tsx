import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { calculateSettlements } from '../src/utils/calculations';
import { formatMoney } from '../src/utils/money';

export default function SettlementScreen() {
  const { sessions } = useAppState();
  const latest = sessions[0];
  const payments = latest ? calculateSettlements(latest.players) : [];

  return (
    <Screen>
      <Text style={styles.title}>Settlement</Text>
      {!latest ? <Text style={styles.empty}>No completed sessions yet.</Text> : null}
      {payments.length === 0 && latest ? <Text style={styles.empty}>No payments needed.</Text> : null}
      {latest
        ? payments.map((payment, index) => (
            <Card key={`${payment.fromPlayerId}-${payment.toPlayerId}-${index}`}>
              <Text style={styles.payment}>
                {payment.fromName} pays {payment.toName}
              </Text>
              <Text style={styles.amount}>{formatMoney(payment.amount, latest.currency)}</Text>
            </Card>
          ))
        : null}
      <Button title="Home" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  empty: {
    color: colors.muted,
    fontSize: 16,
  },
  payment: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
  amount: {
    color: colors.gold,
    fontSize: 28,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    marginTop: 6,
  },
});
