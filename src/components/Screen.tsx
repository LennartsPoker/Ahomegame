import { PropsWithChildren } from 'react';
import { ScrollView, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../constants/theme';

export const Screen = ({ children, style }: PropsWithChildren<{ style?: ViewStyle }>) => (
  <SafeAreaView style={styles.safe}>
    <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
      <View style={[styles.content, style]}>{children}</View>
    </ScrollView>
  </SafeAreaView>
);

const styles = StyleSheet.create({
  safe: {
    backgroundColor: colors.background,
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
    flexGrow: 1,
    paddingTop: 34,
    paddingRight: 24,
    paddingBottom: 118,
    width: '100%',
  },
  content: {
    gap: 18,
    maxWidth: 440,
    width: '84%',
  },
});
