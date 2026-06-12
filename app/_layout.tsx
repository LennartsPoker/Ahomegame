import { router, Stack, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { PropsWithChildren, useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { colors } from '../src/constants/theme';
import { AuthProvider, useAuth } from '../src/auth/AuthContext';
import { AppStateProvider } from '../src/data/AppState';

const authRoutes = new Set(['welcome', 'login', 'signup']);

function AuthRedirect({ children }: PropsWithChildren) {
  const { user, isReady } = useAuth();
  const segments = useSegments();

  useEffect(() => {
    if (!isReady) {
      return;
    }

    const route = segments[0] ?? 'index';
    const isAuthRoute = authRoutes.has(route);

    if (!user && !isAuthRoute) {
      router.replace('/welcome');
    }
    if (user && isAuthRoute) {
      router.replace('/');
    }
  }, [isReady, segments, user]);

  return children;
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AuthProvider>
          <AppStateProvider>
            <AuthRedirect>
              <StatusBar style="light" />
              <Stack
                screenOptions={{
                  contentStyle: { backgroundColor: colors.background },
                  headerStyle: { backgroundColor: colors.background },
                  headerTintColor: colors.text,
                  headerTitleStyle: { fontWeight: '800' },
                }}
              >
                <Stack.Screen name="index" options={{ headerShown: false }} />
                <Stack.Screen name="welcome" options={{ headerShown: false }} />
                <Stack.Screen name="login" options={{ title: 'Log In' }} />
                <Stack.Screen name="signup" options={{ title: 'Sign Up' }} />
                <Stack.Screen name="account" options={{ title: 'Account' }} />
                <Stack.Screen name="groups" options={{ headerShown: false }} />
                <Stack.Screen name="new-group" options={{ title: 'New Group' }} />
                <Stack.Screen name="group/[groupId]" options={{ headerShown: false }} />
                <Stack.Screen name="group/[groupId]/invite" options={{ title: 'Invite Player' }} />
                <Stack.Screen name="new-session" options={{ title: 'New Session' }} />
                <Stack.Screen name="players" options={{ title: 'Players' }} />
                <Stack.Screen name="cash-ledger" options={{ title: 'Cash Ledger' }} />
                <Stack.Screen name="tournament" options={{ title: 'Blind Timer' }} />
                <Stack.Screen name="shot-clock" options={{ title: 'Shot Clock' }} />
                <Stack.Screen name="finalize" options={{ title: 'Finalize' }} />
                <Stack.Screen name="settlement" options={{ title: 'Settlement' }} />
                <Stack.Screen name="history" options={{ title: 'History' }} />
                <Stack.Screen name="stats" options={{ title: 'Player Stats' }} />
              </Stack>
            </AuthRedirect>
          </AppStateProvider>
        </AuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
