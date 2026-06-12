import { BlindLevel } from '../types/poker';

export const defaultBlindLevels: BlindLevel[] = [
  { id: 'level-1', smallBlind: 25, bigBlind: 50, durationSeconds: 600 },
  { id: 'level-2', smallBlind: 50, bigBlind: 100, durationSeconds: 600 },
  { id: 'level-3', smallBlind: 75, bigBlind: 150, durationSeconds: 600 },
  { id: 'break-1', smallBlind: 0, bigBlind: 0, durationSeconds: 300, isBreak: true },
  { id: 'level-4', smallBlind: 100, bigBlind: 200, ante: 25, durationSeconds: 600 },
  { id: 'level-5', smallBlind: 200, bigBlind: 400, ante: 50, durationSeconds: 600 },
];
