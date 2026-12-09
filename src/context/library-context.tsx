import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';

import type { MangaItem } from '@/types/manga';

export interface ReadingProgressEntry {
  lastReadChapterId: string;
  lastReadChapterLabel: string;
  readChapterIds: string[];
}

interface LibraryContextValue {
  bookmarkedIds: string[];
  bookmarkedManga: Record<string, MangaItem>;
  toggleBookmark: (manga: MangaItem) => void;
  isBookmarked: (mangaId: string) => boolean;
  readingProgress: Record<string, ReadingProgressEntry>;
  markChapterRead: (mangaId: string, chapterId: string, chapterLabel: string) => void;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [bookmarkedManga, setBookmarkedManga] = useState<Record<string, MangaItem>>({});
  const [readingProgress, setReadingProgress] = useState<Record<string, ReadingProgressEntry>>({});

  const toggleBookmark = useCallback((manga: MangaItem) => {
    setBookmarkedIds((prev) => {
      const exists = prev.includes(manga.id);
      if (exists) {
        setBookmarkedManga((map) => {
          const next = { ...map };
          delete next[manga.id];
          return next;
        });
        return prev.filter((id) => id !== manga.id);
      }
      setBookmarkedManga((map) => ({ ...map, [manga.id]: manga }));
      return [manga.id, ...prev];
    });
  }, []);

  const isBookmarked = useCallback(
    (mangaId: string) => bookmarkedIds.includes(mangaId),
    [bookmarkedIds]
  );

  const markChapterRead = useCallback(
    (mangaId: string, chapterId: string, chapterLabel: string) => {
      setReadingProgress((prev) => {
        const existing = prev[mangaId];
        const readSet = new Set(existing?.readChapterIds ?? []);
        readSet.add(chapterId);
        return {
          ...prev,
          [mangaId]: {
            lastReadChapterId: chapterId,
            lastReadChapterLabel: chapterLabel,
            readChapterIds: Array.from(readSet),
          },
        };
      });
    },
    []
  );

  return (
    <LibraryContext.Provider
      value={{
        bookmarkedIds,
        bookmarkedManga,
        toggleBookmark,
        isBookmarked,
        readingProgress,
        markChapterRead,
      }}>
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const ctx = useContext(LibraryContext);
  if (!ctx) {
    throw new Error('useLibrary must be used within LibraryProvider');
  }
  return ctx;
}
