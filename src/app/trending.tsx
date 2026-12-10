import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExploreComicCard } from '@/components/explore/explore-comic-card';
import { WebTopNav } from '@/components/navigation/web-top-nav';
import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import { fetchMangaStatistics, searchManga } from '@/services/mangadex';
import type { MangaItem } from '@/types/manga';

const PAGE_SIZE = 20;

export default function TrendingScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isWideWeb, containerMaxWidth, horizontalPadding, exploreCols } = useWebLayout();

  const [items, setItems] = useState<MangaItem[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadTrending = useCallback(async (offset = 0, mode: 'init' | 'refresh' | 'more' = 'init') => {
    if (mode === 'refresh') setRefreshing(true);
    else if (mode === 'more') setLoadingMore(true);
    else setLoading(true);

    if (mode !== 'more') setError(null);

    try {
      const res = await searchManga({
        sort: 'popular',
        limit: PAGE_SIZE,
        offset,
      });
      if (mode === 'more') {
        setItems((prev) => {
          const seen = new Set(prev.map((m) => m.id));
          return [...prev, ...res.items.filter((m) => !seen.has(m.id))];
        });
      } else {
        setItems(res.items);
      }
      setHasMore(res.hasMore);

      const ids = res.items.map((m) => m.id);
      if (ids.length > 0) {
        void fetchMangaStatistics(ids).then((stats) => {
          setItems((prev) =>
            prev.map((m) =>
              stats[m.id]
                ? {
                    ...m,
                    rating: stats[m.id].rating ?? m.rating,
                    follows: stats[m.id].follows ?? m.follows,
                  }
                : m
            )
          );
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng');
    } finally {
      setLoading(false);
      setRefreshing(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadTrending(0, 'init');
    }, 0);
    return () => clearTimeout(timer);
  }, [loadTrending]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      {isWideWeb ? <WebTopNav /> : null}
      <View
        style={[
          styles.header,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingTop: isWideWeb ? 20 : Math.max(insets.top, 12) + 4,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}>
        <Pressable
          accessibilityLabel="Back"
          onPress={() => router.back()}
          style={({ pressed }) => [
            styles.backBtn,
            { backgroundColor: colors.card, borderColor: colors.border },
            pressed && styles.pressed,
          ]}>
          <MaterialIcons name="arrow-back-ios-new" size={18} color={colors.text} />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={[styles.title, { color: colors.text }]}>Trending Now</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Bảng xếp hạng truyện phổ biến
          </Text>
        </View>
      </View>

      <FlatList
        key={`trending-grid-${exploreCols}`}
        data={items}
        numColumns={exploreCols}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        columnWrapperStyle={styles.columnRow}
        contentContainerStyle={[
          styles.listContent,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingBottom: isWideWeb ? 48 : Math.max(insets.bottom, 16) + 24,
          },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadTrending(0, 'refresh')}
            tintColor={colors.primaryContainer}
          />
        }
        renderItem={({ item, index }) => (
          <View style={[styles.gridItem, { maxWidth: `${100 / exploreCols}%` }]}>
            <ExploreComicCard
              manga={item}
              rank={index + 1}
              onPress={() => router.push(`/comic/${item.id}` as never)}
            />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={colors.primaryContainer} />
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>
                Đang tải bảng xếp hạng...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>{error}</Text>
              <Pressable
                onPress={() => loadTrending(0, 'init')}
                style={[styles.retryBtn, { backgroundColor: colors.primaryContainer }]}>
                <Text style={[styles.retryText, { color: colors.onPrimaryContainer }]}>
                  Thử lại
                </Text>
              </Pressable>
            </View>
          ) : undefined
        }
        ListFooterComponent={
          hasMore && !loading ? (
            <View style={styles.footer}>
              <Pressable
                disabled={loadingMore}
                onPress={() => loadTrending(items.length, 'more')}
                style={[styles.loadMoreBtn, { backgroundColor: colors.surfaceLow }]}>
                {loadingMore ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Text style={[styles.loadMoreText, { color: colors.primary }]}>
                    Load More
                  </Text>
                )}
              </Pressable>
            </View>
          ) : undefined
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1 },
  title: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 20,
  },
  subtitle: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    marginTop: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  columnRow: {
    gap: 12,
    marginBottom: 16,
  },
  gridItem: {
    flex: 1,
    maxWidth: '50%',
  },
  centerBox: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  stateText: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    textAlign: 'center',
  },
  retryBtn: {
    minHeight: 40,
    paddingHorizontal: 18,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  retryText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  footer: {
    paddingVertical: 12,
    alignItems: 'center',
  },
  loadMoreBtn: {
    minHeight: 42,
    paddingHorizontal: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadMoreText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  pressed: {
    opacity: 0.8,
  },
});
