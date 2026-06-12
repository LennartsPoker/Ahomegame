import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { SessionPlayer } from '../types/poker';
import { calculateBigBlindResult, calculateNetResult, getPlayerBuyInTotal, getPlayerCashOutTotal } from '../utils/calculations';
import { formatBb, formatMoney } from '../utils/money';

type Props = {
  player: SessionPlayer;
  currency: string;
  bigBlind: number;
};

export const PlayerRow = ({ player, currency, bigBlind }: Props) => {
  const net = calculateNetResult(player);
  const bb = calculateBigBlindResult(net, bigBlind);

  return (
    <View style={styles.card}>
      <View style={styles.identity}>
        <View style={styles.avatar}>
          <Text style={styles.initial}>{player.name.slice(0, 1).toUpperCase()}</Text>
        </View>
        <View style={styles.textWrap}>
        <Text style={styles.name}>{player.name}</Text>
        <Text style={styles.meta}>
          In {formatMoney(getPlayerBuyInTotal(player), currency)} · Out {formatMoney(getPlayerCashOutTotal(player), currency)}
        </Text>
        </View>
      </View>
      <View style={styles.result}>
        <Text style={[styles.net, net < 0 ? styles.loss : styles.win]}>{formatMoney(net, currency)}</Text>
        <Text style={styles.meta}>{formatBb(bb)}</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 14,
  },
  identity: {
    alignItems: 'center',
    flex: 1,
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  initial: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '900',
  },
  textWrap: {
    flex: 1,
  },
  name: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  meta: {
    color: colors.muted,
    fontSize: 11,
    fontVariant: ['tabular-nums'],
    marginTop: 3,
  },
  result: {
    alignItems: 'flex-end',
  },
  net: {
    fontSize: 16,
    fontVariant: ['tabular-nums'],
    fontWeight: '900',
  },
  win: {
    color: colors.positive,
  },
  loss: {
    color: colors.danger,
  },
});
