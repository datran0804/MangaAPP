import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ContinueReadingCard } from '@/components/home/continue-reading-card';
import { HeroBannerCarousel } from '@/components/home/hero-banner-carousel';
import { HomeHeader } from '@/components/home/home-header';
import { HomeSkeleton } from '@/components/home/home-skeleton';
import { RecentlyUpdatedCard } from '@/components/home/recently-updated-card';
import { SectionHeader } from '@/components/home/section-header';
import { TrendingCard } from '@/components/home/trending-card';
import { FontFamilies, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import { fetchHomeFeed, normalizeCoverUrl } from '@/services/mangadex';
import type { ContinueReadingItem, HomeFeedData } from '@/types/manga';

function chunkRows<T>(items: T[], cols: number): T[][] {
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += cols) {
    rows.push(items.slice(i, i + cols));
  }
  return rows;
}

export default function HomeScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { readingProgress, bookmarkedManga } = useLibrary();
  const {
    isWideWeb,
    containerMaxWidth,
    horizontalPadding,
    recentlyUpdatedCols,
    trendingHomeCols,
  } = useWebLayout();

  const [feed, setFeed] = useState<HomeFeedData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    setError(null);

    try {
      const data = await fetchHomeFeed(undefined, isRefresh);
      setFeed(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu từ MangaDex');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetchHomeFeed()
      .then((data) => {
        if (active) {
          setFeed(data);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu từ MangaDex');
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  const openComic = useCallback(
    (id: string) => {
      router.push({ pathname: '/comic/[id]' as never, params: { id } } as never);
    },
    [router]
  );

  const continueReadingItems = useMemo<
    (ContinueReadingItem & { lastReadChapterId: string })[]
  >(() => {
    return Object.entries(readingProgress)
      .sort((a, b) => (b[1].updatedAt ?? '').localeCompare(a[1].updatedAt ?? ''))
      .slice(0, 6)
      .map(([mangaId, entry]) => {
        const bm = bookmarkedManga[mangaId];
        return {
          id: mangaId,
          title: entry.mangaTitle || bm?.title || 'Untitled Manga',
          altTitle: bm?.altTitle ?? null,
          description: bm?.description ?? '',
          coverUrl: normalizeCoverUrl(entry.coverUrl || bm?.coverUrl),
          thumbUrl: normalizeCoverUrl(entry.coverUrl || bm?.thumbUrl || bm?.coverUrl),
          primaryGenre: entry.genres?.[0] ?? bm?.primaryGenre ?? 'Manga',
          genres: entry.genres ?? bm?.genres ?? ['Manga'],
          status: bm?.status ?? 'ongoing',
          year: bm?.year ?? null,
          lastChapter: bm?.lastChapter ?? null,
          author: bm?.author ?? 'Unknown',
          rating: bm?.rating ?? null,
          follows: bm?.follows ?? null,
          availableLanguages: bm?.availableLanguages ?? [],
          updatedAt: entry.updatedAt ?? '',
          currentChapter: entry.lastReadChapterLabel,
          progress: Math.min(1, Math.max(0.15, entry.readChapterIds.length / 20)),
          lastReadChapterId: entry.lastReadChapterId,
        };
      });
  }, [bookmarkedManga, readingProgress]);

  const recentlyUpdatedRows = useMemo(() => {
    if (!feed?.recentlyUpdated) return [];
    const list = isWideWeb
      ? feed.recentlyUpdated.slice(0, recentlyUpdatedCols)
      : feed.recentlyUpdated;
    return chunkRows(list, recentlyUpdatedCols);
  }, [feed, isWideWeb, recentlyUpdatedCols]);

  const trendingRows = useMemo(
    () => (feed?.trending ? chunkRows(feed.trending.slice(0, trendingHomeCols), trendingHomeCols) : []),
    [feed, trendingHomeCols]
  );

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingTop: isWideWeb ? 24 : Math.max(insets.top, 12) + 4,
            paddingBottom: isWideWeb ? 48 : 108 + insets.bottom,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
            tintColor={colors.primaryContainer}
            colors={[colors.primaryContainer]}
          />
        }>
        {!isWideWeb ? (
          <HomeHeader onPressProfile={() => router.push('/profile' as never)} />
        ) : null}

        {loading && !feed ? (
          <HomeSkeleton />
        ) : error && !feed ? (
          <View style={[styles.errorCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.errorTitle, { color: colors.text }]}>Không tải được dữ liệu</Text>
            <Text style={[styles.errorText, { color: colors.textSecondary }]}>{error}</Text>
            <Pressable
              onPress={() => loadFeed()}
              style={({ pressed }) => [
                styles.retryButton,
                { backgroundColor: colors.primaryContainer },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.retryText, { color: colors.onPrimaryContainer }]}>Thử lại</Text>
            </Pressable>
          </View>
        ) : feed ? (
          <>
            {feed.spotlights.length > 0 ? (
              <HeroBannerCarousel items={feed.spotlights} onPressItem={openComic} />
            ) : null}

            {Boolean(user) && continueReadingItems.length > 0 ? (
              <View>
                <SectionHeader
                  title="Continue Reading"
                  actionLabel="See all"
                  onPressAction={() => router.push('/history' as never)}
                />
                {isWideWeb ? (
                  <View style={styles.grid}>
                    {chunkRows(continueReadingItems, 6).map((row, rowIndex) => (
                      <View key={rowIndex} style={styles.gridRow}>
                        {row.map((item) => (
                          <View key={item.id} style={styles.gridCell}>
                            <ContinueReadingCard
                              item={item}
                              fluid
                              onPress={() =>
                                router.push({
                                  pathname: '/reader/[chapterId]' as never,
                                  params: {
                                    chapterId: item.lastReadChapterId,
                                    comicId: item.id,
                                    comicTitle: item.title,
                                    chapterLabel: item.currentChapter,
                                  },
                                } as never)
                              }
                            />
                          </View>
                        ))}
                        {Array.from({ length: 6 - row.length }).map((_, i) => (
                          <View key={`sp-${i}`} style={styles.gridSpacer} />
                        ))}
                      </View>
                    ))}
                  </View>
                ) : (
                  <FlatList
                    horizontal
                    data={continueReadingItems}
                    keyExtractor={(item) => item.id}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalList}
                    style={styles.bleedList}
                    renderItem={({ item }) => (
                      <ContinueReadingCard
                        item={item}
                        onPress={() =>
                          router.push({
                            pathname: '/reader/[chapterId]' as never,
                            params: {
                              chapterId: item.lastReadChapterId,
                              comicId: item.id,
                              comicTitle: item.title,
                              chapterLabel: item.currentChapter,
                            },
                          } as never)
                        }
                      />
                    )}
                  />
                )}
              </View>
            ) : null}

            {feed.trending.length > 0 ? (
              <View>
                <SectionHeader
                  title="Trending Now"
                  actionLabel="View chart"
                  onPressAction={() => router.push('/trending' as never)}
                />
                {isWideWeb ? (
                  <View style={styles.grid}>
                    {trendingRows.map((row, rowIndex) => (
                      <View key={rowIndex} style={styles.gridRow}>
                        {row.map((item) => (
                          <View key={item.id} style={styles.gridCell}>
                            <TrendingCard
                              item={item}
                              fluid
                              onPress={() => openComic(item.id)}
                            />
                          </View>
                        ))}
                        {Array.from({ length: trendingHomeCols - row.length }).map((_, i) => (
                          <View key={`sp-${i}`} style={styles.gridSpacer} />
                        ))}
                      </View>
                    ))}
                  </View>
                ) : (
                  <FlatList
                    horizontal
                    data={feed.trending}
                    keyExtractor={(item) => item.id}
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.horizontalList}
                    style={styles.bleedList}
                    renderItem={({ item }) => (
                      <TrendingCard item={item} onPress={() => openComic(item.id)} />
                    )}
                  />
                )}
              </View>
            ) : null}

            {recentlyUpdatedRows.length > 0 ? (
              <View>
                <SectionHeader title="Recently Updated" />
                <View style={styles.grid}>
                  {recentlyUpdatedRows.map((row, rowIndex) => (
                    <View key={rowIndex} style={styles.gridRow}>
                      {row.map((item) => (
                        <RecentlyUpdatedCard
                          key={item.id}
                          item={item}
                          onPress={() => openComic(item.id)}
                        />
                      ))}
                      {Array.from({ length: recentlyUpdatedCols - row.length }).map((_, i) => (
                        <View key={`sp-${i}`} style={styles.gridSpacer} />
                      ))}
                    </View>
                  ))}
                </View>
              </View>
            ) : null}
          </>
        ) : null}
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
    gap: 24,
  },
  bleedList: {
    marginHorizontal: -16,
  },
  horizontalList: {
    paddingHorizontal: 16,
    gap: 14,
  },
  grid: {
    gap: 12,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 12,
  },
  gridCell: {
    flex: 1,
    minWidth: 0,
  },
  gridSpacer: {
    flex: 1,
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
  retryButton: {
    marginTop: 8,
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
  pressed: {
    opacity: 0.85,
  },
});
