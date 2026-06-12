import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { StatCard } from '../src/components/StatCard';
import { TimerDisplay } from '../src/components/TimerDisplay';
import { colors } from '../src/constants/theme';
import { useAppState } from '../src/data/AppState';
import { useCountdown } from '../src/hooks/useCountdown';

export default function TournamentScreen() {
  const { activeSession, setBlindLevelIndex, toggleEliminated } = useAppState();
  const level = activeSession?.blindLevels[activeSession.currentBlindLevelIndex];
  const timer = useCountdown(level?.durationSeconds ?? 600);

  useEffect(() => {
    timer.reset(level?.durationSeconds ?? 600);
  }, [level?.id]);

  if (!activeSession || activeSession.type !== 'tournament' || !level) {
    return (
      <Screen>
        <Text style={styles.title}>No tournament running</Text>
        <Button title="Choose Group" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const next = activeSession.blindLevels[activeSession.currentBlindLevelIndex + 1];
  const remainingPlayers = activeSession.players.filter((player) => !player.isEliminated).length;
  const averageStack = remainingPlayers > 0 ? Math.round((activeSession.startingStack * activeSession.players.length) / remainingPlayers) : 0;

  return (
    <Screen>
      <Text style={styles.title}>Blind Timer</Text>
      <Card style={styles.timerCard}>
        <Text style={styles.level}>{level.isBreak ? 'Break' : `Level ${activeSession.currentBlindLevelIndex + 1}`}</Text>
        <Text style={styles.blinds}>
          {level.isBreak ? 'Pause' : `${level.smallBlind} / ${level.bigBlind}${level.ante ? ` · ante ${level.ante}` : ''}`}
        </Text>
        <TimerDisplay seconds={timer.remaining} warning={timer.remaining <= 60} />
        <Text style={styles.next}>Next: {next ? `${next.smallBlind}/${next.bigBlind}${next.isBreak ? ' break' : ''}` : 'Last level'}</Text>
      </Card>

      <View style={styles.row}>
        <Button title="Start" onPress={timer.start} style={styles.flex} />
        <Button title="Pause" onPress={timer.pause} variant="secondary" style={styles.flex} />
        <Button title="Reset" onPress={() => timer.reset()} variant="secondary" style={styles.flex} />
      </View>
      <View style={styles.row}>
        <Button title="Previous" onPress={() => setBlindLevelIndex(activeSession.currentBlindLevelIndex - 1)} variant="secondary" style={styles.flex} />
        <Button title="Next Level" onPress={() => setBlindLevelIndex(activeSession.currentBlindLevelIndex + 1)} variant="secondary" style={styles.flex} />
      </View>

      <View style={styles.row}>
        <StatCard label="Players" value={`${remainingPlayers}/${activeSession.players.length}`} />
        <StatCard label="Avg Stack" value={`${averageStack}`} />
      </View>

      {activeSession.players.map((player) => (
        <Card key={player.playerId} style={styles.player}>
          <View>
            <Text style={styles.playerName}>{player.name}</Text>
            <Text style={styles.next}>{player.isEliminated ? 'Out' : 'In play'}</Text>
          </View>
          <Button title={player.isEliminated ? 'Restore' : 'Bust'} onPress={() => toggleEliminated(player.playerId)} variant="secondary" />
        </Card>
      ))}

      <Button title="Add / Edit Players" onPress={() => router.push({ pathname: '/players', params: { next: '/tournament' } })} variant="secondary" />
      <Button title="Shot Clock" onPress={() => router.push('/shot-clock')} variant="secondary" />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
  },
  timerCard: {
    backgroundColor: colors.glassStrong,
    gap: 8,
  },
  level: {
    color: colors.gold,
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: 1.8,
    textAlign: 'center',
    textTransform: 'uppercase',
  },
  blinds: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '900',
    textAlign: 'center',
  },
  next: {
    color: colors.muted,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
  player: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  playerName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '800',
  },
});
