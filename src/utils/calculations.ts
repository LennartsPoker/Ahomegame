import { PlayerStats, Session, SessionPlayer, SettlementPayment } from '../types/poker';
import { roundCurrency } from './money';

export const sumTransactions = (transactions: { amount: number }[]) =>
  roundCurrency(transactions.reduce((total, transaction) => total + transaction.amount, 0));

export const getPlayerBuyInTotal = (player: SessionPlayer) => sumTransactions(player.buyIns);

export const getPlayerCashOutTotal = (player: SessionPlayer) => sumTransactions(player.cashOuts);

export const calculateNetResult = (player: SessionPlayer) =>
  roundCurrency(getPlayerCashOutTotal(player) - getPlayerBuyInTotal(player));

export const calculateBigBlindResult = (net: number, bigBlindAmount: number) => {
  if (bigBlindAmount <= 0) {
    return 0;
  }

  return Math.round((net / bigBlindAmount) * 10) / 10;
};

export const getSessionTotals = (session: Session) => {
  const totalBuyIns = roundCurrency(session.players.reduce((total, player) => total + getPlayerBuyInTotal(player), 0));
  const totalCashOuts = roundCurrency(session.players.reduce((total, player) => total + getPlayerCashOutTotal(player), 0));

  return {
    totalBuyIns,
    totalCashOuts,
    difference: roundCurrency(totalCashOuts - totalBuyIns),
  };
};

export const calculateSettlements = (players: SessionPlayer[]): SettlementPayment[] => {
  const winners = players
    .map((player) => ({ player, balance: calculateNetResult(player) }))
    .filter(({ balance }) => balance > 0)
    .sort((a, b) => b.balance - a.balance);
  const losers = players
    .map((player) => ({ player, balance: calculateNetResult(player) }))
    .filter(({ balance }) => balance < 0)
    .map(({ player, balance }) => ({ player, balance: Math.abs(balance) }))
    .sort((a, b) => b.balance - a.balance);
  const payments: SettlementPayment[] = [];
  let winnerIndex = 0;
  let loserIndex = 0;

  while (winnerIndex < winners.length && loserIndex < losers.length) {
    const winner = winners[winnerIndex];
    const loser = losers[loserIndex];
    const amount = roundCurrency(Math.min(winner.balance, loser.balance));

    if (amount > 0) {
      payments.push({
        fromPlayerId: loser.player.playerId,
        fromName: loser.player.name,
        toPlayerId: winner.player.playerId,
        toName: winner.player.name,
        amount,
      });
    }

    winner.balance = roundCurrency(winner.balance - amount);
    loser.balance = roundCurrency(loser.balance - amount);

    if (winner.balance <= 0.009) {
      winnerIndex += 1;
    }
    if (loser.balance <= 0.009) {
      loserIndex += 1;
    }
  }

  return payments;
};

export const calculatePlayerStats = (sessions: Session[]): PlayerStats[] => {
  const completed = sessions.filter((session) => session.status === 'completed');
  const byPlayer = new Map<string, PlayerStats>();

  completed.forEach((session) => {
    session.players.forEach((player) => {
      const net = calculateNetResult(player);
      const bb = calculateBigBlindResult(net, session.bigBlind);
      const existing =
        byPlayer.get(player.playerId) ??
        ({
          userId: player.userId,
          playerId: player.playerId,
          name: player.name,
          totalProfitLoss: 0,
          totalBigBlinds: 0,
          sessionsPlayed: 0,
          averageResult: 0,
          biggestWin: net,
          biggestLoss: net,
        } satisfies PlayerStats);

      existing.totalProfitLoss = roundCurrency(existing.totalProfitLoss + net);
      existing.totalBigBlinds = Math.round((existing.totalBigBlinds + bb) * 10) / 10;
      existing.sessionsPlayed += 1;
      existing.averageResult = roundCurrency(existing.totalProfitLoss / existing.sessionsPlayed);
      existing.biggestWin = Math.max(existing.biggestWin, net);
      existing.biggestLoss = Math.min(existing.biggestLoss, net);
      byPlayer.set(player.playerId, existing);
    });
  });

  return [...byPlayer.values()].sort((a, b) => b.totalProfitLoss - a.totalProfitLoss);
};
