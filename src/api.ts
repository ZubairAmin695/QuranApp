import AsyncStorage from '@react-native-async-storage/async-storage';
import { tr } from './i18n';
import { hijriOf, ramadanDates, HIJRI_MONTHS } from './hijri';
import { JUZ } from './juz';
import { readOffline } from './offlineData';
import { calcFastTimes, calcPrayerTimes, FastTimes, Fiqh } from './prayerCalc';

const ALADHAN = 'https://api.aladhan.com/v1';
export const ARABIC = 'quran-uthmani';
export const ENGLISH = 'en.sahih'; // Sahih International
export const URDU = 'ur.jalandhry'; // Fateh Muhammad Jalandhry
export const RECITER = 'ar.alafasy';
/*
 * The Quran text and translations and Sahih al-Bukhari ship inside the app
 * (assets/offline and src/data, built by scratchpad gen/build_offline.py from the same editions
 * the online APIs serve), and prayer times are calculated on the phone, so
 * everything except audio works without internet.
 */

export type SurahMeta = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
};

export type Ayah = {
  numberInSurah: number;
  arabic: string;
  english: string;
  urdu: string;
  audio: string;
};

export type SearchMatch = {
  surah: number;
  surahName: string;
  ayah: number;
  text: string;
};

export type AyahOfDay = {
  surah: number;
  surahName: string;
  surahArabic: string;
  ayah: number;
  arabic: string;
  english: string;
  urdu: string;
};

export const PRAYERS = [
  'Fajr',
  'Sunrise',
  'Dhuhr',
  'Asr',
  'Maghrib',
  'Isha',
] as const;
export type PrayerName = (typeof PRAYERS)[number];

export type PrayerDay = {
  timings: Record<PrayerName, string>; // "HH:mm" 24h, local time of the city
  hijri: {
    day: string;
    month: number;
    monthEn: string;
    monthAr: string;
    year: string;
  };
  gregorian: string;
  method: string; // calculation authority chosen for this location
  timezone: string; // IANA zone the timings are in, e.g. "Europe/London"
};

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  const json = await res.json();
  if (json.code !== 200) {
    const err = new Error(
      typeof json.data === 'string' ? json.data : json.status,
    ) as Error & { code?: number };
    err.code = json.code;
    throw err;
  }
  return json.data as T;
}

/* ---------- Quran (bundled) ---------- */

const SURAHS: SurahMeta[] = require('./data/surahs.json');
type Edition = string[][];
type Quran = { ar: Edition; en: Edition; ur: Edition };
let loaded: Quran | undefined;
/** the text and both translations, read from the app's files once */
async function loadQuran(): Promise<Quran> {
  if (!loaded) {
    const [ar, en, ur] = await Promise.all(
      ['ar', 'en', 'ur'].map(e => readOffline<Edition>(`quran/${e}.json`)),
    );
    loaded = { ar, en, ur };
  }
  return loaded;
}

/** number of ayahs before each surah, for the Quran-wide ayah number */
const OFFSET: number[] = [];
SURAHS.reduce((sum, m) => {
  OFFSET.push(sum);
  return sum + m.numberOfAyahs;
}, 0);

/** Alafasy recitation of one ayah (streamed). */
export const ayahAudioUrl = (surah: number, ayah: number) =>
  `https://cdn.islamic.network/quran/audio/128/${RECITER}/${
    OFFSET[surah - 1] + ayah
  }.mp3`;

/** The surah list (always available offline). */
export function fetchSurahList(): Promise<SurahMeta[]> {
  return Promise.resolve(SURAHS);
}

/**
 * The Uthmani text prefixes ayah 1 of most surahs with the Bismillah; the
 * reader shows it as a separate header instead. (Surah 1 keeps it: there it
 * is ayah 1 itself.)
 */
function stripBismillah(text: string) {
  const words = text.replace(/^﻿/, '').split(' ');
  // compare base letters only: diacritic order varies between surahs
  const bare = (w: string) => w.replace(/[ً-ٰٟۖ-ۭ]/g, '');
  return words.length > 4 && bare(words[3]) === 'ٱلرحيم'
    ? words.slice(4).join(' ')
    : text;
}

function ayahAt(q: Quran, surah: number, ayah: number): Ayah {
  const text = q.ar[surah - 1][ayah - 1];
  return {
    numberInSurah: ayah,
    arabic: ayah === 1 && surah !== 1 ? stripBismillah(text) : text,
    english: q.en[surah - 1][ayah - 1],
    urdu: q.ur[surah - 1][ayah - 1],
    audio: ayahAudioUrl(surah, ayah),
  };
}

export async function fetchSurah(number: number): Promise<Ayah[]> {
  const q = await loadQuran();
  const count = SURAHS[number - 1].numberOfAyahs;
  return Array.from({ length: count }, (_, i) => ayahAt(q, number, i + 1));
}

