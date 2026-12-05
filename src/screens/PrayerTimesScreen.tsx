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
import {
  AlarmClock,
  MapPin,
  Moon,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import ScreenHeader from '../components/ScreenHeader';
import { PRAYERS, PrayerName } from '../api';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';
import {
  currentSlot,
  formatRemaining,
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

export default function PrayerTimesScreen() {
  const nav = useNavigation();
  const { settings } = useSettings();
  const { day, error, reload } = usePrayerTimes();
  const now = useNow(30000);

  if (error) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Prayer Times" />
        <View style={styles.center}>
          <Text style={styles.muted}>
            Could not load prayer times for {settings.city}: {error}
          </Text>
          <Pressable style={styles.btn} onPress={reload}>
            <Text style={styles.btnText}>Retry</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  if (!day) {
    return (
      <View style={styles.screen}>
        <ScreenHeader title="Prayer Times" />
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
      <ScreenHeader title="Prayer Times" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.hero}>
          <Pressable
            style={styles.loc}
            onPress={() => nav.navigate('Settings' as never)}
          >
            <MapPin size={14} color={colors.goldLight} />
            <Text style={styles.locText} numberOfLines={1}>
              {settings.city.toUpperCase()}
              {settings.country ? `, ${settings.country.toUpperCase()}` : ''}
            </Text>
          </Pressable>
          <Text style={styles.greg}>{day.gregorian}</Text>
          <Text style={styles.hijri}>
            {day.hijri.day} {day.hijri.monthEn} {day.hijri.year}
          </Text>
          <Text style={styles.hijriAr}>{day.hijri.monthAr}</Text>
          <View style={styles.nextRow}>
            <View style={styles.nextBox}>
              <Text style={styles.nextLabel}>Next · {next.name}</Text>
              <Text style={styles.nextTime}>
                {to12h(day.timings[next.name])}
              </Text>
            </View>
            <View style={styles.nextBox}>
              <Text style={styles.nextLabel}>Remaining</Text>
              <Text style={styles.nextTime}>
                {formatRemaining(next.remainingMs)}
              </Text>
            </View>
          </View>
        </View>

        <Text style={styles.section}>Today's Timetable</Text>
        {PRAYERS.map(p => {
          const Icon = ICON[p];
          const active = p === slot;
          return (
            <View key={p} style={[styles.row, active && styles.rowActive]}>
              <View style={[styles.rowIcon, active && styles.rowIconActive]}>
                <Icon size={18} color={active ? colors.white : colors.gold} />
              </View>
              <Text style={[styles.rowName, active && styles.rowNameActive]}>
                {p}
              </Text>
              {p === next.name && (
                <View style={styles.nextTag}>
                  <AlarmClock size={12} color={colors.green} />
                  <Text style={styles.nextTagText}>Next</Text>
                </View>
              )}
              <Text style={[styles.rowTime, active && styles.rowNameActive]}>
                {to12h(day.timings[p])}
              </Text>
            </View>
          );
        })}
        <Text style={styles.note}>
          {day.method ? `${day.method}. ` : ''}Change location or Asr method in
          Settings.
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
  loc: { flexDirection: 'row', alignItems: 'center', gap: 6 },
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
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
  },
  rowActive: { backgroundColor: colors.sage, borderColor: colors.sage },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconActive: { backgroundColor: 'rgba(255,255,255,0.2)' },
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
