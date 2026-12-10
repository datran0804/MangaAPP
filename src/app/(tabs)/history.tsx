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
import { useLibrary, type ReadingProgressEntry } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';

function formatRelativeTime(iso?: string): string {
  if (!iso) return 'Gần đây';
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Vừa xong';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Vừa xong';
  if (mins < 60) return `${mins} phút trước`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} giờ trước`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} ngày trước`;
  return new Date(iso).toLocaleDateString('vi-VN');
}

interface HistoryRowItem {
  mangaId: string;
  title: string;
  coverUrl: string;
  entry: ReadingProgressEntry;
}

export default function HistoryScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user } = useAuth();
  const { isWideWeb, containerMaxWidth, horizontalPadding, libraryCols } = useWebLayout();
  const {
    readingProgress,
    bookmarkedManga,
    removeHistoryEntry,
    syncing,
    syncNow,
  } = useLibrary();

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const items = useMemo<HistoryRowItem[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return Object.entries(readingProgress)
      .map(([mangaId, entry]) => {
        const bm = bookmarkedManga[mangaId];
        return {
          mangaId,
          title: entry.mangaTitle || bm?.title || 'Untitled Manga',
          coverUrl: entry.coverUrl || bm?.thumbUrl || bm?.coverUrl || '',
          entry,
        };
      })
      .filter((item) => (!q ? true : item.title.toLowerCase().includes(q)))
      .sort((a, b) => (b.entry.updatedAt ?? '').localeCompare(a.entry.updatedAt ?? ''));
  }, [bookmarkedManga, readingProgress, searchQuery]);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <FlatList
        key={`hist-grid-${libraryCols}`}
        data={user ? items : []}
        numColumns={libraryCols}
        keyExtractor={(item) => item.mangaId}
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
            <View style={styles.topBar}>
              <View style={styles.titleGroup}>
                <Text style={[styles.pageTitle, { color: colors.text }]}>History</Text>
                <View style={[styles.countPill, { backgroundColor: colors.primaryFixed }]}>
                  <Text style={[styles.countText, { color: colors.onPrimaryFixed }]}>
                    {Object.keys(readingProgress).length}
                  </Text>
                </View>
              </View>

              {user ? (
                <Pressable
                  accessibilityLabel="Search history"
                  onPress={() => {
                    setSearchOpen((prev) => {
                      if (prev) setSearchQuery('');
                      return !prev;
                    });
                  }}
                  style={({ pressed }) => [
                    styles.iconBtn,
                    {
                      backgroundColor: searchOpen ? colors.primaryFixed : colors.card,
                      borderColor: colors.border,
                    },
                    pressed && styles.pressed,
                  ]}>
                  <MaterialIcons
                    name="search"
                    size={20}
                    color={searchOpen ? colors.onPrimaryFixed : colors.textSecondary}
                  />
                </Pressable>
              ) : null}
            </View>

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
                  placeholder="Tìm trong lịch sử đọc..."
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

            <View style={styles.metaRow}>
              <Text style={[styles.metaSub, { color: colors.textSecondary }]}>
                Lịch sử đọc gần đây · Mới nhất
              </Text>
              <Text style={[styles.metaCount, { color: colors.primary }]}>
                {items.length} Titles
              </Text>
            </View>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        renderItem={({ item }) => {
          const { entry } = item;
          const subtitle = `${entry.lastReadChapterLabel} · Đã đọc ${entry.readChapterIds.length} chương · ${formatRelativeTime(entry.updatedAt)}`;
          const progressRatio = Math.min(1, Math.max(0.12, entry.readChapterIds.length / 20));

          return (
            <View
              style={
                libraryCols > 1
                  ? { flex: 1, maxWidth: `${100 / libraryCols}%` }
                  : undefined
              }>
              <LibraryComicCard
                title={item.title}
                coverUrl={item.coverUrl}
                subtitle={subtitle}
                progress={progressRatio}
                ctaLabel="Resume"
                ctaPrimary
                onPressCard={() => router.push(`/comic/${item.mangaId}` as never)}
                onPressCta={() =>
                  router.push({
                    pathname: '/reader/[chapterId]' as never,
                    params: {
                      chapterId: entry.lastReadChapterId,
                      comicId: item.mangaId,
                      comicTitle: item.title,
                      chapterLabel: entry.lastReadChapterLabel,
                    },
                  } as never)
                }
                secondaryIcon="close"
                secondaryAccessibilityLabel="Remove from history"
                onPressSecondary={() => removeHistoryEntry(item.mangaId)}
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
              <MaterialIcons name="history" size={40} color={colors.primary} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Đăng nhập để lưu Lịch sử đọc
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                Đăng nhập tài khoản để tự động lưu tiến độ đọc và đồng bộ lịch sử trên mọi thiết bị.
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
              <MaterialIcons name="history" size={40} color={colors.textMuted} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {searchQuery ? 'Không tìm thấy truyện phù hợp' : 'Chưa có lịch sử đọc'}
              </Text>
              <Text style={[styles.emptySub, { color: colors.textSecondary }]}>
                {searchQuery
                  ? 'Thử từ khóa khác hoặc xóa bộ lọc tìm kiếm.'
                  : 'Mở bất kỳ chương truyện nào để app tự động lưu tiến độ đọc cho bạn.'}
              </Text>
              {!searchQuery ? (
                <Pressable
                  onPress={() => router.push('/' as never)}
                  style={[styles.emptyCta, { backgroundColor: colors.primaryContainer }]}>
                  <Text style={[styles.emptyCtaText, { color: colors.onPrimaryContainer }]}>
                    Đọc truyện ngay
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
