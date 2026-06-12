# Home Game

Home Game is a mobile-first companion app for hosts running private poker home games. It tracks cash game buy-ins, rebuys, cash-outs, profit/loss, big blind results, settlement payments, player history, and live timers for a shot clock and sit & go blinds.

This app is a utility for tracking private poker home game results. It is not a gambling, betting, casino, or payment-processing platform. The MVP has no real-money wagering inside the app, no payment processing, and no gambling service integrations.

## MVP Features

- Create cash game or sit & go sessions
- Add and remove custom players
- Track buy-ins, rebuys, cash-outs, net result, and big blind result
- Check whether total cash-outs match total buy-ins before finalizing
- Calculate minimized settlement payments
- Save completed sessions locally
- Show session history and lifetime player stats
- Show a simple big-blind bar chart by player
- Run a 30, 60, or 90 second call clock
- Run a basic sit & go blind timer with breaks and player counts
- Expo/EAS-ready iOS configuration placeholders
- Email + unique username + password accounts with Supabase Auth
- User-scoped local sessions, history, stats, and settings

## Authentication

Authentication is required for the MVP. Users create an account with a real email address, unique username, and password. Users log in with username + password. Internally, the app looks up the username in a Supabase `profiles` table, then uses Supabase Auth's native email/password flow.

Passwords are never stored in this app. Supabase Auth stores password credentials securely. Auth tokens are persisted with `expo-secure-store` on native platforms and `localStorage` only for web preview.

All Supabase requests are routed through the app's centralized rate-limited fetch wrapper. General Supabase endpoints are limited per endpoint, and authentication attempts are limited to 5 attempts per username or signup identity in each 15 minute window before the app calls Supabase. Production deployments should also configure provider-side limits in Supabase Auth and any edge/API layer because client-side limits are defensive friction, not a trusted enforcement boundary.

User-controlled text, numbers, route parameters, and locally persisted JSON are sanitized and bounded before use. Oversized or malformed local storage payloads are rejected and fall back to safe defaults.

For fastest MVP testing, disable email confirmations in Supabase Auth settings. If confirmations are enabled, the current MVP cannot finish profile creation until the user has a confirmed session.

## Environment Variables

Create a local `.env` file based on `.env.example`:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

Do not commit `.env` files. The publishable key is used by the client app; service-role keys must never be used in the app.

## Backend Setup

1. Create or open the Supabase project.
2. Copy the project URL into `EXPO_PUBLIC_SUPABASE_URL`.
3. Copy the publishable/anon client key into `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
4. In Supabase Auth settings, disable email confirmations for MVP testing.
5. Keep signups enabled while testing account creation.
6. Create the `profiles` table and policies by running [`supabase/profiles.sql`](./supabase/profiles.sql) in the Supabase SQL editor.

If you see `email rate limit exceeded` during sign-up, Supabase is attempting to send confirmation emails. Disable email confirmations for local MVP testing, wait for the rate limit to reset, or configure custom SMTP in Supabase Auth settings.

The SQL is included here for convenience:

```sql
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

alter table public.profiles enable row level security;

create policy "Public username login lookup"
on public.profiles
for select
using (true);

create policy "Users create their own profile"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "Users update their own profile"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);
```

The public select policy allows the app to resolve a username to an email for login. Before production, consider replacing this with a security-definer RPC that returns only the email for an exact username match.

The current implementation uses Supabase Auth for identity, `profiles` for unique usernames, and local device storage for poker data, namespaced by Supabase user id. Before App Store release, consider moving sessions/history/stats into Supabase Postgres tables with Row Level Security policies such as `auth.uid() = user_id` for all user-owned rows.

## Local Storage

MVP poker data is stored locally on the device using SQLite through `expo-sqlite`, scoped by the logged-in Supabase user id. Web preview uses `localStorage` as a development fallback. A logged-in user only sees data saved under their account id on that device.

## Privacy Note

Accounts are used only to save and separate poker home game data. The app does not provide gambling, betting, casino, or payment functionality. Because the app stores user account data, a privacy policy and account deletion flow should be prepared before App Store submission.

## Run Locally

```bash
npm install
npx expo start
```

For browser preview:

```bash
npx expo start --web
```

## Tests

```bash
npm test
```

## Test Auth Locally

1. Add `.env` from `.env.example`.
2. Start the app with `npx expo start`.
3. Open the app and choose Create Account.
4. Enter a unique username, an email address, and a password with at least 8 characters including letters and numbers.
5. Log out from Account, then log back in with the same username and password.
6. Confirm sessions/history/stats are scoped to the signed-in user.

## Future App Store Builds

Expo EAS Build can create production-ready binaries for the Apple App Store. EAS Submit can submit iOS binaries to App Store Connect from the command line.

```bash
npx eas build --platform ios
npx eas submit --platform ios
```

Before submission, replace the placeholder bundle identifier and app assets in `app.json`.
