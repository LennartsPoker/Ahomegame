import { supabase } from '../auth/supabase';
import { Group, GroupInvite, GroupMember } from '../types/poker';
import {
  normalizeInviteUsername,
  sanitizeGroupDescription,
  sanitizeGroupName,
  validateGroupName,
  validateInviteUsername,
} from '../utils/groups';

type GroupRow = {
  id: string;
  owner_user_id: string;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
};

type GroupMemberRow = {
  id: string;
  group_id: string;
  user_id: string;
  username: string;
  role: GroupMember['role'];
  status: GroupMember['status'];
  joined_at: string;
};

type GroupInviteRow = {
  id: string;
  group_id: string;
  invited_by_user_id: string;
  invited_username: string;
  invited_user_id: string | null;
  status: GroupInvite['status'];
  created_at: string;
  responded_at: string | null;
};

type SupabaseLikeError = {
  code?: string;
  message?: string;
  details?: string;
};

const setupHint = 'Run supabase/groups.sql in the Supabase SQL editor, then reload the app.';

const groupErrorMessage = (fallback: string, error?: SupabaseLikeError | null) => {
  const code = error?.code ?? '';
  const message = error?.message ?? '';
  const details = error?.details ?? '';
  const combined = `${message} ${details}`.toLowerCase();

  if (code === '42P01' || code === 'PGRST205' || combined.includes('could not find the table') || combined.includes('does not exist')) {
    return `Group tables are not set up yet. ${setupHint}`;
  }
  if (code === '42501' || combined.includes('row-level security') || combined.includes('permission denied')) {
    return `Group database permissions are not ready. Re-run supabase/groups.sql so RLS policies and grants are installed.`;
  }
  if (code === '23502' || code === '23503' || combined.includes('group_members_username')) {
    return 'Your account profile is missing or incomplete. Log out, log back in, then try again.';
  }
  if (code === 'PGRST202' || combined.includes('could not find the function')) {
    return `Group database functions are not set up yet. Re-run the latest supabase/groups.sql in the Supabase SQL editor, then reload the app.`;
  }
  if (message) {
    return `${fallback} Supabase: ${message}`;
  }

  return fallback;
};

