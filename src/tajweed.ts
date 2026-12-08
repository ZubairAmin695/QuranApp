/**
 * Colour-coded tajweed for the Indo-Pak (16-line) text, in the style of the
 * Pakistani colour-coded Qurans: غنّہ, قلقلہ and ادغام.
 *
 * The public tajweed APIs (quran.com, alquran.cloud) only cover the Uthmani
 * (Madani) script, so the rules are applied here to the Indo-Pak spelling.
 */

export const TAJWEED = {
  ghunna: { color: '#D3175B', label: 'غنّہ', en: 'Ghunna' },
  qalqala: { color: '#0B9444', label: 'قلقلہ', en: 'Qalqala' },
  idgham: { color: '#1F6FD1', label: 'ادغام', en: 'Idgham' },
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
const MADDA = '\u0653';

const QALQALA = 'قطبجد';
const IKHFA = 'تثجدذزسشصضطظفقكک';
const IDGHAM_GHUNNA = 'یيىنمو';
const IDGHAM_PLAIN = 'لر';
/** letters that never take the "silent" colour */
const NOT_SILENT = 'اآأإٱوىیيءئؤۂۃهةۀ';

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
    if (c.b === 'ن' && sakin(c) && nx) {
      if (IKHFA.includes(nx.b) || nx.b === 'ب') {
        rules[i] = 'ghunna'; // ikhfa / iqlab
        continue;
      }
      if (
        crossWord &&
        hasShadda(nx) &&
        (IDGHAM_GHUNNA + IDGHAM_PLAIN).includes(nx.b)
      ) {
        rules[i] = 'idgham';
        continue;
      }
    }
    if (c.b === 'م' && sakin(c) && crossWord && nx) {
      if (nx.b === 'ب') {
        rules[i] = 'ghunna'; // ikhfa shafawi
        continue;
      }
      if (nx.b === 'م' && hasShadda(nx)) {
        rules[i] = 'idgham';
        continue;
      }
    }
    if (hasTanween(c) && i === lastLetter && nextFirst && !stopAfter) {
      if (IKHFA.includes(nextFirst.b) || nextFirst.b === 'ب') {
        rules[i] = 'ghunna';
        continue;
      }
    }
    // doubled ی / و after a noon sakin or tanween: idgham with ghunna
    if (i === firstLetter && idghamGhunnaFrom(prev, c)) {
      rules[i] = 'ghunna';
      continue;
    }

    // ---- qalqala --------------------------------------------------------
    if (
      QALQALA.includes(c.b) &&
      (SUKOON.test(c.m) || (i === lastLetter && stopAfter))
    ) {
      rules[i] = 'qalqala';
      continue;
    }

    // ---- silent letter merged into a following shadda --------------------
    if (
      !NOT_SILENT.includes(c.b) &&
      !SUKOON.test(c.m) &&
      !VOWEL.test(c.m) &&
      !hasShadda(c) &&
      !c.m.includes(MADDA) &&
      hasShadda(nx) &&
      // not the lam of the name Allah (اللّٰه / لِلّٰه)
      !(c.b === 'ل' && nx?.b === 'ل' && nx.m.includes(SUPERSCRIPT_ALEF)) &&
      i > 0
    ) {
      rules[i] = 'idgham';
    }
  }
  return toSegments(cs, rules);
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

function toSegments(cs: Cluster[], rules: (Rule | undefined)[]): Segment[] {
  const segs: Segment[] = [];
  cs.forEach((c, i) => {
    const last = segs[segs.length - 1];
    if (last && last.rule === rules[i]) {
      last.t += c.b + c.m;
    } else {
      segs.push({ t: c.b + c.m, rule: rules[i] });
    }
  });
  return segs;
}
