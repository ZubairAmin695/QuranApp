import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  Clock,
  FileText,
  Flame,
  Minus,
  Plus,
  Trophy,
  X,
} from 'lucide-react-native';
import { monthName, monthShort, tr, weekdayLetter, weekdayName } from '../i18n';
import ReportSheet from '../components/ReportSheet';
import ScreenHeader from '../components/ScreenHeader';
import {
  ActivityRings,
  BarChart,
  HBar,
  Legend,
  MonthHeatmap,
  Ring,
} from '../components/Charts';
import { JUZ } from '../juz';
import { TOTAL_PAGES } from '../mushaf';
import type { RootStackParamList, TrackerTab } from '../navigation';
import { colors, radius, shadow } from '../theme';
import { to12h } from '../time';
import {
  addDays,
  DayLog,
  dayKey,
  keyToDate,
  pagesCount,
  prayedCount,
  PStatus,
  Salah,
  SALAH,
  streaks,
  tasbihCount,
  useTracker,
} from '../tracker';
import { usePrayerTimes } from '../usePrayerTimes';

type Props = NativeStackScreenProps<RootStackParamList, 'Tracker'>;

const C = {
  ontime: '#2F8F62',
  late: colors.gold,
  missed: '#C8553D',
  namaz: '#2F8F62',
  quran: colors.gold,
  tasbih: '#8A5A2B',
  ringNamaz: '#7FD1A8',
  ringQuran: colors.goldLight,
  ringTasbih: colors.orange,
};

const TABS: { key: TrackerTab; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'namaz', label: 'Namaz' },
  { key: 'quran', label: 'Quran' },
  { key: 'tasbih', label: 'Tasbih' },
];

type Range = 'week' | 'month';

/** the days a chart covers: the last 7, or this calendar month so far */
function rangeDays(range: Range): Date[] {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (range === 'week') {
    return Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  }
  return Array.from(
    { length: today.getDate() },
    (_, i) => new Date(today.getFullYear(), today.getMonth(), i + 1),
  );
}

const barLabel = (d: Date, range: Range) =>
  range === 'week'
    ? weekdayLetter(d.getDay())
    : d.getDate() === 1 || d.getDate() % 5 === 0
    ? String(d.getDate())
    : '';

const shortDate = (d: Date) => `${d.getDate()} ${monthShort(d.getMonth())}`;

export default function TrackerScreen({ route, navigation }: Props) {
  const [tab, setTab] = useState<TrackerTab>(route.params?.tab ?? 'today');
  const [range, setRange] = useState<Range>('week');
  const [date, setDate] = useState(dayKey());
  const [report, setReport] = useState(false);

  return (
    <View style={styles.screen}>
      <ScreenHeader
        title={tr('My Progress')}
        back
        right={
          <Pressable
            hitSlop={10}
            style={styles.reportBtn}
            onPress={() => setReport(true)}
            accessibilityLabel={tr('Create a PDF report')}
          >
            <FileText size={16} color={colors.white} />
            <Text style={styles.reportBtnText}>{tr('Report')}</Text>
          </Pressable>
        }
      />
      <ReportSheet visible={report} onClose={() => setReport(false)} />
      <View style={styles.tabs}>
        {TABS.map(t => (
          <Pressable
            key={t.key}
            onPress={() => setTab(t.key)}
            style={[styles.tab, tab === t.key && styles.tabOn]}
          >
            <Text style={[styles.tabText, tab === t.key && styles.tabTextOn]}>
              {tr(t.label)}
            </Text>
          </Pressable>
        ))}
      </View>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {tab === 'today' && (
          <TodayTab
            date={date}
            setDate={setDate}
            openQuran={() => navigation.navigate('Mushaf')}
            openTasbih={() => navigation.navigate('Tasbih')}
          />
        )}
        {tab === 'namaz' && (
          <NamazTab
            range={range}
            setRange={setRange}
            editDay={d => {
              setDate(dayKey(d));
              setTab('today');
            }}
          />
        )}
        {tab === 'quran' && (
          <QuranTab
            range={range}
            setRange={setRange}
            openQuran={() => navigation.navigate('Mushaf')}
          />
        )}
        {tab === 'tasbih' && (
          <TasbihTab
            range={range}
            setRange={setRange}
            openTasbih={() => navigation.navigate('Tasbih')}
          />
        )}
      </ScrollView>
    </View>
  );
}

/* ───────────────────────── shared bits ───────────────────────── */