const toGroup = (row: GroupRow): Group => ({
  id: row.id,
  ownerUserId: row.owner_user_id,
  name: row.name,
  description: row.description ?? undefined,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

const toMember = (row: GroupMemberRow): GroupMember => ({
  id: row.id,
  groupId: row.group_id,
  userId: row.user_id,
  username: row.username,
  role: row.role,
  status: row.status,
  joinedAt: row.joined_at,
});

const toInvite = (row: GroupInviteRow): GroupInvite => ({
  id: row.id,
  groupId: row.group_id,
  invitedByUserId: row.invited_by_user_id,
  invitedUsername: row.invited_username,
  invitedUserId: row.invited_user_id ?? undefined,
  status: row.status,
  createdAt: row.created_at,
  respondedAt: row.responded_at ?? undefined,
});

const getCurrentUser = async () => {
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) {
    throw new Error('Sign in to manage groups.');
  }
  return data.user;
};

export const listMyGroups = async (userId: string): Promise<Group[]> => {
  const { data, error } = await supabase
    .from('group_members')
    .select('groups(id, owner_user_id, name, description, created_at, updated_at)')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('joined_at', { ascending: false });

  if (error) {
    throw new Error(groupErrorMessage('Could not load groups.', error));
  }

  return (data ?? [])
    .map((row) => row.groups as unknown as GroupRow | null)
    .filter((row): row is GroupRow => Boolean(row))
    .map(toGroup);
};

export const createGroup = async (name: string, description?: string): Promise<Group> => {
  await getCurrentUser();
  const nameError = validateGroupName(name);
  if (nameError) {
    throw new Error(nameError);
  }

  const safeName = sanitizeGroupName(name);
  const safeDescription = description ? sanitizeGroupDescription(description) : null;
  const { data, error } = await supabase
    .rpc('create_group', { group_name: safeName, group_description: safeDescription || null })
    .single<GroupRow>();

  if (error || !data) {
    throw new Error(groupErrorMessage('Could not create group.', error));
  }

  return toGroup(data);
};

export const getGroup = async (groupId: string): Promise<Group | null> => {
  const { data, error } = await supabase
    .from('groups')
    .select('id, owner_user_id, name, description, created_at, updated_at')
    .eq('id', groupId)
    .maybeSingle<GroupRow>();

  if (error) {
    throw new Error(groupErrorMessage('Could not load group.', error));
  }

  return data ? toGroup(data) : null;
};

export const deleteGroup = async (groupId: string): Promise<void> => {
  await getCurrentUser();
  const { error } = await supabase.from('groups').delete().eq('id', groupId);

  if (error) {
    throw new Error(groupErrorMessage('Could not delete group.', error));
  }
};

export const listGroupMembers = async (groupId: string): Promise<GroupMember[]> => {
  const { data, error } = await supabase
    .from('group_members')
    .select('id, group_id, user_id, username, role, status, joined_at')
    .eq('group_id', groupId)
    .eq('status', 'active')
    .order('role', { ascending: false })
    .order('joined_at', { ascending: true });

  if (error) {
    throw new Error(groupErrorMessage('Could not load group members.', error));
  }

  return (data ?? []).map(toMember);
};

export const inviteUserToGroup = async (groupId: string, username: string): Promise<GroupInvite> => {
  const currentUser = await getCurrentUser();
  const currentUsername = typeof currentUser.user_metadata.username === 'string' ? currentUser.user_metadata.username : undefined;
  const usernameError = validateInviteUsername(username, currentUsername);
  if (usernameError) {
    throw new Error(usernameError);
  }

  const invitedUsername = normalizeInviteUsername(username);
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('id, username')
    .eq('username', invitedUsername)
    .maybeSingle<{ id: string; username: string }>();

  if (profileError) {
    throw new Error(groupErrorMessage('Could not look up that username.', profileError));
  }
  if (!profile) {
    throw new Error('No user found with that username.');
  }

  const { data: existingMember } = await supabase
    .from('group_members')
    .select('id')
    .eq('group_id', groupId)
    .eq('user_id', profile.id)
    .eq('status', 'active')
    .maybeSingle<{ id: string }>();

  if (existingMember) {
    throw new Error('That user is already a member.');
  }

  const { data: existingInvite } = await supabase
    .from('group_invites')
    .select('id')
    .eq('group_id', groupId)
    .eq('invited_user_id', profile.id)
    .eq('status', 'pending')
    .maybeSingle<{ id: string }>();

  if (existingInvite) {
    throw new Error('That user already has a pending invite.');
  }

  const { data, error } = await supabase
    .from('group_invites')
    .insert({
      group_id: groupId,
      invited_by_user_id: currentUser.id,
      invited_username: profile.username,
      invited_user_id: profile.id,
    })
    .select('id, group_id, invited_by_user_id, invited_username, invited_user_id, status, created_at, responded_at')
    .single<GroupInviteRow>();

  if (error || !data) {
    throw new Error(groupErrorMessage('Could not send invite.', error));
  }

  return toInvite(data);
};

export const listMyPendingInvites = async (): Promise<GroupInvite[]> => {
  const currentUser = await getCurrentUser();
  const { data, error } = await supabase
    .from('group_invites')
    .select('id, group_id, invited_by_user_id, invited_username, invited_user_id, status, created_at, responded_at')
    .eq('invited_user_id', currentUser.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(groupErrorMessage('Could not load pending invites.', error));
  }

  return (data ?? []).map(toInvite);
};

export const acceptInvite = async (inviteId: string): Promise<void> => {
  const { error } = await supabase.rpc('respond_group_invite', { target_invite_id: inviteId, invite_response: 'accepted' });
  if (error) {
    throw new Error(groupErrorMessage('Could not accept invite.', error));
  }
};

export const declineInvite = async (inviteId: string): Promise<void> => {
  const { error } = await supabase.rpc('respond_group_invite', { target_invite_id: inviteId, invite_response: 'declined' });
  if (error) {
    throw new Error(groupErrorMessage('Could not decline invite.', error));
  }
};
