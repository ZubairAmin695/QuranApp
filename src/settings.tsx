import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { deviceLanguage, type Language, setLanguage } from './i18n';
import type { Fiqh } from './prayerCalc';

export type LastRead = { surah: number; title: string; ayah: number };

export type AlertPrayer = 'Fajr' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export type Settings = {
  /** app language; null = the phone's language */
  language: Language | null;
  city: string;
  country: string;
  countryCode: string;
  /** coordinates of the chosen location; null when only a typed city is known */
  lat: number | null;
  lng: number | null;
  /** 'default' until the user grants location or types a city */
  locationSource: 'default' | 'gps' | 'manual';
  /** Asr juristic method: auto = Hanafi in South Asia/Turkey, Standard elsewhere */
  asr: 'auto' | 'standard' | 'hanafi';
  /** whose sehri/iftar times the Ramadan calendar shows */
  ramadanFiqh: Fiqh;
  showEnglish: boolean;
  showUrdu: boolean;
  lastRead: LastRead | null;
  mushafPage: number;
  /** text size multiplier in the surah/para reader */
  readerZoom: number;
  /** zoom of the 16-line mushaf page (1 = whole page fits the screen) */
  mushafZoom: number;
  /** colour-coded tajweed in the 16-line mushaf */
  mushafTajweed: boolean;
  /** notification at each prayer time (per prayer) */
  prayerAlerts: Record<AlertPrayer, boolean>;
  /** daily ayah notification and its local time "HH:mm" */
  ayahAlert: boolean;
  ayahTime: string;
  /** whether the notification permission prompt has been shown */
  notifyAsked: boolean;
};

const DEFAULTS: Settings = {
  language: null,
  city: 'Makkah',
  country: 'Saudi Arabia',
  countryCode: 'SA',
  lat: 21.4225,
  lng: 39.8262,
  locationSource: 'default',
  asr: 'auto',
  ramadanFiqh: 'hanafi',
  showEnglish: true,
  showUrdu: true,
  lastRead: null,
  mushafPage: 1,
  readerZoom: 1,
  mushafZoom: 1,
  mushafTajweed: true,
  prayerAlerts: {
    Fajr: true,
    Dhuhr: true,
    Asr: true,
    Maghrib: true,
    Isha: true,
  },
  ayahAlert: true,
  ayahTime: '08:00',
  notifyAsked: false,
};

const KEY = 'settings';
type Ctx = {
  settings: Settings;
  update: (patch: Partial<Settings>) => void;
  /** true once saved settings have been read from storage */
  ready: boolean;
};
const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then(v => {
        if (!v) {
          return;
        }
        const saved = JSON.parse(v);
        // Settings from before location support only had a typed city: keep it
        // (by name) but still ask for the device location on next launch.
        if (saved.city && !saved.locationSource) {
          Object.assign(saved, {
            lat: null,
            lng: null,
            countryCode: '',
            locationSource: 'default',
          });
        }
        setSettings({
          ...DEFAULTS,
          ...saved,
          prayerAlerts: { ...DEFAULTS.prayerAlerts, ...saved.prayerAlerts },
        });
      })
      .finally(() => setReady(true));
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  // set before the screens below render, so their tr() calls use it
  setLanguage(settings.language ?? deviceLanguage());

  const value = useMemo(
    () => ({ settings, update, ready }),
    [settings, update, ready],
  );
  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used inside SettingsProvider');
  }
  return ctx;
}
