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
    alignItems: 'center',
    flex: 1,
    minWidth: 96,
  },
  icon: {
    marginBottom: 8,
  },
  label: {
    color: colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  value: {
    color: colors.text,
    fontSize: 26,
    fontWeight: '900',
    marginTop: 6,
  },
  win: {
    color: colors.primary,
  },
  loss: {
    color: colors.loss,
  },
});
