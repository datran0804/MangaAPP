import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { MangaItem } from '@/types/manga';

interface ExploreComicCardProps {
  manga: MangaItem;
  displayTitle?: string;
  rank?: number;
  onPress: () => void;
}

export function ExploreComicCard({
  manga,
  displayTitle,
  rank,
  onPress,
}: ExploreComicCardProps) {
  const colors = useTheme();
  const badgeLabel = rank
    ? `#${rank}`
    : manga.lastChapter
      ? `Ch. ${manga.lastChapter}`
      : manga.status.charAt(0).toUpperCase() + manga.status.slice(1);
  const isTopRank = typeof rank === 'number' && rank <= 3;

  const webBadgeGlass: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <Pressable
      onPress={onPress}
      style={(state) => {
        const hovered = Platform.OS === 'web' && Boolean((state as { hovered?: boolean }).hovered);
        const webTransition: ViewStyle | undefined =
          Platform.OS === 'web'
            ? ({
                transition: 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
                transform: hovered ? 'translateY(-4px)' : undefined,
              } as unknown as ViewStyle)
            : undefined;
        return [styles.card, webTransition, state.pressed && styles.pressed];
      }}>
      <View
        style={[
          styles.coverWrap,
          { backgroundColor: colors.surfaceContainer },
          Platform.OS === 'web'
            ? ({ boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)' } as unknown as ViewStyle)
            : undefined,
        ]}>
        <Image
          source={{ uri: manga.thumbUrl || manga.coverUrl }}
          style={styles.cover}
          contentFit="cover"
          transition={180}
        />
        <View
          style={[
            styles.badge,
            isTopRank && { backgroundColor: colors.primaryContainer },
            webBadgeGlass,
          ]}>
          <Text
            numberOfLines={1}
            style={[
              styles.badgeText,
              isTopRank && { color: colors.onPrimaryContainer },
            ]}>
            {badgeLabel}
          </Text>
        </View>
      </View>

      <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
        {displayTitle || manga.title}
      </Text>

      <View style={styles.metaRow}>
        <View style={styles.ratingRow}>
          <MaterialIcons name="star" size={14} color="#EB9443" />
          <Text style={[styles.ratingText, { color: colors.text }]}>
            {manga.rating !== null ? manga.rating.toFixed(1) : '—'}
          </Text>
        </View>

        <View style={[styles.genrePill, { backgroundColor: colors.surfaceLow }]}>
          <Text numberOfLines={1} style={[styles.genreText, { color: colors.textSecondary }]}>
            {manga.primaryGenre}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    gap: 6,
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 6,
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  badge: {
    position: 'absolute',
    top: 8,
    left: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: 'rgba(25, 28, 30, 0.82)',
  },
  badgeText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 10,
    color: '#FFFFFF',
  },
  title: {
    fontFamily: FontFamilies.bold,
    fontSize: 13,
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  ratingText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  genrePill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
    maxWidth: '65%',
  },
  genreText: {
    fontFamily: FontFamilies.medium,
    fontSize: 10,
  },
  pressed: {
    opacity: 0.82,
  },
});
