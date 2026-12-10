import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LibraryComicCard } from '@/components/library/library-comic-card';
import { FontFamilies, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import type { MangaItem } from '@/types/manga';

export default function LibraryScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { isWideWeb, containerMaxWidth, horizontalPadding, libraryCols } = useWebLayout();
  const {
    bookmarkedIds,
    bookmarkedManga,
    readingProgress,
    toggleBookmark,
    syncing,
    syncNow,
  } = useLibrary();

  const [sortOrder, setSortOrder] = useState<'recent' | 'alpha'>('recent');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const items = useMemo<MangaItem[]>(() => {
    let list = bookmarkedIds
      .map((id) => bookmarkedManga[id])
      .filter((m): m is MangaItem => Boolean(m));

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter((m) => m.title.toLowerCase().includes(q));
    }

    if (sortOrder === 'alpha') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }, [bookmarkedIds, bookmarkedManga, searchQuery, sortOrder]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        key={`lib-grid-${libraryCols}`}
        data={user ? items : []}
        numColumns={libraryCols}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="on-drag"
        keyboardShouldPersistTaps="handled"
        columnWrapperStyle={libraryCols > 1 ? { gap: 12 } : undefined}
        refreshControl={
          user ? (
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => {
                void syncNow();
              }}
              tintColor={colors.primaryContainer}
            />
          ) : undefined
        }
        contentContainerStyle={[
          styles.listContent,
          {
            maxWidth: isWideWeb ? containerMaxWidth : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingTop: isWideWeb ? 24 : Math.max(insets.top, 12) + 8,
            paddingBottom: isWideWeb ? 48 : 112 + insets.bottom,
          },
        ]}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Top App Bar */}
            <View style={styles.topBar}>
              <View style={styles.titleGroup}>
                <Text style={[styles.pageTitle, { color: colors.text }]}>Library</Text>
                <View style={[styles.countPill, { backgroundColor: colors.primaryFixed }]}>
                  <Text style={[styles.countText, { color: colors.onPrimaryFixed }]}>
                    {bookmarkedIds.length}
                  </Text>
                </View>
              </View>

              {user ? (
                <View style={styles.topActions}>
                  <Pressable
                    accessibilityLabel="Search library"
                    onPress={() => {
                      setSearchOpen((prev) => {
                        if (prev) setSearchQuery('');
                        return !prev;
                      });
                    }}
                    style={({ pressed }) => [
                      styles.iconBtn,
                      { backgroundColor: searchOpen ? colors.primaryFixed : colors.card, borderColor: colors.border },
                      pressed && styles.pressed,
                    ]}>
                    <MaterialIcons
                      name="search"
                      size={20}
                      color={searchOpen ? colors.onPrimaryFixed : colors.textSecondary}
                    />
                  </Pressable>
                  <Pressable
                    accessibilityLabel="Sort library"
                    onPress={() => setSortOrder((o) => (o === 'recent' ? 'alpha' : 'recent'))}
                    style={({ pressed }) => [
                      styles.iconBtn,
                      { backgroundColor: colors.card, borderColor: colors.border },
                      pressed && styles.pressed,
                    ]}>
                    <MaterialIcons name="swap-vert" size={20} color={colors.textSecondary} />
                  </Pressable>
                </View>
              ) : null}
            </View>

            {/* Inline Search */}
            {user && searchOpen ? (
              <View
                style={[
                  styles.searchBox,
                  { backgroundColor: colors.surfaceLow, borderColor: colors.border },
                ]}>
                <MaterialIcons name="search" size={18} color={colors.textMuted} />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  onSubmitEditing={() => Keyboard.dismiss()}
                  returnKeyType="search"
                  placeholder="Tìm trong tủ truyện..."
                  placeholderTextColor={colors.textMuted}
                  autoFocus
                  style={[styles.searchInput, { color: colors.text }]}
                />
                {searchQuery ? (
                  <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                    <MaterialIcons name="close" size={18} color={colors.textMuted} />
                  </Pressable>
                ) : null}
              </View>
            ) : null}

            {/* Section Meta */}
            <View style={styles.metaRow}>
              <Text style={[styles.metaSub, { color: colors.textSecondary }]}>
                Truyện đã lưu · {sortOrder === 'alpha' ? 'A–Z' : 'Mới lưu'}
              </Text>
              <Text style={[styles.metaCount, { color: colors.primary }]}>
                {items.length} Titles
              </Text>
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const progress = readingProgress[item.id];
          const subtitle = `${item.primaryGenre} · ${item.status}`;

          return (
            <View
              style={
                libraryCols > 1
                  ? { flex: 1, maxWidth: `${100 / libraryCols}%` }
                  : undefined
              }>
              <LibraryComicCard
                title={item.title}
                coverUrl={item.thumbUrl || item.coverUrl}
                badge={item.primaryGenre !== 'Manga' ? item.primaryGenre : null}
                subtitle={subtitle}
                progress={null}
                ctaLabel={progress ? 'Resume' : 'View'}
                ctaPrimary={Boolean(progress)}
                onPressCard={() => router.push(`/comic/${item.id}` as never)}
                onPressCta={() => {
                  if (progress) {
                    router.push({
                      pathname: '/reader/[chapterId]' as never,
                      params: {
                        chapterId: progress.lastReadChapterId,
                        comicId: item.id,
                        comicTitle: item.title,
                        chapterLabel: progress.lastReadChapterLabel,
                      },
                    } as never);
                  } else {
                    router.push(`/comic/${item.id}` as never);
                  }
                }}
                secondaryIcon="bookmark"
                secondaryAccessibilityLabel="Remove bookmark"
                onPressSecondary={() => toggleBookmark(item)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          !user ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}>
              <MaterialIcons name="bookmarks" size={40} color={colors.primary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Đăng nhập để sử dụng Tủ truyện
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Đăng nhập tài khoản để lưu truyện yêu thích (Bookmark) và đồng bộ giữa Web và App.
              </Text>
              <Pressable
                onPress={() => router.push('/auth' as never)}
                style={[styles.emptyCta, { backgroundColor: colors.primaryContainer }]}>
                <Text style={[styles.emptyCtaText, { color: colors.onPrimaryContainer }]}>
                  Đăng nhập
                </Text>
              </Pressable>
            </View>
          ) : (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}>
              <MaterialIcons name="collections-bookmark" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {searchQuery ? 'Không tìm thấy truyện phù hợp' : 'Tủ truyện còn trống'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {searchQuery
                  ? 'Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
                  : 'Nhấn Bookmark ở trang chi tiết truyện để lưu bộ bạn yêu thích tại đây.'}
              </Text>
              {!searchQuery ? (
                <Pressable
                  onPress={() => router.push('/' as never)}
                  style={[styles.emptyCta, { backgroundColor: colors.primaryContainer }]}>
                  <Text style={[styles.emptyCtaText, { color: colors.onPrimaryContainer }]}>
                    Khám phá truyện
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: { paddingHorizontal: 16 },
  headerBlock: { gap: 14, marginBottom: 14 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  pageTitle: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 22,
  },
  countPill: {
    paddingHorizontal: 9,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  countText: {
    fontFamily: FontFamilies.bold,
    fontSize: 12,
  },
  topActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    minHeight: 42,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamilies.regular,
    fontSize: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  metaSub: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
  },
  metaCount: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  separator: {
    height: 10,
  },
  emptyCard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 28,
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  emptyTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 16,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: FontFamilies.regular,
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  emptyCta: {
    marginTop: 6,
    minHeight: 42,
    paddingHorizontal: 20,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    fontFamily: FontFamilies.bold,
    fontSize: 13,
  },
  pressed: {
    opacity: 0.8,
  },
});
