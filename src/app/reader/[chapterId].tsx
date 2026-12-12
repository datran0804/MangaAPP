import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';

import { ChapterPickerModal } from '@/components/reader/chapter-picker-modal';
import { ReaderPageImage } from '@/components/reader/reader-page-image';
import { ReaderSettingsPopover } from '@/components/reader/reader-settings-popover';
import { ReaderBottomToolbar, ReaderTopToolbar } from '@/components/reader/reader-toolbars';
import { FontFamilies, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import { fetchChapterPages, fetchMangaChapters } from '@/services/mangadex';
import type { ChapterItem } from '@/types/manga';

function formatChapterShort(ch: ChapterItem): string {
  const num = ch.chapter ? `Ch. ${ch.chapter}` : 'Oneshot';
  return ch.title ? `${num}: ${ch.title}` : num;
}

export default function ComicReaderScreen() {
  const {
    chapterId: initialChapterId,
    comicId,
    comicTitle,
    chapterLabel: initialChapterLabel,
    language,
  } = useLocalSearchParams<{
    chapterId: string;
    comicId?: string;
    comicTitle?: string;
    chapterLabel?: string;
    language?: string;
  }>();

  const colors = useTheme();
  const router = useRouter();
  const { width: windowWidth, height: windowHeight, isWideWeb } = useWebLayout();
  const { profile, updateProfile } = useAuth();
  const { markChapterRead } = useLibrary();

  const [activeChapterId, setActiveChapterId] = useState(initialChapterId ?? '');
  const [activeChapterLabel, setActiveChapterLabel] = useState(
    initialChapterLabel ?? 'Chapter'
  );
  const [pages, setPages] = useState<string[]>([]);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const [toolbarsVisible, setToolbarsVisible] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [pickerSortOrder, setPickerSortOrder] = useState<'asc' | 'desc'>('desc');
  const [quality, setQuality] = useState<'dataSaver' | 'data'>('dataSaver');

  const readerMode = profile.readerMode;
  const tapToHide = profile.autoHideToolbar;

  const listRef = useRef<FlatList<string>>(null);
  const pageHeightsRef = useRef<number[]>([]);
  const prefetchedUrlsRef = useRef<Set<string>>(new Set());
  const canvasWidth = isWideWeb
    ? Math.min(windowWidth - 32, 820)
    : Math.min(windowWidth, 680);
  const defaultPageHeight = Math.round(canvasWidth / 0.7);

  useEffect(() => {
    if (!activeChapterId) return;
    let active = true;
    pageHeightsRef.current = [];
    prefetchedUrlsRef.current.clear();

    fetchChapterPages(activeChapterId, quality)
      .then((res) => {
        if (!active) return;
        setPages(res.pages);
        setCurrentPage(1);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Không thể tải trang truyện');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeChapterId, quality]);

  useEffect(() => {
    if (pages.length === 0) return;
    const startIdx = Math.max(0, currentPage - 1);
    const endIdx = Math.min(pages.length, currentPage + 5);
    const toPrefetch: string[] = [];
    for (let i = startIdx; i < endIdx; i += 1) {
      const url = pages[i];
      if (url && !prefetchedUrlsRef.current.has(url)) {
        prefetchedUrlsRef.current.add(url);
        toPrefetch.push(url);
      }
    }
    if (toPrefetch.length > 0) {
      void Image.prefetch(toPrefetch).catch(() => {});
    }
  }, [pages, currentPage]);

  const effectiveLang = language && language !== 'all' ? language : 'en';

  useEffect(() => {
    if (!comicId) return;
    let active = true;

    fetchMangaChapters(comicId, {
      order: 'asc',
      limit: 500,
      offset: 0,
      languages: [effectiveLang],
    })
      .then((res) => {
        if (active) setChapters(res.chapters);
      })
      .catch(() => {
        // Optional chapter list; ignore silent failure
      });

    return () => {
      active = false;
    };
  }, [comicId, effectiveLang]);

  const activeIndex = useMemo(
    () => chapters.findIndex((c) => c.id === activeChapterId),
    [chapters, activeChapterId]
  );
  const prevChapter = activeIndex > 0 ? chapters[activeIndex - 1] : null;
  const nextChapter =
    activeIndex >= 0 && activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : null;

  const displayedPickerChapters = useMemo(
    () => (pickerSortOrder === 'asc' ? chapters : [...chapters].reverse()),
    [chapters, pickerSortOrder]
  );

  const switchToChapter = useCallback(
    async (target: ChapterItem) => {
      setChapterModalOpen(false);
      setSettingsOpen(false);

      if (target.externalUrl) {
        await WebBrowser.openBrowserAsync(target.externalUrl);
        return;
      }

      const label = target.chapter ? `Ch. ${target.chapter}` : 'Oneshot';
      if (comicId) {
        markChapterRead(comicId, target.id, label, { mangaTitle: comicTitle });
      }
      setLoading(true);
      setPages([]);
      setCurrentPage(1);
      setActiveChapterId(target.id);
      setActiveChapterLabel(formatChapterShort(target));
      listRef.current?.scrollToOffset({ offset: 0, animated: false });
    },
    [comicId, comicTitle, markChapterRead]
  );

  const handleToggleBars = useCallback(() => {
    if (!tapToHide) return;
    setSettingsOpen(false);
    setToolbarsVisible((prev) => !prev);
  }, [tapToHide]);

  const handleSeekPage = useCallback(
    (pageNum: number) => {
      const idx = Math.max(0, Math.min(pages.length - 1, pageNum - 1));
      setCurrentPage(idx + 1);
      if (readerMode === 'manga') {
        listRef.current?.scrollToOffset({ offset: idx * windowWidth, animated: true });
      } else {
        listRef.current?.scrollToIndex({ index: idx, animated: true });
      }
    },
    [pages.length, readerMode, windowWidth]
  );

  const handleHorizontalScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (pages.length === 0 || windowWidth <= 0) return;
      const idx = Math.round(e.nativeEvent.contentOffset.x / windowWidth);
      const clamped = Math.max(1, Math.min(pages.length, idx + 1));
      setCurrentPage(clamped);
    },
    [pages.length, windowWidth]
  );

  const handleScroll = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (pages.length === 0) return;
      const { contentOffset, layoutMeasurement, contentSize } = e.nativeEvent;
      if (contentOffset.y <= 10) {
        setCurrentPage(1);
        return;
      }
      if (contentOffset.y + layoutMeasurement.height >= contentSize.height - 60) {
        setCurrentPage(pages.length);
        return;
      }
      const anchorY = contentOffset.y + layoutMeasurement.height * 0.35;
      let acc = 0;
      for (let i = 0; i < pages.length; i += 1) {
        acc += pageHeightsRef.current[i] ?? defaultPageHeight;
        if (acc >= anchorY) {
          setCurrentPage(i + 1);
          return;
        }
      }
      setCurrentPage(pages.length);
    },
    [defaultPageHeight, pages.length]
  );

  useEffect(() => {
    if (Platform.OS !== 'web' || typeof window === 'undefined') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'Escape') {
        if (chapterModalOpen) setChapterModalOpen(false);
        else if (settingsOpen) setSettingsOpen(false);
        else router.back();
        return;
      }

      if (e.key === ' ' && tapToHide) {
        e.preventDefault();
        handleToggleBars();
        return;
      }

      if (e.key === 'm' || e.key === 'M') {
        void updateProfile({
          readerMode: readerMode === 'webtoon' ? 'manga' : 'webtoon',
        });
        return;
      }

      if (e.key === '[') {
        if (prevChapter) void switchToChapter(prevChapter);
        return;
      }

      if (e.key === ']') {
        if (nextChapter) void switchToChapter(nextChapter);
        return;
      }

      if (readerMode === 'manga') {
        if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
          handleSeekPage(currentPage + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
          handleSeekPage(currentPage - 1);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    chapterModalOpen,
    currentPage,
    handleSeekPage,
    handleToggleBars,
    nextChapter,
    prevChapter,
    readerMode,
    router,
    settingsOpen,
    switchToChapter,
    tapToHide,
    updateProfile,
  ]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ReaderTopToolbar
        visible={toolbarsVisible}
        comicTitle={comicTitle ?? 'MangaApp Reader'}
        chapterLabel={activeChapterLabel}
        onPressBack={() => router.back()}
        onPressChapters={() => {
          setSettingsOpen(false);
          setChapterModalOpen(true);
        }}
        onPressSettings={() => setSettingsOpen((prev) => !prev)}
      />

      <ReaderSettingsPopover
        visible={toolbarsVisible && settingsOpen}
        readerMode={readerMode}
        quality={quality}
        tapToHide={tapToHide}
        onToggleReaderMode={() => {
          void updateProfile({
            readerMode: readerMode === 'webtoon' ? 'manga' : 'webtoon',
          });
        }}
        onToggleQuality={() => {
          setLoading(true);
          setQuality((q) => (q === 'dataSaver' ? 'data' : 'dataSaver'));
        }}
        onToggleTapToHide={() => {
          void updateProfile({ autoHideToolbar: !tapToHide });
        }}
        onClose={() => setSettingsOpen(false)}
      />

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primaryContainer} />
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            Đang tải trang truyện...
          </Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>{error}</Text>
          <Pressable
            onPress={() => {
              setLoading(true);
              setError(null);
            }}
            style={[styles.retryBtn, { backgroundColor: colors.primaryContainer }]}>
            <Text style={[styles.retryText, { color: colors.onPrimaryContainer }]}>Thử lại</Text>
          </Pressable>
        </View>
      ) : pages.length === 0 ? (
        <View style={styles.center}>
          <Text style={[styles.statusText, { color: colors.textSecondary }]}>
            Chương này không có trang ảnh trên MangaDex.
          </Text>
        </View>
      ) : readerMode === 'manga' ? (
        <View style={styles.mangaStage}>
          <FlatList
            key="manga"
            ref={listRef}
            data={pages}
            horizontal
            pagingEnabled
            windowSize={5}
            keyExtractor={(item, idx) => `${activeChapterId}-${idx}-${item}`}
            showsHorizontalScrollIndicator={false}
            getItemLayout={(_, index) => ({
              length: windowWidth,
              offset: windowWidth * index,
              index,
            })}
            onScroll={handleHorizontalScroll}
            onMomentumScrollEnd={handleHorizontalScroll}
            scrollEventThrottle={60}
            renderItem={({ item, index }) => (
              <ReaderPageImage
                uri={item}
                pageNumber={index + 1}
                width={windowWidth}
                mode="manga"
                viewportHeight={windowHeight}
                onPressPage={handleToggleBars}
              />
            )}
          />
          {toolbarsVisible && currentPage > 1 ? (
            <Pressable
              accessibilityLabel="Previous Page"
              onPress={() => handleSeekPage(currentPage - 1)}
              style={[styles.pageNavBtn, styles.pageNavLeft, { backgroundColor: colors.card }]}>
              <MaterialIcons name="chevron-left" size={24} color={colors.text} />
            </Pressable>
          ) : null}
          {toolbarsVisible && currentPage < pages.length ? (
            <Pressable
              accessibilityLabel="Next Page"
              onPress={() => handleSeekPage(currentPage + 1)}
              style={[styles.pageNavBtn, styles.pageNavRight, { backgroundColor: colors.card }]}>
              <MaterialIcons name="chevron-right" size={24} color={colors.text} />
            </Pressable>
          ) : null}
        </View>
      ) : (
        <FlatList
          key="webtoon"
          ref={listRef}
          data={pages}
          initialNumToRender={4}
          windowSize={7}
          keyExtractor={(item, idx) => `${activeChapterId}-${idx}-${item}`}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          onScroll={handleScroll}
          scrollEventThrottle={100}
          onScrollToIndexFailed={(info) => {
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: false,
            });
            setTimeout(() => {
              listRef.current?.scrollToIndex({ index: info.index, animated: true });
            }, 80);
          }}
          renderItem={({ item, index }) => (
            <ReaderPageImage
              uri={item}
              pageNumber={index + 1}
              width={canvasWidth}
              onPressPage={handleToggleBars}
              onHeightChange={(h) => {
                pageHeightsRef.current[index] = h;
              }}
            />
          )}
          ListFooterComponent={
            nextChapter ? (
              <View style={styles.footer}>
                <Pressable
                  onPress={() => switchToChapter(nextChapter)}
                  style={[styles.nextBtn, { backgroundColor: colors.primaryContainer }]}>
                  <Text style={[styles.nextBtnText, { color: colors.onPrimaryContainer }]}>
                    Next: {formatChapterShort(nextChapter)}
                  </Text>
                </Pressable>
              </View>
            ) : (
              <View style={styles.footerSpacer} />
            )
          }
        />
      )}

      <ReaderBottomToolbar
        visible={toolbarsVisible}
        currentPage={currentPage}
        totalPages={pages.length}
        hasPrev={Boolean(prevChapter)}
        hasNext={Boolean(nextChapter)}
        onPressPrev={() => {
          if (prevChapter) switchToChapter(prevChapter);
        }}
        onPressNext={() => {
          if (nextChapter) switchToChapter(nextChapter);
        }}
        onSeekPage={handleSeekPage}
      />

      <ChapterPickerModal
        visible={chapterModalOpen}
        chapters={displayedPickerChapters}
        activeChapterId={activeChapterId}
        languageLabel={effectiveLang.toUpperCase()}
        sortOrder={pickerSortOrder}
        onToggleSort={() => setPickerSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'))}
        onSelectChapter={switchToChapter}
        onClose={() => setChapterModalOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
  },
  listContent: {
    alignItems: 'center',
    paddingBottom: 96,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
  statusText: {
    fontFamily: FontFamilies.medium,
    fontSize: 14,
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: 44,
    paddingHorizontal: 20,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 14,
  },
  footer: {
    paddingVertical: 28,
    paddingHorizontal: 16,
    width: '100%',
    alignItems: 'center',
  },
  nextBtn: {
    minHeight: 48,
    paddingHorizontal: 22,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextBtnText: {
    fontFamily: FontFamilies.bold,
    fontSize: 14,
  },
  footerSpacer: {
    height: 40,
  },
  mangaStage: {
    flex: 1,
    width: '100%',
    position: 'relative',
  },
  pageNavBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -22,
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    opacity: 0.85,
  },
  pageNavLeft: {
    left: 12,
  },
  pageNavRight: {
    right: 12,
  },
});
