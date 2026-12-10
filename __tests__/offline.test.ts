/**
 * The built-in (offline) data and on-device calculations: Quran text and
 * translations, paras, search, Bukhari, prayer times, Hijri dates and the
 * PDF report contents.
 */

jest.mock(
  'react-native-blob-util',
  () => {
    const nodeFs = jest.requireActual('fs');
    const nodePath = jest.requireActual('path');
    const root = nodePath.resolve('assets'); // jest runs from the project
    return {
      __esModule: true,
      default: {
        fs: {
          asset: (p: string) =>
            nodePath.join(root, p.startsWith('offline/') ? p : `offline/${p}`),
          readFile: (p: string) =>
            Promise.resolve(nodeFs.readFileSync(p, 'utf8')),
        },
      },
    };
  },
  { virtual: true },
);
jest.mock('@react-native-async-storage/async-storage', () => {
  const store = new Map<string, string>();
  return {
    __esModule: true,
    default: {
      getItem: async (k: string) => store.get(k) ?? null,
      setItem: async (k: string, v: string) => {
        store.set(k, v);
      },
      getAllKeys: async () => [...store.keys()],
      removeMany: async (ks: string[]) => ks.forEach(k => store.delete(k)),
    },
  };
});
jest.mock('react-native-html-to-pdf', () => ({ generatePDF: jest.fn() }), {
  virtual: true,
});
jest.mock('@react-native-community/geolocation', () => ({}));
jest.mock('react-native-share', () => ({ open: jest.fn() }), {
  virtual: true,
});

import {
  ayahAudioUrl,
  fetchAyahOfDay,
  fetchBukhariBook,
  fetchPara,
  fetchPrayerTimes,
  fetchRamadan,
  fetchSurah,
  fetchSurahList,
  searchQuran,
} from '../src/api';
import { hijriOf, ramadanDates } from '../src/hijri';
import { JUZ } from '../src/juz';
import {
  calcFastTimes,
  calcPrayerTimes,
  nearestMethod,
} from '../src/prayerCalc';
import { buildReportHtml, reportRange } from '../src/report';
import { addDays, dayKey, SALAH } from '../src/tracker';

const hhmm = (d: Date, timeZone: string) =>
  new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).format(d);

describe('Quran (built in)', () => {
  test('114 surahs, 6236 ayahs, every ayah has all three texts', async () => {
    const list = await fetchSurahList();
    expect(list).toHaveLength(114);
    let total = 0;
    for (const s of list) {
      const ayahs = await fetchSurah(s.number);
      expect(ayahs).toHaveLength(s.numberOfAyahs);
      ayahs.forEach((a, i) => {
        expect(a.numberInSurah).toBe(i + 1);
        expect(a.arabic.trim()).not.toBe('');
        expect(a.english.trim()).not.toBe('');
        expect(a.urdu.trim()).not.toBe('');
      });
      total += ayahs.length;
    }
    expect(total).toBe(6236);
  });

  test('Bismillah is shown separately, except in Al-Fatiha and At-Tawba', async () => {
    const fatiha = await fetchSurah(1);
    expect(fatiha[0].arabic).toContain('بِسْمِ');
    const baqara = await fetchSurah(2);
    expect(baqara[0].arabic).not.toContain('بِسْمِ');
    expect(baqara[0].arabic.length).toBeLessThan(15); // الٓمٓ
    const kahf = await fetchSurah(18);
    expect(kahf[0].arabic.startsWith('ٱلْحَمْدُ')).toBe(true);
  });

  test('audio links point at the right ayah', () => {
    expect(ayahAudioUrl(1, 1)).toMatch(/\/1\.mp3$/);
    expect(ayahAudioUrl(21, 87)).toMatch(/\/2570\.mp3$/);
    expect(ayahAudioUrl(114, 6)).toMatch(/\/6236\.mp3$/);
  });

  test('30 paras cover the Quran exactly once, starting where JUZ says', async () => {
    let total = 0;
    let prev: [number, number] = [1, 0];
    for (let n = 1; n <= 30; n++) {
      const para = await fetchPara(n);
      expect([para[0].surah, para[0].numberInSurah]).toEqual(JUZ[n - 1].start);
      for (const a of para) {
        const next =
          a.surah === prev[0]
            ? a.numberInSurah === prev[1] + 1
            : a.surah === prev[0] + 1 && a.numberInSurah === 1;
        expect(next).toBe(true);
        prev = [a.surah, a.numberInSurah];
      }
      total += para.length;
    }
    expect(total).toBe(6236);
    expect(prev).toEqual([114, 6]);
  });

  test('ayah of the day is valid for a whole year of days', async () => {
    const start = Math.floor(Date.now() / 86400000);
    for (let d = start; d < start + 366; d++) {
      const a = await fetchAyahOfDay(d);
      expect(a.surah).toBeGreaterThanOrEqual(1);
      expect(a.surah).toBeLessThanOrEqual(114);
      expect(a.arabic && a.english && a.urdu).toBeTruthy();
    }
  });
});

