/**
 * Worship tracker, stored on the device: the five daily prayers (on time,
 * late or missed), qaza owed and made up, Quran pages read towards a khatam
 * (16-line mushaf pages, 548 per khatam) and daily tasbih counts.
 */
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TOTAL_PAGES } from './mushaf';

export type Salah = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';
export const SALAH: Salah[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
export type PStatus = 'ontime' | 'late' | 'missed';

export type DayLog = {
  /** status of each prayer that has been recorded */
  p?: Partial<Record<Salah, PStatus>>;
  /** mushaf pages read that day */
  pages?: number[];
  /** tasbih count per dhikr name */
  t?: Record<string, number>;
  /** qaza prayers made up that day */
  qazaMade?: number;
};

export type Khatam = {
  /** pages of the current khatam that have been read */
  read: number[];
  started: string;
  /** days to finish in (0 = no target) */
  targetDays: number;
  done: { start: string; end: string }[];
};

type State = {
  days: Record<string, DayLog>;
  qaza: Record<Salah, number>;
  khatam: Khatam;
  goals: { pages: number; tasbih: number };
};

/** "2026-12-09" in local time */
export function dayKey(d: Date = new Date()) {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function keyToDate(k: string) {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number) {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

const zeroQaza = (): Record<Salah, number> => ({
  Fajr: 0,
  Dhuhr: 0,
  Asr: 0,
  Maghrib: 0,
  Isha: 0,
});

const initial = (): State => ({
  days: {},
  qaza: zeroQaza(),
  khatam: { read: [], started: dayKey(), targetDays: 30, done: [] },
  goals: { pages: 10, tasbih: 300 },
});

export const prayedCount = (d?: DayLog) =>
  SALAH.filter(s => d?.p?.[s] === 'ontime' || d?.p?.[s] === 'late').length;
export const pagesCount = (d?: DayLog) => d?.pages?.length ?? 0;
export const tasbihCount = (d?: DayLog) =>
  Object.values(d?.t ?? {}).reduce((a, b) => a + b, 0);

/**
 * Consecutive days meeting `ok`, ending today (or yesterday while today is
 * still unfinished), plus the best run ever.
 */
export function streaks(
  days: Record<string, DayLog>,
  ok: (d?: DayLog) => boolean,
) {
  const today = new Date();
  let cur = 0;
  let d = ok(days[dayKey(today)]) ? today : addDays(today, -1);
  while (ok(days[dayKey(d)])) {
    cur++;
    d = addDays(d, -1);
  }
  const keys = Object.keys(days).sort();
  let best = cur;
  if (keys.length) {
    let run = 0;
    const end = dayKey(today);
    for (let x = keyToDate(keys[0]); dayKey(x) <= end; x = addDays(x, 1)) {
      run = ok(days[dayKey(x)]) ? run + 1 : 0;
      best = Math.max(best, run);
    }
  }
  return { current: cur, best };
}

type Ctx = State & {
  ready: boolean;
  setPrayer: (date: string, s: Salah, status: PStatus | null) => void;
  setQaza: (s: Salah, n: number) => void;
  makeUpQaza: (s: Salah) => void;
  markPage: (page: number) => void;
  setPages: (pages: number[], read: boolean) => void;
  newKhatam: () => void;
  setKhatamTarget: (days: number) => void;
  addTasbih: (dhikr: string, n?: number) => void;
  setGoals: (g: Partial<State['goals']>) => void;
};

const KEY = 'tracker';
const TrackerContext = createContext<Ctx | null>(null);

export function TrackerProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => {
      if (v) {
        const saved = JSON.parse(v);
        const base = initial();
        setState({
          ...base,
          ...saved,
          qaza: { ...base.qaza, ...saved.qaza },
          khatam: { ...base.khatam, ...saved.khatam },
          goals: { ...base.goals, ...saved.goals },
        });
      }
      setReady(true);
    });
  }, []);

  // save shortly after the last change (tasbih taps come quickly)
  useEffect(() => {
    if (!ready) {
      return;
    }
    if (saveTimer.current) {
      clearTimeout(saveTimer.current);
    }
    saveTimer.current = setTimeout(
      () => AsyncStorage.setItem(KEY, JSON.stringify(state)),
      400,
    );
  }, [state, ready]);

  const patchDay = (
    s: State,
    date: string,
    fn: (d: DayLog) => DayLog,
  ): State => ({ ...s, days: { ...s.days, [date]: fn(s.days[date] ?? {}) } });

  const setPrayer = useCallback(
    (date: string, sal: Salah, status: PStatus | null) =>
      setState(s => {
        const prev = s.days[date]?.p?.[sal];
        if (prev === status) {
          return s;
        }
        const qaza = { ...s.qaza };
        if (prev === 'missed') {
          qaza[sal] = Math.max(0, qaza[sal] - 1);
        }
        if (status === 'missed') {
          qaza[sal] += 1;
        }
        const next = patchDay(s, date, d => {
          const p = { ...d.p };
          if (status) {
            p[sal] = status;
          } else {
            delete p[sal];
          }
          return { ...d, p };
        });
        return { ...next, qaza };
      }),
    [],
  );

  const setQaza = useCallback(
    (sal: Salah, n: number) =>
      setState(s => ({
        ...s,
        qaza: { ...s.qaza, [sal]: Math.max(0, Math.round(n) || 0) },
      })),
    [],
  );

  const makeUpQaza = useCallback(
    (sal: Salah) =>
      setState(s => {
        if (s.qaza[sal] <= 0) {
          return s;
        }
        const next = patchDay(s, dayKey(), d => ({
          ...d,
          qazaMade: (d.qazaMade ?? 0) + 1,
        }));
        return { ...next, qaza: { ...s.qaza, [sal]: s.qaza[sal] - 1 } };
      }),
    [],
  );

  /** finish the khatam when every page has been read */
  const settle = (s: State): State => {
    if (s.khatam.read.length < TOTAL_PAGES) {
      return s;
    }
    return {
      ...s,
      khatam: {
        ...s.khatam,
        read: [],
        started: dayKey(),
        done: [...s.khatam.done, { start: s.khatam.started, end: dayKey() }],
      },
    };
  };

  const markPage = useCallback(
    (page: number) =>
      setState(s => {
        const today = dayKey();
        const todayPages = s.days[today]?.pages ?? [];
        const inKhatam = s.khatam.read.includes(page);
        if (inKhatam && todayPages.includes(page)) {
          return s;
        }
        let next = s;
        if (!todayPages.includes(page)) {
          next = patchDay(next, today, d => ({
            ...d,
            pages: [...(d.pages ?? []), page],
          }));
        }
        if (!inKhatam) {
          next = {
            ...next,
            khatam: { ...next.khatam, read: [...next.khatam.read, page] },
          };
        }
        return settle(next);
      }),
    [],
  );

  /** mark or clear a range of pages (a whole para) by hand */
  const setPages = useCallback(
    (pages: number[], read: boolean) =>
      setState(s => {
        if (!read) {
          const drop = new Set(pages);
          return {
            ...s,
            khatam: {
              ...s.khatam,
              read: s.khatam.read.filter(p => !drop.has(p)),
            },
          };
        }
        const have = new Set(s.khatam.read);
        const add = pages.filter(p => !have.has(p));
        let next = patchDay(s, dayKey(), d => {
          const todays = new Set(d.pages ?? []);
          add.forEach(p => todays.add(p));
          return { ...d, pages: [...todays] };
        });
        next = {
          ...next,
          khatam: { ...next.khatam, read: [...next.khatam.read, ...add] },
        };
        return settle(next);
      }),
    [],
  );

  const newKhatam = useCallback(
    () =>
      setState(s => ({
        ...s,
        khatam: { ...s.khatam, read: [], started: dayKey() },
      })),
    [],
  );

  const setKhatamTarget = useCallback(
    (days: number) =>
      setState(s => ({ ...s, khatam: { ...s.khatam, targetDays: days } })),
    [],
  );

  const addTasbih = useCallback(
    (dhikr: string, n = 1) =>
      setState(s =>
        patchDay(s, dayKey(), d => ({
          ...d,
          t: { ...d.t, [dhikr]: Math.max(0, (d.t?.[dhikr] ?? 0) + n) },
        })),
      ),
    [],
  );

  const setGoals = useCallback(
    (g: Partial<State['goals']>) =>
      setState(s => ({ ...s, goals: { ...s.goals, ...g } })),
    [],
  );

  const value = useMemo(
    () => ({
      ...state,
      ready,
      setPrayer,
      setQaza,
      makeUpQaza,
      markPage,
      setPages,
      newKhatam,
      setKhatamTarget,
      addTasbih,
      setGoals,
    }),
    [
      state,
      ready,
      setPrayer,
      setQaza,
      makeUpQaza,
      markPage,
      setPages,
      newKhatam,
      setKhatamTarget,
      addTasbih,
      setGoals,
    ],
  );
  return (
    <TrackerContext.Provider value={value}>{children}</TrackerContext.Provider>
  );
}

export function useTracker() {
  const ctx = useContext(TrackerContext);
  if (!ctx) {
    throw new Error('useTracker must be used inside TrackerProvider');
  }
  return ctx;
}
