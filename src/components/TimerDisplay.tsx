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
    color: colors.text,
    fontSize: 72,
    fontWeight: '900',
    textAlign: 'center',
  },
  warning: {
    color: colors.warning,
  },
});
