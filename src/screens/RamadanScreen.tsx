import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  ChevronDown,
  ChevronUp,
  MapPin,
  Moon,
  Sunrise,
  Sunset,
} from 'lucide-react-native';
import { isRtl, tr, weekdayName } from '../i18n';
import ScreenHeader from '../components/ScreenHeader';
import { fetchRamadan, RamadanDay } from '../api';
import type { Fiqh } from '../prayerCalc';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';
import { formatRemaining, to12h, useNow } from '../time';
import { usePrayerPlace, usePrayerTimes } from '../usePrayerTimes';

const FIQHS: Fiqh[] = ['hanafi', 'jafria'];

const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

function at(hhmm: string, day: Date) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(day);
  d.setHours(h, m, 0, 0);
  return d;
}

export default function RamadanScreen() {
  const { settings, update } = useSettings();
  const { day: today } = usePrayerTimes();
  const place = usePrayerPlace();
  const now = useNow(30000);
  const [days, setDays] = useState<RamadanDay[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(false);
  const fiqh = settings.ramadanFiqh;
  const listRef = useRef<FlatList<RamadanDay>>(null);

  // This year's Ramadan, or next year's once this one has passed.
  const hijriYear = today
    ? Number(today.hijri.year) + (today.hijri.month > 9 ? 1 : 0)
    : null;

  useEffect(() => {
    if (!hijriYear) {
      return;
    }
    let stale = false;
    setError(null);
    fetchRamadan(place, hijriYear, fiqh).then(
      d => !stale && setDays(d),
      e => !stale && setError(String(e.message ?? e)),
    );
    return () => {
      stale = true;
    };
  }, [hijriYear, place, fiqh]);

  const status = useMemo(() => {
    if (!days?.length) {
      return null;
    }
    const todayRow = days.find(d => sameDay(d.date, now));
    if (todayRow) {
      const sehri = at(todayRow.sehri, todayRow.date);
      const iftar = at(todayRow.iftar, todayRow.date);
      const next =
        now < sehri
          ? {
              label: 'Sehri ends in {time}',
              ms: sehri.getTime() - now.getTime(),
            }
          : now < iftar
          ? { label: 'Iftar in {time}', ms: iftar.getTime() - now.getTime() }
          : null;
      return {
        row: todayRow,
        badge: tr('Day {n} of Ramadan', { n: todayRow.day }),
        next,
      };
    }
    const first = days[0];
    if (now < first.date) {
      const d = Math.ceil((first.date.getTime() - now.getTime()) / 86400000);
      return {
        row: first,
        badge:
          d === 1
            ? tr('Ramadan starts in 1 day')
            : tr('Ramadan starts in {n} days', { n: d }),
        next: null,
      };
    }
    return {
      row: days[days.length - 1],
      badge: tr('Ramadan has ended'),
      next: null,
    };
  }, [days, now]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title={tr('Ramadan Calendar')} back />
      {error ? (
        <Text style={styles.muted}>
          {tr('Could not load the Ramadan timetable: {error}', { error })}
        </Text>
      ) : !days || !status ? (
        <ActivityIndicator
          style={styles.loading}
          color={colors.green}
          size="large"
        />
      ) : (
        <FlatList
          ref={listRef}
          data={days}
          keyExtractor={d => d.gregorian}
          contentContainerStyle={styles.content}
          ListHeaderComponent={
            <>
              <View style={styles.seg}>
                {FIQHS.map(f => (
                  <Pressable
                    key={f}
                    accessibilityRole="button"
                    accessibilityState={{ selected: fiqh === f }}
                    onPress={() => update({ ramadanFiqh: f })}
                    style={[styles.segItem, fiqh === f && styles.segOn]}
                  >
                    <Text
                      style={[styles.segText, fiqh === f && styles.segTextOn]}
                    >
                      {f === 'hanafi' ? tr('Fiqa Hanafi') : tr('Fiqa Jafria')}
                    </Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.hero}>
                <View style={styles.loc}>
                  <MapPin size={14} color={colors.goldLight} />
                  <Text style={styles.locText}>
                    {tr(settings.city).toUpperCase()}
                  </Text>
                </View>
                <Text style={styles.heroDate}>
                  {weekdayName(status.row.date.getDay())},{' '}
                  {status.row.gregorian}
                </Text>
                <View style={styles.heroTitleRow}>
                  <Text style={styles.heroTitle}>
                    {tr('Ramadan')} - {hijriYear}
                  </Text>
                  <Moon
                    size={44}
                    color={colors.goldLight}
                    fill="rgba(233,207,140,0.25)"
                  />
                </View>
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{status.badge}</Text>
                </View>
                <View style={styles.boxes}>
                  <View style={styles.box}>
                    <View style={styles.boxLabelRow}>
                      <Sunrise size={14} color={colors.goldLight} />
                      <Text style={styles.boxLabel}>{tr('Sehri')}</Text>
                    </View>
                    <Text style={styles.boxTime}>
                      {to12h(status.row.sehri)}
                    </Text>
                  </View>
                  <View style={styles.box}>
                    <View style={styles.boxLabelRow}>
                      <Sunset size={14} color={colors.goldLight} />
                      <Text style={styles.boxLabel}>{tr('Iftar')}</Text>
                    </View>
                    <Text style={styles.boxTime}>
                      {to12h(status.row.iftar)}
                    </Text>
                  </View>
                </View>
                {status.next && (
                  <Text style={styles.countdown}>
                    {tr(status.next.label, {
                      time: formatRemaining(status.next.ms),
                    })}
                  </Text>
                )}
                <Pressable
                  style={styles.more}
                  onPress={() => setExpanded(e => !e)}
                >
                  <Text style={[styles.moreText, isRtl() && styles.joined]}>
                    {expanded ? tr('SHOW LESS') : tr('SHOW MORE')}
                  </Text>
                  {expanded ? (
                    <ChevronUp size={14} color={colors.white} />
                  ) : (
                    <ChevronDown size={14} color={colors.white} />
                  )}
                </Pressable>
                {expanded && (
                  <Text style={styles.note}>
                    {status.row.jafria === 'tenMinutes'
                      ? tr(
                          'Fiqa Jafria: Sehri ends 10 minutes earlier and Iftar is 10 minutes later than Fiqa Hanafi.',
                        )
                      : tr(
                          'Sehri time is the start of Fajr — stop eating a few minutes before it.',
                        )}{' '}
                    {today?.method
                      ? `${tr('Calculation: {method}.', {
                          method:
                            status.row.jafria === 'qum'
                              ? 'Shia Ithna-Ashari, Leva Institute, Qum'
                              : today.method,
                        })} `
                      : ''}
                    {tr(
                      'The actual start of Ramadan depends on moon sighting and may differ by a day.',
                    )}
                  </Text>
                )}
              </View>
              <Text style={styles.section}>
                {tr('Complete Ramadan Timetable')}
              </Text>
            </>
          }
          renderItem={({ item }) => {
            const isToday = sameDay(item.date, now);
            return (
              <View style={[styles.row, isToday && styles.rowToday]}>
                <View style={styles.rowDate}>
                  <Text style={styles.weekday}>
                    {weekdayName(item.date.getDay()).toUpperCase()}
                  </Text>
                  <Text style={styles.small}>{item.gregorian.slice(0, 5)}</Text>
                </View>
                <View style={styles.flex}>
                  <Text style={styles.rowTitle}>
                    {String(item.day).padStart(2, '0')} {tr('Ramadan')}
                  </Text>
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.time}>
                    {to12h(item.sehri).replace(/ [AP]M/, '')}
                  </Text>
                  <Text style={styles.small}>{tr('Sehri')}</Text>
                </View>
                <View style={styles.timeCol}>
                  <Text style={styles.time}>
                    {to12h(item.iftar).replace(/ [AP]M/, '')}
                  </Text>
                  <Text style={styles.small}>{tr('Iftar')}</Text>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  loading: { marginTop: 60 },
  muted: { color: colors.muted, textAlign: 'center', margin: 24 },
  content: { padding: 16, paddingBottom: 40, gap: 8 },
  flex: { flex: 1 },
  seg: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 4,
    marginBottom: 12,
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderRadius: radius.md - 4,
  },
  segOn: { backgroundColor: colors.green },
  segText: {
    alignSelf: 'stretch',
    textAlign: 'center',
    fontWeight: '700',
    color: colors.text,
  },
  segTextOn: { color: colors.white },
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
  heroDate: { color: 'rgba(255,255,255,0.85)', marginTop: 10 },
  heroTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroTitle: {
    color: colors.white,
    fontSize: 30,
    fontStyle: 'italic',
    fontWeight: '600',
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 6,
  },
  badgeText: { color: colors.white, fontSize: 12, fontWeight: '700' },
  boxes: { flexDirection: 'row', gap: 10, marginTop: 16 },
  box: {
    flex: 1,
    borderRadius: 14,
    padding: 14,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  boxLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  boxLabel: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },
  boxTime: {
    color: colors.white,
    fontSize: 26,
    fontWeight: '700',
    marginTop: 6,
  },
  countdown: {
    color: colors.goldLight,
    textAlign: 'center',
    marginTop: 12,
    fontWeight: '700',
  },
  more: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  // wide spacing would pull joined Urdu/Arabic letters apart
  joined: { letterSpacing: 0 },
  moreText: {
    color: colors.white,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  note: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 12,
    marginTop: 12,
    lineHeight: 18,
  },
  section: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 10,
    marginBottom: 2,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  rowToday: { backgroundColor: colors.sand, borderColor: colors.sandDark },
  rowDate: { width: 44 },
  weekday: { color: colors.gold, fontWeight: '800' },
  rowTitle: { fontWeight: '700', color: colors.text, fontSize: 15 },
  small: { fontSize: 11, color: colors.muted },
  timeCol: { alignItems: 'center', width: 54 },
  time: { fontWeight: '800', color: colors.text, fontSize: 16 },
});
