/**
 * Colour-coded tajweed for the Indo-Pak (16-line) text, in the style of the
 * Pakistani colour-coded Qurans: غنّہ (pink), اخفاء (orange), تفخیم (green)
 * and قلقلہ (blue).
 *
 * The public tajweed APIs (quran.com, alquran.cloud) only cover the Uthmani
 * (Madani) script, so the rules are applied here to the Indo-Pak spelling.
 */

export const TAJWEED = {
  ghunna: { color: '#E0157F', label: 'غنّہ', en: 'Ghunna' },
  ikhfa: { color: '#F07800', label: 'اخفاء', en: 'Ikhfa' },
  tafkheem: { color: '#0B9444', label: 'تفخیم', en: 'Tafkheem' },
  qalqala: { color: '#1F6FD1', label: 'قلقلہ', en: 'Qalqala' },
} as const;
export type Rule = keyof typeof TAJWEED;
export type Segment = { t: string; rule?: Rule };

const MARK =
  /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u200C\u200D\uF500-\uF8FF]/;
const LETTER = /[\u0621-\u064A\u0671-\u06D3]/;
const SUKOON = /[\u0652\u06E1]/;
const VOWEL = /[\u064B-\u0650\u0656\u0657\u065E\u0670\u08F0-\u08F2]/;
const TANWEEN = /[\u064B-\u064D\u08F0-\u08F2]/;
const SHADDA = '\u0651';
const SUPERSCRIPT_ALEF = '\u0670';

const QALQALA = 'قطبجد';
const IKHFA = 'تثجدذزسشصضطظفقكک';
/** always-heavy letters: خُصَّ ضَغْطٍ قِظْ */
const HEAVY = 'خصضغطقظ';
/** fatha, damma and their tanween / superscript alef (they make ر and اللّٰه heavy) */
const OPEN_VOWEL = /[\u064B\u064C\u064E\u064F\u0657\u0670\u08F0\u08F1]/;
const KASRA = /[\u064D\u0650\u0656\u08F2]/;

type Cluster = { b: string; m: string };

function clusters(word: string): Cluster[] {
  const out: Cluster[] = [];
  for (const ch of word) {
    if (MARK.test(ch) && out.length) {
      out[out.length - 1].m += ch;
    } else {
      out.push({ b: ch, m: '' });
    }
  }
  return out;
}

const isLetter = (c?: Cluster) => !!c && LETTER.test(c.b);
const sakin = (c: Cluster) =>
  SUKOON.test(c.m) || (!VOWEL.test(c.m) && !c.m.includes(SHADDA));
const hasTanween = (c: Cluster) => TANWEEN.test(c.m);
const hasShadda = (c?: Cluster) => !!c && c.m.includes(SHADDA);

/** an ayah-end marker (no letters, only the numbered circle and marks) */
export function isAyahEnd(token: string) {
  return !LETTER.test(token);
}

/**
 * Splits `word` into coloured segments. `next` is the following token (the
 * next word, or the ayah-end marker) and `prev` the token before it; they
 * decide the rules that work across words.
 */
