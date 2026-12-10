/**
 * Prayer times calculated on the phone (adhan-js), so they work offline.
 * Mirrors what the Aladhan API did before: with no method given, use the
 * authority whose headquarters is nearest the location, Asr by the chosen
 * school, and angle-based high-latitude rules; times rounded to the minute.
 */
import {
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PrayerTimes,
} from 'adhan';

type Method = {
  name: string;
  at: [number, number];
  fajr: number;
  /** degrees, or minutes after Maghrib when `ishaMin` is set */
  isha?: number;
  ishaMin?: number;
  maghribAngle?: number;
  maghribMin?: number;
  /** fixed minute offsets Aladhan applies for this authority */
  dhuhrMin?: number;
};

const KARACHI = 'University of Islamic Sciences, Karachi';
// The calculation authorities Aladhan chooses from (GET /v1/methods).
const METHODS: Method[] = [
  { name: 'Muslim World League', at: [51.52, -0.136], fajr: 18, isha: 17 },
  {
    name: 'Islamic Society of North America (ISNA)',
    at: [39.7, -86.4],
    fajr: 15,
    isha: 15,
  },
  {
    name: 'Egyptian General Authority of Survey',
    at: [30.044, 31.236],
    fajr: 19.5,
    isha: 17.5,
  },
  {
    name: 'Umm Al-Qura University, Makkah',
    at: [21.389, 39.858],
    fajr: 18.5,
    ishaMin: 90,
  },
  {
    name: KARACHI,
    at: [24.861, 67.01],
    fajr: 18,
    isha: 18,
  },
  {
    name: 'Institute of Geophysics, University of Tehran',
    at: [35.689, 51.389],
    fajr: 17.7,
    isha: 14,
    maghribAngle: 4.5,
  },
  { name: 'Gulf Region', at: [24.132, 53.32], fajr: 19.5, ishaMin: 90 },
  { name: 'Kuwait', at: [29.376, 47.977], fajr: 18, isha: 17.5 },
  { name: 'Qatar', at: [25.285, 51.531], fajr: 18, ishaMin: 90 },
  {
    name: 'Majlis Ugama Islam Singapura, Singapore',
    at: [1.352, 103.82],
    fajr: 20,
    isha: 18,
  },
  {
    name: 'Union Organization Islamic de France',
    at: [48.857, 2.352],
    fajr: 12,
    isha: 12,
  },
  {
    name: 'Diyanet İşleri Başkanlığı, Turkey (experimental)',
    at: [39.933, 32.86],
    fajr: 18,
    isha: 17,
  },
  {
    name: 'Spiritual Administration of Muslims of Russia',
    at: [54.735, 55.958],
    fajr: 16,
    isha: 15,
  },
  {
    name: 'Dubai (experimental)',
    dhuhrMin: 3,
    at: [25.076, 55.087],
    fajr: 18.2,
    isha: 18.2,
  },
  {
    name: 'Jabatan Kemajuan Islam Malaysia (JAKIM)',
    at: [3.139, 101.687],
    fajr: 20,
    isha: 18,
  },
  { name: 'Tunisia', at: [36.806, 10.182], fajr: 18, isha: 18 },
  { name: 'Algeria', at: [36.754, 3.059], fajr: 18, isha: 17 },
  {
    name: 'Kementerian Agama Republik Indonesia',
    at: [-6.209, 106.846],
    fajr: 20,
    isha: 18,
  },
  { name: 'Morocco', at: [33.972, -6.85], fajr: 19, isha: 17 },
  {
    name: 'Comunidade Islamica de Lisboa',
    at: [38.722, -9.139],
    fajr: 18,
    ishaMin: 77,
    maghribMin: 3,
  },
  {
    name: 'Ministry of Awqaf, Islamic Affairs and Holy Places, Jordan',
    at: [31.946, 35.924],
    fajr: 18,
    isha: 18,
    maghribMin: 5,
  },
];

const rad = (d: number) => (d * Math.PI) / 180;
/** great-circle distance in km */
function distance(a: [number, number], b: [number, number]) {
  const h =
    Math.sin(rad(b[0] - a[0]) / 2) ** 2 +
    Math.cos(rad(a[0])) *
      Math.cos(rad(b[0])) *
      Math.sin(rad(b[1] - a[1]) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(h));
}

export function nearestMethod(lat: number, lng: number) {
  let best = METHODS[0];
  for (const m of METHODS) {
    if (distance([lat, lng], m.at) < distance([lat, lng], best.at)) {
      best = m;
    }
  }
  return best;
}

export type CalcTimes = {
  Fajr: Date;
  Sunrise: Date;
  Dhuhr: Date;
  Asr: Date;
  Maghrib: Date;
  Isha: Date;
  method: string;
};

export function calcPrayerTimes(
  lat: number,
  lng: number,
  date: Date,
  hanafi: boolean,
): CalcTimes {
  const m = nearestMethod(lat, lng);
  const p = new CalculationParameters(
    'Other',
    m.fajr,
    m.isha ?? 0,
    m.ishaMin ?? 0,
    m.maghribAngle ?? 0,
  );
  p.madhab = hanafi ? Madhab.Hanafi : Madhab.Shafi;
  p.highLatitudeRule = HighLatitudeRule.TwilightAngle;
  if (m.maghribMin) {
    p.methodAdjustments.maghrib = m.maghribMin;
  }
  if (m.dhuhrMin) {
    p.methodAdjustments.dhuhr = m.dhuhrMin;
    p.methodAdjustments.maghrib = m.dhuhrMin;
  }
  const t = new PrayerTimes(new Coordinates(lat, lng), date, p);
  return {
    Fajr: t.fajr,
    Sunrise: t.sunrise,
    Dhuhr: t.dhuhr,
    Asr: t.asr,
    Maghrib: t.maghrib,
    Isha: t.isha,
    method: m.name,
  };
}

/** which school's Ramadan timetable to show */
export type Fiqh = 'hanafi' | 'jafria';

export type FastTimes = {
  sehri: Date;
  iftar: Date;
  /** Jafria only: 10 minutes either side of Hanafi, or the Qum method */
  jafria?: 'tenMinutes' | 'qum';
};

/**
 * End of sehri and iftar. Calendars in Pakistan and around it print Fiqa
 * Jafria as sehri 10 minutes earlier and iftar 10 minutes later than Hanafi.
 * Elsewhere use the usual Jafari calculation (Leva Institute, Qum): Fajr at
 * 16 degrees and Maghrib at 4 degrees below the horizon.
 */
export function calcFastTimes(
  lat: number,
  lng: number,
  date: Date,
  fiqh: Fiqh,
): FastTimes {
  if (fiqh === 'jafria' && nearestMethod(lat, lng).name !== KARACHI) {
    const p = new CalculationParameters('Other', 16, 14, 0, 4);
    p.highLatitudeRule = HighLatitudeRule.TwilightAngle;
    const t = new PrayerTimes(new Coordinates(lat, lng), date, p);
    return { sehri: t.fajr, iftar: t.maghrib, jafria: 'qum' };
  }
  const t = calcPrayerTimes(lat, lng, date, false);
  if (fiqh === 'hanafi') {
    return { sehri: t.Fajr, iftar: t.Maghrib };
  }
  return {
    sehri: new Date(t.Fajr.getTime() - 10 * 60000),
    iftar: new Date(t.Maghrib.getTime() + 10 * 60000),
    jafria: 'tenMinutes',
  };
}
