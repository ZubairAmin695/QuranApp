/**
 * Hisn al-Muslim (Fortress of the Muslim) by Sa'id bin Ali bin Wahf
 * Al-Qahtani — Arabic text, transliteration and English translation from the
 * official hisnmuslim.com API, bundled for offline use.
 */
export type Dua = {
  ar: string;
  tr: string;
  en: string;
  repeat: number;
  /** recitation file number on hisnmuslim.com */
  audio: number;
};

export const duaAudioUrl = (d: Dua) =>
  `https://www.hisnmuslim.com/audio/ar/${d.audio}.mp3`;
export type DuaChapter = {
  id: number;
  title: string;
  titleAr: string;
  duas: Dua[];
};
export type DuaCategory = {
  key: string;
  title: string;
  titleUr: string;
  chapters: number[];
};

const data: {
  categories: DuaCategory[];
  chapters: DuaChapter[];
} = require('./data/duas.json');

export const categories = data.categories;
const byId = new Map(data.chapters.map(c => [c.id, c]));

export const chapter = (id: number) => byId.get(id)!;
export const category = (key: string) => categories.find(c => c.key === key)!;

/** Short, frequently used duas to rotate as "Dua of the Day". */
const DAILY = [1, 10, 11, 69, 70, 95, 13, 14, 3, 6, 7, 8, 9, 29, 34, 43];

export function duaOfTheDay() {
  const day = Math.floor(Date.now() / 86400000);
  const c = chapter(DAILY[day % DAILY.length]);
  return { chapter: c, dua: c.duas[0] };
}