export function tajweedSegments(
  word: string,
  next?: string,
  prev?: string,
): Segment[] {
  if (!LETTER.test(word)) {
    return [{ t: word }];
  }
  const cs = clusters(word);
  const stopAfter = !next || isAyahEnd(next);
  const nextWord = !stopAfter && next ? clusters(next) : [];
  const nextFirst = nextWord.find(isLetter);
  const rules: (Rule | undefined)[] = cs.map(() => undefined);
  const firstLetter = cs.findIndex(isLetter);
  let lastLetter = -1;
  cs.forEach((c, i) => {
    if (isLetter(c)) {
      lastLetter = i;
    }
  });
  // the letter that carries the word's tanween: the last letter, or the one
  // before a silent alif / ی (هُدًی، عَلِیْمًا)
  let tanweenAt = lastLetter;
  if (lastLetter > 0 && 'اىی'.includes(cs[lastLetter].b) && !VOWEL.test(cs[lastLetter].m)) {
    const k = prevLetter(cs, lastLetter);
    if (k >= 0 && hasTanween(cs[k])) {
      tanweenAt = k;
    }
  }

  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    if (!isLetter(c)) {
      continue;
    }
    // next letter: in this word, or the first letter of the next word
    let j = i + 1;
    while (j < cs.length && !isLetter(cs[j])) {
      j++;
    }
    const inWord = j < cs.length;
    const nx = inWord ? cs[j] : nextFirst;
    const crossWord = !inWord && !!nextFirst;

    // ---- ghunna -------------------------------------------------------
    if ('نم'.includes(c.b) && hasShadda(c)) {
      rules[i] = 'ghunna';
      continue;
    }
    // ---- ikhfa (and iqlab, which is read with ghunna) --------------------
    if (c.b === 'ن' && sakin(c) && nx) {
      if (IKHFA.includes(nx.b)) {
        rules[i] = 'ikhfa';
        continue;
      }
      if (nx.b === 'ب') {
        rules[i] = 'ghunna'; // iqlab
        continue;
      }
    }
    if (c.b === 'م' && sakin(c) && crossWord && nx?.b === 'ب') {
      rules[i] = 'ghunna'; // meem sakin before ب is read with ghunna
      continue;
    }
    if (hasTanween(c) && i === tanweenAt && nextFirst && !stopAfter) {
      if (IKHFA.includes(nextFirst.b)) {
        rules[i] = 'ikhfa';
        continue;
      }
      if (nextFirst.b === 'ب') {
        rules[i] = 'ghunna'; // iqlab
        continue;
      }
    }
    // doubled ی / و after a noon sakin or tanween: idgham with ghunna
    if (i === firstLetter && idghamGhunnaFrom(prev, c)) {
      rules[i] = 'ghunna';
      continue;
    }

    // ---- qalqala --------------------------------------------------------
    // (not when the sakin letter merges into a doubled next letter:
    // قَدْ تَّبَیَّنَ، اِذْ ظَّلَمُوْا، ارْكَبْ مَّعَنَا)
    if (
      QALQALA.includes(c.b) &&
      ((SUKOON.test(c.m) && !hasShadda(nx)) || (i === lastLetter && stopAfter))
    ) {
      rules[i] = 'qalqala';
      continue;
    }

    // ---- tafkheem (heavy letters) ----------------------------------------
    if (HEAVY.includes(c.b)) {
      rules[i] = 'tafkheem';
      continue;
    }
    if (c.b === 'ر' && heavyRa(cs, i, prev, i === lastLetter && stopAfter)) {
      rules[i] = 'tafkheem';
      continue;
    }
    // the lam of اللّٰه after a fatha or damma
    if (
      c.b === 'ل' &&
      hasShadda(c) &&
      c.m.includes(SUPERSCRIPT_ALEF) &&
      cs[i + 1]?.b === 'ه' &&
      cs[i - 1]?.b === 'ل' &&
      !KASRA.test(vowelBefore(cs, i, prev))
    ) {
      rules[i] = 'tafkheem';
    }
  }
  return toSegments(cs, rules);
}

/** the vowel marks of the nearest voweled letter before cs[i] (crossing into `prev`) */
function vowelBefore(cs: Cluster[], i: number, prev?: string): string {
  for (let k = i - 1; k >= 0; k--) {
    if (isLetter(cs[k]) && (VOWEL.test(cs[k].m) || SUKOON.test(cs[k].m))) {
      return cs[k].m;
    }
  }
  if (prev && LETTER.test(prev)) {
    const pc = clusters(prev);
    for (let k = pc.length - 1; k >= 0; k--) {
      if (isLetter(pc[k]) && VOWEL.test(pc[k].m)) {
        return pc[k].m;
      }
    }
  }
  return ''; // start of a recitation: read heavy
}

/** index of the letter before cs[i] in the word, or -1 */
function prevLetter(cs: Cluster[], i: number) {
  for (let k = i - 1; k >= 0; k--) {
    if (isLetter(cs[k])) {
      return k;
    }
  }
  return -1;
}

/** index of the letter after cs[i] in the word, or -1 */
function nextLetter(cs: Cluster[], i: number) {
  for (let k = i + 1; k < cs.length; k++) {
    if (isLetter(cs[k])) {
      return k;
    }
  }
  return -1;
}

