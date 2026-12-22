import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { MangaItem } from '@/types/manga';

interface RecentlyUpdatedCardProps {
  item: MangaItem;
  onPress: () => void;
}

export function RecentlyUpdatedCard({ item, onPress }: RecentlyUpdatedCardProps) {
  const colors = useTheme();
  const hasChapter = Boolean(item.lastChapter);

  return (
    <Pressable
      onPress={onPress}
      style={(state) => {
        const hovered = Platform.OS === 'web' && Boolean((state as { hovered?: boolean }).hovered);
        const webCardStyle: ViewStyle | undefined =
          Platform.OS === 'web'
            ? ({
                transition:
                  'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, border-color 200ms ease',
                boxShadow: hovered
                  ? '0 12px 26px rgba(0, 0, 0, 0.14)'
                  : '0 2px 10px rgba(0, 0, 0, 0.05)',
                transform: hovered ? 'translateY(-4px)' : undefined,
              } as unknown as ViewStyle)
            : undefined;
        return [
          styles.card,
          {
            backgroundColor: colors.card,
            borderColor: hovered ? colors.primary : colors.border,
          },
          webCardStyle,
          state.pressed && styles.pressed,
        ];
      }}>
      <View style={[styles.coverWrap, { backgroundColor: colors.surfaceContainer }]}>
        <Image
          source={{ uri: item.thumbUrl || item.coverUrl }}
          style={styles.cover}
          contentFit="cover"
          transition={200}
        />
      </View>

      <View style={styles.metaRow}>
        <View
          style={[
            styles.badge,
            { backgroundColor: hasChapter ? colors.secondaryFixed : colors.primaryFixed },
          ]}>
          <Text
            style={[
              styles.badgeText,
              { color: hasChapter ? colors.onSecondaryFixed : colors.onPrimaryFixed },
            ]}>
            {hasChapter ? `Ch. ${item.lastChapter}` : 'NEW'}
          </Text>
        </View>
        <Text numberOfLines={1} style={[styles.genre, { color: colors.textSecondary }]}>
          {item.primaryGenre}
        </Text>
      </View>

      <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
        {item.title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginBottom: 8,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  badge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  badgeText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 10,
  },
  genre: {
    flex: 1,
    fontFamily: FontFamilies.medium,
    fontSize: 10,
  },
  title: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
});
