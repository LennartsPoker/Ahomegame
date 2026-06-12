import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';

export default function WelcomeScreen() {
  const { user, isReady, isConfigured } = useAuth();

  useEffect(() => {
    if (isReady && user) {
      router.replace('/');
    }
  }, [isReady, user]);

  if (!isReady) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <Screen style={styles.screen}>
      <View>
        <Text style={styles.kicker}>Private poker utility</Text>
        <Text style={styles.title}>Home Game</Text>
        <Text style={styles.subtitle}>Sign in with email and password to keep sessions, history, stats, and settings separated by account.</Text>
      </View>
      {!isConfigured ? (
        <Card>
          <Text style={styles.warning}>Supabase environment variables are missing. Add them to `.env` before testing accounts.</Text>
        </Card>
      ) : null}
      <Button title="Create Account" onPress={() => router.push('/signup')} style={styles.authButton} />
      <Button title="Log In" onPress={() => router.push('/login')} variant="secondary" style={styles.authButton} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  screen: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  kicker: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  title: {
    color: colors.text,
    fontSize: 42,
    fontWeight: '900',
    marginTop: 4,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 16,
    lineHeight: 23,
    marginTop: 8,
  },
  warning: {
    color: colors.warning,
    lineHeight: 21,
  },
  authButton: {
    alignSelf: 'center',
    width: '78%',
  },
});