/**
 * Is ر heavy (تفخیم)?
 *  - with fatha / damma: heavy; with kasra: light
 *  - sakin after fatha / damma: heavy; after kasra: light, unless a heavy
 *    letter follows in the same word (قِرْطَاسٍ، مِرْصَادًا، فِرْقَةٍ)
 *  - sakin after hamzat-ul-wasl (ارْجِعُوْا، اِرْتَابُوْا): heavy
 *  - stopping on it at the end of an ayah, its own vowel is dropped and the
 *    letter before decides: light after a kasra, after ی sakin (قَدِیْرٌ،
 *    خَیْرٌ) or after a sakin letter that follows a kasra (الذِّكْرِ); heavy
 *    otherwise (الْقَدْرِ، الْفَجْرِ، النَّارُ). After a sakin heavy letter it
 *    keeps its written vowel's side (مِصْرَ heavy, الْقِطْرِ light).
 */
function heavyRa(cs: Cluster[], i: number, prev: string | undefined, stop: boolean) {
  const m = cs[i].m;
  if (stop) {
    const k = prevLetter(cs, i);
    if (k < 0) {
      return !KASRA.test(m);
    }
    const p = cs[k];
    if (KASRA.test(p.m)) {
      return false;
    }
    if ('یيى'.includes(p.b) && !VOWEL.test(p.m) && !hasShadda(p)) {
      return false;
    }
    if (SUKOON.test(p.m)) {
      const k2 = prevLetter(cs, k);
      if (k2 >= 0 && KASRA.test(cs[k2].m)) {
        return HEAVY.includes(p.b) && !KASRA.test(m);
      }
    }
    return true;
  }
  if (OPEN_VOWEL.test(m)) {
    return true;
  }
  if (KASRA.test(m)) {
    return false;
  }
  // sakin ر
  const k = prevLetter(cs, i);
  if (k >= 0 && cs[k].b === 'ا' && prevLetter(cs, k) < 0) {
    return true; // after hamzat-ul-wasl: its kasra is only for starting
  }
  const before = vowelBefore(cs, i, prev);
  if (KASRA.test(before)) {
    const n = nextLetter(cs, i);
    return n >= 0 && HEAVY.includes(cs[n].b);
  }
  return before !== '';
}

/**
 * A doubled ی / و at the start of a word, after a noon sakin or tanween at
 * the end of the previous word (idgham with ghunna).
 */
function idghamGhunnaFrom(prevWord: string | undefined, c: Cluster) {
  if (
    !prevWord ||
    !LETTER.test(prevWord) ||
    !'یيىو'.includes(c.b) ||
    !hasShadda(c)
  ) {
    return false;
  }
  const pc = clusters(prevWord).filter(isLetter);
  const last = pc[pc.length - 1];
  const beforeLast = pc[pc.length - 2];
  if (hasTanween(last) || (last.b === 'ن' && sakin(last))) {
    return true;
  }
  // tanween written before a silent alif / ی: هُدًی, عَلِیْمًا
  return (
    !!beforeLast &&
    hasTanween(beforeLast) &&
    'اىی'.includes(last.b) &&
    !VOWEL.test(last.m)
  );
}

/** a waqf (pause) sign, or a private-use mushaf mark after it */
const WAQF = /[\u06D6-\u06DC\u06DE\u06E9\uE000-\uF8FF]/;

function toSegments(cs: Cluster[], rules: (Rule | undefined)[]): Segment[] {
  const segs: Segment[] = [];
  const add = (t: string, rule: Rule | undefined) => {
    if (!t) return;
    const last = segs[segs.length - 1];
    if (last && last.rule === rule) last.t += t;
    else segs.push({ t, rule });
  };
  cs.forEach((c, i) => {
    // waqf signs ride on the last letter's cluster but are not part of the
    // letter: they keep the plain text colour
    const w = rules[i] ? c.m.search(WAQF) : -1;
    if (w < 0) {
      add(c.b + c.m, rules[i]);
    } else {
      add(c.b + c.m.slice(0, w), rules[i]);
      add(c.m.slice(w), undefined);
    }
  });
  return segs;
}