describe('Search (on the phone)', () => {
  test('English', async () => {
    const r = await searchQuran('patience');
    expect(r.length).toBe(18);
    expect(r[0]).toMatchObject({ surah: 2, ayah: 45 });
    expect(await searchQuran('PATIENCE')).toHaveLength(18);
  });

  test('Urdu', async () => {
    const r = await searchQuran('صبر');
    expect(r.length).toBeGreaterThan(20);
    expect(r.some(m => m.text.includes('صبر'))).toBe(true);
  });

  test('Arabic, with or without harakat', async () => {
    const plain = await searchQuran('الحمد لله رب العالمين');
    expect(plain.some(m => m.surah === 1 && m.ayah === 2)).toBe(true);
    const voweled = await searchQuran('ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ');
    expect(voweled.some(m => m.surah === 1 && m.ayah === 2)).toBe(true);
    const yunus = await searchQuran('سبحانك اني كنت من الظالمين');
    expect(yunus.some(m => m.surah === 21 && m.ayah === 87)).toBe(true);
  });

  test('empty and no-match queries', async () => {
    expect(await searchQuran('   ')).toEqual([]);
    expect(await searchQuran('qwertyzzz')).toEqual([]);
  });
});

describe('Sahih al-Bukhari (built in)', () => {
  test('all 97 books load, in order, with text', async () => {
    const books = require('../src/data/bukhari-books.json').books as {
      n: number;
    }[];
    expect(books).toHaveLength(97);
    let total = 0;
    for (const b of books) {
      const h = await fetchBukhariBook(b.n);
      expect(h.length).toBeGreaterThan(0);
      for (let i = 1; i < h.length; i++) {
        expect(h[i].number).toBeGreaterThan(h[i - 1].number);
      }
      h.forEach(x => expect(x.arabic || x.english || x.urdu).toBeTruthy());
      total += h.length;
    }
    expect(total).toBeGreaterThan(7000);
  });
});

