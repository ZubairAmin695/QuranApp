import AsyncStorage from '@react-native-async-storage/async-storage';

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
  hijri: { day: string; monthEn: string; monthAr: string; year: string };
  gregorian: string;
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
  const bare = (w: string) => w.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '');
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

type EditionSingle = {
  text: string;
  numberInSurah: number;
  surah: { number: number; englishName: string; name: string };
};

/** A different ayah each day, the same for everyone on that day. */
export function fetchAyahOfDay(): Promise<AyahOfDay> {
  const day = Math.floor(Date.now() / 86400000);
  const n = ((day * 7919) % 6236) + 1;
  return cached(`cache:aotd:${day}`, async () => {
    const [ar, en, ur] = await getJson<EditionSingle[]>(
      `${QURAN}/ayah/${n}/editions/${ARABIC},${ENGLISH},${URDU}`,
    );
    return {
      surah: ar.surah.number,
      surahName: ar.surah.englishName,
      surahArabic: ar.surah.name,
      ayah: ar.numberInSurah,
      arabic: ar.text,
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

/** Prayer times: University of Islamic Sciences, Karachi method + Hanafi Asr. */
export function fetchPrayerTimes(
  city: string,
  country: string,
  date = new Date(),
): Promise<PrayerDay> {
  const d = `${pad(date.getDate())}-${pad(
    date.getMonth() + 1,
  )}-${date.getFullYear()}`;
  const key = `cache:prayer:${city}:${country}:${d}`.toLowerCase();
  return cached(key, async () => {
    const data = await getJson<any>(
      `${ALADHAN}/timingsByCity/${d}?city=${encodeURIComponent(
        city,
      )}&country=${encodeURIComponent(country)}&method=1&school=1`,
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
        monthEn: h.month.en,
        monthAr: h.month.ar,
        year: h.year,
      },
      gregorian: data.date.readable,
    };
  });
}
