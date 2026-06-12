import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { colors } from '../constants/theme';
import { Card } from './Card';

type BadgeProps = {
  label: string;
  tone?: 'gold' | 'green' | 'muted' | 'danger';
};

type AvatarProps = {
  label: string;
  size?: number;
  tone?: 'green' | 'gold';
};

type RowProps = {
  title: string;
  subtitle?: string;
  left?: ReactNode;
  right?: ReactNode;
  onPress?: () => void;
};

export type AppIconName =
  | 'home'
  | 'calendar'
  | 'clock'
  | 'stats'
  | 'account'
  | 'play'
  | 'plus'
  | 'history'
  | 'groups'
  | 'members'
  | 'active'
  | 'trophy'
  | 'chip';

type TabItem = {
  label: string;
  icon: AppIconName;
  route: string;
  active?: boolean;
};

export const AppIcon = ({ name, color = colors.textSecondary, size = 24, filled = false }: { name: AppIconName; color?: string; size?: number; filled?: boolean }) => {
  const scale = size / 24;

  if (name === 'home') {
    return (
      <View style={{ height: size, width: size }}>
        <View
          style={[
            styles.homeRoof,
            {
              borderBottomColor: color,
              borderLeftWidth: 8 * scale,
              borderRightWidth: 8 * scale,
              borderBottomWidth: 8 * scale,
              left: 4 * scale,
              top: 3 * scale,
            },
          ]}
        />
        <View
          style={[
            styles.homeBody,
            filled ? styles.filledIcon : styles.outlineIcon,
            {
              backgroundColor: filled ? color : 'transparent',
              borderColor: color,
              borderRadius: 3 * scale,
              borderWidth: Math.max(1.5, 2 * scale),
              height: 12 * scale,
              left: 5 * scale,
              top: 10 * scale,
              width: 14 * scale,
            },
          ]}
        />
      </View>
    );
  }

  if (name === 'calendar') {
    return (
      <View style={[styles.calendarIcon, { borderColor: color, borderRadius: 3 * scale, borderWidth: Math.max(1.5, 2 * scale), height: 20 * scale, width: 20 * scale }]}>
        <View style={[styles.calendarTop, { backgroundColor: color, height: 2 * scale, top: 5 * scale }]} />
        <View style={[styles.calendarPin, { backgroundColor: color, left: 5 * scale, top: -3 * scale }]} />
        <View style={[styles.calendarPin, { backgroundColor: color, right: 5 * scale, top: -3 * scale }]} />
        <View style={[styles.calendarDot, { backgroundColor: color, left: 6 * scale, top: 11 * scale }]} />
        <View style={[styles.calendarDot, { backgroundColor: color, right: 6 * scale, top: 11 * scale }]} />
      </View>
    );
  }

  if (name === 'clock') {
    return (
      <View style={{ alignItems: 'center', height: size, justifyContent: 'center', width: size }}>
        <View style={[styles.clockKnob, { backgroundColor: color, top: 1 * scale }]} />
        <View style={[styles.clockIcon, { borderColor: color, borderWidth: Math.max(1.5, 2 * scale), height: 19 * scale, width: 19 * scale }]}>
          <View style={[styles.clockHandVertical, { backgroundColor: color, height: 6 * scale }]} />
          <View style={[styles.clockHandAngled, { backgroundColor: color, width: 5 * scale }]} />
        </View>
      </View>
    );
  }

  if (name === 'stats') {
    return (
      <View style={[styles.statsIcon, { height: size, width: size }]}>
        {[8, 14, 20].map((height, index) => (
          <View
            key={height}
            style={[
              styles.statsBar,
              {
                borderColor: color,
                borderRadius: 2 * scale,
                borderWidth: Math.max(1.5, 2 * scale),
                height: height * scale,
                left: (4 + index * 6) * scale,
                width: 4 * scale,
              },
            ]}
          />
        ))}
      </View>
    );
  }

  if (name === 'account') {
    return (
      <View style={{ alignItems: 'center', height: size, justifyContent: 'center', width: size }}>
        <View style={[styles.accountHead, { borderColor: color, borderWidth: Math.max(1.5, 2 * scale), height: 8 * scale, width: 8 * scale }]} />
        <View style={[styles.accountBody, { borderColor: color, borderRadius: 7 * scale, borderWidth: Math.max(1.5, 2 * scale), height: 9 * scale, width: 17 * scale }]} />
      </View>
    );
  }

  if (name === 'groups') {
    return (
      <View style={{ height: size, width: size }}>
        <View style={[styles.groupHead, { borderColor: color, height: 7 * scale, left: 4 * scale, top: 5 * scale, width: 7 * scale }]} />
        <View style={[styles.groupHead, { borderColor: color, height: 7 * scale, right: 4 * scale, top: 5 * scale, width: 7 * scale }]} />
        <View style={[styles.groupBody, { borderColor: color, height: 8 * scale, left: 2 * scale, top: 14 * scale, width: 9 * scale }]} />
        <View style={[styles.groupBody, { borderColor: color, height: 8 * scale, right: 2 * scale, top: 14 * scale, width: 9 * scale }]} />
        <View style={[styles.groupCenterBody, { backgroundColor: colors.elevated, borderColor: color, height: 10 * scale, left: 7 * scale, top: 12 * scale, width: 10 * scale }]} />
      </View>
    );
  }

  if (name === 'play') {
    return (
      <View
        style={[
          styles.playIcon,
          {
            borderBottomWidth: 6 * scale,
            borderLeftColor: color,
            borderLeftWidth: 10 * scale,
            borderTopWidth: 6 * scale,
          },
        ]}
      />
    );
  }

  if (name === 'plus') {
    return (
      <View style={{ alignItems: 'center', height: size, justifyContent: 'center', width: size }}>
        <View style={[styles.plusHorizontal, { backgroundColor: color, width: 12 * scale }]} />
        <View style={[styles.plusVertical, { backgroundColor: color, height: 12 * scale }]} />
      </View>
    );
  }

  if (name === 'history') {
    return (
      <View style={[styles.historyIcon, { borderColor: color, borderWidth: Math.max(1.5, 2 * scale), height: 20 * scale, width: 16 * scale }]}>
        <View style={[styles.historyLine, { backgroundColor: color, top: 5 * scale, width: 8 * scale }]} />
        <View style={[styles.historyLine, { backgroundColor: color, top: 10 * scale, width: 8 * scale }]} />
        <View style={[styles.historyLine, { backgroundColor: color, top: 15 * scale, width: 6 * scale }]} />
      </View>
    );
  }

  if (name === 'chip') {
    return (
      <View style={[styles.chipIcon, { borderColor: color, borderWidth: Math.max(1.5, 2 * scale), height: 20 * scale, width: 20 * scale }]}>
        <View style={[styles.chipCore, { borderColor: color, borderWidth: Math.max(1, 1.5 * scale), height: 8 * scale, width: 8 * scale }]} />
        <View style={[styles.chipMark, { backgroundColor: color, top: 2 * scale }]} />
        <View style={[styles.chipMark, { backgroundColor: color, bottom: 2 * scale }]} />
        <View style={[styles.chipMarkSide, { backgroundColor: color, left: 2 * scale }]} />
        <View style={[styles.chipMarkSide, { backgroundColor: color, right: 2 * scale }]} />
      </View>
    );
  }

  const fallbackText = name === 'members' ? '2' : name === 'active' ? '1' : name === 'trophy' ? '*' : 'A';
  return <Text style={[styles.iconText, { color, fontSize: size * 0.72 }]}>{fallbackText}</Text>;
};

