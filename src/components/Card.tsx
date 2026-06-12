import { PropsWithChildren } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors } from '../constants/theme';

type Props = PropsWithChildren<{
  style?: StyleProp<ViewStyle>;
  tone?: 'default' | 'secondary' | 'elevated';
}>;

export const Card = ({ children, style, tone = 'default' }: Props) => (
  <View style={[styles.card, tone === 'secondary' && styles.secondary, tone === 'elevated' && styles.elevated, style]}>{children}</View>
);

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 22,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.22,
    shadowRadius: 28,
    padding: 16,
  },
  secondary: {
    backgroundColor: colors.surfaceAlt,
  },
  elevated: {
    backgroundColor: colors.elevated,
  },
});
