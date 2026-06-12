import { StyleSheet, Text, TextInput, View } from 'react-native';
import { colors } from '../constants/theme';
import { INPUT_LIMITS, sanitizeNumberText } from '../security/inputSecurity';

type Props = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
};

export const NumberInput = ({ label, value, onChangeText, placeholder }: Props) => (
  <View style={styles.wrapper}>
    <Text style={styles.label}>{label}</Text>
    <TextInput
      keyboardType="decimal-pad"
      maxLength={INPUT_LIMITS.numberText}
      onChangeText={(next) => onChangeText(sanitizeNumberText(next))}
      placeholder={placeholder}
      placeholderTextColor={colors.muted}
      style={styles.input}
      value={value}
    />
  </View>
);

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 18,
    minHeight: 48,
    paddingHorizontal: 12,
  },
});
