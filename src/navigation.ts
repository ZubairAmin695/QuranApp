import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  Surahs: undefined;
  Reader: { surah: number; title: string; ayah?: number } | { juz: number };
  Search: undefined;
  Bookmarks: undefined;
  Mushaf: { page?: number } | undefined;
  Ramadan: undefined;
  Tasbih: undefined;
  Duas: undefined;
  DuaCategory: { key: string };
  DuaChapter: { id: number };
  Hadith: undefined;
  HadithBook: { book: number; title: string };
};

export type TabParamList = {
  Home: undefined;
  Prayers: undefined;
  Quran: undefined;
  Qibla: undefined;
  Settings: undefined;
};
