import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock, Compass, House, Settings } from 'lucide-react-native';
import { tr } from '../i18n';
import { colors, shadow } from '../theme';

const ICONS: Record<string, typeof House> = {
  Home: House,
  Prayers: Clock,
  Qibla: Compass,
  Settings: Settings,
};

/** Floating bar with an orange "القرآن" pill in the middle, as in the design. */
export default function TabBar({ state, navigation }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.wrap, { paddingBottom: Math.max(insets.bottom, 12) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const onPress = () => {
            const e = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !e.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          if (route.name === 'Quran') {
            return (
              <Pressable
                key={route.key}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={tr('Quran')}
                style={[styles.quranPill, focused && styles.quranPillActive]}
              >
                <Text style={styles.quranText}>القرآن</Text>
              </Pressable>
            );
          }

          const Icon = ICONS[route.name];
          return (
            <Pressable
              key={route.key}
              onPress={onPress}
              accessibilityRole="button"
              accessibilityLabel={tr(route.name)}
              style={styles.item}
            >
              <View
                // a fresh view per state: Android loses the rounded corners when
                // the background is added to an existing one
                key={focused ? 'on' : 'off'}
                style={[styles.iconBubble, focused && styles.iconBubbleActive]}
              >
                <Icon
                  size={22}
                  color={focused ? colors.white : colors.muted}
                  strokeWidth={2}
                />
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.card,
    borderRadius: 30,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  item: { flex: 1, alignItems: 'center' },
  iconBubble: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBubbleActive: { backgroundColor: colors.orange },
  quranPill: {
    backgroundColor: colors.orange,
    borderRadius: 24,
    paddingHorizontal: 22,
    height: 48,
    justifyContent: 'center',
    marginHorizontal: 4,
    opacity: 0.9,
  },
  quranPillActive: { opacity: 1, backgroundColor: '#E8901C' },
  quranText: { color: colors.white, fontSize: 20, fontWeight: '700' },
});
