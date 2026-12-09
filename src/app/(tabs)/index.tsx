import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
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
import { HomeHeader } from '@/components/home/home-header';
import { HomeSkeleton } from '@/components/home/home-skeleton';
import { RecentlyUpdatedCard } from '@/components/home/recently-updated-card';
import { SectionHeader } from '@/components/home/section-header';
import { SpotlightCard } from '@/components/home/spotlight-card';
import { TrendingCard } from '@/components/home/trending-card';
import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchHomeFeed } from '@/services/mangadex';
import type { HomeFeedData, MangaItem } from '@/types/manga';

export default function HomeScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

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
      const data = await fetchHomeFeed();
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

  const recentlyUpdatedRows: MangaItem[][] = [];
  if (feed?.recentlyUpdated) {
    for (let i = 0; i < feed.recentlyUpdated.length; i += 2) {
      recentlyUpdatedRows.push(feed.recentlyUpdated.slice(i, i + 2));
    }
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 12) + 4,
            paddingBottom: 108 + insets.bottom,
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
        <HomeHeader
          onPressSearch={() => router.push('/explore')}
          onPressProfile={() => router.push('/profile' as never)}
        />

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
            {feed.spotlight ? (
              <SpotlightCard item={feed.spotlight} onPress={() => openComic(feed.spotlight!.id)} />
            ) : null}

            {feed.continueReading.length > 0 ? (
              <View>
                <SectionHeader
                  title="Continue Reading"
                  actionLabel="See all"
                  onPressAction={() => router.push('/history' as never)}
                />
                <FlatList
                  horizontal
                  data={feed.continueReading}
                  keyExtractor={(item) => item.id}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalList}
                  style={styles.bleedList}
                  renderItem={({ item }) => (
                    <ContinueReadingCard item={item} onPress={() => openComic(item.id)} />
                  )}
                />
              </View>
            ) : null}

            {feed.trending.length > 0 ? (
              <View>
                <SectionHeader
                  title="Trending Now"
                  actionLabel="View chart"
                  onPressAction={() => router.push('/explore')}
                />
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
              </View>
            ) : null}

            {recentlyUpdatedRows.length > 0 ? (
              <View>
                <SectionHeader
                  title="Recently Updated"
                  actionLabel="More"
                  onPressAction={() => router.push('/explore')}
                />
                <View style={styles.grid}>
                  {recentlyUpdatedRows.map((pair, rowIndex) => (
                    <View key={rowIndex} style={styles.gridRow}>
                      {pair.map((item) => (
                        <RecentlyUpdatedCard
                          key={item.id}
                          item={item}
                          onPress={() => openComic(item.id)}
                        />
                      ))}
                      {pair.length === 1 ? <View style={styles.gridSpacer} /> : null}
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
