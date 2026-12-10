import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import {
  AlarmClock,
  CalendarDays,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import { monthShort, tr } from '../i18n';
import Halo from '../components/Halo';
import ScreenHeader from '../components/ScreenHeader';
import { PRAYERS, PrayerName } from '../api';
import type { RootStackParamList } from '../navigation';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';
import {
  currentSlot,
  formatCountdown,
  nextPrayer,
  to12h,
  useNow,
} from '../time';
import { usePrayerTimes } from '../usePrayerTimes';

const ICON: Record<PrayerName, typeof Sun> = {
  Fajr: Moon,
  Sunrise: Sunrise,
  Dhuhr: Sun,
  Asr: Sun,
  Maghrib: Sunset,
  Isha: Moon,
};

type RowState = { pressed: boolean; hovered?: boolean };

export default function PrayerTimesScreen() {
  const nav = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { settings } = useSettings();
  const { day, error, reload } = usePrayerTimes();
  const now = useNow(1000);

  if (error) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title={tr('Prayer Times')} />
        <View style={styles.center}>
          <Text style={styles.muted}>
            {tr('Could not load prayer times for {city}: {error}', {
              city: tr(settings.city),
              error,
            })}
          </Text>
          <Pressable style={styles.btn} onPress={reload}>
            <Text style={styles.btnText}>{tr('Retry')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  if (!day) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title={tr('Prayer Times')} />
        <ActivityIndicator
          style={styles.center}
          color={colors.green}
          size="large"
        />
      </View>
    );
  }

  const next = nextPrayer(day, now);
  const slot = currentSlot(day, now);

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Prayer Times')} />
      <ScrollView contentContainerStyle={styles.content}>
        <Pressable
          style={({ pressed }) => [styles.hero, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityHint={tr('Calendar')}
          onPress={() => nav.navigate('Calendar')}
        >
          <View style={styles.heroCalendar}>
            <CalendarDays size={20} color={colors.goldLight} />
          </View>
          <Pressable
            style={styles.loc}
            onPress={() => nav.navigate('Tabs', { screen: 'Settings' })}
          >
            <MapPin size={14} color={colors.goldLight} />
            <Text style={styles.locText} numberOfLines={1}>
              {tr(settings.city).toUpperCase()}
              {settings.country ? `, ${settings.country.toUpperCase()}` : ''}
            </Text>
          </Pressable>
          <Text style={styles.greg}>{`${now.getDate()} ${monthShort(
            now.getMonth(),
          )} ${now.getFullYear()}`}</Text>
          <Text style={styles.hijri}>
            {day.hijri.day} {tr(day.hijri.monthEn)} {day.hijri.year}
          </Text>
          <Text style={styles.hijriAr}>{day.hijri.monthAr}</Text>
          <View style={styles.nextRow}>
            <View style={styles.nextBox}>
              <Text style={styles.nextLabel}>
                {tr('Next')} · {tr(next.name)}
              </Text>
              <Text
                style={styles.nextTime}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {to12h(day.timings[next.name])}
              </Text>
            </View>
            <View style={styles.nextBox}>
              <Text style={styles.nextLabel}>{tr('Remaining')}</Text>
              <Text
                style={styles.nextTime}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatCountdown(next.remainingMs)}
              </Text>
            </View>
          </View>
        </Pressable>

        <Text style={styles.section}>{tr("Today's Timetable")}</Text>
        {PRAYERS.map(p => {
          const Icon = ICON[p];
          const active = p === slot;
          return (
            <Pressable
              key={p}
              style={({ pressed, hovered }: RowState) => [
                styles.row,
                active && styles.rowActive,
                (pressed || hovered) && styles.rowHover,
              ]}
            >
              {active ? (
                <Halo size={40} color={colors.green}>
                  <Icon size={18} color={colors.goldLight} />
                </Halo>
              ) : (
                <View style={styles.rowIcon}>
                  <Icon size={18} color={colors.gold} />
                </View>
              )}
              <Text style={[styles.rowName, active && styles.rowNameActive]}>
                {tr(p)}
              </Text>
              {p === next.name && (
                <View style={styles.nextTag}>
                  <AlarmClock size={12} color={colors.green} />
                  <Text style={styles.nextTagText}>{tr('Next')}</Text>
                </View>
              )}
              <Text style={[styles.rowTime, active && styles.rowNameActive]}>
                {to12h(day.timings[p])}
              </Text>
            </Pressable>
          );
        })}
        <Text style={styles.note}>
          {day.method ? `${day.method}. ` : ''}
          {tr('Change location or Asr method in Settings.')}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  muted: { color: colors.muted, textAlign: 'center', marginBottom: 12 },
  btn: {
    backgroundColor: colors.green,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  btnText: { color: colors.white, fontWeight: '700' },
  content: { padding: 16, paddingBottom: 120, gap: 10 },
  hero: {
    backgroundColor: colors.green,
    borderRadius: radius.lg,
    padding: 20,
    ...shadow,
  },
  pressed: { opacity: 0.92, transform: [{ scale: 0.98 }] },
  heroCalendar: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loc: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 44 },
  locText: {
    color: colors.goldLight,
    fontWeight: '800',
    letterSpacing: 1.5,
    fontSize: 12,
  },
  greg: { color: 'rgba(255,255,255,0.8)', marginTop: 10 },
  hijri: {
    color: colors.white,
    fontSize: 26,
    fontStyle: 'italic',
    fontWeight: '600',
    marginTop: 2,
  },
  hijriAr: { color: colors.goldLight, fontSize: 18, marginTop: 2 },
  nextRow: { flexDirection: 'row', gap: 10, marginTop: 16 },
  nextBox: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 14,
    padding: 12,
  },
  nextLabel: { color: 'rgba(255,255,255,0.75)', fontSize: 12 },
  nextTime: {
    color: colors.white,
    fontSize: 24,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
    marginTop: 4,
  },
  section: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: 34,
    borderWidth: 1,
    borderColor: colors.border,
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 20,
  },
  rowActive: { backgroundColor: colors.sage, borderColor: colors.sage },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowHover: { borderColor: colors.gold, transform: [{ scale: 1.03 }] },
  rowName: { flex: 1, fontSize: 16, fontWeight: '700', color: colors.text },
  rowNameActive: { color: colors.white },
  rowTime: { fontSize: 16, fontWeight: '700', color: colors.green },
  nextTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.sand,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  nextTagText: { fontSize: 11, color: colors.green, fontWeight: '700' },
  note: {
    color: colors.muted,
    fontSize: 12,
    textAlign: 'center',
    marginTop: 8,
  },
});
