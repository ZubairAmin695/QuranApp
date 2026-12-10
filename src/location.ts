import { tr } from './i18n';
import { PermissionsAndroid, Platform } from 'react-native';
import Geolocation from '@react-native-community/geolocation';

export type Coords = { lat: number; lng: number };
export type Place = Coords & {
  city: string;
  country: string;
  countryCode: string;
};

/** Ask for location permission and read the device's current position. */
export async function getDeviceCoords(): Promise<Coords> {
  if (Platform.OS === 'android') {
    const r = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
    );
    if (r !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error(tr('Location permission was denied.'));
    }
  } else {
    await new Promise<void>((resolve, reject) =>
      Geolocation.requestAuthorization(resolve, e =>
        reject(new Error(e.message)),
      ),
    );
  }
  // Quick network/cached fix first; fall back to GPS when there is none
  // (no Wi-Fi/cell positioning, e.g. indoors or on an emulator).
  try {
    return await position({
      enableHighAccuracy: false,
      timeout: 8000,
      maximumAge: 30 * 60 * 1000,
    });
  } catch {
    return position({
      enableHighAccuracy: true,
      timeout: 25000,
      maximumAge: 30 * 60 * 1000,
    });
  }
}

function position(options: {
  enableHighAccuracy: boolean;
  timeout: number;
  maximumAge: number;
}): Promise<Coords> {
  return new Promise((resolve, reject) =>
    Geolocation.getCurrentPosition(
      p => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }),
      e => reject(new Error(e.message)),
      options,
    ),
  );
}

/** City and country for coordinates (BigDataCloud's free client-side endpoint). */
export async function reverseGeocode({ lat, lng }: Coords): Promise<Place> {
  const res = await fetch(
    `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
  );
  const d = await res.json();
  return {
    lat,
    lng,
    city: d.city || d.locality || d.principalSubdivision || 'Current location',
    country: shortCountry(d.countryCode, d.countryName || ''),
    countryCode: d.countryCode || '',
  };
}

const SHORT_NAMES: Record<string, string> = {
  GB: 'United Kingdom',
  US: 'United States',
  RU: 'Russia',
  IR: 'Iran',
  SY: 'Syria',
  KR: 'South Korea',
  KP: 'North Korea',
  TZ: 'Tanzania',
  VN: 'Vietnam',
  LA: 'Laos',
  BO: 'Bolivia',
  VE: 'Venezuela',
  MD: 'Moldova',
  PS: 'Palestine',
  BN: 'Brunei',
  NL: 'Netherlands',
  AE: 'United Arab Emirates',
};

function shortCountry(code: string, name: string) {
  return SHORT_NAMES[code?.toUpperCase()] ?? name.replace(/\s*\(the\)$/i, '');
}

/** Shown until the city name can be looked up (needs internet). */
export const UNNAMED_PLACE = 'Current location';

/**
 * The phone's own country from its time zone, for when there is no internet
 * to look up the city. Only the countries where Auto picks Hanafi Asr matter.
 */
const ZONE_COUNTRY: Record<string, [string, string]> = {
  'Asia/Karachi': ['PK', 'Pakistan'],
  'Asia/Kolkata': ['IN', 'India'],
  'Asia/Calcutta': ['IN', 'India'],
  'Asia/Dhaka': ['BD', 'Bangladesh'],
  'Asia/Dacca': ['BD', 'Bangladesh'],
  'Asia/Kabul': ['AF', 'Afghanistan'],
  'Europe/Istanbul': ['TR', 'Turkey'],
  'Asia/Istanbul': ['TR', 'Turkey'],
  'Asia/Kathmandu': ['NP', 'Nepal'],
  'Asia/Katmandu': ['NP', 'Nepal'],
  'Asia/Colombo': ['LK', 'Sri Lanka'],
  'Indian/Maldives': ['MV', 'Maldives'],
};
function countryFromTimeZone(): { countryCode: string; country: string } {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const hit = ZONE_COUNTRY[zone];
    if (hit) {
      return { countryCode: hit[0], country: hit[1] };
    }
  } catch {}
  return { countryCode: '', country: '' };
}

/**
 * A position found offline (no city name) close to the place already saved:
 * keep the saved city name instead of replacing it with "Current location".
 */
export function keepKnownName(
  fresh: Place,
  saved: {
    city: string;
    country: string;
    countryCode: string;
    lat: number | null;
    lng: number | null;
  },
): Place {
  if (
    fresh.city !== UNNAMED_PLACE ||
    saved.city === UNNAMED_PLACE ||
    saved.lat == null ||
    saved.lng == null
  ) {
    return fresh;
  }
  const rad = (d: number) => (d * Math.PI) / 180;
  const a =
    Math.sin(rad(fresh.lat - saved.lat) / 2) ** 2 +
    Math.cos(rad(saved.lat)) *
      Math.cos(rad(fresh.lat)) *
      Math.sin(rad(fresh.lng - saved.lng) / 2) ** 2;
  const km = 12742 * Math.asin(Math.sqrt(a));
  return km < 30
    ? {
        ...fresh,
        city: saved.city,
        country: saved.country,
        countryCode: saved.countryCode,
      }
    : fresh;
}

/** Permission → coordinates → city/country. */
export async function detectPlace(): Promise<Place> {
  const coords = await getDeviceCoords();
  try {
    return await reverseGeocode(coords);
  } catch {
    // offline: prayer times only need the coordinates; the city name is
    // filled in later (see HomeScreen)
    return { ...coords, city: UNNAMED_PLACE, ...countryFromTimeZone() };
  }
}

/** Regions that traditionally follow the Hanafi Asr time. */
const HANAFI = new Set(['PK', 'IN', 'BD', 'AF', 'TR', 'NP', 'LK', 'MV']);
export const defaultHanafi = (countryCode: string) =>
  HANAFI.has(countryCode.toUpperCase());
