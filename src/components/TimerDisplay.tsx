import { StyleSheet, Text } from 'react-native';
import { colors } from '../constants/theme';

type Props = {
  seconds: number;
  warning?: boolean;
};

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${remainder.toString().padStart(2, '0')}`;
};

export const TimerDisplay = ({ seconds, warning }: Props) => (
  <Text style={[styles.timer, warning && styles.warning]}>{formatTime(seconds)}</Text>
);

const styles = StyleSheet.create({
  timer: {
    color: colors.gold,
    fontSize: 72,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: 0,
    textAlign: 'center',
  },
  warning: {
    color: colors.warning,
  },
});
