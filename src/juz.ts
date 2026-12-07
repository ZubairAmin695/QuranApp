/**
 * The 30 paras (ajza) with their customary names, using the Indo-Pak
 * boundaries of the Taj Company 16-line mushaf (each para begins at the top
 * of a page there). Six differ by a few ayahs from the Madani boundaries the
 * text API uses: paras 4, 7, 11, 14, 20, 21 and 23 (see MADANI_START).
 */
export type Juz = {
  n: number;
  arabic: string;
  name: string;
  /** first ayah: [surah, ayah] */
  start: [number, number];
  /** page of the 16-line mushaf where it begins */
  page: number;
};

export const JUZ: Juz[] = [
  { n: 1, arabic: 'الٓمٓ', name: 'Alif Lam Meem', start: [1, 1], page: 1 },
  { n: 2, arabic: 'سَيَقُولُ', name: 'Sayaqool', start: [2, 142], page: 20 },
  {
    n: 3,
    arabic: 'تِلْكَ ٱلرُّسُلُ',
    name: 'Tilkal Rusul',
    start: [2, 253],
    page: 38,
  },
  {
    n: 4,
    arabic: 'لَنْ تَنَالُوا',
    name: 'Lan Tanaloo',
    start: [3, 92],
    page: 56,
  },
  {
    n: 5,
    arabic: 'وَٱلْمُحْصَنَاتُ',
    name: 'Wal Mohsanat',
    start: [4, 24],
    page: 74,
  },
  {
    n: 6,
    arabic: 'لَا يُحِبُّ ٱللَّهُ',
    name: 'La Yuhibbullah',
    start: [4, 148],
    page: 92,
  },
  {
    n: 7,
    arabic: 'وَإِذَا سَمِعُوا',
    name: 'Wa Iza Samiu',
    start: [5, 83],
    page: 110,
  },
  {
    n: 8,
    arabic: 'وَلَوْ أَنَّنَا',
    name: 'Wa Lau Annana',
    start: [6, 111],
    page: 128,
  },
  {
    n: 9,
    arabic: 'قَالَ ٱلْمَلَأُ',
    name: 'Qalal Malao',
    start: [7, 88],
    page: 146,
  },
  {
    n: 10,
    arabic: 'وَٱعْلَمُوا',
    name: "Wa A'lamu",
    start: [8, 41],
    page: 164,
  },
  {
    n: 11,
    arabic: 'يَعْتَذِرُونَ',
    name: "Ya'tazeroon",
    start: [9, 94],
    page: 182,
  },
  {
    n: 12,
    arabic: 'وَمَا مِنْ دَآبَّةٍ',
    name: 'Wa Mamin Da’abbah',
    start: [11, 6],
    page: 200,
  },
  {
    n: 13,
    arabic: 'وَمَا أُبَرِّئُ',
    name: 'Wa Ma Ubarri’u',
    start: [12, 53],
    page: 218,
  },
  { n: 14, arabic: 'رُبَمَا', name: 'Rubama', start: [15, 2], page: 236 },
  {
    n: 15,
    arabic: 'سُبْحَانَ ٱلَّذِى',
    name: 'Subhanallazi',
    start: [17, 1],
    page: 254,
  },
  {
    n: 16,
    arabic: 'قَالَ أَلَمْ',
    name: 'Qal Alam',
    start: [18, 75],
    page: 272,
  },
  { n: 17, arabic: 'ٱقْتَرَبَ', name: 'Iqtaraba', start: [21, 1], page: 290 },
  {
    n: 18,
    arabic: 'قَدْ أَفْلَحَ',
    name: 'Qad Aflaha',
    start: [23, 1],
    page: 308,
  },
  {
    n: 19,
    arabic: 'وَقَالَ ٱلَّذِينَ',
    name: 'Wa Qalallazina',
    start: [25, 21],
    page: 326,
  },
  {
    n: 20,
    arabic: 'أَمَّنْ خَلَقَ',
    name: 'Amman Khalaq',
    start: [27, 60],
    page: 344,
  },
  {
    n: 21,
    arabic: 'ٱتْلُ مَآ أُوحِىَ',
    name: 'Utlu Ma Oohiya',
    start: [29, 45],
    page: 362,
  },
  {
    n: 22,
    arabic: 'وَمَن يَقْنُتْ',
    name: 'Wa Manyaqnut',
    start: [33, 31],
    page: 380,
  },
  {
    n: 23,
    arabic: 'وَمَا لِىَ',
    name: 'Wa Maliya',
    start: [36, 22],
    page: 398,
  },
  {
    n: 24,
    arabic: 'فَمَنْ أَظْلَمُ',
    name: 'Faman Azlam',
    start: [39, 32],
    page: 416,
  },
  {
    n: 25,
    arabic: 'إِلَيْهِ يُرَدُّ',
    name: 'Ilaihi Yuraddu',
    start: [41, 47],
    page: 434,
  },
  { n: 26, arabic: 'حمٓ', name: 'Ha Meem', start: [46, 1], page: 452 },
  {
    n: 27,
    arabic: 'قَالَ فَمَا خَطْبُكُمْ',
    name: 'Qala Fama Khatbukum',
    start: [51, 31],
    page: 470,
  },
  {
    n: 28,
    arabic: 'قَدْ سَمِعَ ٱللَّهُ',
    name: 'Qad Sami Allah',
    start: [58, 1],
    page: 488,
  },
  {
    n: 29,
    arabic: 'تَبَارَكَ ٱلَّذِى',
    name: 'Tabarakallazi',
    start: [67, 1],
    page: 508,
  },
  {
    n: 30,
    arabic: 'عَمَّ',
    name: 'Amma Yatasa’aloon',
    start: [78, 1],
    page: 528,
  },
];

/** First ayah of each juz in the Madani division (used by api.alquran.cloud). */
export const MADANI_START: [number, number][] = [
  [1, 1],
  [2, 142],
  [2, 253],
  [3, 93],
  [4, 24],
  [4, 148],
  [5, 82],
  [6, 111],
  [7, 88],
  [8, 41],
  [9, 93],
  [11, 6],
  [12, 53],
  [15, 1],
  [17, 1],
  [18, 75],
  [21, 1],
  [23, 1],
  [25, 21],
  [27, 56],
  [29, 46],
  [33, 31],
  [36, 28],
  [39, 32],
  [41, 47],
  [46, 1],
  [51, 31],
  [58, 1],
  [67, 1],
  [78, 1],
];

/** Para (Indo-Pak) that a 16-line mushaf page belongs to. */
export function paraOfPage(page: number) {
  let n = 1;
  for (const j of JUZ) {
    if (j.page <= page) {
      n = j.n;
    }
  }
  return n;
}
