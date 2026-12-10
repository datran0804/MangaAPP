import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ExploreComicCard } from '@/components/explore/explore-comic-card';
import { FontFamilies, Radius } from '@/constants/theme';
import { useLibrary } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import { fetchGenreTags, fetchMangaStatistics, searchManga } from '@/services/mangadex';
import type {
  ExploreSortKey,
  ExploreStatusKey,
  GenreTag,
  MangaItem,
} from '@/types/manga';

const PAGE_SIZE = 20;

const SORT_OPTIONS: { key: ExploreSortKey; label: string }[] = [
  { key: 'popular', label: 'Popular' },
  { key: 'latest', label: 'Latest' },
  { key: 'rating', label: 'Top Rated' },
];

const STATUS_OPTIONS: { key: ExploreStatusKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'completed', label: 'Completed' },
];

const VIETNAMESE_CHAR_REGEX =
  /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

function normalizeVi(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function resolveExploreTitle(manga: MangaItem, searchTerm: string): string {
  const viTitle = manga.titlesByLang?.vi;
  if (!viTitle || !searchTerm) return manga.title;
  if (
    VIETNAMESE_CHAR_REGEX.test(searchTerm) ||
    normalizeVi(viTitle).includes(normalizeVi(searchTerm))
  ) {
    return viTitle;
  }
  return manga.title;
}

export default function ExploreScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { topReadGenres } = useLibrary();
  const { isWideWeb, containerMaxWidth, horizontalPadding, exploreCols } = useWebLayout();

  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [genres, setGenres] = useState<GenreTag[]>([]);
  const [selectedTagId, setSelectedTagId] = useState<string | null>(null);
  const [genreModalOpen, setGenreModalOpen] = useState(false);
  const [status, setStatus] = useState<ExploreStatusKey>('all');
  const [sort, setSort] = useState<ExploreSortKey>('popular');

  const [items, setItems] = useState<MangaItem[]>([]);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestIdRef = useRef(0);

  useEffect(() => {
    let active = true;
    fetchGenreTags()
      .then((list) => {
        if (active) setGenres(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [query]);

  const loadResults = useCallback(
    async (offset = 0, append = false) => {
      const reqId = append ? requestIdRef.current : ++requestIdRef.current;

      if (!append) {
        setItems([]);
        setLoading(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }

      try {
        const res = await searchManga({
          query: debouncedQuery,
          tagId: selectedTagId,
          status,
          sort,
          limit: PAGE_SIZE,
          offset,
        });

        if (reqId !== requestIdRef.current) return;

        if (append) {
          setItems((prev) => {
            const seen = new Set(prev.map((m) => m.id));
            return [...prev, ...res.items.filter((m) => !seen.has(m.id))];
          });
        } else {
          setItems(res.items);
        }
        setTotal(res.total);
        setHasMore(res.hasMore);

        const ids = res.items.map((m) => m.id);
        if (ids.length > 0) {
          void fetchMangaStatistics(ids).then((stats) => {
            if (reqId !== requestIdRef.current) return;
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
        if (reqId !== requestIdRef.current) return;
        setError(err instanceof Error ? err.message : 'Không thể tìm kiếm truyện');
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [debouncedQuery, selectedTagId, sort, status]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadResults(0, false);
    }, 0);
    return () => {
      clearTimeout(timer);
    };
  }, [loadResults]);

  const orderedGenres = useMemo(() => {
    if (genres.length === 0 || topReadGenres.length === 0) return genres;
    const favSet = new Set(topReadGenres.map((g) => g.genre.toLowerCase()));
    const favs = genres.filter((g) => favSet.has(g.name.toLowerCase()));
    const rest = genres.filter((g) => !favSet.has(g.name.toLowerCase()));
    return [...favs, ...rest];
  }, [genres, topReadGenres]);

  const selectedGenreName =
    genres.find((g) => g.id === selectedTagId)?.name ?? 'All Genres';
  const sortLabel = SORT_OPTIONS.find((s) => s.key === sort)?.label ?? 'Popular';

  const cycleSort = () => {
    const idx = SORT_OPTIONS.findIndex((s) => s.key === sort);
    setSort(SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length].key);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerBlock,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingTop: isWideWeb ? 24 : Math.max(insets.top, 12) + 8,
          },
        ]}>
        {/* Top Title + Count */}
        <View style={styles.topBar}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Explore</Text>
          <View style={[styles.totalPill, { backgroundColor: colors.surfaceLow }]}>
            <Text style={[styles.totalText, { color: colors.textSecondary }]}>
              {total.toLocaleString()} Series
            </Text>
          </View>
        </View>

        {/* Search Input */}
        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}>
          <MaterialIcons name="search" size={20} color={colors.textSecondary} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => {
              Keyboard.dismiss();
              setDebouncedQuery(query.trim());
            }}
            blurOnSubmit
            placeholder="Search titles, authors, genres..."
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
            style={[styles.searchInput, { color: colors.text }]}
          />
          {loading ? (
            <ActivityIndicator size="small" color={colors.primaryContainer} />
          ) : null}
          {query.length > 0 ? (
            <Pressable
              accessibilityLabel="Clear search"
              onPress={() => {
                setQuery('');
                setDebouncedQuery('');
              }}
              hitSlop={8}
              style={[styles.clearBtn, { backgroundColor: colors.surfaceContainer }]}>
              <MaterialIcons name="close" size={14} color={colors.textSecondary} />
            </Pressable>
          ) : null}
        </View>

        {/* Genre Picker + Sort */}
        <View style={styles.filterRow}>
          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              setGenreModalOpen(true);
            }}
            style={({ pressed }) => [
              styles.pickerBtn,
              {
                backgroundColor: selectedTagId ? colors.primaryFixed : colors.card,
                borderColor: colors.border,
              },
              pressed && styles.pressed,
            ]}>
            <MaterialIcons
              name="category"
              size={16}
              color={selectedTagId ? colors.onPrimaryFixed : colors.textSecondary}
            />
            <Text
              numberOfLines={1}
              style={[
                styles.pickerText,
                { color: selectedTagId ? colors.onPrimaryFixed : colors.text },
              ]}>
              {selectedGenreName}
            </Text>
            <MaterialIcons
              name="expand-more"
              size={16}
              color={selectedTagId ? colors.onPrimaryFixed : colors.textSecondary}
            />
          </Pressable>

          <Pressable
            onPress={() => {
              Keyboard.dismiss();
              cycleSort();
            }}
            style={({ pressed }) => [
              styles.sortBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
              pressed && styles.pressed,
            ]}>
            <Text style={[styles.sortText, { color: colors.text }]}>{sortLabel}</Text>
            <MaterialIcons name="expand-more" size={16} color={colors.textSecondary} />
          </Pressable>
        </View>

        {/* Status Segmented */}
        <View style={[styles.statusGroup, { backgroundColor: colors.surfaceLow }]}>
          {STATUS_OPTIONS.map((opt) => {
            const active = status === opt.key;
            return (
              <Pressable
                key={opt.key}
                onPress={() => {
                  Keyboard.dismiss();
                  setStatus(opt.key);
                }}
                style={[
                  styles.statusPill,
                  active && { backgroundColor: colors.card },
                ]}>
                <Text
                  style={[
                    styles.statusText,
                    {
                      color: active ? colors.text : colors.textSecondary,
                      fontFamily: active ? FontFamilies.semibold : FontFamilies.medium,
                    },
                  ]}>
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <FlatList
        key={`explore-grid-${exploreCols}`}
        data={items}
        numColumns={exploreCols}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={styles.columnRow}
        contentContainerStyle={[
          styles.listContent,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingBottom: isWideWeb ? 48 : 112 + insets.bottom,
          },
        ]}
        renderItem={({ item }) => (
          <View style={[styles.gridItem, { maxWidth: `${100 / exploreCols}%` }]}>
            <ExploreComicCard
              manga={item}
              displayTitle={resolveExploreTitle(item, debouncedQuery)}
              onPress={() => router.push(`/comic/${item.id}` as never)}
            />
          </View>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={colors.primaryContainer} />
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>
                Đang tìm kiếm truyện...
              </Text>
            </View>
          ) : error ? (
            <View style={styles.centerBox}>
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>{error}</Text>
              <Pressable
                onPress={() => loadResults(0, false)}
                style={[styles.retryBtn, { backgroundColor: colors.primaryContainer }]}>
                <Text style={[styles.retryText, { color: colors.onPrimaryContainer }]}>
                  Thử lại
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.centerBox}>
              <MaterialIcons name="search-off" size={38} color={colors.textMuted} />
              <Text style={[styles.stateText, { color: colors.textSecondary }]}>
                Không tìm thấy truyện phù hợp với bộ lọc hiện tại.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          hasMore && !loading ? (
            <View style={styles.footer}>
              <Pressable
                disabled={loadingMore}
                onPress={() => loadResults(items.length, true)}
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

      {/* Genre Picker Modal */}
      <Modal
        visible={genreModalOpen}
        transparent
        animationType={isWideWeb ? 'fade' : 'slide'}
        onRequestClose={() => setGenreModalOpen(false)}>
        <Pressable
          style={[styles.modalBackdrop, isWideWeb && styles.modalBackdropWide]}
          onPress={() => setGenreModalOpen(false)}>
          <Pressable
            style={[
              styles.modalSheet,
              isWideWeb && styles.modalSheetWide,
              { backgroundColor: colors.card },
            ]}
            onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.text }]}>Chọn thể loại</Text>
              <Pressable onPress={() => setGenreModalOpen(false)} hitSlop={8}>
                <MaterialIcons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalGenresWrap}>
              <Pressable
                onPress={() => {
                  setSelectedTagId(null);
                  setGenreModalOpen(false);
                }}
                style={[
                  styles.modalGenreChip,
                  {
                    backgroundColor:
                      selectedTagId === null ? colors.primaryContainer : colors.surfaceLow,
                  },
                ]}>
                <Text
                  style={[
                    styles.modalGenreText,
                    {
                      color:
                        selectedTagId === null
                          ? colors.onPrimaryContainer
                          : colors.textSecondary,
                      fontFamily:
                        selectedTagId === null
                          ? FontFamilies.semibold
                          : FontFamilies.medium,
                    },
                  ]}>
                  All Genres
                </Text>
              </Pressable>

              {orderedGenres.map((tag) => {
                const active = selectedTagId === tag.id;
                return (
                  <Pressable
                    key={tag.id}
                    onPress={() => {
                      setSelectedTagId(active ? null : tag.id);
                      setGenreModalOpen(false);
                    }}
                    style={[
                      styles.modalGenreChip,
                      {
                        backgroundColor: active ? colors.primaryContainer : colors.surfaceLow,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.modalGenreText,
                        {
                          color: active ? colors.onPrimaryContainer : colors.textSecondary,
                          fontFamily: active ? FontFamilies.semibold : FontFamilies.medium,
                        },
                      ]}>
                      {tag.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { paddingHorizontal: 16, paddingTop: 12 },
  headerBlock: { gap: 12, paddingHorizontal: 16, paddingBottom: 8 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 22,
  },
  totalPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  totalText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamilies.medium,
    fontSize: 14,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pickerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  pickerText: {
    flex: 1,
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    minHeight: 38,
    paddingHorizontal: 12,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
  },
  sortText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  statusGroup: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    padding: 3,
    borderRadius: Radius.full,
    gap: 2,
  },
  statusPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  statusText: {
    fontSize: 12,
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalBackdropWide: {
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
    maxHeight: '70%',
    gap: 14,
  },
  modalSheetWide: {
    width: '100%',
    maxWidth: 560,
    borderRadius: Radius.lg,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 16,
  },
  modalGenresWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    paddingBottom: 20,
  },
  modalGenreChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  modalGenreText: {
    fontSize: 13,
  },
});
