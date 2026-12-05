import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type LastRead = { surah: number; title: string; ayah: number };

export type Settings = {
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
  showEnglish: boolean;
  showUrdu: boolean;
  lastRead: LastRead | null;
  mushafPage: number;
};

const DEFAULTS: Settings = {
  city: 'Makkah',
  country: 'Saudi Arabia',
  countryCode: 'SA',
  lat: 21.4225,
  lng: 39.8262,
  locationSource: 'default',
  asr: 'auto',
  showEnglish: true,
  showUrdu: true,
  lastRead: null,
  mushafPage: 1,
};

const KEY = 'settings';
type Ctx = { settings: Settings; update: (patch: Partial<Settings>) => void };
const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => {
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
      setSettings({ ...DEFAULTS, ...saved });
    });
  }, []);

  const update = useCallback((patch: Partial<Settings>) => {
    setSettings(prev => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(() => ({ settings, update }), [settings, update]);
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
