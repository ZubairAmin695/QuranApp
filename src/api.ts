import AsyncStorage from '@react-native-async-storage/async-storage';
import { JUZ, MADANI_START } from './juz';

const QURAN = 'https://api.alquran.cloud/v1';
const ALADHAN = 'https://api.aladhan.com/v1';
export const ARABIC = 'quran-uthmani';
export const ENGLISH = 'en.sahih'; // Sahih International
export const URDU = 'ur.jalandhry'; // Fateh Muhammad Jalandhry
export const RECITER = 'ar.alafasy';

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

/** Read-through cache in AsyncStorage so content works offline once viewed. */
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = await AsyncStorage.getItem(key);
  if (hit) {
    return JSON.parse(hit) as T;
  }
  const data = await load();
  await AsyncStorage.setItem(key, JSON.stringify(data));
  return data;
}

export function fetchSurahList(): Promise<SurahMeta[]> {
  return cached('cache:surahs', () => getJson<SurahMeta[]>(`${QURAN}/surah`));
}

/**
 * The Uthmani text prefixes ayah 1 of most surahs with the Bismillah; the
 * reader shows it as a separate header instead. (Surah 1 keeps it: there it
 * is ayah 1 itself.)
 */
function stripBismillah(text: string) {
  const words = text.replace(/^\uFEFF/, '').split(' ');
  // compare base letters only: diacritic order varies between surahs
  const bare = (w: string) =>
    w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
  return words.length > 4 && bare(words[3]) === 'ٱلرحيم'
    ? words.slice(4).join(' ')
    : text;
}

type EditionAyah = { numberInSurah: number; text: string; audio?: string };

export function fetchSurah(number: number): Promise<Ayah[]> {
  return cached(`cache:surah:v3:${number}`, async () => {
    const editions = await getJson<{ ayahs: EditionAyah[] }[]>(
      `${QURAN}/surah/${number}/editions/${ARABIC},${ENGLISH},${URDU},${RECITER}`,
    );
    const [arabic, english, urdu, audio] = editions;
    return arabic.ayahs.map((a, i) => ({
      numberInSurah: a.numberInSurah,
      arabic: i === 0 && number !== 1 ? stripBismillah(a.text) : a.text,
      english: english.ayahs[i].text,
      urdu: urdu.ayahs[i].text,
      audio: audio.ayahs[i].audio ?? '',
    }));
  });
}

export type JuzAyah = Ayah & {
  surah: number;
  surahName: string;
  surahArabic: string;
};

type JuzEditionAyah = EditionAyah & {
  surah: { number: number; englishName: string; name: string };
};

/** One Madani juz with Arabic, English, Urdu and audio, across its surahs. */
function fetchMadaniJuz(juz: number): Promise<JuzAyah[]> {
  return cached(`cache:juz:v1:${juz}`, async () => {
    const editions = await Promise.all(
      [ARABIC, ENGLISH, URDU, RECITER].map(ed =>
        getJson<{ ayahs: JuzEditionAyah[] }>(`${QURAN}/juz/${juz}/${ed}`),
      ),
    );
    const [arabic, english, urdu, audio] = editions.map(e => e.ayahs);
    return arabic.map((a, i) => ({
      numberInSurah: a.numberInSurah,
      arabic:
        a.numberInSurah === 1 && a.surah.number !== 1
          ? stripBismillah(a.text)
          : a.text,
      english: english[i].text,
      urdu: urdu[i].text,
      audio: audio[i].audio ?? '',
      surah: a.surah.number,
      surahName: a.surah.englishName,
      surahArabic: a.surah.name,
    }));
  });
}

const before = (a: [number, number], b: [number, number]) =>
  a[0] < b[0] || (a[0] === b[0] && a[1] < b[1]);

/**
 * One para with Indo-Pak boundaries, assembled from the Madani juz that
 * overlap it (the API only knows the Madani division).
 */
export async function fetchPara(n: number): Promise<JuzAyah[]> {
  const start = JUZ[n - 1].start;
  const end = n < 30 ? JUZ[n].start : null; // exclusive
  const parts = MADANI_START.map((s, i) => ({
    juz: i + 1,
    from: s,
    to: i < 29 ? MADANI_START[i + 1] : null,
  })).filter(
    m => (!end || before(m.from, end)) && (!m.to || before(start, m.to)),
  );
  const lists = await Promise.all(parts.map(m => fetchMadaniJuz(m.juz)));
  return lists
    .flat()
    .filter(
      a =>
        !before([a.surah, a.numberInSurah], start) &&
        (!end || before([a.surah, a.numberInSurah], end)),
    );
}

type EditionSingle = {
  text: string;
  numberInSurah: number;
  surah: { number: number; englishName: string; name: string };
};

/** Day index used to pick the ayah of the day shown at `time`. */
export const ayahDay = (time = Date.now()) => Math.floor(time / 86400000);

/** A different ayah each day, the same for everyone on that day. */
export function fetchAyahOfDay(day = ayahDay()): Promise<AyahOfDay> {
  const n = ((day * 7919) % 6236) + 1;
  return cached(`cache:aotd:v2:${day}`, async () => {
    const [ar, en, ur] = await getJson<EditionSingle[]>(
      `${QURAN}/ayah/${n}/editions/${ARABIC},${ENGLISH},${URDU}`,
    );
    return {
      surah: ar.surah.number,
      surahName: ar.surah.englishName,
      surahArabic: ar.surah.name,
      ayah: ar.numberInSurah,
      // the reader shows the Bismillah separately; don't glue it to ayah 1
      arabic:
        ar.numberInSurah === 1 && ar.surah.number !== 1
          ? stripBismillah(ar.text)
          : ar.text,
      english: en.text,
      urdu: ur.text,
    };
  });
}

