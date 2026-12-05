import { useCallback, useEffect, useState } from 'react';
import { fetchPrayerTimes, PrayerDay } from './api';
import { useSettings } from './settings';

export function usePrayerTimes() {
  const { settings } = useSettings();
  const [day, setDay] = useState<PrayerDay | null>(null);
  const [error, setError] = useState<string | null>(null);
  const today = new Date().toDateString();

  const load = useCallback(() => {
    setError(null);
    fetchPrayerTimes(settings.city, settings.country).then(setDay, e =>
      setError(String(e.message ?? e)),
    );
    // re-fetch when the city or the calendar day changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.city, settings.country, today]);

  useEffect(load, [load]);
  return { day, error, reload: load };
}
