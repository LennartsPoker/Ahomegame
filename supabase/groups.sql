create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint group_name_length check (char_length(trim(name)) between 1 and 40),
  constraint group_description_length check (description is null or char_length(description) <= 180)
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null references public.profiles(username) on update cascade,
  role text not null check (role in ('owner', 'admin', 'member')),
  status text not null default 'active' check (status = 'active'),
  joined_at timestamptz not null default now(),
  unique (group_id, user_id),
  unique (group_id, username)
);

create table if not exists public.group_invites (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups(id) on delete cascade,
  invited_by_user_id uuid not null references auth.users(id) on delete cascade,
  invited_username text not null references public.profiles(username) on update cascade,
  invited_user_id uuid references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  unique (group_id, invited_user_id, status)
);

create table if not exists public.group_sessions (
  id text primary key,
  group_id uuid not null references public.groups(id) on delete cascade,
  created_by_user_id uuid not null references auth.users(id) on delete cascade,
  session_payload jsonb not null,
  completed_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists group_members_user_id_idx on public.group_members(user_id);
create index if not exists group_invites_invited_user_id_status_idx on public.group_invites(invited_user_id, status);
create index if not exists group_invites_group_id_status_idx on public.group_invites(group_id, status);
create index if not exists group_sessions_group_id_completed_at_idx on public.group_sessions(group_id, completed_at desc);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.groups to authenticated;
grant select, insert, update on public.group_members to authenticated;
grant select, insert, update on public.group_invites to authenticated;
grant select, insert, delete on public.group_sessions to authenticated;

alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.group_invites enable row level security;
alter table public.group_sessions enable row level security;

create schema if not exists private;

create or replace function private.is_group_member(target_group_id uuid, target_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = target_user_id
      and gm.status = 'active'
  );
$$;

create or replace function private.is_group_admin(target_group_id uuid, target_user_id uuid default auth.uid())
returns boolean
language sql
security definer
set search_path = public, private
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = target_group_id
      and gm.user_id = target_user_id
      and gm.status = 'active'
      and gm.role in ('owner', 'admin')
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists groups_touch_updated_at on public.groups;
create trigger groups_touch_updated_at
before update on public.groups
for each row execute function public.touch_updated_at();

create or replace function public.add_group_owner_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  owner_username text;
begin
  select username into owner_username
  from public.profiles
  where id = new.owner_user_id;

  insert into public.group_members (group_id, user_id, username, role, status)
  values (new.id, new.owner_user_id, owner_username, 'owner', 'active')
  on conflict (group_id, user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists groups_add_owner_member on public.groups;
create trigger groups_add_owner_member
after insert on public.groups
for each row execute function public.add_group_owner_member();

create or replace function public.create_group(group_name text, group_description text default null)
returns table (
  id uuid,
  owner_user_id uuid,
  name text,
  description text,
  created_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  created_group_id uuid := gen_random_uuid();
  created_group_name text := trim(group_name);
  created_group_description text := nullif(trim(coalesce(group_description, '')), '');
  created_timestamp timestamptz := now();
  owner_username text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select username into owner_username
  from public.profiles
  where profiles.id = auth.uid();

  if owner_username is null then
    raise exception 'Profile missing for authenticated user';
  end if;

  insert into public.groups (id, owner_user_id, name, description, created_at, updated_at)
  values (created_group_id, auth.uid(), created_group_name, created_group_description, created_timestamp, created_timestamp);

  return query
  select
    created_group_id,
    auth.uid(),
    created_group_name,
    created_group_description,
    created_timestamp,
    created_timestamp;
end;
$$;

grant execute on function public.create_group(text, text) to authenticated;

create or replace function public.accept_group_invite()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status = 'pending' and new.status in ('accepted', 'declined') then
    new.responded_at = coalesce(new.responded_at, now());
  end if;

  if old.status = 'pending' and new.status = 'accepted' then
    insert into public.group_members (group_id, user_id, username, role, status)
    values (new.group_id, new.invited_user_id, new.invited_username, 'member', 'active')
    on conflict (group_id, user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists group_invites_accept on public.group_invites;
create trigger group_invites_accept
before update on public.group_invites
for each row execute function public.accept_group_invite();

create or replace function public.respond_group_invite(target_invite_id uuid, invite_response text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  target_invite public.group_invites%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if invite_response not in ('accepted', 'declined') then
    raise exception 'Unsupported invite response';
  end if;

  select *
  into target_invite
  from public.group_invites
  where id = target_invite_id
    and invited_user_id = auth.uid()
    and status = 'pending'
  for update;

  if not found then
    raise exception 'Pending invite not found for authenticated user';
  end if;

  update public.group_invites
  set status = invite_response,
      responded_at = now()
  where id = target_invite_id;

  if invite_response = 'accepted' then
    insert into public.group_members (group_id, user_id, username, role, status)
    values (target_invite.group_id, auth.uid(), target_invite.invited_username, 'member', 'active')
    on conflict (group_id, user_id) do nothing;
  end if;
end;
$$;

drop policy if exists "Members can view their groups" on public.groups;
drop policy if exists "Users can create owned groups" on public.groups;
drop policy if exists "Owners can update their groups" on public.groups;
drop policy if exists "Owners can delete their groups" on public.groups;
drop policy if exists "Admins can view group members" on public.group_members;
drop policy if exists "Members can view group members" on public.group_members;
drop policy if exists "Users can view their own membership" on public.group_members;
drop policy if exists "Admins can add members" on public.group_members;
drop policy if exists "Admins can view group invites" on public.group_invites;
drop policy if exists "Invited users can view pending invites" on public.group_invites;
drop policy if exists "Admins can invite users" on public.group_invites;
drop policy if exists "Invited users can respond to invites" on public.group_invites;
drop policy if exists "Members can view group sessions" on public.group_sessions;
drop policy if exists "Members can publish completed group sessions" on public.group_sessions;
drop policy if exists "Owners can delete group sessions" on public.group_sessions;

create policy "Members can view their groups"
on public.groups
for select
using (private.is_group_member(id));

create policy "Users can create owned groups"
on public.groups
for insert
with check (auth.uid() = owner_user_id);

create policy "Owners can update their groups"
on public.groups
for update
using (owner_user_id = auth.uid())
with check (owner_user_id = auth.uid());

create policy "Owners can delete their groups"
on public.groups
for delete
using (owner_user_id = auth.uid());

create policy "Members can view group members"
on public.group_members
for select
using (private.is_group_member(group_id));

create policy "Users can view their own membership"
on public.group_members
for select
using (user_id = auth.uid());

create policy "Admins can add members"
on public.group_members
for insert
with check (private.is_group_admin(group_id));

create policy "Admins can view group invites"
on public.group_invites
for select
using (private.is_group_admin(group_id));

create policy "Invited users can view pending invites"
on public.group_invites
for select
using (invited_user_id = auth.uid() and status = 'pending');

create policy "Admins can invite users"
on public.group_invites
for insert
with check (
  invited_by_user_id = auth.uid()
  and private.is_group_admin(group_id)
  and status = 'pending'
  and invited_user_id <> auth.uid()
);

create policy "Invited users can respond to invites"
on public.group_invites
for update
using (invited_user_id = auth.uid() and status = 'pending')
with check (invited_user_id = auth.uid() and status in ('accepted', 'declined'));

create policy "Members can view group sessions"
on public.group_sessions
for select
using (private.is_group_member(group_id));

create policy "Members can publish completed group sessions"
on public.group_sessions
for insert
with check (
  created_by_user_id = auth.uid()
  and private.is_group_member(group_id)
  and (session_payload->>'status') = 'completed'
  and (session_payload->>'groupId') = group_id::text
);

create policy "Owners can delete group sessions"
on public.group_sessions
for delete
using (
  exists (
    select 1
    from public.groups g
    where g.id = group_sessions.group_id
      and g.owner_user_id = auth.uid()
  )
);

revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.add_group_owner_member() from public, anon, authenticated;
revoke execute on function public.accept_group_invite() from public, anon, authenticated;
revoke execute on function public.create_group(text, text) from public, anon;
revoke execute on function public.respond_group_invite(uuid, text) from public, anon;
revoke execute on function private.is_group_member(uuid, uuid) from public, anon, authenticated;
revoke execute on function private.is_group_admin(uuid, uuid) from public, anon, authenticated;
drop function if exists public.is_group_member(uuid, uuid);
drop function if exists public.is_group_admin(uuid, uuid);

grant usage on schema private to authenticated;
grant execute on function public.create_group(text, text) to authenticated;
grant execute on function public.respond_group_invite(uuid, text) to authenticated;
grant execute on function private.is_group_member(uuid, uuid) to authenticated;
grant execute on function private.is_group_admin(uuid, uuid) to authenticated;
