import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react-native';
import { fetchPrayerTimes, PrayerDay, PRAYERS } from '../api';
import { useReduceMotion } from '../components/Halo';
import ScreenHeader from '../components/ScreenHeader';
import { Hijri, hijriOf, HIJRI_MONTHS, islamicEvent } from '../hijri';
import { monthName, tr, weekdayName } from '../i18n';
import { useSettings } from '../settings';
import { colors, radius, shadow } from '../theme';
import { to12h, useNow } from '../time';
import { usePrayerPlace } from '../usePrayerTimes';

type Day = { date: Date; key: string; hijri: Hijri; event?: string };

const FRIDAY = 5;

function monthDays(year: number, month: number): Day[] {
  const count = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: count }, (_, i) => {
    // noon, so that clock changes never move it to another day
    const date = new Date(year, month, i + 1, 12);
    const hijri = hijriOf(date);
    return {
      date,
      key: date.toDateString(),
      hijri,
      event: islamicEvent(hijri),
    };
  });
}

/** the days in rows of a week, Sunday first, with gaps at either end */
function weeksOf(days: Day[]): (Day | null)[][] {
  const cells: (Day | null)[] = [
    ...Array(days[0].date.getDay()).fill(null),
    ...days,
  ];
  while (cells.length % 7) {
    cells.push(null);
  }
  return Array.from({ length: cells.length / 7 }, (_, i) =>
    cells.slice(i * 7, i * 7 + 7),
  );
}

const hijriMonth = (h: Hijri) => tr(HIJRI_MONTHS[h.month - 1].en);

/** "Jumada al-akhirah – Rajab 1448", the Hijri months a month runs across */
function hijriSpan(days: Day[]) {
  const a = days[0].hijri;
  const b = days[days.length - 1].hijri;
  const end = `${hijriMonth(b)} ${b.year}`;
  if (a.month === b.month) {
    return end;
  }
  return a.year === b.year
    ? `${hijriMonth(a)} – ${end}`
    : `${hijriMonth(a)} ${a.year} – ${end}`;
}

