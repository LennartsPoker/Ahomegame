import { Session as SupabaseSession } from '@supabase/supabase-js';
import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { AppUser } from '../types/poker';
import { normalizeEmail, normalizeUsername, validateEmail, validatePassword, validateUsername } from '../utils/validation';
import { AUTH_RATE_LIMIT, authRateLimitBucket, authRateLimitExceededMessage, checkRateLimit } from '../security/rateLimiter';
import { isSupabaseConfigured, supabase } from './supabase';

type AuthContextValue = {
  user: AppUser | null;
  isReady: boolean;
  isConfigured: boolean;
  signUp: (username: string, email: string, password: string) => Promise<{ error?: string }>;
  logIn: (username: string, password: string) => Promise<{ error?: string }>;
  logOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

const sessionToUser = (session: SupabaseSession | null): AppUser | null => {
  const user = session?.user;
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    username: typeof user.user_metadata.username === 'string' ? user.user_metadata.username : user.email?.split('@')[0] ?? 'player',
    email: user.email ?? 'unknown@email.local',
    createdAt: user.created_at,
    updatedAt: user.updated_at ?? user.created_at,
  };
};

const friendlyAuthError = (message: string) => {
  const lower = message.toLowerCase();
  if (lower.includes('already') || lower.includes('registered')) {
    return 'An account with that email already exists.';
  }
  if (lower.includes('rate limit') || lower.includes('email rate')) {
    return 'Supabase email rate limit reached. Disable email confirmations for MVP testing or configure custom SMTP in Supabase Auth settings.';
  }
  if (lower.includes('invalid login') || lower.includes('invalid credentials')) {
    return 'Invalid username or password.';
  }
  return message;
};

export const AuthProvider = ({ children }: PropsWithChildren) => {
  const [user, setUser] = useState<AppUser | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const hydrate = async () => {
      const { data } = await supabase.auth.getSession();
      setUser(sessionToUser(data.session));
      setIsReady(true);
    };

    hydrate();

    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(sessionToUser(session));
      setIsReady(true);
    });

    return () => data.subscription.unsubscribe();
  }, []);

  const getEmailForUsername = useCallback(async (username: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('email')
      .eq('username', normalizeUsername(username))
      .maybeSingle<{ email: string }>();

    if (error) {
      return { error: 'Username login is not set up yet. Run supabase/profiles.sql in the Supabase SQL editor, then try again.' };
    }

    return { email: data?.email };
  }, []);

  const signUp = useCallback(async (username: string, email: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured. Check your environment variables.' };
    }

    const usernameError = validateUsername(username);
    if (usernameError) {
      return { error: usernameError };
    }
    const emailError = validateEmail(email);
    if (emailError) {
      return { error: emailError };
    }
    const passwordError = validatePassword(password);
    if (passwordError) {
      return { error: passwordError };
    }

    const normalizedUsername = normalizeUsername(username);
    const normalizedEmail = normalizeEmail(email);
    const rateLimit = checkRateLimit({
      ...AUTH_RATE_LIMIT,
      bucket: authRateLimitBucket('signup', `${normalizedUsername}:${normalizedEmail}`),
    });

    if (!rateLimit.allowed) {
      return { error: authRateLimitExceededMessage(rateLimit.retryAfterMs) };
    }

    const existing = await getEmailForUsername(normalizedUsername);
    if (existing.error) {
      return { error: existing.error };
    }
    if (existing.email) {
      return { error: 'That username is already taken.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: {
          username: normalizedUsername,
        },
      },
    });

    if (error) {
      return { error: friendlyAuthError(error.message) };
    }
    if (!data.session) {
      return { error: 'Account was created. Check your email to confirm it before logging in.' };
    }

    const { error: profileError } = await supabase.from('profiles').insert({
      id: data.user?.id,
      username: normalizedUsername,
      email: normalizedEmail,
    });

    if (profileError) {
      await supabase.auth.signOut();
      return {
        error:
          profileError.code === '23505'
            ? 'That username or email is already taken.'
            : 'Account was created, but profile setup failed. Check Supabase profiles table setup.',
      };
    }

    return {};
  }, [getEmailForUsername]);

  const logIn = useCallback(async (username: string, password: string) => {
    if (!isSupabaseConfigured) {
      return { error: 'Supabase is not configured. Check your environment variables.' };
    }

    const usernameError = validateUsername(username);
    if (usernameError) {
      return { error: usernameError };
    }
    if (!password) {
      return { error: 'Enter your password.' };
    }

    const normalizedUsername = normalizeUsername(username);
    const rateLimit = checkRateLimit({
      ...AUTH_RATE_LIMIT,
      bucket: authRateLimitBucket('login', normalizedUsername),
    });

    if (!rateLimit.allowed) {
      return { error: authRateLimitExceededMessage(rateLimit.retryAfterMs) };
    }

    const lookup = await getEmailForUsername(normalizedUsername);
    if (lookup.error) {
      return { error: lookup.error };
    }
    if (!lookup.email) {
      return { error: 'Invalid username or password.' };
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: lookup.email,
      password,
    });

    return error ? { error: friendlyAuthError(error.message) } : {};
  }, [getEmailForUsername]);

  const logOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isReady,
      isConfigured: isSupabaseConfigured,
      signUp,
      logIn,
      logOut,
    }),
    [isReady, logIn, logOut, signUp, user],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return context;
};
