import { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors } from '../constants/theme';
import { Card } from './Card';

type Props = {
  label: string;
  value: string;
  tone?: 'neutral' | 'win' | 'loss';
  icon?: ReactNode;
};

export const StatCard = ({ label, value, tone = 'neutral', icon }: Props) => (
  <Card style={styles.card}>
    {icon ? <View style={styles.icon}>{icon}</View> : null}
    <Text style={styles.label}>{label}</Text>
    <Text style={[styles.value, tone === 'win' && styles.win, tone === 'loss' && styles.loss]}>{value}</Text>
  </Card>
);

const styles = StyleSheet.create({
  card: {
    alignItems: 'flex-start',
    flex: 1,
    minWidth: 96,
    padding: 16,
  },
  icon: {
    marginBottom: 8,
  },
  label: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  value: {
    color: colors.text,
    fontSize: 22,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    letterSpacing: 0,
    marginTop: 8,
  },
  win: {
    color: colors.positive,
  },
  loss: {
    color: colors.loss,
  },
});
