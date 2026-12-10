import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Surahs: undefined;
  Reader: { surah: number; title: string; ayah?: number } | { juz: number };
  Search: undefined;
  Bookmarks: undefined;
  Mushaf: { page?: number } | undefined;
  Ramadan: undefined;
  Calendar: undefined;
  Tasbih: { dhikr?: string } | undefined;
  Duas: undefined;
  DuaCategory: { key: string };
  DuaChapter: { id: number };
  Hadith: undefined;
  HadithBook: { book: number; title: string };
  Tracker: { tab?: TrackerTab } | undefined;
  Essentials: { section?: EssentialsSection } | undefined;
};

export type TabParamList = {
  Home: undefined;
  Prayers: undefined;
  Quran: undefined;
  Qibla: undefined;
  Settings: undefined;
};

export type TrackerTab = 'today' | 'namaz' | 'quran' | 'tasbih';

export type EssentialsSection = 'kalimas' | 'kareema' | 'qunoot';
