/**
 * Hijri dates on the phone. Uses the Umm al-Qura calendar (the same dates
 * Aladhan gave) through Intl when the engine has it, otherwise the
 * arithmetic (tabular) Islamic calendar, which is within a day of it.
 * Local moon sighting can still differ by a day.
 */
export type Hijri = { day: number; month: number; year: number };

export const HIJRI_MONTHS = [
  { en: 'Muḥarram', ar: 'مُحَرَّم' },
  { en: 'Ṣafar', ar: 'صَفَر' },
  { en: 'Rabīʿ al-awwal', ar: 'رَبيع الأوّل' },
  { en: 'Rabīʿ al-thānī', ar: 'رَبيع الثاني' },
  { en: 'Jumādá al-ūlá', ar: 'جُمادى الأولى' },
  { en: 'Jumādá al-ākhirah', ar: 'جُمادى الآخرة' },
  { en: 'Rajab', ar: 'رَجَب' },
  { en: 'Shaʿbān', ar: 'شَعْبان' },
  { en: 'Ramaḍān', ar: 'رَمَضان' },
  { en: 'Shawwāl', ar: 'شَوّال' },
  { en: 'Dhū al-Qaʿdah', ar: 'ذوالقعدة' },
  { en: 'Dhū al-Ḥijjah', ar: 'ذوالحجة' },
];

/** Notable days, by `month-day`; the names are texts for tr(). */
const EVENTS: Record<string, string> = {
  '1-1': 'Islamic New Year',
  '1-10': 'Day of Ashura',
  '3-12': 'Mawlid an-Nabi',
  '7-27': "Isra and Mi'raj",
  '8-15': 'Shab-e-Barat',
  '9-1': 'Ramadan begins',
  '9-27': 'Laylat al-Qadr',
  '10-1': 'Eid al-Fitr',
  '12-9': 'Day of Arafah',
  '12-10': 'Eid al-Adha',
};

export const islamicEvent = (h: Hijri): string | undefined =>
  EVENTS[`${h.month}-${h.day}`];

let fmt: Intl.DateTimeFormat | null | undefined;
function umalqura(date: Date): Hijri | null {
  if (fmt === undefined) {
    try {
      fmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
        day: 'numeric',
        month: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
      });
      // engines without the calendar silently fall back to Gregorian
      const probe = fmt.formatToParts(new Date(Date.UTC(2026, 11, 9)));
      if (Number(probe.find(p => p.type === 'year')?.value) !== 1448) {
        fmt = null;
      }
    } catch {
      fmt = null;
    }
  }
  if (!fmt) {
    return null;
  }
  const parts = fmt.formatToParts(date);
  const get = (t: string) =>
    parseInt(parts.find(p => p.type === t)?.value ?? '', 10);
  const h = { day: get('day'), month: get('month'), year: get('year') };
  return h.day && h.month && h.year ? h : null;
}

/** arithmetic Islamic calendar from a Julian day number */
function tabular(jdn: number): Hijri {
  let l = jdn - 1948440 + 10632;
  const n = Math.floor((l - 1) / 10631);
  l = l - 10631 * n + 354;
  const j =
    Math.floor((10985 - l) / 5316) * Math.floor((50 * l) / 17719) +
    Math.floor(l / 5670) * Math.floor((43 * l) / 15238);
  l =
    l -
    Math.floor((30 - j) / 15) * Math.floor((17719 * j) / 50) -
    Math.floor(j / 16) * Math.floor((15238 * j) / 43) +
    29;
  const month = Math.floor((24 * l) / 709);
  return {
    day: l - Math.floor((709 * month) / 24),
    month,
    year: 30 * n + j - 30,
  };
}

/** Hijri date of a calendar day (the date part of `date`, in local time). */
export function hijriOf(date: Date): Hijri {
  const utcDays = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000,
  );
  return (
    umalqura(new Date(utcDays * 86400000 + 12 * 3600000)) ??
    tabular(utcDays + 2440588)
  );
}

/** Local-midnight Gregorian dates of each day of Ramadan in a Hijri year. */
export function ramadanDates(year: number): Date[] {
  // approximate 1 Ramadan with the arithmetic calendar, then scan around it
  const jdn =
    1 +
    Math.ceil(29.5 * 8) +
    (year - 1) * 354 +
    Math.floor((3 + 11 * year) / 30) +
    1948440 -
    1;
  const approx = (jdn - 2440588) * 86400000;
  const out: Date[] = [];
  for (let i = -5; i < 40; i++) {
    const u = new Date(approx + i * 86400000);
    const d = new Date(u.getUTCFullYear(), u.getUTCMonth(), u.getUTCDate());
    const h = hijriOf(d);
    if (h.year === year && h.month === 9) {
      out.push(d);
    }
  }
  return out;
}
