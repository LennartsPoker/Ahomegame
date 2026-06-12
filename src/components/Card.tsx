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
    backgroundColor: colors.glass,
    borderColor: colors.border,
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 20 },
    shadowOpacity: 0.28,
    shadowRadius: 36,
    padding: 18,
  },
  secondary: {
    backgroundColor: colors.surfaceSoft,
  },
  elevated: {
    backgroundColor: colors.glassStrong,
  },
});
