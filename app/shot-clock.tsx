import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Button } from '../src/components/Button';
import { Card } from '../src/components/Card';
import { Screen } from '../src/components/Screen';
import { TimerDisplay } from '../src/components/TimerDisplay';
import { colors } from '../src/constants/theme';
import { useCountdown } from '../src/hooks/useCountdown';

export default function ShotClockScreen() {
  const [duration, setDuration] = useState(30);
  const timer = useCountdown(duration);

  const choose = (seconds: number) => {
    setDuration(seconds);
    timer.reset(seconds);
  };

  return (
    <Screen style={styles.screen}>
      <Text style={styles.title}>Call Clock</Text>
      <Card style={styles.clock}>
        <TimerDisplay seconds={timer.remaining} warning={timer.remaining <= 10} />
        <Text style={styles.stub}>Sound and vibration hooks are reserved for the next build.</Text>
      </Card>
      <View style={styles.row}>
        {[30, 60, 90].map((seconds) => (
          <Button
            key={seconds}
            title={`${seconds}s`}
            onPress={() => choose(seconds)}
            variant={duration === seconds ? 'primary' : 'secondary'}
            style={styles.flex}
          />
        ))}
      </View>
      <View style={styles.row}>
        <Button title="Start" onPress={timer.start} style={styles.flex} />
        <Button title="Pause" onPress={timer.pause} variant="secondary" style={styles.flex} />
        <Button title="Reset" onPress={() => timer.reset()} variant="secondary" style={styles.flex} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  title: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    textAlign: 'center',
  },
  clock: {
    backgroundColor: colors.glassStrong,
    paddingVertical: 36,
  },
  stub: {
    color: colors.muted,
    textAlign: 'center',
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  flex: {
    flex: 1,
  },
});
