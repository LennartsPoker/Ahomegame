import { INPUT_LIMITS, sanitizePlainText } from '../security/inputSecurity';
import { Session } from '../types/poker';
import { normalizeUsername, validateUsername } from './validation';

export const GROUP_LIMITS = {
  name: 40,
  description: 180,
};

export const sanitizeGroupName = (name: string) => sanitizePlainText(name, GROUP_LIMITS.name);

export const sanitizeGroupDescription = (description: string) => sanitizePlainText(description, GROUP_LIMITS.description);

export const validateGroupName = (name: string) => {
  const sanitized = sanitizeGroupName(name);
  if (!sanitized) {
    return 'Enter a group name.';
  }
  if (sanitized.length > GROUP_LIMITS.name) {
    return `Group names must be ${GROUP_LIMITS.name} characters or fewer.`;
  }
  return null;
};

export const normalizeInviteUsername = (username: string) => normalizeUsername(username);

export const validateInviteUsername = (username: string, currentUsername?: string) => {
  const usernameError = validateUsername(username);
  if (usernameError) {
    return usernameError;
  }
  if (currentUsername && normalizeInviteUsername(username) === normalizeInviteUsername(currentUsername)) {
    return 'You cannot invite yourself.';
  }
  return null;
};

export const filterSessionsByGroup = (sessions: Session[], groupId?: string) =>
  groupId ? sessions.filter((session) => session.groupId === groupId) : sessions.filter((session) => !session.groupId);

export const getActiveSessionsByGroup = (sessions: Session[], groupId: string) =>
  sessions.filter((session) => session.groupId === groupId && session.status === 'active');

export const getCompletedSessionsByGroup = (sessions: Session[], groupId: string) =>
  sessions.filter((session) => session.groupId === groupId && session.status === 'completed');

export const safeMemberCount = (count: number | null | undefined) => Math.max(0, count ?? 0);

export const groupInputLimits = {
  ...INPUT_LIMITS,
  groupName: GROUP_LIMITS.name,
  groupDescription: GROUP_LIMITS.description,
};
