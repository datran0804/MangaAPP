import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface LibraryComicCardProps {
  title: string;
  coverUrl?: string;
  badge?: string | null;
  subtitle: string;
  progress?: number | null;
  ctaLabel: string;
  ctaPrimary?: boolean;
  onPressCard: () => void;
  onPressCta: () => void;
  secondaryIcon?: keyof typeof MaterialIcons.glyphMap;
  secondaryAccessibilityLabel?: string;
  onPressSecondary?: () => void;
}

export function LibraryComicCard({
  title,
  coverUrl,
  badge,
  subtitle,
  progress,
  ctaLabel,
  ctaPrimary = true,
  onPressCard,
  onPressCta,
  secondaryIcon,
  secondaryAccessibilityLabel,
  onPressSecondary,
}: LibraryComicCardProps) {
  const colors = useTheme();
  const hasProgress = typeof progress === 'number' && !Number.isNaN(progress);
  const clampedProgress = hasProgress ? Math.max(0.06, Math.min(1, progress)) : 0;

  return (
    <Pressable
      onPress={onPressCard}
      style={(state) => {
        const hovered = Platform.OS === 'web' && Boolean((state as { hovered?: boolean }).hovered);
        const webCardStyle: ViewStyle | undefined =
          Platform.OS === 'web'
            ? ({
                transition:
                  'transform 200ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 200ms ease, border-color 200ms ease',
                boxShadow: hovered
                  ? '0 10px 24px rgba(0, 0, 0, 0.12)'
                  : '0 2px 10px rgba(0, 0, 0, 0.05)',
                transform: hovered ? 'translateY(-2px)' : undefined,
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
        {coverUrl ? (
          <Image
            source={{ uri: coverUrl }}
            style={styles.cover}
            contentFit="cover"
            transition={180}
          />
        ) : (
          <View style={styles.coverFallback}>
            <MaterialIcons name="menu-book" size={24} color={colors.textMuted} />
          </View>
        )}
      </View>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>
            {title}
          </Text>
          {badge ? (
            <View style={[styles.badge, { backgroundColor: colors.primaryFixed }]}>
              <Text numberOfLines={1} style={[styles.badgeText, { color: colors.onPrimaryFixed }]}>
                {badge}
              </Text>
            </View>
          ) : null}
        </View>

        <Text numberOfLines={2} style={[styles.subtitle, { color: colors.textSecondary }]}>
          {subtitle}
        </Text>

        {hasProgress ? (
          <View style={[styles.progressTrack, { backgroundColor: colors.surfaceContainer }]}>
            <View
              style={[
                styles.progressFill,
                {
                  backgroundColor: colors.primaryContainer,
                  width: `${Math.round(clampedProgress * 100)}%`,
                },
              ]}
            />
          </View>
        ) : null}
      </View>

      <View style={styles.actions}>
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onPressCta();
          }}
          style={({ pressed }) => [
            styles.ctaBtn,
            {
              backgroundColor: ctaPrimary ? colors.primaryContainer : colors.surfaceLow,
            },
            pressed && styles.pressed,
          ]}>
          <Text
            style={[
              styles.ctaText,
              { color: ctaPrimary ? colors.onPrimaryContainer : colors.primary },
            ]}>
            {ctaLabel}
          </Text>
        </Pressable>

        {secondaryIcon && onPressSecondary ? (
          <Pressable
            accessibilityLabel={secondaryAccessibilityLabel ?? 'Action'}
            hitSlop={8}
            onPress={(e) => {
              e.stopPropagation();
              onPressSecondary();
            }}
            style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}>
            <MaterialIcons name={secondaryIcon} size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
  coverWrap: {
    width: 64,
    height: 96,
    borderRadius: Radius.sm,
    overflow: 'hidden',
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  coverFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flexShrink: 1,
    fontFamily: FontFamilies.bold,
    fontSize: 14,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  badgeText: {
    fontFamily: FontFamilies.bold,
    fontSize: 10,
  },
  subtitle: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    lineHeight: 16,
  },
  progressTrack: {
    width: '100%',
    height: 6,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  actions: {
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 8,
  },
  ctaBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  secondaryBtn: {
    width: 28,
    height: 28,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
  },
});
