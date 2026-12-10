/**
 * App language. Only the interface text is translated: the Quran, the 16-line
 * mushaf, duas, hadith and their translations are content and stay as they are.
 *
 * Texts are keyed by their English wording, e.g. tr('Save city'); anything a
 * language lacks falls back to English. `{name}` marks a value filled in.
 * <App> remounts the navigator when the language changes, so screens can call
 * tr() directly. Call it while rendering, not in module-level constants.
 */
export type Language =
  | 'en'
  | 'ur'
  | 'ar'
  | 'bn'
  | 'ms'
  | 'id'
  | 'tr'
  | 'el'
  | 'la';

/** in the order shown in Settings, each by its own name */
export const LANGUAGES: { code: Language; name: string }[] = [
  { code: 'en', name: 'English' },
  { code: 'ur', name: 'اردو' },
  { code: 'ar', name: 'العربية' },
  { code: 'bn', name: 'বাংলা' },
  { code: 'ms', name: 'Bahasa Melayu' },
  { code: 'id', name: 'Bahasa Indonesia' },
  { code: 'tr', name: 'Türkçe' },
  { code: 'el', name: 'Ελληνικά' },
  { code: 'la', name: 'Latina' },
];

type Texts = Record<string, string>;
export const TEXTS: Record<Exclude<Language, 'en'>, Texts> = {
  ur: require('./ur.json'),
  ar: require('./ar.json'),
  bn: require('./bn.json'),
  ms: require('./ms.json'),
  id: require('./id.json'),
  tr: require('./tr.json'),
  el: require('./el.json'),
  la: require('./la.json'),
};

let current: Language = 'en';
export const getLanguage = () => current;
export function setLanguage(l: Language) {
  current = l;
}

export const isRtl = () => current === 'ur' || current === 'ar';

/** the phone's language when the app has it, otherwise English */
export function deviceLanguage(): Language {
  try {
    const code = Intl.DateTimeFormat()
      .resolvedOptions()
      .locale.split(/[-_]/)[0];
    // Android reports Indonesian by its old code on some phones
    const wanted = code === 'in' ? 'id' : code;
    return LANGUAGES.find(l => l.code === wanted)?.code ?? 'en';
  } catch {
    return 'en';
  }
}

export function tr(text: string, vars?: Record<string, string | number>) {
  const s = (current !== 'en' && TEXTS[current][text]) || text;
  return vars
    ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m))
    : s;
}

/** "نماز · Namaz" style pairs, without repeating the Urdu in Urdu */
export function withUrdu(text: string, urdu: string) {
  const s = tr(text);
  return s === urdu ? s : `${s} · ${urdu}`;
}

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const monthName = (m: number) => tr(MONTHS[m]);
/** "Dec"; the full name in other languages, where cutting letters off is wrong */
export const monthShort = (m: number) =>
  current === 'en' ? MONTHS[m].slice(0, 3) : monthName(m);
export const weekdayName = (d: number) => tr(WEEKDAYS[d]);
export const weekdayLetter = (d: number) => Array.from(weekdayName(d))[0];
