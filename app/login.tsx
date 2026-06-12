import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { INPUT_LIMITS, sanitizeInlineInput } from '../src/security/inputSecurity';

export default function LoginScreen() {
  const { logIn } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const submit = async () => {
    setError(null);
    setIsSubmitting(true);
    const result = await logIn(username, password);
    setIsSubmitting(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    router.replace('/');
  };

  return (
    <Screen>
      <Text style={styles.title}>Log In</Text>
      <Text style={styles.subtitle}>Use your Home Game username and password.</Text>
      {error ? (
        <Card>
          <Text style={styles.error}>{error}</Text>
        </Card>
      ) : null}
      <TextInput
        autoCapitalize="none"
        autoCorrect={false}
        maxLength={INPUT_LIMITS.username}
        onChangeText={(next) => setUsername(sanitizeInlineInput(next, INPUT_LIMITS.username))}
        placeholder="Username"
        placeholderTextColor={colors.muted}
        style={styles.input}
        value={username}
      />
      <TextInput
        maxLength={INPUT_LIMITS.password}
        onChangeText={(next) => setPassword(sanitizeInlineInput(next, INPUT_LIMITS.password))}
        placeholder="Password"
        placeholderTextColor={colors.muted}
        secureTextEntry
        style={styles.input}
        value={password}
      />
      <Button title={isSubmitting ? 'Logging in...' : 'Log In'} onPress={submit} disabled={isSubmitting} style={styles.formButton} />
      {isSubmitting ? <ActivityIndicator color={colors.primary} /> : null}
      <Button title="Create New Account" onPress={() => router.replace('/signup')} variant="ghost" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  subtitle: {
    color: colors.textSecondary,
    lineHeight: 21,
  },
  input: {
    alignSelf: 'center',
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    color: colors.text,
    fontSize: 17,
    minHeight: 52,
    paddingHorizontal: 14,
    width: '78%',
  },
  formButton: {
    alignSelf: 'center',
    width: '78%',
  },
  error: {
    color: colors.danger,
  },
});
