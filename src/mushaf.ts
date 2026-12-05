/**
 * Indo-Pak 16-line mushaf (Taj Company layout, 548 pages).
 * Layout + word text: Quranic Universal Library (qul.tarteel.ai), via the
 * Quranwise repository. Font: "AlQuran IndoPak by QuranWBW".
 */
const pages: Line[][] = require('./data/mushaf16/pages.json');
const words: string[] = require('./data/mushaf16/words.json');
const meta: {
  pageInfo: [number, number, number][];
  surahStartPage: number[];
  surahNames: string[];
  surahEnglish: string[];
} = require('./data/mushaf16/meta.json');

/**
 * [0, centered, firstWordId, lastWordId]  ayah words
 * [1, surahNumber, basmallahInHeader]     surah header
 * [2]                                     basmallah row
 */
export type Line = [0, number, number, number] | [1, number, number] | [2];

export const TOTAL_PAGES = pages.length;
export const MUSHAF_FONT = 'AlQuran-IndoPak-by-QuranWBW';

export function pageLines(page: number): Line[] {
  return pages[page - 1];
}

/** word ids are 1-based across the whole Quran */
export function lineWords(first: number, last: number): string[] {
  return words.slice(first - 1, last);
}

export const BASMALLAH_WORDS = words.slice(0, 4);

export function pageInfo(page: number) {
  const [surah, ayah, juz] = meta.pageInfo[page - 1];
  return { surah, ayah, juz, surahName: meta.surahEnglish[surah - 1] };
}

export function surahStartPage(surah: number) {
  return meta.surahStartPage[surah - 1];
}

export function surahArabicName(surah: number) {
  return meta.surahNames[surah - 1];
}

export function surahEnglishName(surah: number) {
  return meta.surahEnglish[surah - 1];
}
