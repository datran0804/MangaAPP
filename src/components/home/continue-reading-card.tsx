import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ContinueReadingItem } from '@/types/manga';

interface ContinueReadingCardProps {
  item: ContinueReadingItem;
  onPress: () => void;
  fluid?: boolean;
}

export function ContinueReadingCard({ item, onPress, fluid }: ContinueReadingCardProps) {
  const colors = useTheme();
  const progressPct = Math.max(0.08, Math.min(1, item.progress));

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        fluid && styles.cardFluid,
        pressed && styles.pressed,
      ]}>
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
      <Text numberOfLines={1} style={[styles.chapter, { color: colors.textSecondary }]}>
        {item.currentChapter}
      </Text>

      <View style={[styles.track, { backgroundColor: colors.surfaceContainer }]}>
        <View
          style={[
            styles.fill,
            {
              backgroundColor: colors.primaryContainer,
              width: `${Math.round(progressPct * 100)}%`,
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: 112,
  },
  cardFluid: {
    width: '100%',
  },
  pressed: {
    opacity: 0.82,
    transform: [{ scale: 0.97 }],
  },
  coverWrap: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.md,
    overflow: 'hidden',
    marginBottom: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  title: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  chapter: {
    fontFamily: FontFamilies.medium,
    fontSize: 11,
    marginTop: 2,
  },
  track: {
    height: 6,
    borderRadius: Radius.full,
    overflow: 'hidden',
    marginTop: 6,
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});
