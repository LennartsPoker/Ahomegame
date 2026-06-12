select
  'profiles' as check_name,
  to_regclass('public.profiles')::text as result
union all
select
  'groups',
  to_regclass('public.groups')::text
union all
select
  'group_members',
  to_regclass('public.group_members')::text
union all
select
  'group_invites',
  to_regclass('public.group_invites')::text
union all
select
  'create_group_function',
  to_regprocedure('public.create_group(text,text)')::text;

select
  'private_is_group_member',
  to_regprocedure('private.is_group_member(uuid,uuid)')::text
union all
select
  'private_is_group_admin',
  to_regprocedure('private.is_group_admin(uuid,uuid)')::text;

select
  routine_schema,
  routine_name,
  security_type
from information_schema.routines
where routine_schema = 'public'
  and routine_name = 'create_group';

select
  grantee,
  privilege_type
from information_schema.routine_privileges
where routine_schema = 'public'
  and routine_name = 'create_group'
order by grantee, privilege_type;

select
  schemaname,
  tablename,
  policyname,
  cmd
from pg_policies
where schemaname = 'public'
  and tablename in ('groups', 'group_members', 'group_invites')
order by tablename, policyname;
