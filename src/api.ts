import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE = 'https://api.alquran.cloud/v1';
export const TRANSLATION = 'en.sahih';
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
  translation: string;
  audio: string;
};

export type SearchMatch = {
  surah: number;
  surahName: string;
  ayah: number;
  text: string;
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

/** Fetch from network, falling back to (and refreshing) an AsyncStorage cache for offline use. */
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
  return cached('cache:surahs', () => getJson<SurahMeta[]>(`${BASE}/surah`));
}

type EditionAyah = { numberInSurah: number; text: string; audio?: string };

export function fetchSurah(number: number): Promise<Ayah[]> {
  return cached(`cache:surah:${number}`, async () => {
    const editions = await getJson<{ ayahs: EditionAyah[] }[]>(
      `${BASE}/surah/${number}/editions/quran-uthmani,${TRANSLATION},${RECITER}`,
    );
    const [arabic, translation, audio] = editions;
    return arabic.ayahs.map((a, i) => ({
      numberInSurah: a.numberInSurah,
      arabic: a.text,
      translation: translation.ayahs[i].text,
      audio: audio.ayahs[i].audio ?? '',
    }));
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
      `${BASE}/search/${q}/all/${TRANSLATION}`,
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
