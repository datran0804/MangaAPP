import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { MangaItem } from '@/types/manga';

interface TrendingCardProps {
  item: MangaItem;
  onPress: () => void;
  fluid?: boolean;
}

export function TrendingCard({ item, onPress, fluid }: TrendingCardProps) {
  const colors = useTheme();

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
          fluid && styles.cardFluid,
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

      <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
        {item.title}
      </Text>

      <View style={styles.metaRow}>
        <Text numberOfLines={1} style={[styles.genre, { color: colors.textSecondary }]}>
          {item.primaryGenre}
        </Text>
        <View style={styles.ratingRow}>
          <MaterialIcons name="star" size={12} color={colors.primary} />
          <Text style={[styles.ratingText, { color: colors.primary }]}>
            {item.rating !== null ? item.rating.toFixed(1) : '—'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 144,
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
  cardFluid: {
    width: '100%',
    flex: 1,
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.98 }],
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    marginBottom: 8,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 4,
  },
  genre: {
    flex: 1,
    fontFamily: FontFamilies.regular,
    fontSize: 11,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 11,
  },
});