type RawMatch = {
  text: string;
  numberInSurah: number;
  surah: { number: number; englishName: string };
};

export async function searchQuran(query: string): Promise<SearchMatch[]> {
  const q = encodeURIComponent(query.trim());
  try {
    const data = await getJson<{ matches: RawMatch[] }>(
      `${QURAN}/search/${q}/all/${ENGLISH}`,
    );
    return data.matches.map(m => ({
      surah: m.surah.number,
      surahName: m.surah.englishName,
      ayah: m.numberInSurah,
      text: m.text,
    }));
  } catch (e: any) {
    // The API answers "no results" with a 404 error payload.
    if (e?.code === 404) {
      return [];
    }
    throw e;
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

export type PrayerPlace = {
  city: string;
  country: string;
  lat: number | null;
  lng: number | null;
  hanafi: boolean;
};

/**
 * Aladhan query for a place: coordinates when known, otherwise city/country.
 * No `method` is sent, so Aladhan picks the authority closest to the location
 * (e.g. Karachi for Pakistan, ISNA for North America, MWL for Europe).
 */
function placeQuery(p: PrayerPlace) {
  const school = `school=${p.hanafi ? 1 : 0}`;
  return p.lat != null && p.lng != null
    ? `latitude=${p.lat}&longitude=${p.lng}&${school}`
    : `city=${encodeURIComponent(p.city)}&country=${encodeURIComponent(
        p.country,
      )}&${school}`;
}

function placeKey(p: PrayerPlace) {
  const where =
    p.lat != null && p.lng != null
      ? `${p.lat.toFixed(2)},${p.lng.toFixed(2)}`
      : `${p.city}:${p.country}`;
  return `${where}:${p.hanafi ? 'h' : 's'}`.toLowerCase();
}

export function fetchPrayerTimes(
  place: PrayerPlace,
  date = new Date(),
): Promise<PrayerDay> {
  const d = `${pad(date.getDate())}-${pad(
    date.getMonth() + 1,
  )}-${date.getFullYear()}`;
  const byCoords = place.lat != null && place.lng != null;
  return cached(`cache:prayer:v4:${placeKey(place)}:${d}`, async () => {
    const data = await getJson<any>(
      `${ALADHAN}/${byCoords ? 'timings' : 'timingsByCity'}/${d}?${placeQuery(
        place,
      )}`,
    );
    const timings = {} as Record<PrayerName, string>;
    PRAYERS.forEach(p => {
      timings[p] = String(data.timings[p]).slice(0, 5);
    });
    const h = data.date.hijri;
    return {
      timings,
      hijri: {
        day: h.day,
        month: Number(h.month.number),
        monthEn: h.month.en,
        monthAr: h.month.ar,
        year: h.year,
      },
      gregorian: data.date.readable,
      method: data.meta?.method?.name ?? '',
      timezone: data.meta?.timezone ?? '',
    };
  });
}

export type RamadanDay = {
  day: number; // 1..30
  date: Date; // local midnight of the Gregorian date
  weekday: string;
  gregorian: string; // DD-MM-YYYY
  sehri: string; // "HH:mm" (Fajr – stop eating)
  iftar: string; // "HH:mm" (Maghrib)
};

/** Ramadan timetable for a Hijri year (calculated; moon sighting may shift it by a day). */
export function fetchRamadan(
  place: PrayerPlace,
  hijriYear: number,
): Promise<RamadanDay[]> {
  const byCoords = place.lat != null && place.lng != null;
  return cached(
    `cache:ramadan:v2:${placeKey(place)}:${hijriYear}`,
    async () => {
      const data = await getJson<any[]>(
        `${ALADHAN}/${
          byCoords ? 'hijriCalendar' : 'hijriCalendarByCity'
        }/${hijriYear}/9?${placeQuery(place)}`,
      );
      return data.map(d => {
        const [dd, mm, yyyy] = d.date.gregorian.date.split('-').map(Number);
        return {
          day: Number(d.date.hijri.day),
          date: new Date(yyyy, mm - 1, dd),
          weekday: d.date.gregorian.weekday.en,
          gregorian: d.date.gregorian.date,
          sehri: String(d.timings.Fajr).slice(0, 5),
          iftar: String(d.timings.Maghrib).slice(0, 5),
        };
      });
    },
  ).then(days =>
    // JSON caching turns Dates into strings; restore them.
    days.map(d => ({ ...d, date: new Date(d.date) })),
  );
}

const HADITH = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions';

export type Hadith = {
  number: number;
  arabic: string;
  english: string;
  urdu: string;
};

/** One book of Sahih al-Bukhari in Arabic, English (Muhsin Khan) and Urdu. */
export function fetchBukhariBook(book: number): Promise<Hadith[]> {
  return cached(`cache:bukhari:${book}`, async () => {
    const load = async (ed: string) => {
      const res = await fetch(`${HADITH}/${ed}/sections/${book}.min.json`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = await res.json();
      return new Map<number, string>(
        json.hadiths.map((h: { hadithnumber: number; text: string }) => [
          h.hadithnumber,
          h.text,
        ]),
      );
    };
    const [ar, en, ur] = await Promise.all([
      load('ara-bukhari'),
      load('eng-bukhari'),
      load('urd-bukhari'),
    ]);
    return [...ar.keys()]
      .sort((a, b) => a - b)
      .map(n => ({
        number: n,
        arabic: ar.get(n) ?? '',
        english: en.get(n) ?? '',
        urdu: ur.get(n) ?? '',
      }))
      .filter(h => h.arabic || h.english || h.urdu);
  });
}
