export type SessionType = 'cash' | 'tournament';
export type SessionStatus = 'active' | 'completed';
export type GroupMemberRole = 'owner' | 'admin' | 'member';
export type GroupMemberStatus = 'active';
export type GroupInviteStatus = 'pending' | 'accepted' | 'declined';

export type Group = {
  id: string;
  ownerUserId: string;
  name: string;
  description?: string;
  createdAt: string;
  updatedAt: string;
};

export type GroupMember = {
  id: string;
  groupId: string;
  userId: string;
  username: string;
  role: GroupMemberRole;
  status: GroupMemberStatus;
  joinedAt: string;
};

export type GroupInvite = {
  id: string;
  groupId: string;
  invitedByUserId: string;
  invitedUsername: string;
  invitedUserId?: string;
  status: GroupInviteStatus;
  createdAt: string;
  respondedAt?: string;
};

export type Player = {
  id: string;
  userId: string;
  name: string;
  createdAt: string;
};

export type BuyInTransaction = {
  id: string;
  playerId: string;
  amount: number;
  createdAt: string;
};

export type CashOutTransaction = {
  id: string;
  playerId: string;
  amount: number;
  createdAt: string;
};

export type BlindLevel = {
  id: string;
  smallBlind: number;
  bigBlind: number;
  ante?: number;
  durationSeconds: number;
  isBreak?: boolean;
};

export type SessionPlayer = {
  id: string;
  userId: string;
  playerId: string;
  name: string;
  buyIns: BuyInTransaction[];
  cashOuts: CashOutTransaction[];
  startingStack?: number;
  isEliminated?: boolean;
};

export type Session = {
  id: string;
  userId: string;
  groupId?: string;
  name: string;
  type: SessionType;
  status: SessionStatus;
  currency: string;
  smallBlind: number;
  bigBlind: number;
  startingStack: number;
  blindLevels: BlindLevel[];
  players: SessionPlayer[];
  currentBlindLevelIndex: number;
  createdAt: string;
  completedAt?: string;
};

export type SettlementPayment = {
  fromPlayerId: string;
  fromName: string;
  toPlayerId: string;
  toName: string;
  amount: number;
};

export type PlayerStats = {
  userId: string;
  playerId: string;
  name: string;
  totalProfitLoss: number;
  totalBigBlinds: number;
  sessionsPlayed: number;
  averageResult: number;
  biggestWin: number;
  biggestLoss: number;
};

export type AppUser = {
  id: string;
  username: string;
  email: string;
  createdAt: string;
  updatedAt: string;
};

export type AuthSession = {
  user: AppUser;
  accessToken: string;
  refreshToken?: string;
  expiresAt?: number;
};
