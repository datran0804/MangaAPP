import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Platform } from 'react-native';

import { useAuth } from '@/context/auth-context';
import { supabase } from '@/lib/supabase';
import { normalizeCoverUrl } from '@/services/mangadex';
import type { MangaItem } from '@/types/manga';

const LEGACY_STORAGE_KEY = 'mangaapp:library_v1';

function getStorageKey(userId: string | null): string {
  return userId ? `mangaapp:library_v2:${userId}` : 'mangaapp:library_v2:guest';
}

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

function parseTimestampMs(value?: string | null): number {
  if (!value) return 0;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : 0;
}

interface LocalLibrarySnapshot {
  bookmarkedIds: string[];
  bookmarkedManga: Record<string, MangaItem>;
  readingProgress: Record<string, ReadingProgressEntry>;
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user, loading: authLoading } = useAuth();
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [bookmarkedManga, setBookmarkedManga] = useState<Record<string, MangaItem>>({});
  const [readingProgress, setReadingProgress] = useState<Record<string, ReadingProgressEntry>>({});
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const prevUserIdRef = useRef<string | null>(null);
  const stateRef = useRef<LocalLibrarySnapshot>({
    bookmarkedIds: [],
    bookmarkedManga: {},
    readingProgress: {},
  });
  useEffect(() => {
    stateRef.current = { bookmarkedIds, bookmarkedManga, readingProgress };
  }, [bookmarkedIds, bookmarkedManga, readingProgress]);

  const persistLocal = useCallback(
    async (
      ids: string[],
      mangaMap: Record<string, MangaItem>,
      progress: Record<string, ReadingProgressEntry>
    ) => {
      if (Platform.OS === 'web' && typeof window === 'undefined') return;
      try {
        await AsyncStorage.setItem(
          getStorageKey(user?.id ?? null),
          JSON.stringify({ bookmarkedIds: ids, bookmarkedManga: mangaMap, readingProgress: progress })
        );
      } catch {
        // Ignore storage write errors
      }
    },
    [user]
  );

  const syncNow = useCallback(async (localOverride?: LocalLibrarySnapshot) => {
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

      const baseSnapshot = localOverride ?? stateRef.current;
      let mergedIds = [...baseSnapshot.bookmarkedIds];
      const mergedMap = { ...baseSnapshot.bookmarkedManga };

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
          const normalizedCover = normalizeCoverUrl(row.cover_url);
          mergedMap[row.manga_id] = {
            id: row.manga_id,
            title: row.title,
            altTitle: null,
            description: '',
            coverUrl: normalizedCover,
            thumbUrl: normalizedCover,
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

      const mergedProgress = { ...baseSnapshot.readingProgress };
      if (histRes.data) {
        const remoteMap = new Map(histRes.data.map((r) => [r.manga_id, r]));
        const toUpsert: {
          user_id: string;
          manga_id: string;
          chapter_id: string;
          chapter_label: string;
          manga_title: string;
          cover_url: string;
          read_chapter_ids: string[];
          updated_at: string;
        }[] = [];

        for (const row of histRes.data) {
          const existing = mergedProgress[row.manga_id];
          const remoteReadIds = Array.isArray(row.read_chapter_ids) ? row.read_chapter_ids : [];
          const combinedReadIds = Array.from(
            new Set([...(existing?.readChapterIds ?? []), ...remoteReadIds])
          );
          const localTs = parseTimestampMs(existing?.updatedAt);
          const remoteTs = parseTimestampMs(row.updated_at);
          const localIsNewer = Boolean(existing) && localTs > remoteTs;

          const nextEntry: ReadingProgressEntry = {
            lastReadChapterId: localIsNewer ? existing.lastReadChapterId : row.chapter_id,
            lastReadChapterLabel: localIsNewer ? existing.lastReadChapterLabel : row.chapter_label,
            readChapterIds: combinedReadIds,
            mangaTitle: (localIsNewer ? existing.mangaTitle : row.manga_title) || existing?.mangaTitle || row.manga_title,
            coverUrl: normalizeCoverUrl(localIsNewer ? existing.coverUrl : row.cover_url) || normalizeCoverUrl(row.cover_url) || existing?.coverUrl,
            genres: existing?.genres,
            updatedAt: localIsNewer ? existing.updatedAt : (row.updated_at ?? existing?.updatedAt),
          };
          mergedProgress[row.manga_id] = nextEntry;

          if (localIsNewer || combinedReadIds.length > remoteReadIds.length) {
            toUpsert.push({
              user_id: user.id,
              manga_id: row.manga_id,
              chapter_id: nextEntry.lastReadChapterId,
              chapter_label: nextEntry.lastReadChapterLabel,
              manga_title: nextEntry.mangaTitle ?? '',
              cover_url: nextEntry.coverUrl ?? '',
              read_chapter_ids: nextEntry.readChapterIds,
              updated_at: nextEntry.updatedAt ?? new Date().toISOString(),
            });
          }
        }

        for (const [mangaId, entry] of Object.entries(baseSnapshot.readingProgress)) {
          if (!remoteMap.has(mangaId)) {
            toUpsert.push({
              user_id: user.id,
              manga_id: mangaId,
              chapter_id: entry.lastReadChapterId,
              chapter_label: entry.lastReadChapterLabel,
              manga_title: entry.mangaTitle ?? '',
              cover_url: entry.coverUrl ?? '',
              read_chapter_ids: entry.readChapterIds,
              updated_at: entry.updatedAt ?? new Date().toISOString(),
            });
          }
        }

        if (toUpsert.length > 0) {
          await supabase.from('reading_history').upsert(toUpsert);
        }

        setReadingProgress(mergedProgress);
      }

      await persistLocal(mergedIds, mergedMap, mergedProgress);
    } finally {
      setSyncing(false);
    }
  }, [persistLocal, user]);

  useEffect(() => {
    if (authLoading) return;
    if (Platform.OS === 'web' && typeof window === 'undefined') return;

    if (user && supabase) {
      prevUserIdRef.current = user.id;
      let active = true;
      let loadedSnapshot: LocalLibrarySnapshot | undefined;
      AsyncStorage.getItem(getStorageKey(user.id))
        .then((raw) => {
          if (!active || !raw) return;
          const parsed = JSON.parse(raw);
          const nextIds: string[] = Array.isArray(parsed.bookmarkedIds) ? parsed.bookmarkedIds : [];
          const normalizedMap: Record<string, MangaItem> = {};
          if (parsed.bookmarkedManga) {
            for (const [k, v] of Object.entries(parsed.bookmarkedManga as Record<string, MangaItem>)) {
              normalizedMap[k] = {
                ...v,
                coverUrl: normalizeCoverUrl(v.coverUrl),
                thumbUrl: normalizeCoverUrl(v.thumbUrl || v.coverUrl),
              };
            }
          }
          const normalizedProg: Record<string, ReadingProgressEntry> = {};
          if (parsed.readingProgress) {
            for (const [k, v] of Object.entries(
              parsed.readingProgress as Record<string, ReadingProgressEntry>
            )) {
              normalizedProg[k] = {
                ...v,
                coverUrl: normalizeCoverUrl(v.coverUrl),
              };
            }
          }
          loadedSnapshot = {
            bookmarkedIds: nextIds,
            bookmarkedManga: normalizedMap,
            readingProgress: normalizedProg,
          };
          stateRef.current = loadedSnapshot;
          setBookmarkedIds(nextIds);
          setBookmarkedManga(normalizedMap);
          setReadingProgress(normalizedProg);
        })
        .catch(() => {})
        .finally(() => {
          if (active) {
            void syncNow(loadedSnapshot);
          }
        });
      return () => {
        active = false;
      };
    }

    // Logged out / guest: clear state and wipe legacy shared cache
    void Promise.resolve().then(() => {
      setBookmarkedIds([]);
      setBookmarkedManga({});
      setReadingProgress({});
      setSyncError(null);
    });
    void AsyncStorage.removeItem(LEGACY_STORAGE_KEY);
    if (prevUserIdRef.current !== null) {
      prevUserIdRef.current = null;
      void AsyncStorage.removeItem(getStorageKey(null));
    }
  }, [authLoading, syncNow, user]);

  const toggleBookmark = useCallback(
    (manga: MangaItem) => {
      if (!user) return;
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
    (mangaId: string) => Boolean(user) && bookmarkedIds.includes(mangaId),
    [bookmarkedIds, user]
  );

  const markChapterRead = useCallback(
    (
      mangaId: string,
      chapterId: string,
      chapterLabel: string,
      meta?: { mangaTitle?: string; coverUrl?: string; genres?: string[] }
    ) => {
      if (!user) return;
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
      if (!user || !readingProgress[mangaId]) return;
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
