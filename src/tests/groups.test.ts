import { describe, expect, it } from 'vitest';
import { Session } from '../types/poker';
import {
  filterSessionsByGroup,
  getActiveSessionsByGroup,
  sanitizeGroupDescription,
  sanitizeGroupName,
  validateGroupName,
  validateInviteUsername,
} from '../utils/groups';

const makeSession = (id: string, groupId: string | undefined, status: Session['status']): Session => ({
  id,
  userId: 'user-1',
  groupId,
  name: 'Cash Game',
  type: 'cash',
  status,
  currency: 'EUR',
  smallBlind: 0.25,
  bigBlind: 0.5,
  startingStack: 0,
  blindLevels: [],
  players: [],
  currentBlindLevelIndex: 0,
  createdAt: '2026-05-05T10:00:00.000Z',
});

describe('group helpers', () => {
  it('sanitizes and validates group input', () => {
    expect(sanitizeGroupName('  Friday\nCrew  ')).toBe('FridayCrew');
    expect(sanitizeGroupDescription('  Bring chips\tand cards  ')).toBe('Bring chipsand cards');
    expect(validateGroupName('')).toBe('Enter a group name.');
    expect(validateGroupName('Friday Crew')).toBeNull();
  });

  it('validates invite usernames and blocks self invites', () => {
    expect(validateInviteUsername('ab')).toBe('Username must be at least 3 characters.');
    expect(validateInviteUsername('Robert', 'robert')).toBe('You cannot invite yourself.');
    expect(validateInviteUsername('table_7', 'robert')).toBeNull();
  });

  it('filters sessions by group id and keeps legacy sessions separate', () => {
    const sessions = [makeSession('one', 'group-1', 'completed'), makeSession('two', 'group-2', 'completed'), makeSession('legacy', undefined, 'completed')];

    expect(filterSessionsByGroup(sessions, 'group-1').map((session) => session.id)).toEqual(['one']);
    expect(filterSessionsByGroup(sessions).map((session) => session.id)).toEqual(['legacy']);
  });

  it('handles legacy sessions without group ids when looking up active group sessions', () => {
    const sessions = [makeSession('active', 'group-1', 'active'), makeSession('legacy', undefined, 'active')];

    expect(() => getActiveSessionsByGroup(sessions, 'group-1')).not.toThrow();
    expect(getActiveSessionsByGroup(sessions, 'group-1').map((session) => session.id)).toEqual(['active']);
  });
});
