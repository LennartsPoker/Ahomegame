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
      <Button title={isSubmitting ? 'Logging in...' : 'Log In'} onPress={submit} disabled={isSubmitting} />
      {isSubmitting ? <ActivityIndicator color={colors.primary} /> : null}
      <Button title="Create New Account" onPress={() => router.replace('/signup')} variant="ghost" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
  },
  subtitle: {
    color: colors.muted,
    lineHeight: 21,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderColor: colors.border,
    borderRadius: 8,
    borderWidth: 1,
    color: colors.text,
    fontSize: 18,
    minHeight: 52,
    paddingHorizontal: 12,
  },
  error: {
    color: colors.danger,
  },
});
