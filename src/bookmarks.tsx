import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

export type Bookmark = {
  surah: number;
  surahName: string;
  ayah: number;
  text: string;
};

type Ctx = {
  bookmarks: Bookmark[];
  isBookmarked: (surah: number, ayah: number) => boolean;
  toggle: (b: Bookmark) => void;
};

const KEY = 'bookmarks';
const BookmarksContext = createContext<Ctx | null>(null);

export function BookmarksProvider({ children }: { children: React.ReactNode }) {
  const [bookmarks, setBookmarks] = useState<Bookmark[]>([]);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(v => v && setBookmarks(JSON.parse(v)));
  }, []);

  const isBookmarked = useCallback(
    (surah: number, ayah: number) =>
      bookmarks.some(b => b.surah === surah && b.ayah === ayah),
    [bookmarks],
  );

  const toggle = useCallback((b: Bookmark) => {
    setBookmarks(prev => {
      const exists = prev.some(x => x.surah === b.surah && x.ayah === b.ayah);
      const next = exists
        ? prev.filter(x => !(x.surah === b.surah && x.ayah === b.ayah))
        : [b, ...prev];
      AsyncStorage.setItem(KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ bookmarks, isBookmarked, toggle }),
    [bookmarks, isBookmarked, toggle],
  );
  return (
    <BookmarksContext.Provider value={value}>
      {children}
    </BookmarksContext.Provider>
  );
}

export function useBookmarks() {
  const ctx = useContext(BookmarksContext);
  if (!ctx) {
    throw new Error('useBookmarks must be used inside BookmarksProvider');
  }
  return ctx;
}