export default function CalendarScreen() {
  const { settings } = useSettings();
  const place = usePrayerPlace();
  const reduce = useReduceMotion();
  const today = useNow(30000).toDateString();
  const [selected, setSelected] = useState(() => new Date());
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const days = useMemo(() => monthDays(month.year, month.month), [month]);
  const weeks = useMemo(() => weeksOf(days), [days]);
  const events = days.filter(d => d.event);

  const slide = useRef(new Animated.Value(0)).current;
  const pop = useRef(new Animated.Value(1)).current;

  const show = (date: Date) => {
    const diff =
      (date.getFullYear() - month.year) * 12 + date.getMonth() - month.month;
    if (!diff) {
      return;
    }
    setMonth({ year: date.getFullYear(), month: date.getMonth() });
    if (!reduce) {
      slide.setValue(Math.sign(diff));
      Animated.spring(slide, {
        toValue: 0,
        friction: 9,
        tension: 70,
        useNativeDriver: true,
      }).start();
    }
  };
  const select = (date: Date) => {
    show(date);
    setSelected(date);
    if (!reduce) {
      pop.setValue(0.5);
      Animated.spring(pop, {
        toValue: 1,
        friction: 4,
        tension: 90,
        useNativeDriver: true,
      }).start();
    }
  };
  const step = (n: number) => show(new Date(month.year, month.month + n, 1));

  const selectedKey = selected.toDateString();
  const [times, setTimes] = useState<PrayerDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let stale = false;
    setError(null);
    fetchPrayerTimes(place, new Date(selectedKey)).then(
      t => !stale && setTimes(t),
      e => !stale && setError(String(e.message ?? e)),
    );
    return () => {
      stale = true;
    };
  }, [place, selectedKey]);

  const hijri = hijriOf(selected);
  const event = islamicEvent(hijri);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={tr('Calendar')}
        back
        right={
          <Pressable
            hitSlop={10}
            style={styles.todayBtn}
            accessibilityRole="button"
            onPress={() => select(new Date())}
          >
            <Text style={styles.todayText} numberOfLines={1}>
              {tr('Today')}
            </Text>
          </Pressable>
        }
      />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.card}>
          <View style={styles.monthRow}>
            <Pressable
              hitSlop={10}
              style={styles.arrow}
              accessibilityRole="button"
              accessibilityLabel={tr('Previous month')}
              onPress={() => step(-1)}
            >
              <ChevronLeft size={22} color={colors.green} />
            </Pressable>
            <View style={styles.monthTitle}>
              <Text style={styles.month}>
                {monthName(month.month)} {month.year}
              </Text>
              <Text style={styles.hijriMonth}>{hijriSpan(days)}</Text>
            </View>
            <Pressable
              hitSlop={10}
              style={styles.arrow}
              accessibilityRole="button"
              accessibilityLabel={tr('Next month')}
              onPress={() => step(1)}
            >
              <ChevronRight size={22} color={colors.green} />
            </Pressable>
          </View>

          <View style={styles.week}>
            {[0, 1, 2, 3, 4, 5, 6].map(d => (
              <Text
                key={d}
                style={[styles.weekday, d === FRIDAY && styles.friday]}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {weekdayName(d)}
              </Text>
            ))}
          </View>

          <Animated.View
            style={{
              opacity: slide.interpolate({
                inputRange: [-1, 0, 1],
                outputRange: [0, 1, 0],
                extrapolate: 'clamp',
              }),
              transform: [
                {
                  translateX: slide.interpolate({
                    inputRange: [-1, 1],
                    outputRange: [-60, 60],
                  }),
                },
              ],
            }}
          >
            {weeks.map((week, w) => (
              <View key={w} style={styles.week}>
                {week.map((d, i) => {
                  if (!d) {
                    return <View key={i} style={styles.cell} />;
                  }
                  const on = d.key === selectedKey;
                  return (
                    <Pressable
                      key={i}
                      style={styles.cell}
                      accessibilityRole="button"
                      accessibilityState={{ selected: on }}
                      accessibilityLabel={`${d.date.getDate()} ${monthName(
                        month.month,
                      )}, ${d.hijri.day} ${hijriMonth(d.hijri)}${
                        d.event ? `, ${tr(d.event)}` : ''
                      }`}
                      onPress={() => select(d.date)}
                    >
                      {on && (
                        <Animated.View
                          style={[
                            styles.round,
                            styles.roundOn,
                            { transform: [{ scale: pop }] },
                          ]}
                        />
                      )}
                      {d.key === today && (
                        <View style={[styles.round, styles.roundToday]} />
                      )}
                      <Text
                        style={[
                          styles.date,
                          i === FRIDAY && styles.friday,
                          on && styles.dateOn,
                        ]}
                      >
                        {d.date.getDate()}
                      </Text>
                      <Text style={[styles.hijriDate, on && styles.hijriOn]}>
                        {d.hijri.day}
                      </Text>
                      {d.event && <View style={styles.dot} />}
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </Animated.View>
        </View>

        <View style={styles.detail}>
          <Text style={styles.detailGreg}>
            {weekdayName(selected.getDay())} · {selected.getDate()}{' '}
            {monthName(selected.getMonth())} {selected.getFullYear()}
          </Text>
          <Text style={styles.detailHijri}>
            {hijri.day} {hijriMonth(hijri)} {hijri.year} {tr('AH')}
          </Text>
          {event && (
            <View style={styles.eventPill}>
              <Star size={13} color={colors.green} fill={colors.green} />
              <Text style={styles.eventPillText}>{tr(event)}</Text>
            </View>
          )}
          <View style={styles.rule} />
          {error ? (
            <Text style={styles.detailGreg}>
              {tr('Could not load prayer times for {city}: {error}', {
                city: tr(settings.city),
                error,
              })}
            </Text>
          ) : !times ? (
            <ActivityIndicator color={colors.goldLight} />
          ) : (
            <View style={styles.times}>
              {PRAYERS.map(p => (
                <View key={p} style={styles.time}>
                  <Text style={styles.timeName}>{tr(p)}</Text>
                  <Text style={styles.timeValue}>
                    {to12h(times.timings[p])}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {events.length > 0 && (
          <Text style={styles.section}>{tr('Islamic dates this month')}</Text>
        )}
        {events.map(d => (
          <Pressable
            key={d.key}
            style={styles.event}
            accessibilityRole="button"
            onPress={() => select(d.date)}
          >
            <View style={styles.eventDay}>
              <Text style={styles.eventDayText}>{d.date.getDate()}</Text>
            </View>
            <View style={styles.flex}>
              <Text style={styles.eventName}>{tr(d.event!)}</Text>
              <Text style={styles.eventSub}>
                {d.hijri.day} {hijriMonth(d.hijri)} {d.hijri.year}
              </Text>
            </View>
          </Pressable>
        ))}
        <Text style={styles.note}>
          {tr('Islamic dates depend on moon sighting and may differ by a day.')}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  flex: { flex: 1 },
  content: { padding: 16, paddingBottom: 40, gap: 12 },
  todayBtn: {
    backgroundColor: colors.sageLight,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  todayText: { color: colors.green, fontSize: 13, fontWeight: '700' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    overflow: 'hidden',
  },
  monthRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthTitle: { flex: 1, alignItems: 'center', paddingHorizontal: 6 },
  month: { fontSize: 18, fontWeight: '800', color: colors.text },
  hijriMonth: {
    fontSize: 13,
    color: colors.muted,
    marginTop: 2,
    textAlign: 'center',
  },
  week: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
    color: colors.muted,
    paddingVertical: 4,
  },
  friday: { color: '#2F7A5F' },
  cell: {
    flex: 1,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  round: {
    position: 'absolute',
    alignSelf: 'center',
    top: 4,
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  roundOn: { backgroundColor: colors.green },
  roundToday: { borderWidth: 2, borderColor: colors.gold },
  date: { fontSize: 16, fontWeight: '700', color: colors.text },
  dateOn: { color: colors.white },
  hijriDate: { fontSize: 10, color: colors.muted, marginTop: -2 },
  hijriOn: { color: colors.goldLight },
  dot: {
    position: 'absolute',
    top: 4,
    alignSelf: 'center',
    marginLeft: 30,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.orange,
  },
  detail: {
    backgroundColor: colors.green,
    borderRadius: radius.lg,
    padding: 18,
    ...shadow,
  },
  detailGreg: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
  detailHijri: {
    color: colors.white,
    fontSize: 22,
    fontWeight: '700',
    marginTop: 2,
  },
  eventPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    backgroundColor: colors.goldLight,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 10,
  },
  eventPillText: { color: colors.green, fontSize: 13, fontWeight: '800' },
  rule: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.18)',
    marginVertical: 14,
  },
  times: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 12 },
  time: { width: '33%' },
  timeName: { color: colors.goldLight, fontSize: 12, fontWeight: '600' },
  timeValue: {
    color: colors.white,
    fontSize: 15,
    fontWeight: '700',
    marginTop: 2,
  },
  section: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.text,
    marginTop: 6,
  },
  event: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
  },
  eventDay: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.sand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventDayText: { fontSize: 16, fontWeight: '800', color: colors.green },
  eventName: { fontSize: 15, fontWeight: '700', color: colors.text },
  eventSub: { fontSize: 12, color: colors.muted, marginTop: 2 },
  note: { fontSize: 12, color: colors.muted, textAlign: 'center' },
});