export const IconBubble = ({ icon, tone = 'green' }: { icon: AppIconName; tone?: 'green' | 'gold' | 'muted' }) => (
  <View style={[styles.iconBubble, tone === 'gold' && styles.goldBubble, tone === 'muted' && styles.mutedBubble]}>
    <AppIcon name={icon} color={tone === 'muted' ? colors.textSecondary : colors.gold} size={22} />
  </View>
);

export const Badge = ({ label, tone = 'muted' }: BadgeProps) => (
  <View
    style={[
      styles.badge,
      tone === 'gold' && styles.goldBadge,
      tone === 'green' && styles.greenBadge,
      tone === 'danger' && styles.dangerBadge,
    ]}
  >
    <Text
      style={[
        styles.badgeText,
        tone === 'gold' && styles.goldText,
        tone === 'green' && styles.greenText,
        tone === 'danger' && styles.dangerText,
      ]}
    >
      {label}
    </Text>
  </View>
);

export const Avatar = ({ label, size = 44, tone = 'green' }: AvatarProps) => (
  <View
    style={[
      styles.avatar,
      { height: size, width: size, borderRadius: size / 2 },
      tone === 'gold' && styles.goldAvatar,
    ]}
  >
    <Text style={[styles.avatarText, { fontSize: Math.max(14, size * 0.36) }]}>{label.slice(0, 1).toUpperCase()}</Text>
  </View>
);

