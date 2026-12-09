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

/** the 16-line page on which an ayah (or the part of it that starts) lies */
export function pageOfAyah(surah: number, ayah: number) {
  let lo = 1;
  let hi = meta.pageInfo.length;
  while (lo < hi) {
    const mid = Math.floor((lo + hi + 1) / 2);
    const [s, a] = meta.pageInfo[mid - 1];
    if (s < surah || (s === surah && a <= ayah)) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  return lo;
}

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

/**
 * Margin marks per page, from scripts in the data build:
 *   [line, 0, rukuInSurah, ayahsInRuku, rukuInPara]  ruku end (ع)
 *   [line, 1 | 2 | 3]                                الربع / النصف / الثلٰثة
 *   [line, 4, manzil]                                manzil start
 *   [line, 5]                                        sajda
 * Ruku, quarter, manzil and sajda positions: Tanzil metadata via alquran.cloud.
 */
export type MarginMark = number[];
const marks: MarginMark[][] = require('./data/mushaf16/marks.json');

export function pageMarks(page: number): Map<number, MarginMark[]> {
  const byLine = new Map<number, MarginMark[]>();
  for (const m of marks[page - 1] ?? []) {
    byLine.set(m[0], [...(byLine.get(m[0]) ?? []), m]);
  }
  return byLine;
}

/** global word id of the first word on a line (for the word after a page) */
export function wordAt(id: number): string | undefined {
  return words[id - 1];
}

const URDU_DIGITS = '۰۱۲۳۴۵۶۷۸۹';
export function urduNumber(n: number) {
  return String(n).replace(/\d/g, d => URDU_DIGITS[Number(d)]);
}

/** "سُورَةُ البَقَرَةِ" -> "البَقَرَةِ" */
export function surahShortArabic(surah: number) {
  return meta.surahNames[surah - 1].replace(/^سُورَةُ\s+/, '');
}

/*
 * Ayah index over the 16-line text, so the other screens can show the same
 * verified Indo-Pak text and font instead of the Uthmani text from the API.
 *
 * Each ayah ends with a numbered-circle token (U+F500 + n - 1 for ayah n,
 * with special codes for sajda ayahs). Two private-use tokens are whole
 * words drawn as one glyph (وَلْیَتَلَطَّفْ 18:19, ثُلُثَیِ 73:20), not ayah ends. The
 * 16-line Fatiha leaves its bismillah unnumbered; the app counts it as
 * ayah 1 (Hafs), so Fatiha's circles are renumbered.
 */
const ARABIC_LETTER = /[ء-يٱ-ۓ]/;
const WORD_GLYPHS = new Set([0xf658, 0xf666]);
/** [surah][ayah] -> [first word id, ayah-end token id] */
let ayahIndex: [number, number][][] | null = null;

function isPua(t: string) {
  const c = t.charCodeAt(0);
  return c >= 0xe000 && c <= 0xf8ff;
}

function buildAyahIndex() {
  const index: [number, number][][] = [];
  let surah = 0;
  let start = 0;
  for (const page of pages) {
    for (const line of page) {
      if (line[0] === 1) {
        surah = line[1];
        index[surah] = [];
        start = 0;
      }
      if (line[0] !== 0) {
        continue;
      }
      for (let id = line[2]; id <= line[3]; id++) {
        const t = words[id - 1];
        if (!t || ARABIC_LETTER.test(t) || !isPua(t) || WORD_GLYPHS.has(t.charCodeAt(0))) {
          if (!start) {
            start = id;
          }
          continue;
        }
        index[surah].push([start || id, id]);
        start = 0;
      }
    }
  }
  return index;
}

/**
 * One ayah in the 16-line Indo-Pak text: its words and its end circle
 * (with any waqf sign on it). Draw both in MUSHAF_FONT.
 */
export function ayahIndoPak(
  surah: number,
  ayah: number,
): { words: string[]; end: string } | null {
  ayahIndex = ayahIndex ?? buildAyahIndex();
  const r = ayahIndex[surah]?.[ayah - 1];
  if (!r) {
    return null;
  }
  const ws = words.slice(r[0] - 1, r[1] - 1);
  let end = words[r[1] - 1];
  if (surah === 1) {
    end = String.fromCharCode(0xf500 + ayah - 1) + end.slice(1);
  }
  return { words: ws, end };
}
