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
      throw new Error('Location permission was denied.');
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

/** Permission → coordinates → city/country. */
export async function detectPlace(): Promise<Place> {
  const coords = await getDeviceCoords();
  try {
    return await reverseGeocode(coords);
  } catch {
    return {
      ...coords,
      city: 'Current location',
      country: '',
      countryCode: '',
    };
  }
}

/** Regions that traditionally follow the Hanafi Asr time. */
const HANAFI = new Set(['PK', 'IN', 'BD', 'AF', 'TR', 'NP', 'LK', 'MV']);
export const defaultHanafi = (countryCode: string) =>
  HANAFI.has(countryCode.toUpperCase());
