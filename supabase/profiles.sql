create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique,
  email text not null unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint username_format check (username ~ '^[a-z0-9_]{3,24}$')
);

alter table public.profiles enable row level security;

drop policy if exists "Public username login lookup" on public.profiles;
drop policy if exists "Users create their own profile" on public.profiles;
drop policy if exists "Users update their own profile" on public.profiles;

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
