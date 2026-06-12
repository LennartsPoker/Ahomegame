import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { SessionPlayer } from '../types/poker';
import { calculateBigBlindResult, calculateNetResult, getPlayerBuyInTotal, getPlayerCashOutTotal } from '../utils/calculations';
import { formatBb, formatMoney } from '../utils/money';
import { Card } from './Card';

type Props = {
  player: SessionPlayer;
  currency: string;
  bigBlind: number;
};

export const PlayerRow = ({ player, currency, bigBlind }: Props) => {
  const net = calculateNetResult(player);
  const bb = calculateBigBlindResult(net, bigBlind);

  return (
    <Card style={styles.card}>
      <View>
        <Text style={styles.name}>{player.name}</Text>
        <Text style={styles.meta}>
          In {formatMoney(getPlayerBuyInTotal(player), currency)} · Out {formatMoney(getPlayerCashOutTotal(player), currency)}
        </Text>
      </View>
      <View style={styles.result}>
        <Text style={[styles.net, net < 0 ? styles.loss : styles.win]}>{formatMoney(net, currency)}</Text>
        <Text style={styles.meta}>{formatBb(bb)}</Text>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  name: {
    color: colors.text,
    fontSize: 18,
    fontWeight: '800',
  },
  meta: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 3,
  },
  result: {
    alignItems: 'flex-end',
  },
  net: {
    fontSize: 18,
    fontWeight: '900',
  },
  win: {
    color: colors.primary,
  },
  loss: {
    color: colors.danger,
  },
});
