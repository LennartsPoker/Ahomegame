import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import { createRateLimitedFetch } from '../security/rateLimiter';
import { secureAuthStorage } from './secureAuthStorage';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  console.warn('Missing Supabase environment variables. Authentication screens will show a setup error.');
}

export const supabase = createClient(supabaseUrl ?? 'https://missing-project.supabase.co', supabasePublishableKey ?? 'missing-key', {
  global: {
    fetch: createRateLimitedFetch(),
  },
  auth: {
    storage: secureAuthStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);