describe('Prayer times (calculated)', () => {
  // reference values from api.aladhan.com for 9 Dec 2026
  const cases: [string, number, number, boolean, string, string[]][] = [
    [
      'Lahore',
      31.52,
      74.35,
      true,
      'Asia/Karachi',
      ['05:24', '06:50', '11:55', '15:22', '16:59', '18:26'],
    ],
    [
      'Makkah',
      21.42,
      39.83,
      false,
      'Asia/Riyadh',
      ['05:26', '06:47', '12:13', '15:18', '17:39', '19:09'],
    ],
    [
      'Jakarta',
      -6.2,
      106.8,
      false,
      'Asia/Jakarta',
      ['04:06', '05:31', '11:45', '15:12', '17:59', '19:15'],
    ],
    [
      'Dubai',
      25.2,
      55.27,
      false,
      'Asia/Dubai',
      ['05:30', '06:53', '12:14', '15:10', '17:33', '18:52'],
    ],
    [
      'New York',
      40.7,
      -74,
      false,
      'America/New_York',
      ['05:46', '07:08', '11:48', '14:11', '16:28', '17:50'],
    ],
  ];
  test.each(cases)(
    '%s matches Aladhan within a minute',
    (_, lat, lng, hanafi, tz, want) => {
      const t = calcPrayerTimes(lat, lng, new Date(2026, 11, 9, 12), hanafi);
      const got = [t.Fajr, t.Sunrise, t.Dhuhr, t.Asr, t.Maghrib, t.Isha].map(
        d => hhmm(d, tz),
      );
      got.forEach((g, i) => {
        const [gh, gm] = g.split(':').map(Number);
        const [wh, wm] = want[i].split(':').map(Number);
        expect(Math.abs(gh * 60 + gm - (wh * 60 + wm))).toBeLessThanOrEqual(1);
      });
    },
  );

  test('the authority is chosen by location', () => {
    expect(nearestMethod(33.6, 73.05).name).toMatch(/Karachi/);
    expect(nearestMethod(51.5, -0.12).name).toMatch(/Muslim World League/);
    expect(nearestMethod(40.7, -74).name).toMatch(/ISNA/);
    expect(nearestMethod(21.42, 39.83).name).toMatch(/Umm Al-Qura/);
  });

  test('a GPS place works with no internet', async () => {
    const day = await fetchPrayerTimes(
      {
        city: 'Lahore',
        country: 'Pakistan',
        lat: 31.52,
        lng: 74.35,
        hanafi: true,
      },
      new Date(2026, 11, 9),
    );
    Object.values(day.timings).forEach(t => expect(t).toMatch(/^\d\d:\d\d$/));
    expect(day.hijri).toMatchObject({ day: '29', month: 6, year: '1448' });
    expect(day.gregorian).toBe('09 Dec 2026');
  });

  test('a typed-in city needs internet once, with a clear message', async () => {
    const realFetch = globalThis.fetch;
    globalThis.fetch = jest.fn(() =>
      Promise.reject(new Error('offline')),
    ) as any;
    await expect(
      fetchPrayerTimes({
        city: 'Multan',
        country: 'Pakistan',
        lat: null,
        lng: null,
        hanafi: true,
      }),
    ).rejects.toThrow(/Connect to the internet once/);
    globalThis.fetch = realFetch;
  });

  test('Ramadan timetable', async () => {
    const days = await fetchRamadan(
      {
        city: 'Lahore',
        country: 'Pakistan',
        lat: 31.52,
        lng: 74.35,
        hanafi: true,
      },
      1448,
    );
    expect(days).toHaveLength(29);
    expect(dayKey(days[0].date)).toBe('2027-02-08');
    days.forEach((d, i) => {
      expect(d.day).toBe(i + 1);
      expect(d.sehri < d.iftar).toBe(true);
    });
  });

  test('Fiqa Jafria Ramadan timetable', async () => {
    const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
    const lahore = {
      city: 'Lahore',
      country: 'Pakistan',
      lat: 31.52,
      lng: 74.35,
      hanafi: true,
    };
    const hanafi = await fetchRamadan(lahore, 1448, 'hanafi');
    const jafria = await fetchRamadan(lahore, 1448, 'jafria');
    expect(jafria).toHaveLength(hanafi.length);
    jafria.forEach((d, i) => {
      expect(mins(hanafi[i].sehri) - mins(d.sehri)).toBe(10);
      expect(mins(d.iftar) - mins(hanafi[i].iftar)).toBe(10);
    });
    // as Dawn printed for 9 March 2026 (iftar) and 10 March (sehri), +-3 min
    const y = await fetchRamadan(lahore, 1447, 'jafria');
    const on = (k: string) => y.find(d => dayKey(d.date) === k)!;
    expect(
      Math.abs(mins(on('2026-03-09').iftar) - mins('18:16')),
    ).toBeLessThanOrEqual(3);
    expect(
      Math.abs(mins(on('2026-03-10').sehri) - mins('04:50')),
    ).toBeLessThanOrEqual(3);
  });

  test('Fiqa Jafria outside South Asia uses the Qum method', () => {
    for (const [lat, lng] of [
      [51.5, -0.13],
      [32.6, 44.02],
      [40.7, -74],
    ]) {
      const day = new Date(2027, 1, 10, 12);
      const h = calcFastTimes(lat, lng, day, 'hanafi');
      const j = calcFastTimes(lat, lng, day, 'jafria');
      expect(j.jafria).toBe('qum');
      const later = (j.iftar.getTime() - h.iftar.getTime()) / 60000;
      expect(later).toBeGreaterThan(5);
      expect(later).toBeLessThan(40);
      expect(j.sehri < j.iftar).toBe(true);
    }
  });
});

describe('Hijri dates', () => {
  test('known dates (Umm al-Qura, as Aladhan)', () => {
    expect(hijriOf(new Date(2026, 11, 9))).toEqual({
      day: 29,
      month: 6,
      year: 1448,
    });
    expect(hijriOf(new Date(2026, 1, 18))).toEqual({
      day: 1,
      month: 9,
      year: 1447,
    });
  });
  test('Ramadan has 29 or 30 days for many years', () => {
    for (let y = 1440; y <= 1460; y++) {
      const d = ramadanDates(y);
      expect([29, 30]).toContain(d.length);
      for (let i = 1; i < d.length; i++) {
        expect(Math.round((+d[i] - +d[i - 1]) / 86400000)).toBe(1);
      }
    }
  });
});

