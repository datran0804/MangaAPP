import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { MangaItem } from '@/types/manga';

interface SpotlightCardProps {
  item: MangaItem;
  onPress: () => void;
}

export function SpotlightCard({ item, onPress }: SpotlightCardProps) {
  const colors = useTheme();

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
        pressed && styles.cardPressed,
      ]}>
      <View style={styles.row}>
        <View style={[styles.coverWrap, { backgroundColor: colors.surfaceContainer }]}>
          <Image
            source={{ uri: item.coverUrl }}
            style={styles.cover}
            contentFit="cover"
            transition={200}
          />
        </View>

        <View style={styles.details}>
          <View>
            <View style={styles.badgesRow}>
              <View style={[styles.badge, { backgroundColor: colors.primaryFixed }]}>
                <Text style={[styles.badgeText, { color: colors.onPrimaryFixed }]}>Spotlight</Text>
              </View>
              <View style={[styles.badge, { backgroundColor: colors.surfaceLow }]}>
                <Text
                  numberOfLines={1}
                  style={[styles.genreBadgeText, { color: colors.textSecondary }]}>
                  {item.primaryGenre}
                </Text>
              </View>
            </View>

            <Text numberOfLines={2} style={[styles.title, { color: colors.text }]}>
              {item.title}
            </Text>
            <Text numberOfLines={2} style={[styles.description, { color: colors.textSecondary }]}>
              {item.description || 'Discover this featured series on MangaApp.'}
            </Text>
          </View>

          <Pressable
            onPress={onPress}
            style={({ pressed }) => [
              styles.ctaButton,
              { backgroundColor: colors.primaryContainer },
              pressed && styles.ctaPressed,
            ]}>
            <Text style={[styles.ctaText, { color: colors.onPrimaryContainer }]}>Read Now</Text>
            <MaterialIcons name="arrow-forward" size={16} color={colors.onPrimaryContainer} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.06,
        shadowRadius: 10,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  cardPressed: {
    opacity: 0.96,
  },
  row: {
    flexDirection: 'row',
    gap: 14,
  },
  coverWrap: {
    width: 120,
    aspectRatio: 3 / 4,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  details: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 10,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 6,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  badgeText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 11,
  },
  genreBadgeText: {
    fontFamily: FontFamilies.medium,
    fontSize: 11,
  },
  title: {
    fontFamily: FontFamilies.bold,
    fontSize: 17,
    lineHeight: 22,
  },
  description: {
    fontFamily: FontFamilies.regular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 5,
  },
  ctaButton: {
    minHeight: 44,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 14,
  },
  ctaPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
  ctaText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 14,
  },
});