export const SectionHeader = ({ title, action }: { title: string; action?: ReactNode }) => (
  <View style={styles.sectionHeader}>
    <Text style={styles.sectionTitle}>{title}</Text>
    {action}
  </View>
);

export const ScreenHeader = ({ eyebrow, title, trailing }: { eyebrow?: string; title: string; trailing?: ReactNode }) => (
  <View style={styles.screenHeader}>
    <View style={styles.screenTitleWrap}>
      {eyebrow ? <Text style={styles.eyebrow}>{eyebrow}</Text> : null}
      <Text style={styles.screenTitle}>{title}</Text>
    </View>
    {trailing}
  </View>
);

export const EmptyState = ({ title, body, action }: { title: string; body: string; action?: ReactNode }) => (
  <Card style={styles.emptyState}>
    <Text style={styles.emptyTitle}>{title}</Text>
    <Text style={styles.emptyBody}>{body}</Text>
    {action}
  </Card>
);

export const ListRow = ({ title, subtitle, left, right, onPress }: RowProps) => {
  const content = (
    <>
      {left}
      <View style={styles.rowText}>
        <Text style={styles.rowTitle}>{title}</Text>
        {subtitle ? <Text style={styles.rowSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </>
  );

  if (onPress) {
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [styles.listRow, pressed && styles.pressed]}>
        {content}
      </Pressable>
    );
  }

  return <View style={styles.listRow}>{content}</View>;
};

export const Chevron = () => <Text style={styles.chevron}>{'>'}</Text>;

export const BottomTabBar = ({ items }: { items: TabItem[] }) => (
  <View style={styles.tabShell}>
    {items.map((item) => (
      <Pressable key={item.label} accessibilityRole="button" onPress={() => router.push(item.route as never)} style={styles.tabItem}>
        <View style={[styles.tabIconSlot, item.active && styles.activeTabIconSlot]}>
          <AppIcon name={item.icon} color={item.active ? colors.gold : colors.textSecondary} size={20} filled={item.active && item.icon === 'home'} />
        </View>
        <Text style={[styles.tabLabel, item.active && styles.activeTab]}>{item.label}</Text>
      </Pressable>
    ))}
  </View>
);