describe('PDF report contents', () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days: Record<string, any> = {};
  for (let i = 0; i < 40; i++) {
    const k = dayKey(addDays(today, -i));
    days[k] = {
      p: {
        Fajr: 'ontime',
        Dhuhr: i % 3 ? 'ontime' : 'late',
        Asr: i % 5 ? 'ontime' : 'missed',
      },
      pages: i % 2 ? [1 + i, 2 + i] : [],
      t: { SubhanAllah: 33, 'Ayat-e-Kareema': i },
    };
  }
  const input = {
    name: 'Ahmed <Ali>',
    days,
    qaza: { Fajr: 0, Dhuhr: 0, Asr: 3, Maghrib: 0, Isha: 1 },
    khatam: { read: [1, 2, 3], started: dayKey(), targetDays: 30, done: [] },
    goals: { pages: 10, tasbih: 300 },
  };

  test('ranges include today and never go past it', () => {
    const now = new Date(); // with a time of day
    expect(reportRange('day', now).dates.map(dayKey)).toEqual([dayKey(today)]);
    const week = reportRange('week', now).dates;
    expect(week).toHaveLength(7);
    expect(dayKey(week[6])).toBe(dayKey(today));
    const month = reportRange('month', now).dates;
    expect(dayKey(month[0]).endsWith('-01')).toBe(true);
    expect(dayKey(month[month.length - 1])).toBe(dayKey(today));
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 15);
    const lm = reportRange('month', lastMonth).dates;
    expect(lm.length).toBeGreaterThanOrEqual(28);
  });

  test.each(['namaz', 'quran', 'all'] as const)(
    '%s report, every period',
    kind => {
      for (const period of ['day', 'week', 'month'] as const) {
        const html = buildReportHtml({
          ...input,
          kind,
          period,
          anchor: new Date(),
        });
        expect(html).not.toMatch(/undefined|NaN|Infinity|\[object/);
        expect(html).toContain('Ahmed &lt;Ali&gt;'); // escaped
        expect(html.includes('Namaz · نماز')).toBe(kind !== 'quran');
        expect(html.includes('Quran · قرآن')).toBe(kind !== 'namaz');
        expect(html.includes('Tasbih · تسبیح')).toBe(kind === 'all');
      }
    },
  );

  test('weekly namaz numbers add up', () => {
    const html = buildReportHtml({
      ...input,
      kind: 'namaz',
      period: 'week',
      anchor: new Date(),
    });
    // 7 days: Fajr always, Dhuhr always (late or on time), Asr missed when i%5==0
    const week = [0, 1, 2, 3, 4, 5, 6];
    const missed = week.filter(i => i % 5 === 0).length;
    const prayed = week.length * 2 + (week.length - missed);
    expect(html).toContain(`${prayed}/${week.length * SALAH.length}`);
    expect(html).toContain('Qaza still owed');
    expect(html).toMatch(/>4<\/div><div class="tl">Qaza still owed/);
  });
});

describe('Location found offline', () => {
  const { keepKnownName, UNNAMED_PLACE } = require('../src/location');
  const saved = {
    city: 'Rawalpindi',
    country: 'Pakistan',
    countryCode: 'PK',
    lat: 33.6,
    lng: 73.05,
  };
  const fresh = (lat: number, lng: number) => ({
    lat,
    lng,
    city: UNNAMED_PLACE,
    country: 'Pakistan',
    countryCode: 'PK',
  });
  test('nearby: keeps the saved city name, takes the new position', () => {
    const p = keepKnownName(fresh(33.61, 73.06), saved);
    expect(p).toMatchObject({ city: 'Rawalpindi', lat: 33.61, lng: 73.06 });
  });
  test('far away (travelled): does not reuse the old name', () => {
    expect(keepKnownName(fresh(24.86, 67.0), saved).city).toBe(UNNAMED_PLACE);
  });
  test('a real city name from the internet always wins', () => {
    const named = { ...fresh(33.61, 73.06), city: 'Islamabad' };
    expect(keepKnownName(named, saved).city).toBe('Islamabad');
  });
});
