import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';
import { useAuth } from '../src/auth/AuthContext';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';

export default function AccountScreen() {
  const { user, logOut } = useAuth();
  const { clearActiveSession } = useAppState();

  const logout = async () => {
    clearActiveSession();
    await logOut();
    router.replace('/welcome');
  };

  return (
    <Screen>
      <Text style={styles.title}>Account</Text>
      <Card>
        <Text style={styles.label}>Username</Text>
        <Text style={styles.value}>{user?.username}</Text>
        <Text style={[styles.label, styles.secondLabel]}>Email</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <Text style={styles.note}>Sessions, history, stats, and settings are scoped to this account on this device.</Text>
      </Card>
      <Button title="Log Out" onPress={logout} variant="danger" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 32,
    fontWeight: '900',
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  value: {
    color: colors.text,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 6,
  },
  secondLabel: {
    marginTop: 16,
  },
  email: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    marginTop: 6,
  },
  note: {
    color: colors.muted,
    lineHeight: 21,
    marginTop: 12,
  },
});
