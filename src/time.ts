import { useEffect, useState } from 'react';
import { PRAYERS, PrayerDay, PrayerName } from './api';

export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

/** "13:05" -> "1:05 PM" */
export function to12h(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

function at(hhmm: string, base: Date) {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(base);
  d.setHours(h, m, 0, 0);
  return d;
}

const SALAH: PrayerName[] = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];

/** The next obligatory prayer and the time left until it. */
export function nextPrayer(day: PrayerDay, now: Date) {
  for (const p of SALAH) {
    const t = at(day.timings[p], now);
    if (t > now) {
      return { name: p, at: t, remainingMs: t.getTime() - now.getTime() };
    }
  }
  const fajr = at(day.timings.Fajr, now);
  fajr.setDate(fajr.getDate() + 1);
  return {
    name: 'Fajr' as PrayerName,
    at: fajr,
    remainingMs: fajr.getTime() - now.getTime(),
  };
}

/** The most recent time slot that has started (used to highlight the strip). */
export function currentSlot(day: PrayerDay, now: Date): PrayerName {
  let current: PrayerName = 'Isha';
  for (const p of PRAYERS) {
    if (at(day.timings[p], now) <= now) {
      current = p;
    }
  }
  return current;
}

export function formatRemaining(ms: number) {
  const mins = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h ? `${h}h ${m}m` : `${m}m`;
}
