import { ReactNode } from 'react';
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors } from '../constants/theme';

type Props = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'dangerOutline';
  disabled?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export const Button = ({ title, onPress, variant = 'primary', disabled, icon, style }: Props) => (
  <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [
      styles.button,
      styles[variant],
      disabled && styles.disabled,
      pressed && !disabled && styles.pressed,
      style,
    ]}
  >
    <View style={styles.content}>
      {icon}
      <Text
        style={[
          styles.label,
          (variant === 'secondary' || variant === 'danger') && styles.lightLabel,
          (variant === 'ghost' || variant === 'dangerOutline') && styles.ghostLabel,
          variant === 'dangerOutline' && styles.dangerOutlineLabel,
        ]}
      >
        {title}
      </Text>
    </View>
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    borderRadius: 18,
    minHeight: 52,
    justifyContent: 'center',
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 18 },
    shadowOpacity: 0.24,
    shadowRadius: 30,
  },
  secondary: {
    backgroundColor: colors.glass,
    borderColor: colors.border,
    borderWidth: 1,
  },
  danger: {
    backgroundColor: colors.danger,
  },
  ghost: {
    backgroundColor: 'transparent',
  },
  dangerOutline: {
    backgroundColor: 'transparent',
    borderColor: colors.danger,
    borderWidth: 1,
  },
  disabled: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.82,
  },
  label: {
    color: colors.primaryForeground,
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  lightLabel: {
    color: colors.text,
  },
  ghostLabel: {
    color: colors.primary,
  },
  dangerOutlineLabel: {
    color: colors.danger,
  },
});
