import { useCallback, useEffect, useMemo, useState } from 'react';
import { fetchPrayerTimes, PrayerDay, PrayerPlace } from './api';
import { defaultHanafi } from './location';
import { Settings, useSettings } from './settings';

/** The place (and Asr method) prayer-time requests should use. */
export function placeFromSettings(s: Settings): PrayerPlace {
  return {
    city: s.city,
    country: s.country,
    lat: s.lat,
    lng: s.lng,
    hanafi:
      s.asr === 'auto' ? defaultHanafi(s.countryCode) : s.asr === 'hanafi',
  };
}

export function usePrayerPlace(): PrayerPlace {
  const { settings: s } = useSettings();
  const { asr, city, country, countryCode, lat, lng } = s;
  return useMemo(
    () =>
      placeFromSettings({ ...s, asr, city, country, countryCode, lat, lng }),
    // only the location fields matter
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [asr, city, country, countryCode, lat, lng],
  );
}

export function usePrayerTimes() {
  const place = usePrayerPlace();
  const [day, setDay] = useState<PrayerDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toDateString();

  const load = useCallback(() => {
    setError(null);
    fetchPrayerTimes(place).then(setDay, e => setError(String(e.message ?? e)));
    // re-fetch when the place or the calendar day changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [place, today]);

  useEffect(load, [load]);
  return { day, error, reload: load };
}