const styles = StyleSheet.create({
  iconBubble: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
    borderRadius: 20,
    borderWidth: 1,
    height: 40,
    justifyContent: 'center',
    width: 40,
  },
  goldBubble: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
  },
  mutedBubble: {
    backgroundColor: colors.surfaceSoft,
    borderColor: colors.border,
  },
  iconText: {
    color: colors.primary,
    fontSize: 18,
    fontWeight: '900',
  },
  badge: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    justifyContent: 'center',
    minHeight: 28,
    paddingHorizontal: 10,
  },
  goldBadge: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
  },
  greenBadge: {
    backgroundColor: colors.positiveSoft,
    borderColor: 'rgba(72, 213, 142, 0.36)',
  },
  dangerBadge: {
    backgroundColor: colors.dangerSoft,
    borderColor: 'rgba(240, 93, 69, 0.48)',
  },
  badgeText: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1.1,
    textTransform: 'uppercase',
  },
  goldText: {
    color: colors.gold,
  },
  greenText: {
    color: colors.positive,
  },
  dangerText: {
    color: colors.danger,
  },
  avatar: {
    alignItems: 'center',
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
    borderWidth: 1,
    justifyContent: 'center',
  },
  goldAvatar: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
  },
  avatarText: {
    color: colors.gold,
    fontWeight: '900',
  },
  sectionHeader: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    textTransform: 'uppercase',
  },
  screenHeader: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  screenTitleWrap: {
    flex: 1,
    paddingRight: 16,
  },
  eyebrow: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 2,
    marginBottom: 5,
    textTransform: 'uppercase',
  },
  screenTitle: {
    color: colors.text,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 0,
  },
  emptyState: {
    gap: 8,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: '800',
  },
  emptyBody: {
    color: colors.textSecondary,
    lineHeight: 20,
  },
  listRow: {
    alignItems: 'center',
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: 'row',
    gap: 12,
    minHeight: 58,
    padding: 14,
  },
  pressed: {
    opacity: 0.78,
  },
  rowText: {
    flex: 1,
    gap: 3,
  },
  rowTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: '800',
  },
  rowSubtitle: {
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
  },
  chevron: {
    color: colors.textSecondary,
    fontSize: 24,
    fontWeight: '300',
  },
  tabShell: {
    alignSelf: 'center',
    backgroundColor: colors.glassStrong,
    borderColor: colors.border,
    borderRadius: 999,
    borderWidth: 1,
    bottom: 16,
    flexDirection: 'row',
    gap: 4,
    justifyContent: 'space-between',
    maxWidth: 400,
    minHeight: 72,
    paddingHorizontal: 10,
    paddingVertical: 8,
    position: 'absolute',
    width: '92%',
  },
  tabItem: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    minHeight: 54,
  },
  tabIcon: {
    color: colors.textSecondary,
    fontSize: 18,
    fontWeight: '900',
  },
  tabLabel: {
    color: colors.textSecondary,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.2,
    marginTop: 4,
  },
  activeTab: {
    color: colors.text,
  },
  homeRoof: {
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    height: 0,
    position: 'absolute',
    width: 0,
  },
  homeBody: {
    position: 'absolute',
  },
  filledIcon: {},
  outlineIcon: {},
  calendarIcon: {
    alignSelf: 'center',
    marginTop: 2,
  },
  calendarTop: {
    left: 0,
    position: 'absolute',
    right: 0,
  },
  calendarPin: {
    borderRadius: 1,
    height: 5,
    position: 'absolute',
    width: 2,
  },
  calendarDot: {
    borderRadius: 1,
    height: 2,
    position: 'absolute',
    width: 2,
  },
  clockKnob: {
    borderRadius: 2,
    height: 4,
    position: 'absolute',
    width: 7,
  },
  clockIcon: {
    alignItems: 'center',
    borderRadius: 999,
    justifyContent: 'center',
  },
  clockHandVertical: {
    borderRadius: 1,
    position: 'absolute',
    top: 4,
    width: 2,
  },
  clockHandAngled: {
    borderRadius: 1,
    height: 2,
    position: 'absolute',
    right: 4,
    top: 9,
    transform: [{ rotate: '35deg' }],
  },
  statsIcon: {
    position: 'relative',
  },
  statsBar: {
    backgroundColor: 'transparent',
    bottom: 2,
    position: 'absolute',
  },
  accountHead: {
    borderRadius: 999,
    marginBottom: 3,
  },
  accountBody: {
    borderTopLeftRadius: 999,
    borderTopRightRadius: 999,
  },
  groupHead: {
    backgroundColor: 'transparent',
    borderRadius: 999,
    borderWidth: 2,
    position: 'absolute',
  },
  groupBody: {
    backgroundColor: 'transparent',
    borderRadius: 4,
    borderWidth: 2,
    position: 'absolute',
  },
  groupCenterBody: {
    borderRadius: 5,
    borderWidth: 2,
    position: 'absolute',
  },
  playIcon: {
    borderBottomColor: 'transparent',
    borderTopColor: 'transparent',
    height: 0,
    marginLeft: 2,
    width: 0,
  },
  plusHorizontal: {
    borderRadius: 2,
    height: 3,
    position: 'absolute',
  },
  plusVertical: {
    borderRadius: 2,
    position: 'absolute',
    width: 3,
  },
  historyIcon: {
    borderRadius: 3,
    position: 'relative',
  },
  historyLine: {
    borderRadius: 1,
    height: 2,
    left: 3,
    position: 'absolute',
  },
  chipIcon: {
    alignItems: 'center',
    borderRadius: 999,
    justifyContent: 'center',
    position: 'relative',
  },
  chipCore: {
    borderRadius: 999,
  },
  chipMark: {
    alignSelf: 'center',
    borderRadius: 1,
    height: 3,
    position: 'absolute',
    width: 5,
  },
  chipMarkSide: {
    borderRadius: 1,
    height: 5,
    position: 'absolute',
    width: 3,
  },
  tabIconSlot: {
    alignItems: 'center',
    borderRadius: 999,
    height: 30,
    justifyContent: 'center',
    width: 30,
  },
  activeTabIconSlot: {
    backgroundColor: colors.goldSoft,
    borderColor: colors.goldBorder,
    borderWidth: 1,
  },
});
