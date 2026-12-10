import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ChapterRow } from '@/components/comic/chapter-row';
import { DetailHeader } from '@/components/comic/detail-header';
import { DetailSkeleton } from '@/components/comic/detail-skeleton';
import { WebTopNav } from '@/components/navigation/web-top-nav';
import { FontFamilies, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import {
  fetchMangaById,
  fetchMangaChapters,
  getLocalizedMangaContent,
} from '@/services/mangadex';
import type { ChapterItem, MangaItem } from '@/types/manga';

const CHAPTER_PAGE_SIZE = 30;

function formatFollows(follows: number | null): string {
  if (follows === null) return 'Popular';
  if (follows >= 1_000_000) return `${(follows / 1_000_000).toFixed(1)}M Readers`;
  if (follows >= 1_000) return `${(follows / 1_000).toFixed(1)}K Readers`;
  return `${follows} Readers`;
}

function formatStatusLabel(status: string): string {
  if (!status) return 'Ongoing';
  return status.charAt(0).toUpperCase() + status.slice(1);
}

function getChapterShortLabel(chapter: ChapterItem): string {
  return chapter.chapter ? `Ch. ${chapter.chapter}` : 'Oneshot';
}

export default function ComicDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { isBookmarked, toggleBookmark, readingProgress, markChapterRead } = useLibrary();
  const { isWideWeb, isDesktop, containerMaxWidth, horizontalPadding } = useWebLayout();

  const [manga, setManga] = useState<MangaItem | null>(null);
  const [chapters, setChapters] = useState<ChapterItem[]>([]);
  const [totalChapters, setTotalChapters] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedLang, setSelectedLang] = useState<string>('en');
  const [loading, setLoading] = useState(true);
  const [loadingChapters, setLoadingChapters] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [synopsisExpanded, setSynopsisExpanded] = useState(false);
  const [shareNotice, setShareNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    let active = true;

    fetchMangaById(id)
      .then(async (mangaData) => {
        if (!active) return;
        const langs = mangaData.availableLanguages;
        const initialLang = langs.includes('en')
          ? 'en'
          : langs.includes('vi')
            ? 'vi'
            : 'all';
        setManga(mangaData);
        setSelectedLang(initialLang);

        const chapterData = await fetchMangaChapters(id, {
          order: 'desc',
          limit: CHAPTER_PAGE_SIZE,
          offset: 0,
          languages: initialLang === 'all' ? [] : [initialLang],
        });
        if (!active) return;
        setChapters(chapterData.chapters);
        setTotalChapters(chapterData.total);
        setHasMore(chapterData.hasMore);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load comic details');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  const handleToggleSort = useCallback(async () => {
    if (!id || loadingChapters) return;
    const nextOrder = order === 'desc' ? 'asc' : 'desc';
    setOrder(nextOrder);
    setLoadingChapters(true);
    try {
      const res = await fetchMangaChapters(id, {
        order: nextOrder,
        limit: CHAPTER_PAGE_SIZE,
        offset: 0,
        languages: selectedLang === 'all' ? [] : [selectedLang],
      });
      setChapters(res.chapters);
      setTotalChapters(res.total);
      setHasMore(res.hasMore);
    } finally {
      setLoadingChapters(false);
    }
  }, [id, loadingChapters, order, selectedLang]);

  const handleSelectLanguage = useCallback(
    async (lang: string) => {
      if (!id || loadingChapters || lang === selectedLang) return;
      setSelectedLang(lang);
      setSynopsisExpanded(false);
      setLoadingChapters(true);
      try {
        const res = await fetchMangaChapters(id, {
          order,
          limit: CHAPTER_PAGE_SIZE,
          offset: 0,
          languages: lang === 'all' ? [] : [lang],
        });
        setChapters(res.chapters);
        setTotalChapters(res.total);
        setHasMore(res.hasMore);
      } finally {
        setLoadingChapters(false);
      }
    },
    [id, loadingChapters, order, selectedLang]
  );

  const handleLoadMore = useCallback(async () => {
    if (!id || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const res = await fetchMangaChapters(id, {
        order,
        limit: CHAPTER_PAGE_SIZE,
        offset: chapters.length,
        languages: selectedLang === 'all' ? [] : [selectedLang],
      });
      setChapters((prev) => [...prev, ...res.chapters]);
      setTotalChapters(res.total);
      setHasMore(res.hasMore);
    } finally {
      setLoadingMore(false);
    }
  }, [chapters.length, hasMore, id, loadingMore, order, selectedLang]);

  const localizedContent = useMemo(
    () => (manga ? getLocalizedMangaContent(manga, selectedLang) : null),
    [manga, selectedLang]
  );
  const displayTitle = localizedContent?.title ?? manga?.title ?? '';
  const displayAltTitle = localizedContent?.altTitle ?? manga?.altTitle ?? null;
  const displayDescription = localizedContent?.description ?? manga?.description ?? '';
  const hasLocalizedDescription = localizedContent?.hasLocalizedDescription ?? true;

  const openChapter = useCallback(
    async (chapter: ChapterItem) => {
      if (!manga) return;
      const label = getChapterShortLabel(chapter);
      markChapterRead(manga.id, chapter.id, label, {
        mangaTitle: displayTitle,
        coverUrl: manga.coverUrl,
        genres: manga.genres,
      });

      if (chapter.externalUrl) {
        try {
          const parsedExternal = new URL(chapter.externalUrl);
          if (parsedExternal.protocol === 'https:' || parsedExternal.protocol === 'http:') {
            await WebBrowser.openBrowserAsync(parsedExternal.toString());
          }
        } catch {
          // Ignore malformed external URLs
        }
        return;
      }

      router.push({
        pathname: '/reader/[chapterId]' as never,
        params: {
          chapterId: chapter.id,
          comicId: manga.id,
          comicTitle: displayTitle,
          chapterLabel: label,
          language: selectedLang === 'all' ? chapter.translatedLanguage : selectedLang,
        },
      } as never);
    },
    [displayTitle, manga, markChapterRead, router, selectedLang]
  );

  const handleShare = useCallback(async () => {
    if (!manga) return;
    const shareUrl = `https://mangadex.org/title/${manga.id}`;
    try {
      if (Platform.OS === 'web') {
        if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
          await navigator.share({ title: manga.title, url: shareUrl });
        } else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(shareUrl);
          setShareNotice('Đã sao chép liên kết truyện');
          setTimeout(() => setShareNotice(null), 2000);
        }
        return;
      }
      await Share.share({
        message: `${manga.title} — ${shareUrl}`,
        title: manga.title,
      });
    } catch {
      // Ignore user cancellation or unsupported browser share errors
    }
  }, [manga]);

  const progress = manga ? readingProgress[manga.id] : undefined;
  const bookmarked = manga ? isBookmarked(manga.id) : false;

  const handleToggleBookmark = useCallback(() => {
    if (!user) {
      router.push('/auth' as never);
      return;
    }
    if (manga) {
      toggleBookmark(manga);
    }
  }, [manga, router, toggleBookmark, user]);

  const primaryChapter =
    (progress?.lastReadChapterId
      ? chapters.find((c) => c.id === progress.lastReadChapterId)
      : undefined) ?? chapters[0];

  const primaryLabel = progress?.lastReadChapterLabel
    ? `Continue Reading — ${progress.lastReadChapterLabel}`
    : primaryChapter
      ? `Start Reading — ${getChapterShortLabel(primaryChapter)}`
      : 'No Chapters Available';

  const earliestChapter =
    order === 'asc' ? chapters[0] : chapters[chapters.length - 1];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {isWideWeb ? (
        <WebTopNav />
      ) : (
        <DetailHeader
          isBookmarked={bookmarked}
          onPressBack={() => router.back()}
          onPressShare={handleShare}
          onPressBookmark={handleToggleBookmark}
        />
      )}

      {shareNotice ? (
        <View
          pointerEvents="none"
          style={[
            styles.toast,
            {
              top: isWideWeb ? 76 : Math.max(insets.top, 10) + 64,
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}>
          <Text style={[styles.toastText, { color: colors.text }]}>{shareNotice}</Text>
        </View>
      ) : null}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingTop: isWideWeb ? 24 : Math.max(insets.top, 12) + 74,
            paddingBottom: isWideWeb ? 48 : insets.bottom + 36,
          },
        ]}>
        {loading ? (
          <DetailSkeleton />
        ) : error || !manga ? (
          <View style={[styles.errorCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.errorTitle, { color: colors.text }]}>Không tải được truyện</Text>
            <Text style={[styles.errorText, { color: colors.textSecondary }]}>
              {error ?? 'Comic not found'}
            </Text>
          </View>
        ) : (
          <>
            {isWideWeb ? (
              <View style={styles.webTopRow}>
                <Pressable
                  onPress={() => router.back()}
                  style={({ pressed }) => [
                    styles.webBackBtn,
                    { backgroundColor: colors.card, borderColor: colors.border },
                    pressed && styles.pressed,
                  ]}>
                  <MaterialIcons name="arrow-back-ios-new" size={15} color={colors.text} />
                  <Text style={[styles.webBackText, { color: colors.text }]}>Back</Text>
                </Pressable>

                <View style={styles.webActionPills}>
                  <Pressable
                    onPress={handleShare}
                    style={({ pressed }) => [
                      styles.webActionBtn,
                      { backgroundColor: colors.card, borderColor: colors.border },
                      pressed && styles.pressed,
                    ]}>
                    <MaterialIcons name="ios-share" size={17} color={colors.textSecondary} />
                    <Text style={[styles.webActionText, { color: colors.text }]}>Share</Text>
                  </Pressable>

                  <Pressable
                    onPress={handleToggleBookmark}
                    style={({ pressed }) => [
                      styles.webActionBtn,
                      {
                        backgroundColor: bookmarked ? colors.primaryFixed : colors.card,
                        borderColor: bookmarked ? colors.primaryContainer : colors.border,
                      },
                      pressed && styles.pressed,
                    ]}>
                    <MaterialIcons
                      name={bookmarked ? 'bookmark' : 'bookmark-border'}
                      size={18}
                      color={bookmarked ? colors.onPrimaryFixed : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.webActionText,
                        { color: bookmarked ? colors.onPrimaryFixed : colors.text },
                      ]}>
                      {bookmarked ? 'Bookmarked' : 'Bookmark'}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {/* Hero Metadata Header */}
            <View
              style={[
                styles.heroRow,
                isWideWeb && [
                  styles.heroRowWide,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ],
              ]}>
              <View
                style={[
                  styles.coverWrap,
                  isWideWeb && styles.coverWrapWide,
                  { backgroundColor: colors.surfaceContainer },
                ]}>
                <Image
                  source={{ uri: manga.coverUrl }}
                  style={styles.cover}
                  contentFit="cover"
                  transition={200}
                />
              </View>

              <View style={styles.heroMeta}>
                <View style={[styles.statusPill, { backgroundColor: colors.primaryFixed }]}>
                  <Text style={[styles.statusText, { color: colors.onPrimaryFixed }]}>
                    {formatStatusLabel(manga.status)}
                  </Text>
                </View>

                <Text
                  numberOfLines={3}
                  style={[styles.title, isWideWeb && styles.titleWide, { color: colors.text }]}>
                  {displayTitle}
                </Text>

                {displayAltTitle ? (
                  <Text numberOfLines={1} style={[styles.altTitle, { color: colors.textSecondary }]}>
                    {displayAltTitle}
                  </Text>
                ) : null}

                <Text numberOfLines={1} style={[styles.authorLine, { color: colors.textMuted }]}>
                  By <Text style={[styles.authorName, { color: colors.text }]}>{manga.author}</Text>
                </Text>

                <View style={[styles.statsBar, { borderTopColor: colors.border }]}>
                  <View style={styles.statItem}>
                    <MaterialIcons name="star" size={16} color="#EB9443" />
                    <Text style={[styles.statBold, { color: colors.text }]}>
                      {manga.rating !== null ? manga.rating.toFixed(1) : '—'}
                    </Text>
                  </View>
                  <Text style={[styles.dotSep, { color: colors.textMuted }]}>•</Text>
                  <View style={styles.statItem}>
                    <MaterialIcons name="visibility" size={15} color={colors.textSecondary} />
                    <Text style={[styles.statSub, { color: colors.textSecondary }]}>
                      {formatFollows(manga.follows)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Genres & Synopsis */}
            <View style={styles.sectionGap}>
              <View style={styles.genresRow}>
                {manga.genres.slice(0, 6).map((genre) => (
                  <View key={genre} style={[styles.genrePill, { backgroundColor: colors.surfaceLow }]}>
                    <Text style={[styles.genreText, { color: colors.textSecondary }]}>{genre}</Text>
                  </View>
                ))}
              </View>

              <View style={[styles.synopsisCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
                {selectedLang !== 'all' && !hasLocalizedDescription && displayDescription ? (
                  <Text style={[styles.synopsisHint, { color: colors.textMuted }]}>
                    Chưa có mô tả tiếng {selectedLang.toUpperCase()} trên MangaDex · Hiển thị bản mặc định
                  </Text>
                ) : null}
                <Text
                  numberOfLines={synopsisExpanded ? undefined : 3}
                  style={[styles.synopsisText, { color: colors.textSecondary }]}>
                  {displayDescription || 'No synopsis available for this series.'}
                </Text>
                {displayDescription.length > 120 ? (
                  <Pressable
                    onPress={() => setSynopsisExpanded((prev) => !prev)}
                    hitSlop={8}
                    style={styles.readMoreBtn}>
                    <Text style={[styles.readMoreText, { color: colors.primary }]}>
                      {synopsisExpanded ? 'Show less' : 'Read more'}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            </View>

            {/* Reading Actions */}
            <View style={styles.actionsGap}>
              <Pressable
                disabled={!primaryChapter}
                onPress={() => {
                  if (primaryChapter) openChapter(primaryChapter);
                }}
                style={({ pressed }) => [
                  styles.primaryCta,
                  {
                    backgroundColor: primaryChapter
                      ? colors.primaryContainer
                      : colors.surfaceContainer,
                  },
                  pressed && styles.pressed,
                ]}>
                <MaterialIcons
                  name="play-arrow"
                  size={20}
                  color={primaryChapter ? colors.onPrimaryContainer : colors.textMuted}
                />
                <Text
                  style={[
                    styles.primaryCtaText,
                    { color: primaryChapter ? colors.onPrimaryContainer : colors.textMuted },
                  ]}>
                  {primaryLabel}
                </Text>
              </Pressable>

              {earliestChapter && earliestChapter.id !== primaryChapter?.id ? (
                <Pressable
                  onPress={() => openChapter(earliestChapter)}
                  style={({ pressed }) => [
                    styles.secondaryCta,
                    { backgroundColor: colors.surfaceLow },
                    pressed && styles.pressed,
                  ]}>
                  <Text style={[styles.secondaryCtaText, { color: colors.text }]}>
                    Start {getChapterShortLabel(earliestChapter)}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {/* Chapter List Section */}
            <View style={styles.chaptersSection}>
              <View style={styles.chaptersHeader}>
                <Text style={[styles.chaptersTitle, { color: colors.text }]}>
                  Chapters ({totalChapters})
                </Text>

                <Pressable
                  onPress={handleToggleSort}
                  style={({ pressed }) => [
                    styles.sortBtn,
                    { backgroundColor: colors.surfaceLow },
                    pressed && styles.pressed,
                  ]}>
                  <MaterialIcons name="swap-vert" size={16} color={colors.textSecondary} />
                  <Text style={[styles.sortText, { color: colors.textSecondary }]}>
                    {order === 'desc' ? 'Newest' : 'Oldest'}
                  </Text>
                </Pressable>
              </View>

              {manga.availableLanguages.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.langRow}>
                  {['all', ...manga.availableLanguages].map((lang) => {
                    const active = selectedLang === lang;
                    return (
                      <Pressable
                        key={lang}
                        onPress={() => handleSelectLanguage(lang)}
                        style={({ pressed }) => [
                          styles.langChip,
                          {
                            backgroundColor: active
                              ? colors.primaryContainer
                              : colors.surfaceLow,
                          },
                          pressed && styles.pressed,
                        ]}>
                        <Text
                          style={[
                            styles.langChipText,
                            {
                              color: active
                                ? colors.onPrimaryContainer
                                : colors.textSecondary,
                              fontFamily: active
                                ? FontFamilies.bold
                                : FontFamilies.semibold,
                            },
                          ]}>
                          {lang === 'all' ? 'All' : lang.toUpperCase()}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}

              {loadingChapters ? (
                <View style={styles.loadingChapters}>
                  <ActivityIndicator size="small" color={colors.primaryContainer} />
                </View>
              ) : chapters.length === 0 ? (
                <View
                  style={[
                    styles.emptyChapters,
                    { backgroundColor: colors.card, borderColor: colors.border },
                  ]}>
                  <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                    Chưa có chương khả dụng trên MangaDex.
                  </Text>
                </View>
              ) : (
                <View style={[styles.chapterList, isDesktop && styles.chapterListWide]}>
                  {chapters.map((chapter) => {
                    const isLastRead = progress?.lastReadChapterId === chapter.id;
                    const isRead = Boolean(progress?.readChapterIds.includes(chapter.id));
                    return (
                      <View key={chapter.id} style={isDesktop ? styles.chapterCellWide : undefined}>
                        <ChapterRow
                          chapter={chapter}
                          isLastRead={isLastRead}
                          isRead={isRead}
                          onPress={() => openChapter(chapter)}
                        />
                      </View>
                    );
                  })}

                  {hasMore ? (
                    <Pressable
                      onPress={handleLoadMore}
                      disabled={loadingMore}
                      style={({ pressed }) => [
                        styles.loadMoreBtn,
                        { backgroundColor: colors.surfaceLow, borderColor: colors.border },
                        pressed && styles.pressed,
                      ]}>
                      {loadingMore ? (
                        <ActivityIndicator size="small" color={colors.primaryContainer} />
                      ) : (
                        <Text style={[styles.loadMoreText, { color: colors.primary }]}>
                          Load More Chapters
                        </Text>
                      )}
                    </Pressable>
                  ) : null}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 22,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 16,
    alignItems: 'flex-start',
  },
  heroRowWide: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 24,
    gap: 28,
  },
  webTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  webBackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  webBackText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  webActionPills: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  webActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  webActionText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  coverWrap: {
    width: 132,
    aspectRatio: 2 / 3,
    borderRadius: Radius.md,
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
      },
      android: {
        elevation: 4,
      },
      default: {},
    }),
  },
  coverWrapWide: {
    width: 210,
  },
  titleWide: {
    fontSize: 28,
    lineHeight: 35,
  },
  chapterListWide: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  chapterCellWide: {
    width: '49.2%',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  heroMeta: {
    flex: 1,
    minWidth: 0,
    paddingTop: 2,
  },
  statusPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radius.full,
    marginBottom: 8,
  },
  statusText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 11,
  },
  title: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.3,
  },
  altTitle: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    marginTop: 2,
  },
  authorLine: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    marginTop: 6,
  },
  authorName: {
    fontFamily: FontFamilies.semibold,
  },
  statsBar: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statBold: {
    fontFamily: FontFamilies.bold,
    fontSize: 13,
  },
  dotSep: {
    fontSize: 12,
  },
  statSub: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  sectionGap: {
    gap: 12,
  },
  genresRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genrePill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  genreText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  synopsisCard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
  synopsisHint: {
    fontFamily: FontFamilies.medium,
    fontSize: 11,
    marginBottom: 6,
  },
  synopsisText: {
    fontFamily: FontFamilies.regular,
    fontSize: 13,
    lineHeight: 20,
  },
  readMoreBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  readMoreText: {
    fontFamily: FontFamilies.bold,
    fontSize: 12,
  },
  actionsGap: {
    gap: 10,
  },
  primaryCta: {
    minHeight: 48,
    borderRadius: Radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
  },
  primaryCtaText: {
    fontFamily: FontFamilies.bold,
    fontSize: 14,
  },
  secondaryCta: {
    minHeight: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  secondaryCtaText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 14,
  },
  chaptersSection: {
    gap: 12,
  },
  chaptersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chaptersTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 18,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.sm,
  },
  sortText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  langRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  langChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  langChipText: {
    fontSize: 12,
  },
  loadingChapters: {
    paddingVertical: 24,
    alignItems: 'center',
  },
  emptyChapters: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    alignItems: 'center',
  },
  emptyText: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
  },
  chapterList: {
    gap: 8,
  },
  loadMoreBtn: {
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  loadMoreText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  errorCard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 20,
    alignItems: 'center',
    gap: 8,
  },
  errorTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 16,
  },
  errorText: {
    fontFamily: FontFamilies.regular,
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    zIndex: 30,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  toastText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
});
