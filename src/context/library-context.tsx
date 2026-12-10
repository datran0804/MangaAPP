import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import type { MangaItem } from '@/types/manga';

const LIBRARY_STORAGE_KEY = 'mangaapp:library_v1';

export interface ReadingProgressEntry {
  lastReadChapterId: string;
  lastReadChapterLabel: string;
  readChapterIds: string[];
  mangaTitle?: string;
  coverUrl?: string;
  genres?: string[];
  updatedAt?: string;
}

export interface TopGenreItem {
  genre: string;
  count: number;
}

interface LibraryContextValue {
  bookmarkedIds: string[];
  bookmarkedManga: Record<string, MangaItem>;
  toggleBookmark: (manga: MangaItem) => void;
  isBookmarked: (mangaId: string) => boolean;
  readingProgress: Record<string, ReadingProgressEntry>;
  markChapterRead: (
    mangaId: string,
    chapterId: string,
    chapterLabel: string,
    meta?: { mangaTitle?: string; coverUrl?: string; genres?: string[] }
  ) => void;
  totalChaptersRead: number;
  topReadGenres: TopGenreItem[];
  removeHistoryEntry: (mangaId: string) => void;
  syncing: boolean;
  syncError: string | null;
  syncNow: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user, profile, updateProfile } = useAuth();
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [bookmarkedManga, setBookmarkedManga] = useState<Record<string, MangaItem>>({});
  const [readingProgress, setReadingProgress] = useState<Record<string, ReadingProgressEntry>>({});
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const persistLocal = useCallback(
    async (
      ids: string[],
      mangaMap: Record<string, MangaItem>,
      progress: Record<string, ReadingProgressEntry>
    ) => {
      if (Platform.OS === 'web' && typeof window === 'undefined') return;
      try {
        await AsyncStorage.setItem(
          LIBRARY_STORAGE_KEY,
          JSON.stringify({ bookmarkedIds: ids, bookmarkedManga: mangaMap, readingProgress: progress })
        );
      } catch {
        // Ignore storage write errors
      }
    },
    []
  );

  const syncNow = useCallback(async () => {
    if (!supabase || !user) return;
    setSyncing(true);
    try {
      const [bmRes, histRes] = await Promise.all([
        supabase
          .from('bookmarks')
          .select('manga_id, title, cover_url, primary_genre, status, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false }),
        supabase
          .from('reading_history')
          .select('manga_id, chapter_id, chapter_label, manga_title, cover_url, read_chapter_ids, updated_at')
          .eq('user_id', user.id),
      ]);

      if (bmRes.error || histRes.error) {
        const msg = bmRes.error?.message ?? histRes.error?.message ?? 'Sync failed';
        setSyncError(`Lỗi đồng bộ dữ liệu: ${msg}`);
        return;
      }

      setSyncError(null);

      let mergedIds = [...bookmarkedIds];
      const mergedMap = { ...bookmarkedManga };

      if (bmRes.data) {
        const remoteIds = new Set(bmRes.data.map((r) => r.manga_id));
        const localOnly = mergedIds.filter((id) => !remoteIds.has(id) && mergedMap[id]);

        if (localOnly.length > 0) {
          await supabase.from('bookmarks').upsert(
            localOnly.map((id) => ({
              user_id: user.id,
              manga_id: id,
              title: mergedMap[id].title,
              cover_url: mergedMap[id].coverUrl,
              primary_genre: mergedMap[id].primaryGenre,
              status: mergedMap[id].status,
            }))
          );
        }

        const nextIds = [...localOnly];
        for (const row of bmRes.data) {
          if (!nextIds.includes(row.manga_id)) {
            nextIds.push(row.manga_id);
          }
          mergedMap[row.manga_id] = {
            id: row.manga_id,
            title: row.title,
            altTitle: null,
            description: '',
            coverUrl: row.cover_url ?? '',
            thumbUrl: row.cover_url ?? '',
            primaryGenre: row.primary_genre ?? 'Manga',
            genres: [row.primary_genre ?? 'Manga'],
            status: row.status ?? 'ongoing',
            year: null,
            lastChapter: null,
            author: 'Unknown',
            rating: null,
            follows: null,
            availableLanguages: [],
            updatedAt: row.created_at ?? new Date().toISOString(),
          };
        }
        mergedIds = nextIds;
        setBookmarkedIds(mergedIds);
        setBookmarkedManga(mergedMap);
      }

      const mergedProgress = { ...readingProgress };
      if (histRes.data) {
        for (const row of histRes.data) {
          const existing = mergedProgress[row.manga_id];
          const combinedReadIds = Array.from(
            new Set([
              ...(existing?.readChapterIds ?? []),
              ...(Array.isArray(row.read_chapter_ids) ? row.read_chapter_ids : []),
            ])
          );
          mergedProgress[row.manga_id] = {
            lastReadChapterId: row.chapter_id,
            lastReadChapterLabel: row.chapter_label,
            readChapterIds: combinedReadIds,
            mangaTitle: row.manga_title || existing?.mangaTitle,
            coverUrl: row.cover_url || existing?.coverUrl,
            updatedAt: row.updated_at ?? existing?.updatedAt,
          };
        }
        setReadingProgress(mergedProgress);
      }

      await persistLocal(mergedIds, mergedMap, mergedProgress);
    } finally {
      setSyncing(false);
    }
  }, [bookmarkedIds, bookmarkedManga, persistLocal, readingProgress, user]);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window === 'undefined') return;
    AsyncStorage.getItem(LIBRARY_STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.bookmarkedIds)) setBookmarkedIds(parsed.bookmarkedIds);
        if (parsed.bookmarkedManga) setBookmarkedManga(parsed.bookmarkedManga);
        if (parsed.readingProgress) setReadingProgress(parsed.readingProgress);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user && supabase) {
      Promise.resolve().then(() => syncNow());
    }
  }, [user]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleBookmark = useCallback(
    (manga: MangaItem) => {
      const exists = bookmarkedIds.includes(manga.id);
      const nextIds = exists
        ? bookmarkedIds.filter((id) => id !== manga.id)
        : [manga.id, ...bookmarkedIds];

      const nextMap = { ...bookmarkedManga };
      if (exists) {
        delete nextMap[manga.id];
      } else {
        nextMap[manga.id] = manga;
      }

      setBookmarkedIds(nextIds);
      setBookmarkedManga(nextMap);
      persistLocal(nextIds, nextMap, readingProgress);

      if (supabase && user) {
        const op = exists
          ? supabase.from('bookmarks').delete().eq('user_id', user.id).eq('manga_id', manga.id)
          : supabase.from('bookmarks').upsert({
              user_id: user.id,
              manga_id: manga.id,
              title: manga.title,
              cover_url: manga.coverUrl,
              primary_genre: manga.primaryGenre,
              status: manga.status,
            });
        op.then(({ error }) => {
          if (error) setSyncError(`Lỗi lưu bookmark: ${error.message}`);
          else setSyncError(null);
        });
      }
    },
    [bookmarkedIds, bookmarkedManga, persistLocal, readingProgress, user]
  );

  const isBookmarked = useCallback(
    (mangaId: string) => bookmarkedIds.includes(mangaId),
    [bookmarkedIds]
  );

  const markChapterRead = useCallback(
    (
      mangaId: string,
      chapterId: string,
      chapterLabel: string,
      meta?: { mangaTitle?: string; coverUrl?: string; genres?: string[] }
    ) => {
      const existing = readingProgress[mangaId];
      const readSet = new Set(existing?.readChapterIds ?? []);
      readSet.add(chapterId);
      const entry: ReadingProgressEntry = {
        lastReadChapterId: chapterId,
        lastReadChapterLabel: chapterLabel,
        readChapterIds: Array.from(readSet),
        mangaTitle: meta?.mangaTitle ?? existing?.mangaTitle,
        coverUrl: meta?.coverUrl ?? existing?.coverUrl,
        genres: meta?.genres ?? existing?.genres,
        updatedAt: new Date().toISOString(),
      };
      const nextProgress = { ...readingProgress, [mangaId]: entry };
      setReadingProgress(nextProgress);
      persistLocal(bookmarkedIds, bookmarkedManga, nextProgress);

      if (supabase && user) {
        supabase
          .from('reading_history')
          .upsert({
            user_id: user.id,
            manga_id: mangaId,
            chapter_id: chapterId,
            chapter_label: chapterLabel,
            manga_title: entry.mangaTitle ?? '',
            cover_url: entry.coverUrl ?? '',
            read_chapter_ids: entry.readChapterIds,
            updated_at: entry.updatedAt,
          })
          .then(({ error }) => {
            if (error) setSyncError(`Lỗi lưu lịch sử đọc: ${error.message}`);
            else setSyncError(null);
          });
      }
    },
    [bookmarkedIds, bookmarkedManga, persistLocal, readingProgress, user]
  );

  const removeHistoryEntry = useCallback(
    (mangaId: string) => {
      if (!readingProgress[mangaId]) return;
      const nextProgress = { ...readingProgress };
      delete nextProgress[mangaId];
      setReadingProgress(nextProgress);
      persistLocal(bookmarkedIds, bookmarkedManga, nextProgress);

      if (supabase && user) {
        supabase
          .from('reading_history')
          .delete()
          .eq('user_id', user.id)
          .eq('manga_id', mangaId)
          .then(({ error }) => {
            if (error) setSyncError(`Lỗi xóa lịch sử đọc: ${error.message}`);
            else setSyncError(null);
          });
      }
    },
    [bookmarkedIds, bookmarkedManga, persistLocal, readingProgress, user]
  );

  const totalChaptersRead = useMemo(
    () =>
      Object.values(readingProgress).reduce(
        (sum, entry) => sum + entry.readChapterIds.length,
        0
      ),
    [readingProgress]
  );

  const topReadGenres = useMemo<TopGenreItem[]>(() => {
    const scores = new Map<string, number>();

    for (const [mangaId, entry] of Object.entries(readingProgress)) {
      const genres = entry.genres ?? bookmarkedManga[mangaId]?.genres ?? [];
      const weight = Math.max(1, entry.readChapterIds.length);
      for (const g of genres) {
        if (!g || g === 'Manga') continue;
        scores.set(g, (scores.get(g) ?? 0) + weight);
      }
    }

    for (const manga of Object.values(bookmarkedManga)) {
      for (const g of manga.genres ?? []) {
        if (!g || g === 'Manga') continue;
        scores.set(g, (scores.get(g) ?? 0) + 2);
      }
    }

    return Array.from(scores.entries())
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [bookmarkedManga, readingProgress]);

  useEffect(() => {
    if (topReadGenres.length === 0) return;
    const nextGenres = topReadGenres.map((g) => g.genre);
    if (nextGenres.join('|') !== profile.favoriteGenres.join('|')) {
      void updateProfile({ favoriteGenres: nextGenres });
    }
  }, [topReadGenres, profile.favoriteGenres, updateProfile]);

  return (
    <LibraryContext.Provider
      value={{
        bookmarkedIds,
        bookmarkedManga,
        toggleBookmark,
        isBookmarked,
        readingProgress,
        markChapterRead,
        totalChaptersRead,
        topReadGenres,
        removeHistoryEntry,
        syncing,
        syncError,
        syncNow,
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
