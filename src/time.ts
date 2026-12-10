import { useEffect, useState } from 'react';
import { tr } from './i18n';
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
  return h ? tr('{h}h {m}m', { h, m }) : tr('{m}m', { m });
}

/** Like formatRemaining, counting down to the second. */
export function formatCountdown(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor(total / 60) % 60;
  const s = total % 60;
  if (h) {
    return tr('{h}h {m}m {s}s', { h, m, s });
  }
  return m ? tr('{m}m {s}s', { m, s }) : tr('{s}s', { s });
}

/**
 * The instant at which it is `hhmm` on the given calendar day in `timeZone`
 * (IANA name). Falls back to the device's zone when it is unknown.
 */
export function zonedTime(day: Date, hhmm: string, timeZone?: string) {
  const [h, m] = hhmm.split(':').map(Number);
  const y = day.getFullYear();
  const mo = day.getMonth();
  const d = day.getDate();
  if (!timeZone) {
    return new Date(y, mo, d, h, m).getTime();
  }
  try {
    const fmt = new Intl.DateTimeFormat('en-US', {
      timeZone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
    });
    // wall-clock time in the zone, read back as if it were UTC
    const wall = (t: number) => {
      const p: Record<string, number> = {};
      fmt.formatToParts(t).forEach(x => (p[x.type] = Number(x.value)));
      return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute);
    };
    const target = Date.UTC(y, mo, d, h, m);
    let t = target - (wall(target) - target);
    t += target - wall(t); // second pass settles DST changes
    return t;
  } catch {
    return new Date(y, mo, d, h, m).getTime();
  }
}
