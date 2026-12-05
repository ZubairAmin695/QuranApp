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
  showEnglish: boolean;
  showUrdu: boolean;
  lastRead: LastRead | null;
};

const DEFAULTS: Settings = {
  city: 'Rawalpindi',
  country: 'Pakistan',
  showEnglish: true,
  showUrdu: true,
  lastRead: null,
};

const KEY = 'settings';
type Ctx = { settings: Settings; update: (patch: Partial<Settings>) => void };
const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(DEFAULTS);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(
      v => v && setSettings({ ...DEFAULTS, ...JSON.parse(v) }),
    );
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
