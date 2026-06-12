import { describe, expect, it } from 'vitest';
import { SessionPlayer } from '../types/poker';
import { calculateBigBlindResult, calculateNetResult, calculateSettlements } from '../utils/calculations';

const player = (playerId: string, name: string, buyIn: number, cashOut: number): SessionPlayer => ({
  id: `session-${playerId}`,
  userId: 'user-test',
  playerId,
  name,
  buyIns: buyIn ? [{ id: `buy-${playerId}`, playerId, amount: buyIn, createdAt: '2026-01-01T00:00:00.000Z' }] : [],
  cashOuts: [{ id: `out-${playerId}`, playerId, amount: cashOut, createdAt: '2026-01-01T00:00:00.000Z' }],
});

describe('cash game calculations', () => {
  it('calculates net result from cash out minus buy-ins', () => {
    expect(calculateNetResult(player('a', 'Player A', 100, 150))).toBe(50);
    expect(calculateNetResult(player('b', 'Player B', 100, 80))).toBe(-20);
  });

  it('calculates big blind result', () => {
    expect(calculateBigBlindResult(50, 0.5)).toBe(100);
    expect(calculateBigBlindResult(-12.25, 0.5)).toBe(-24.5);
  });

  it('minimizes practical settlement payments', () => {
    const payments = calculateSettlements([
      player('a', 'Player A', 100, 150),
      player('b', 'Player B', 100, 80),
      player('c', 'Player C', 100, 70),
    ]);

    expect(payments).toEqual([
      { fromPlayerId: 'c', fromName: 'Player C', toPlayerId: 'a', toName: 'Player A', amount: 30 },
      { fromPlayerId: 'b', fromName: 'Player B', toPlayerId: 'a', toName: 'Player A', amount: 20 },
    ]);
  });
});