export type JuzAyah = Ayah & {
  surah: number;
  surahName: string;
  surahArabic: string;
};

/** One para, with the Indo-Pak boundaries of the 16-line mushaf. */
export async function fetchPara(n: number): Promise<JuzAyah[]> {
  const q = await loadQuran();
  const [s0, a0] = JUZ[n - 1].start;
  const end = n < 30 ? JUZ[n].start : null; // exclusive
  const out: JuzAyah[] = [];
  for (let s = s0; s <= 114; s++) {
    const count = SURAHS[s - 1].numberOfAyahs;
    for (let a = s === s0 ? a0 : 1; a <= count; a++) {
      if (end && s === end[0] && a === end[1]) {
        return out;
      }
      out.push({
        ...ayahAt(q, s, a),
        surah: s,
        surahName: SURAHS[s - 1].englishName,
        surahArabic: SURAHS[s - 1].name,
      });
    }
  }
  return out;
}

/** Day index used to pick the ayah of the day shown at `time`. */
export const ayahDay = (time = Date.now()) => Math.floor(time / 86400000);

/** A different ayah each day, the same for everyone on that day. */
export async function fetchAyahOfDay(day = ayahDay()): Promise<AyahOfDay> {
  const n = ((day * 7919) % 6236) + 1;
  let surah = 114;
  while (OFFSET[surah - 1] >= n) {
    surah--;
  }
  const a = ayahAt(await loadQuran(), surah, n - OFFSET[surah - 1]);
  return {
    surah,
    surahName: SURAHS[surah - 1].englishName,
    surahArabic: SURAHS[surah - 1].name,
    ayah: a.numberInSurah,
    arabic: a.arabic,
    english: a.english,
    urdu: a.urdu,
  };
}

/** letters only: no harakat, tatweel or Quranic marks; alef/ya forms unified */
const normArabic = (t: string) =>
  t
    // harakat, superscript alef, tatweel and Quranic marks
    .replace(/[\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, '')
    // Urdu and Arabic forms of the same letter
    .replace(/[\u06CC\u0649]/g, '\u064A') // ی ى -> ي
    .replace(/[\u06C1\u06C3\u0629]/g, '\u0647') // ہ ۃ ة -> ه
    .replace(/\u06A9/g, '\u0643') // ک -> ك
    // alef in any form is dropped: the Uthmani script often writes a long
    // "aa" with a small mark instead (العٰلمين vs العالمين)
    .replace(/[\u0627\u0671\u0622\u0623\u0625]/g, '');
const normLatin = (t: string) => t.toLowerCase();
const ARABIC_SCRIPT = /[؀-ۿ]/;

/**
 * Search the English and Urdu translations (and the Arabic, ignoring
 * diacritics) on the phone. Each match shows the text it was found in.
 */
export async function searchQuran(query: string): Promise<SearchMatch[]> {
  const q0 = query.trim();
  if (!q0) {
    return [];
  }
  const q = await loadQuran();
  const arabicQuery = ARABIC_SCRIPT.test(q0);
  const needle = arabicQuery ? normArabic(q0) : normLatin(q0);
  const out: SearchMatch[] = [];
  SURAHS.forEach((m, si) => {
    for (let i = 0; i < m.numberOfAyahs; i++) {
      let text: string | null = null;
      if (arabicQuery) {
        if (
          q.ur[si][i].includes(q0) ||
          normArabic(q.ur[si][i]).includes(needle)
        ) {
          text = q.ur[si][i];
        } else if (normArabic(q.ar[si][i]).includes(needle)) {
          text = q.ar[si][i];
        }
      } else if (normLatin(q.en[si][i]).includes(needle)) {
        text = q.en[si][i];
      }
      if (text) {
        out.push({
          surah: m.number,
          surahName: m.englishName,
          ayah: i + 1,
          text,
        });
      }
    }
  });
  return out;
}

/* ---------- Prayer times (calculated on the phone) ---------- */

const pad = (n: number) => String(n).padStart(2, '0');

export type PrayerPlace = {
  city: string;
  country: string;
  lat: number | null;
  lng: number | null;
  hanafi: boolean;
};

type Geo = { lat: number; lng: number; timezone: string };

const deviceZone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
};

/** the default location (before the user picks one) is the Kaaba */
const isMakkahDefault = (p: PrayerPlace) =>
  p.lat === 21.4225 && p.lng === 39.8262;

/**
 * Coordinates and time zone for a place. GPS places use the device's zone.
 * A typed-in city is looked up online once (via Aladhan) and remembered, so
 * after that it works offline too.
 */
