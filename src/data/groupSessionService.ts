import { supabase } from '../auth/supabase';
import { Session } from '../types/poker';

type GroupSessionRow = {
  id: string;
  group_id: string;
  created_by_user_id: string;
  session_payload: Session;
  completed_at: string;
  created_at: string;
};

const sharedSessionError = (fallback: string, message?: string) =>
  message ? `${fallback} Supabase: ${message}` : fallback;

export const publishCompletedGroupSession = async (session: Session) => {
  if (!session.groupId || session.status !== 'completed') {
    return;
  }

  const { error } = await supabase
    .from('group_sessions')
    .upsert(
      {
        id: session.id,
        group_id: session.groupId,
        created_by_user_id: session.userId,
        session_payload: session,
        completed_at: session.completedAt ?? session.createdAt,
      },
      { ignoreDuplicates: true, onConflict: 'id' },
    );

  if (error) {
    throw new Error(sharedSessionError('Could not share completed session with the group.', error.message));
  }
};

export const listGroupSessions = async (groupId: string): Promise<Session[]> => {
  const { data, error } = await supabase
    .from('group_sessions')
    .select('id, group_id, created_by_user_id, session_payload, completed_at, created_at')
    .eq('group_id', groupId)
    .order('completed_at', { ascending: false });

  if (error) {
    throw new Error(sharedSessionError('Could not load shared group sessions.', error.message));
  }

  return ((data ?? []) as GroupSessionRow[]).map((row) => row.session_payload);
};

export const deleteGroupSession = async (groupId: string, sessionId: string): Promise<void> => {
  const { error } = await supabase.from('group_sessions').delete().eq('group_id', groupId).eq('id', sessionId);

  if (error) {
    throw new Error(sharedSessionError('Only the group owner can delete shared group sessions.', error.message));
  }
};