function Card({
  title,
  right,
  children,
  style,
}: {
  title?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  style?: object;
}) {
  return (
    <View style={[styles.card, style]}>
      {(title || right) && (
        <View style={styles.cardHead}>
          {title ? <Text style={styles.cardTitle}>{title}</Text> : <View />}
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

function RangeToggle({
  range,
  setRange,
}: {
  range: Range;
  setRange: (r: Range) => void;
}) {
  return (
    <View style={styles.toggle}>
      {(['week', 'month'] as const).map(r => (
        <Pressable
          key={r}
          onPress={() => setRange(r)}
          style={[styles.toggleBtn, range === r && styles.toggleOn]}
        >
          <Text style={[styles.toggleText, range === r && styles.toggleTextOn]}>
            {r === 'week' ? tr('Week') : tr('Month')}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function Stat({
  value,
  label,
  color = colors.green,
}: {
  value: string | number;
  label: string;
  color?: string;
}) {
  return (
    <View style={styles.stat}>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

function StreakCard({
  Icon,
  color,
  title,
  current,
  best,
  unit = [tr('day'), tr('days')],
  bestLabel = tr('Best'),
}: {
  Icon: typeof Flame;
  color: string;
  title: string;
  current: number;
  best: number;
  unit?: [string, string];
  bestLabel?: string;
}) {
  return (
    <View style={styles.streak}>
      <View style={[styles.streakIcon, { backgroundColor: `${color}22` }]}>
        <Icon size={18} color={color} />
      </View>
      <Text style={styles.streakNum}>
        {current}
        <Text style={styles.streakUnit}>
          {' '}
          {current === 1 ? unit[0] : unit[1]}
        </Text>
      </Text>
      <Text style={styles.streakTitle}>{title}</Text>
      <Text style={styles.streakBest}>
        {bestLabel} {best}
      </Text>
    </View>
  );
}

function Chips<T extends number>({
  options,
  value,
  onChange,
  format = String,
}: {
  options: T[];
  value: T;
  onChange: (v: T) => void;
  format?: (v: T) => string;
}) {
  return (
    <View style={styles.chips}>
      {options.map(o => (
        <Pressable
          key={o}
          onPress={() => onChange(o)}
          style={[styles.chip, o === value && styles.chipOn]}
        >
          <Text style={[styles.chipText, o === value && styles.chipTextOn]}>
            {format(o)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const namazOk = (d?: DayLog) => prayedCount(d) === 5;

/* ───────────────────────── Today ───────────────────────── */

function TodayTab({
  date,
  setDate,
  openQuran,
  openTasbih,
}: {
  date: string;
  setDate: (k: string) => void;
  openQuran: () => void;
  openTasbih: () => void;
}) {
  const t = useTracker();
  const { day: times } = usePrayerTimes();
  const todayK = dayKey();
  const log = t.days[todayK];
  const prayed = prayedCount(log);
  const pages = pagesCount(log);
  const tas = tasbihCount(log);

  const sNamaz = useMemo(() => streaks(t.days, namazOk), [t.days]);
  const sQuran = useMemo(
    () => streaks(t.days, d => pagesCount(d) > 0),
    [t.days],
  );
  const sTasbih = useMemo(
    () => streaks(t.days, d => tasbihCount(d) >= t.goals.tasbih),
    [t.days, t.goals.tasbih],
  );

  const week = Array.from({ length: 7 }, (_, i) => addDays(new Date(), i - 6));
  const selected = keyToDate(date);
  const isToday = date === todayK;
  const now = new Date();
  const started = (s: Salah) => {
    if (!isToday || !times) {
      return true;
    }
    const [h, m] = times.timings[s].split(':').map(Number);
    return now.getHours() * 60 + now.getMinutes() >= h * 60 + m;
  };
  const dayLog = t.days[date];

  return (
    <>
      {/* rings */}
      <View style={styles.hero}>
        <ActivityRings
          size={150}
          rings={[
            { progress: prayed / 5, color: C.ringNamaz },
            { progress: pages / t.goals.pages, color: C.ringQuran },
            { progress: tas / t.goals.tasbih, color: C.ringTasbih },
          ]}
        />
        <View style={styles.heroLegend}>
          <Text style={styles.heroTitle}>{tr('Today')}</Text>
          <RingRow
            color={C.ringNamaz}
            label={tr('Namaz')}
            value={`${prayed}/5`}
          />
          <RingRow
            color={C.ringQuran}
            label={tr('Quran')}
            value={tr('{n} pages', { n: `${pages}/${t.goals.pages}` })}
          />
          <RingRow
            color={C.ringTasbih}
            label={tr('Tasbih')}
            value={`${tas}/${t.goals.tasbih}`}
          />
        </View>
      </View>

      {/* streaks */}
      <View style={styles.streakRow}>
        <StreakCard
          Icon={Flame}
          color={C.namaz}
          title={tr('Namaz')}
          current={sNamaz.current}
          best={sNamaz.best}
        />
        <StreakCard
          Icon={BookOpen}
          color={C.quran}
          title={tr('Quran')}
          current={sQuran.current}
          best={sQuran.best}
        />
        <StreakCard
          Icon={CircleDot}
          color={C.tasbih}
          title={tr('Tasbih goal')}
          current={sTasbih.current}
          best={sTasbih.best}
        />
      </View>

      {/* daily check */}
      <Card
        title={
          isToday
            ? tr('Daily check · Namaz')
            : `${tr('Namaz')} · ${shortDate(selected)}`
        }
      >
        <View style={styles.weekStrip}>
          {week.map(d => {
            const k = dayKey(d);
            const n = prayedCount(t.days[k]);
            const on = k === date;
            return (
              <Pressable
                key={k}
                onPress={() => setDate(k)}
                style={[styles.dayChip, on && styles.dayChipOn]}
              >
                <Text style={[styles.dayName, on && styles.dayTextOn]}>
                  {weekdayName(d.getDay())}
                </Text>
                <Text style={[styles.dayNum, on && styles.dayTextOn]}>
                  {d.getDate()}
                </Text>
                <View style={styles.dots}>
                  {SALAH.map((s, i) => (
                    <View
                      key={s}
                      style={[
                        styles.miniDot,
                        i < n && {
                          backgroundColor: on ? colors.white : C.ontime,
                        },
                      ]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>

        {SALAH.map(s => {
          const st = dayLog?.p?.[s];
          const ready = started(s);
          return (
            <View key={s} style={styles.prayerRow}>
              <View style={styles.flex}>
                <Text style={styles.prayerName}>{tr(s)}</Text>
                <Text style={styles.prayerTime}>
                  {isToday && times
                    ? ready
                      ? to12h(times.timings[s])
                      : `${tr('Upcoming')} · ${to12h(times.timings[s])}`
                    : st
                    ? tr(STATUS_LABEL[st])
                    : tr('Not recorded')}
                </Text>
              </View>
              <StatusButtons
                value={st}
                disabled={!ready}
                onChange={v => t.setPrayer(date, s, v)}
              />
            </View>
          );
        })}
        <Legend
          items={[
            { label: tr('On time'), color: C.ontime },
            { label: tr('Late'), color: C.late },
            { label: tr('Missed (adds to qaza)'), color: C.missed },
          ]}
        />
      </Card>

      {/* quick actions */}
      <View style={styles.quickRow}>
        <Pressable style={styles.quick} onPress={openQuran}>
          <BookOpen size={22} color={colors.green} />
          <Text style={styles.quickTitle}>{tr('Read Quran')}</Text>
          <Text style={styles.quickSub}>
            {tr('{n}% of khatam', {
              n: Math.round((t.khatam.read.length / TOTAL_PAGES) * 100),
            })}
          </Text>
        </Pressable>
        <Pressable style={styles.quick} onPress={openTasbih}>
          <CircleDot size={22} color={C.tasbih} />
          <Text style={styles.quickTitle}>{tr('Tasbih')}</Text>
          <Text style={styles.quickSub}>
            {tr('{n} left today', { n: Math.max(0, t.goals.tasbih - tas) })}
          </Text>
        </Pressable>
      </View>
    </>
  );
}

const STATUS_LABEL: Record<PStatus, string> = {
  ontime: 'Prayed on time',
  late: 'Prayed late',
  missed: 'Missed',
};

function RingRow({
  color,
  label,
  value,
}: {
  color: string;
  label: string;
  value: string;
}) {
  return (
    <View style={styles.ringRow}>
      <View style={[styles.ringDot, { backgroundColor: color }]} />
      <Text style={styles.ringLabel}>{label}</Text>
      <Text style={styles.ringValue}>{value}</Text>
    </View>
  );
}

function StatusButtons({
  value,
  disabled,
  onChange,
}: {
  value?: PStatus;
  disabled?: boolean;
  onChange: (v: PStatus | null) => void;
}) {
  const opts: { v: PStatus; Icon: typeof Check; color: string }[] = [
    { v: 'ontime', Icon: Check, color: C.ontime },
    { v: 'late', Icon: Clock, color: C.late },
    { v: 'missed', Icon: X, color: C.missed },
  ];
  return (
    <View style={[styles.statusRow, disabled && styles.dim]}>
      {opts.map(({ v, Icon, color }) => {
        const on = value === v;
        return (
          <Pressable
            key={v}
            disabled={disabled}
            hitSlop={4}
            onPress={() => onChange(on ? null : v)}
            style={[
              styles.statusBtn,
              { borderColor: color },
              on && { backgroundColor: color },
            ]}
          >
            <Icon size={18} color={on ? colors.white : color} strokeWidth={3} />
          </Pressable>
        );
      })}
    </View>
  );
}

/* ───────────────────────── Namaz ───────────────────────── */

function NamazTab({
  range,
  setRange,
  editDay,
}: {
  range: Range;
  setRange: (r: Range) => void;
  editDay: (d: Date) => void;
}) {
  const t = useTracker();
  const { width } = useWindowDimensions();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [editing, setEditing] = useState(false);

  const daysIn = rangeDays(range);
  const logs = daysIn.map(d => t.days[dayKey(d)]);
  const count = (st: PStatus) =>
    logs.reduce((a, l) => a + SALAH.filter(s => l?.p?.[s] === st).length, 0);
  const onTime = count('ontime');
  const late = count('late');
  const missed = count('missed');
  const possible = daysIn.length * 5;
  const prayedPct = Math.round(((onTime + late) / possible) * 100);
  const qazaMade = logs.reduce((a, l) => a + (l?.qazaMade ?? 0), 0);
  const qazaTotal = SALAH.reduce((a, s) => a + t.qaza[s], 0);
  const qazaMadeAll = Object.values(t.days).reduce(
    (a, l) => a + (l.qazaMade ?? 0),
    0,
  );
  const qazaProgress =
    qazaMadeAll + qazaTotal ? qazaMadeAll / (qazaMadeAll + qazaTotal) : 1;
  const s = streaks(t.days, namazOk);

  const shiftMonth = (n: number) =>
    setMonth(({ y, m }) => {
      const d = new Date(y, m + n, 1);
      return { y: d.getFullYear(), m: d.getMonth() };
    });

  return (
    <>
      <Card
        title={range === 'week' ? tr('Last 7 days') : tr('This month')}
        right={<RangeToggle range={range} setRange={setRange} />}
      >
        <View style={styles.statsRow}>
          <Stat value={`${prayedPct}%`} label={tr('Prayed')} />
          <Stat value={onTime} label={tr('On time')} color={C.ontime} />
          <Stat value={late} label={tr('Late')} color={C.late} />
          <Stat value={missed} label={tr('Missed')} color={C.missed} />
        </View>
        <BarChart
          max={5}
          highlight={daysIn.length - 1}
          data={daysIn.map((d, i) => ({
            label: barLabel(d, range),
            segments: [
              {
                value: SALAH.filter(x => logs[i]?.p?.[x] === 'ontime').length,
                color: C.ontime,
              },
              {
                value: SALAH.filter(x => logs[i]?.p?.[x] === 'late').length,
                color: C.late,
              },
              {
                value: SALAH.filter(x => logs[i]?.p?.[x] === 'missed').length,
                color: C.missed,
              },
            ],
          }))}
        />
        <Legend
          items={[
            { label: tr('On time'), color: C.ontime },
            { label: tr('Late'), color: C.late },
            { label: tr('Missed'), color: C.missed },
          ]}
        />
      </Card>

      <Card title={tr('Each prayer')}>
        {SALAH.map(sal => {
          const done = logs.filter(
            l => l?.p?.[sal] === 'ontime' || l?.p?.[sal] === 'late',
          ).length;
          return (
            <HBar
              key={sal}
              label={tr(sal)}
              value={`${done}/${daysIn.length}`}
              progress={done / daysIn.length}
              color={C.namaz}
            />
          );
        })}
      </Card>

      <View style={styles.streakRow}>
        <StreakCard
          Icon={Flame}
          color={C.namaz}
          title={tr('All 5 prayers')}
          current={s.current}
          best={s.best}
        />
        <StreakCard
          Icon={Trophy}
          color={C.late}
          title={
            range === 'week'
              ? tr('Qaza made up (7d)')
              : tr('Qaza made up (month)')
          }
          current={qazaMade}
          best={qazaMadeAll}
          unit={[tr('prayer'), tr('prayers')]}
          bestLabel={tr('All time')}
        />
      </View>

      <Card
        title={`${monthName(month.m)} ${month.y}`}
        right={
          <View style={styles.monthNav}>
            <Pressable hitSlop={10} onPress={() => shiftMonth(-1)}>
              <ChevronLeft size={22} color={colors.text} />
            </Pressable>
            <Pressable hitSlop={10} onPress={() => shiftMonth(1)}>
              <ChevronRight size={22} color={colors.text} />
            </Pressable>
          </View>
        }
      >
        <MonthHeatmap
          year={month.y}
          month={month.m}
          width={width - 64}
          color={C.namaz}
          level={d => {
            const l = t.days[dayKey(d)];
            return l?.p && Object.keys(l.p).length ? prayedCount(l) / 5 : null;
          }}
          onPressDay={editDay}
        />
        <Text style={styles.note}>
          {tr(
            'Darker = more prayers prayed. Tap a day to record or change it.',
          )}
        </Text>
      </Card>

      <Card
        title={tr('Qaza namaz')}
        right={
          <Pressable onPress={() => setEditing(e => !e)} hitSlop={8}>
            <Text style={styles.link}>
              {editing ? tr('Done') : tr('Edit counts')}
            </Text>
          </Pressable>
        }
      >
        <View style={styles.qazaTop}>
          <Ring
            size={96}
            stroke={10}
            progress={qazaProgress}
            color={C.ontime}
            track={`${C.missed}33`}
          >
            <Text style={styles.qazaBig}>{qazaTotal}</Text>
            <Text style={styles.qazaSmall}>{tr('owed')}</Text>
          </Ring>
          <Text style={styles.qazaHint}>
            {tr(
              '{n} made up so far. Missed prayers you record are added here. Use “Edit counts” to enter older qaza, and “Prayed” each time you make one up.',
              { n: qazaMadeAll },
            )}
          </Text>
        </View>
        {SALAH.map(sal => (
          <View key={sal} style={styles.qazaRow}>
            <Text style={styles.prayerName}>{tr(sal)}</Text>
            {editing ? (
              <View style={styles.stepper}>
                <Pressable
                  hitSlop={6}
                  onPress={() => t.setQaza(sal, t.qaza[sal] - 1)}
                  style={styles.stepBtn}
                >
                  <Minus size={16} color={colors.green} />
                </Pressable>
                <TextInput
                  style={styles.stepInput}
                  keyboardType="number-pad"
                  value={String(t.qaza[sal])}
                  onChangeText={v => t.setQaza(sal, Number(v))}
                  selectTextOnFocus
                />
                <Pressable
                  hitSlop={6}
                  onPress={() => t.setQaza(sal, t.qaza[sal] + 1)}
                  style={styles.stepBtn}
                >
                  <Plus size={16} color={colors.green} />
                </Pressable>
              </View>
            ) : (
              <>
                <Text style={styles.qazaCount}>{t.qaza[sal]}</Text>
                <Pressable
                  disabled={!t.qaza[sal]}
                  onPress={() => t.makeUpQaza(sal)}
                  style={[styles.prayedBtn, !t.qaza[sal] && styles.dim]}
                >
                  <Check size={14} color={colors.white} strokeWidth={3} />
                  <Text style={styles.prayedText}>{tr('Prayed')}</Text>
                </Pressable>
              </>
            )}
          </View>
        ))}
      </Card>
    </>
  );
}

/* ───────────────────────── Quran ───────────────────────── */

const paraPages = (n: number) => {
  const start = JUZ[n - 1].page;
  const end = n < 30 ? JUZ[n].page - 1 : TOTAL_PAGES;
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
};

function QuranTab({
  range,
  setRange,
  openQuran,
}: {
  range: Range;
  setRange: (r: Range) => void;
  openQuran: () => void;
}) {
  const t = useTracker();
  const { width } = useWindowDimensions();
  // six tiles a row inside the card (screen and card padding 16 each side)
  const tile = Math.floor((width - 64 - 5 * 6) / 6);
  const k = t.khatam;
  const readSet = useMemo(() => new Set(k.read), [k.read]);
  const pct = k.read.length / TOTAL_PAGES;
  const parasDone = JUZ.filter(j =>
    paraPages(j.n).every(p => readSet.has(p)),
  ).length;

  const daysIn = rangeDays(range);
  const perDay = daysIn.map(d => pagesCount(t.days[dayKey(d)]));
  const total = perDay.reduce((a, b) => a + b, 0);
  const last7 = rangeDays('week').reduce(
    (a, d) => a + pagesCount(t.days[dayKey(d)]),
    0,
  );
  const avg = last7 / 7;
  const s = streaks(t.days, d => pagesCount(d) > 0);

  const left = TOTAL_PAGES - k.read.length;
  const started = keyToDate(k.started);
  const elapsed = Math.floor((Date.now() - started.getTime()) / 864e5);
  let plan: string;
  if (k.targetDays > 0) {
    const due = addDays(started, k.targetDays);
    const daysLeft = Math.max(1, k.targetDays - elapsed);
    plan = tr(
      'To finish by {date}, read about {n} pages a day ({left} days left).',
      { date: shortDate(due), n: Math.ceil(left / daysLeft), left: daysLeft },
    );
  } else if (avg > 0) {
    plan = tr(
      "At your pace ({avg} pages a day) you'll finish in about {n} days.",
      { avg: avg.toFixed(1), n: Math.ceil(left / avg) },
    );
  } else {
    plan = tr('Read a few pages a day to see when you will finish.');
  }

  const togglePara = (n: number) => {
    const pages = paraPages(n);
    const done = pages.every(p => readSet.has(p));
    if (done) {
      Alert.alert(
        tr('Chapter {n}', { n }),
        tr('Mark this chapter as not read?'),
        [
          { text: tr('Cancel'), style: 'cancel' },
          { text: tr('Clear'), onPress: () => t.setPages(pages, false) },
        ],
      );
    } else {
      Alert.alert(
        tr('Chapter {n}', { n }),
        tr('Mark “{name}” as read?', { name: JUZ[n - 1].name }),
        [
          { text: tr('Cancel'), style: 'cancel' },
          { text: tr('Mark read'), onPress: () => t.setPages(pages, true) },
        ],
      );
    }
  };

  return (
    <>
      <View style={[styles.hero, styles.heroCol]}>
        <Ring
          size={170}
          stroke={16}
          progress={pct}
          color={C.ringQuran}
          track="rgba(255,255,255,0.15)"
        >
          <Text style={styles.ringPct}>{Math.floor(pct * 100)}%</Text>
          <Text style={styles.ringSub}>
            {tr('{n} pages', { n: `${k.read.length} / ${TOTAL_PAGES}` })}
          </Text>
        </Ring>
        <Text style={styles.heroTitle}>
          {tr('Khatam')} #{k.done.length + 1}
        </Text>
        <Text style={styles.heroSub}>
          {tr('Started {date}', { date: shortDate(started) })} ·{' '}
          {tr('{n} chapters complete', { n: `${parasDone}/30` })}
        </Text>
        <Pressable style={styles.heroBtn} onPress={openQuran}>
          <BookOpen size={16} color={colors.green} />
          <Text style={styles.heroBtnText}>{tr('Continue reading')}</Text>
        </Pressable>
      </View>

      <Card title={tr('Khatam target')}>
        <Chips
          options={[0, 30, 60, 90, 180, 365]}
          value={k.targetDays}
          onChange={t.setKhatamTarget}
          format={v => (v ? tr('{n} days', { n: v }) : tr('None'))}
        />
        <Text style={styles.plan}>{plan}</Text>
        <Text style={styles.cardSub}>{tr('Daily reading goal (pages)')}</Text>
        <Chips
          options={[2, 5, 10, 20, 40]}
          value={t.goals.pages}
          onChange={v => t.setGoals({ pages: v })}
        />
      </Card>

      <Card
        title={tr('Pages read')}
        right={<RangeToggle range={range} setRange={setRange} />}
      >
        <View style={styles.statsRow}>
          <Stat value={total} label={tr('Pages')} color={C.quran} />
          <Stat value={avg.toFixed(1)} label={tr('Avg / day (7d)')} />
          <Stat value={s.current} label={tr('Day streak')} color={C.namaz} />
          <Stat value={k.done.length} label={tr('Khatams')} color={C.tasbih} />
        </View>
        <BarChart
          goal={t.goals.pages}
          highlight={daysIn.length - 1}
          data={daysIn.map((d, i) => ({
            label: barLabel(d, range),
            segments: [{ value: perDay[i], color: C.quran }],
          }))}
        />
      </Card>

      <Card title={tr('Chapters')}>
        <View style={styles.paraGrid}>
          {JUZ.map(j => {
            const pages = paraPages(j.n);
            const got = pages.filter(p => readSet.has(p)).length;
            const f = got / pages.length;
            return (
              <Pressable
                key={j.n}
                onPress={() => togglePara(j.n)}
                style={[styles.para, { width: tile, height: tile }]}
              >
                <View style={[styles.paraFill, { height: `${f * 100}%` }]} />
                <Text style={[styles.paraNum, f === 1 && styles.paraNumDone]}>
                  {j.n}
                </Text>
                {f === 1 && (
                  <Check
                    size={12}
                    color={colors.white}
                    strokeWidth={3}
                    style={styles.paraCheck}
                  />
                )}
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.note}>
          {tr(
            'Pages you keep open for a few seconds in the 16-line Quran or the surah reader are counted automatically. Tap a chapter to mark it read if you read from a printed Quran.',
          )}
        </Text>
      </Card>

      {k.done.length > 0 && (
        <Card title={tr('Completed khatams')}>
          {k.done
            .slice()
            .reverse()
            .map((d, i) => (
              <View key={i} style={styles.khatamRow}>
                <Trophy size={18} color={colors.gold} />
                <Text style={styles.khatamText}>
                  {tr('Khatam')} #{k.done.length - i}:{' '}
                  {shortDate(keyToDate(d.start))} –{' '}
                  {shortDate(keyToDate(d.end))}
                </Text>
              </View>
            ))}
        </Card>
      )}
      {k.read.length > 0 && (
        <Pressable
          onPress={() =>
            Alert.alert(
              tr('Start a new khatam?'),
              tr(
                'Your progress in the current khatam will be cleared. Your daily reading history stays.',
              ),
              [
                { text: tr('Cancel'), style: 'cancel' },
                { text: tr('Start new'), onPress: t.newKhatam },
              ],
            )
          }
        >
          <Text style={[styles.link, styles.center]}>
            {tr('Start a new khatam')}
          </Text>
        </Pressable>
      )}
    </>
  );
}

/* ───────────────────────── Tasbih ───────────────────────── */

function TasbihTab({
  range,
  setRange,
  openTasbih,
}: {
  range: Range;
  setRange: (r: Range) => void;
  openTasbih: () => void;
}) {
  const t = useTracker();
  const log = t.days[dayKey()];
  const today = tasbihCount(log);
  const goal = t.goals.tasbih;
  const daysIn = rangeDays(range);
  const perDay = daysIn.map(d => tasbihCount(t.days[dayKey(d)]));
  const total = perDay.reduce((a, b) => a + b, 0);
  const allTime = Object.values(t.days).reduce((a, d) => a + tasbihCount(d), 0);
  const s = streaks(t.days, d => tasbihCount(d) >= goal);
  const metDays = perDay.filter(v => v >= goal).length;
  const breakdown = Object.entries(log?.t ?? {})
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1]);
  const top = breakdown[0]?.[1] ?? 1;

  return (
    <>
      <View style={[styles.hero, styles.heroCol]}>
        <Ring
          size={170}
          stroke={16}
          progress={today / goal}
          color={C.ringTasbih}
          track="rgba(255,255,255,0.15)"
        >
          <Text style={styles.ringPct}>{today}</Text>
          <Text style={styles.ringSub}>{tr('of {n} today', { n: goal })}</Text>
        </Ring>
        <Text style={styles.heroSub}>
          {today >= goal
            ? tr('MashaAllah! Today’s goal is complete.')
            : tr('{n} more to reach today’s goal', { n: goal - today })}
        </Text>
        <Pressable style={styles.heroBtn} onPress={openTasbih}>
          <CircleDot size={16} color={colors.green} />
          <Text style={styles.heroBtnText}>{tr('Open Tasbih')}</Text>
        </Pressable>
      </View>

      <Card title={tr('Daily goal')}>
        <Chips
          options={[100, 300, 500, 1000, 3000]}
          value={goal}
          onChange={v => t.setGoals({ tasbih: v })}
        />
      </Card>

      <Card
        title={tr('Dhikr count')}
        right={<RangeToggle range={range} setRange={setRange} />}
      >
        <View style={styles.statsRow}>
          <Stat value={total} label={tr('Total')} color={C.tasbih} />
          <Stat value={`${metDays}/${daysIn.length}`} label={tr('Goal met')} />
          <Stat value={s.current} label={tr('Day streak')} color={C.namaz} />
          <Stat value={allTime} label={tr('All time')} color={C.quran} />
        </View>
        <BarChart
          goal={goal}
          highlight={daysIn.length - 1}
          data={daysIn.map((d, i) => ({
            label: barLabel(d, range),
            segments: [
              {
                value: perDay[i],
                color: perDay[i] >= goal ? C.ontime : C.tasbih,
              },
            ],
          }))}
        />
        <Legend
          items={[
            { label: tr('Goal met'), color: C.ontime },
            { label: tr('Below goal'), color: C.tasbih },
            { label: tr('Goal'), color: colors.gold },
          ]}
        />
      </Card>

      <Card title={tr('Today by dhikr')}>
        {breakdown.length ? (
          breakdown.map(([name, v]) => (
            <HBar
              key={name}
              label={name}
              labelWidth={118}
              value={String(v)}
              progress={v / top}
              color={C.tasbih}
            />
          ))
        ) : (
          <Text style={styles.note}>{tr('No tasbih counted yet today.')}</Text>
        )}
      </Card>
    </>
  );
}

const styles = StyleSheet.create({
  reportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.green,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  reportBtnText: { color: colors.white, fontWeight: '800', fontSize: 12 },
  screen: { flex: 1, backgroundColor: colors.cream },
  content: { padding: 16, paddingBottom: 60, gap: 14 },
  flex: { flex: 1 },
  dim: { opacity: 0.35 },
  center: { textAlign: 'center' },

  tabs: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: colors.sand,
    borderRadius: 14,
    padding: 4,
  },
  tab: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  tabOn: { backgroundColor: colors.green },
  tabText: { fontWeight: '700', color: '#7A6440', fontSize: 13 },
  tabTextOn: { color: colors.white },

  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: 16,
    gap: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  // takes the spare width: Android can cut off the last word of bold Urdu
  // text that is only as wide as it measures
  cardTitle: { flex: 1, fontSize: 16, fontWeight: '800', color: colors.text },
  cardSub: { fontSize: 13, fontWeight: '700', color: colors.muted },
  note: { fontSize: 12, color: colors.muted, lineHeight: 17 },
  link: { color: colors.green, fontWeight: '800', fontSize: 13 },

  hero: {
    backgroundColor: colors.green,
    borderRadius: radius.lg,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    ...shadow,
  },
  heroCol: { flexDirection: 'column', gap: 10 },
  heroLegend: { flex: 1, gap: 10 },
  heroTitle: { color: colors.white, fontSize: 20, fontWeight: '800' },
  heroSub: { color: 'rgba(255,255,255,0.85)', fontSize: 13 },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.goldLight,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 18,
    marginTop: 4,
  },
  heroBtnText: { color: colors.green, fontWeight: '800', fontSize: 13 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ringDot: { width: 12, height: 12, borderRadius: 6 },
  ringLabel: { color: colors.white, fontWeight: '700', flex: 1 },
  ringValue: { color: 'rgba(255,255,255,0.85)', fontSize: 12 },
  ringPct: { color: colors.white, fontSize: 34, fontWeight: '800' },
  ringSub: { color: 'rgba(255,255,255,0.8)', fontSize: 12 },

  streakRow: { flexDirection: 'row', gap: 10 },
  streak: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 12,
    gap: 2,
  },
  streakIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  streakNum: { fontSize: 22, fontWeight: '800', color: colors.text },
  streakUnit: { fontSize: 12, fontWeight: '600', color: colors.muted },
  streakTitle: { fontSize: 12, fontWeight: '700', color: colors.text },
  streakBest: { fontSize: 11, color: colors.muted },

  weekStrip: { flexDirection: 'row', gap: 6 },
  dayChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: colors.cream,
    gap: 2,
  },
  dayChipOn: { backgroundColor: colors.green },
  dayName: { fontSize: 10, color: colors.muted, fontWeight: '700' },
  dayNum: { fontSize: 16, color: colors.text, fontWeight: '800' },
  dayTextOn: { color: colors.white },
  dots: { flexDirection: 'row', gap: 2, marginTop: 2 },
  miniDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(0,0,0,0.12)',
  },

  prayerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  prayerName: { fontSize: 15, fontWeight: '800', color: colors.text },
  prayerTime: { fontSize: 12, color: colors.muted, marginTop: 1 },
  statusRow: { flexDirection: 'row', gap: 8 },
  statusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },

  quickRow: { flexDirection: 'row', gap: 10 },
  quick: {
    flex: 1,
    backgroundColor: colors.sand,
    borderRadius: radius.md,
    padding: 14,
    gap: 4,
  },
  quickTitle: { fontSize: 15, fontWeight: '800', color: colors.green },
  quickSub: { fontSize: 12, color: '#7A6440' },

  toggle: {
    flexDirection: 'row',
    backgroundColor: colors.cream,
    borderRadius: 10,
    padding: 3,
  },
  toggleBtn: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 8 },
  toggleOn: { backgroundColor: colors.sage },
  toggleText: { fontSize: 12, fontWeight: '700', color: colors.muted },
  toggleTextOn: { color: colors.white },

  statsRow: { flexDirection: 'row' },
  stat: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: 20, fontWeight: '800' },
  statLabel: { fontSize: 11, color: colors.muted, textAlign: 'center' },

  monthNav: { flexDirection: 'row', gap: 16 },

  qazaTop: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  qazaBig: { fontSize: 26, fontWeight: '800', color: colors.text },
  qazaSmall: { fontSize: 11, color: colors.muted },
  qazaHint: { flex: 1, fontSize: 12, color: colors.muted, lineHeight: 17 },
  qazaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    justifyContent: 'space-between',
  },
  qazaCount: {
    flex: 1,
    textAlign: 'right',
    fontSize: 18,
    fontWeight: '800',
    color: C.missed,
  },
  prayedBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: C.ontime,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
  },
  prayedText: { color: colors.white, fontWeight: '800', fontSize: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.sageLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepInput: {
    minWidth: 64,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    paddingVertical: 4,
  },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.cream,
  },
  chipOn: { backgroundColor: colors.green, borderColor: colors.green },
  chipText: { fontSize: 12, fontWeight: '700', color: colors.text },
  chipTextOn: { color: colors.white },
  plan: {
    fontSize: 13,
    color: colors.green,
    fontWeight: '600',
    backgroundColor: colors.sageLight,
    padding: 10,
    borderRadius: 10,
  },

  paraGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  para: {
    borderRadius: 10,
    backgroundColor: '#EFE9DC',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paraFill: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: C.quran,
  },
  paraNum: { fontWeight: '800', color: colors.text, fontSize: 14 },
  paraNumDone: { color: colors.white },
  paraCheck: { position: 'absolute', top: 3, right: 3 },

  khatamRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  khatamText: { fontSize: 14, color: colors.text, fontWeight: '600' },
});