async function geoOf(p: PrayerPlace): Promise<Geo> {
  if (p.lat != null && p.lng != null) {
    return {
      lat: p.lat,
      lng: p.lng,
      timezone: isMakkahDefault(p) ? 'Asia/Riyadh' : deviceZone(),
    };
  }
  const key = `geo:v1:${p.city}:${p.country}`.toLowerCase();
  const hit = await AsyncStorage.getItem(key);
  if (hit) {
    return JSON.parse(hit) as Geo;
  }
  let data: any;
  try {
    data = await getJson<any>(
      `${ALADHAN}/timingsByCity?city=${encodeURIComponent(
        p.city,
      )}&country=${encodeURIComponent(p.country)}`,
    );
  } catch (e: any) {
    throw new Error(
      e?.code
        ? tr(
            'Could not find {city}, {country}. Check the spelling in Settings.',
            { city: p.city, country: p.country },
          )
        : tr(
            'Connect to the internet once to find {city}, or use your location in Settings.',
            { city: p.city },
          ),
    );
  }
  const geo: Geo = {
    lat: Number(data.meta.latitude),
    lng: Number(data.meta.longitude),
    timezone: data.meta.timezone,
  };
  await AsyncStorage.setItem(key, JSON.stringify(geo));
  return geo;
}

/** "HH:mm" of an instant, in the given IANA time zone */
function hhmm(t: Date, timeZone: string) {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone,
    }).formatToParts(t);
    const get = (type: string) => parts.find(x => x.type === type)?.value;
    return `${get('hour')}:${get('minute')}`;
  } catch {
    return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
  }
}

const WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];
const MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

function timingsFor(geo: Geo, date: Date, hanafi: boolean) {
  // noon of that calendar day, so the date is the same in any zone
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 12);
  const t = calcPrayerTimes(geo.lat, geo.lng, day, hanafi);
  const timings = {} as Record<PrayerName, string>;
  PRAYERS.forEach(p => {
    timings[p] = hhmm(t[p], geo.timezone);
  });
  return { timings, method: t.method };
}

export async function fetchPrayerTimes(
  place: PrayerPlace,
  date = new Date(),
): Promise<PrayerDay> {
  const geo = await geoOf(place);
  const { timings, method } = timingsFor(geo, date, place.hanafi);
  const h = hijriOf(date);
  return {
    timings,
    hijri: {
      day: String(h.day),
      month: h.month,
      monthEn: HIJRI_MONTHS[h.month - 1].en,
      monthAr: HIJRI_MONTHS[h.month - 1].ar,
      year: String(h.year),
    },
    gregorian: `${pad(date.getDate())} ${
      MONTHS[date.getMonth()]
    } ${date.getFullYear()}`,
    method,
    timezone: geo.timezone,
  };
}

export type RamadanDay = {
  day: number; // 1..30
  date: Date; // local midnight of the Gregorian date
  weekday: string;
  gregorian: string; // DD-MM-YYYY
  sehri: string; // "HH:mm" (Fajr – stop eating)
  iftar: string; // "HH:mm" (Maghrib)
  jafria?: FastTimes['jafria'];
};

/** Ramadan timetable for a Hijri year (calculated; moon sighting may shift it by a day). */
export async function fetchRamadan(
  place: PrayerPlace,
  hijriYear: number,
  fiqh: Fiqh = 'hanafi',
): Promise<RamadanDay[]> {
  const geo = await geoOf(place);
  return ramadanDates(hijriYear).map((date, i) => {
    const noon = new Date(date);
    noon.setHours(12);
    const t = calcFastTimes(geo.lat, geo.lng, noon, fiqh);
    return {
      day: i + 1,
      date,
      weekday: WEEKDAYS[date.getDay()],
      gregorian: `${pad(date.getDate())}-${pad(
        date.getMonth() + 1,
      )}-${date.getFullYear()}`,
      sehri: hhmm(t.sehri, geo.timezone),
      iftar: hhmm(t.iftar, geo.timezone),
      jafria: t.jafria,
    };
  });
}

/**
 * Drop what earlier versions cached from the online APIs: the app now has
 * it all built in. (Keeps `geo:` lookups for typed-in cities.)
 */
export async function pruneOldCaches() {
  const keys = await AsyncStorage.getAllKeys();
  const old = keys.filter(k => k.startsWith('cache:'));
  if (old.length) {
    await AsyncStorage.removeMany(old);
  }
}

/* ---------- Hadith (bundled) ---------- */

export type Hadith = {
  number: number;
  arabic: string;
  english: string;
  urdu: string;
};

/** One book of Sahih al-Bukhari in Arabic, English (Muhsin Khan) and Urdu. */
export async function fetchBukhariBook(book: number): Promise<Hadith[]> {
  type Row = [number, string, string, string];
  const rows = await readOffline<Row[]>(`bukhari/${book}.json`);
  return rows.map(([number, arabic, english, urdu]) => ({
    number,
    arabic,
    english,
    urdu,
  }));
}
