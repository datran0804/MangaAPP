import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ReaderTopToolbarProps {
  visible: boolean;
  comicTitle: string;
  chapterLabel: string;
  onPressBack: () => void;
  onPressChapters: () => void;
  onPressSettings: () => void;
}

export function ReaderTopToolbar({
  visible,
  comicTitle,
  chapterLabel,
  onPressBack,
  onPressChapters,
  onPressSettings,
}: ReaderTopToolbarProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    progress.set(
      reducedMotion
        ? visible
          ? 1
          : 0
        : withTiming(visible ? 1 : 0, {
            duration: visible ? 220 : 180,
            easing: Easing.out(Easing.cubic),
          })
    );
  }, [progress, reducedMotion, visible]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * -18 }],
  }));

  const webGlassStyle: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(18px) saturate(150%)',
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[
        styles.topWrapper,
        { paddingTop: Math.max(insets.top, 10) + 2 },
        animStyle,
      ]}>
      <View
        style={[
          styles.bar,
          styles.topBarMax,
          {
            backgroundColor: colors.surfaceGlass,
            borderColor: colors.border,
            borderRadius: Radius.lg,
          },
          webGlassStyle,
        ]}>
        <Pressable
          accessibilityLabel="Back"
          onPress={onPressBack}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
          <MaterialIcons name="arrow-back-ios-new" size={19} color={colors.text} />
        </Pressable>

        <View style={styles.titleCenter}>
          <Text numberOfLines={1} style={[styles.comicTitle, { color: colors.text }]}>
            {comicTitle}
          </Text>
          <Text numberOfLines={1} style={[styles.chapterLabel, { color: colors.textSecondary }]}>
            {chapterLabel}
          </Text>
        </View>

        <View style={styles.rightActions}>
          <Pressable
            accessibilityLabel="Chapter List"
            onPress={onPressChapters}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <MaterialIcons name="menu-book" size={21} color={colors.textSecondary} />
          </Pressable>
          <Pressable
            accessibilityLabel="Display Settings"
            onPress={onPressSettings}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <MaterialIcons name="tune" size={21} color={colors.textSecondary} />
          </Pressable>
        </View>
      </View>
    </Animated.View>
  );
}

interface ReaderBottomToolbarProps {
  visible: boolean;
  currentPage: number;
  totalPages: number;
  hasPrev: boolean;
  hasNext: boolean;
  onPressPrev: () => void;
  onPressNext: () => void;
  onSeekPage: (pageNumber: number) => void;
}

export function ReaderBottomToolbar({
  visible,
  currentPage,
  totalPages,
  hasPrev,
  hasNext,
  onPressPrev,
  onPressNext,
  onSeekPage,
}: ReaderBottomToolbarProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(1);
  const progress = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    progress.set(
      reducedMotion
        ? visible
          ? 1
          : 0
        : withTiming(visible ? 1 : 0, {
            duration: visible ? 220 : 180,
            easing: Easing.out(Easing.cubic),
          })
    );
  }, [progress, reducedMotion, visible]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: progress.get(),
    transform: [{ translateY: (1 - progress.get()) * 18 }],
  }));

  const safeTotal = Math.max(1, totalPages);
  const clampedPage = Math.max(1, Math.min(safeTotal, currentPage));
  const progressPct = safeTotal > 1 ? ((clampedPage - 1) / (safeTotal - 1)) * 100 : 100;
  const scrubRatio = useSharedValue(progressPct / 100);

  useEffect(() => {
    const target = progressPct / 100;
    scrubRatio.set(
      reducedMotion
        ? target
        : withTiming(target, { duration: 140, easing: Easing.out(Easing.cubic) })
    );
  }, [progressPct, reducedMotion, scrubRatio]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${scrubRatio.get() * 100}%`,
  }));

  const thumbStyle = useAnimatedStyle(() => ({
    left: `${scrubRatio.get() * 100}%`,
  }));

  const webGlassStyle: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(18px) saturate(150%)',
          WebkitBackdropFilter: 'blur(18px) saturate(150%)',
          boxShadow: '0 8px 28px rgba(0, 0, 0, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <Animated.View
      pointerEvents={visible ? 'box-none' : 'none'}
      style={[
        styles.bottomWrapper,
        { paddingBottom: Math.max(insets.bottom, 12) },
        animStyle,
      ]}>
      <View
        style={[
          styles.bar,
          styles.bottomBarMax,
          {
            backgroundColor: colors.surfaceGlass,
            borderColor: colors.border,
            borderRadius: Radius.lg,
          },
          webGlassStyle,
        ]}>
        <Pressable
          accessibilityLabel="Previous Chapter"
          disabled={!hasPrev}
          onPress={onPressPrev}
          style={({ pressed }) => [
            styles.iconBtn,
            !hasPrev && styles.disabled,
            pressed && hasPrev && styles.pressed,
          ]}>
          <MaterialIcons name="chevron-left" size={24} color={colors.text} />
        </Pressable>

        <View style={styles.scrubberRow}>
          <Pressable
            onLayout={(e) => setTrackWidth(Math.max(1, e.nativeEvent.layout.width))}
            onPress={(e) => {
              if (safeTotal <= 1) return;
              const ratio = Math.max(0, Math.min(1, e.nativeEvent.locationX / trackWidth));
              const targetPage = Math.round(ratio * (safeTotal - 1)) + 1;
              onSeekPage(targetPage);
            }}
            style={styles.trackHitArea}>
            <View style={[styles.track, { backgroundColor: colors.surfaceContainer }]}>
              <Animated.View
                style={[
                  styles.fill,
                  {
                    backgroundColor: colors.primaryContainer,
                  },
                  fillStyle,
                ]}
              />
            </View>
            <Animated.View
              pointerEvents="none"
              style={[
                {
                  position: 'absolute',
                  width: 24,
                  height: 24,
                  borderRadius: 12,
                  marginLeft: -12,
                  top: 6,
                  backgroundColor: colors.primaryFixed,
                  opacity: 0.55,
                },
                thumbStyle,
              ]}
            />
            <Animated.View
              style={[
                styles.thumb,
                {
                  backgroundColor: colors.primaryContainer,
                },
                thumbStyle,
              ]}
            />
          </Pressable>

          <Text
            style={[
              styles.counter,
              { color: colors.primary, fontVariant: ['tabular-nums'] },
            ]}>
            {clampedPage} / {safeTotal}
          </Text>
        </View>

        <Pressable
          accessibilityLabel="Next Chapter"
          disabled={!hasNext}
          onPress={onPressNext}
          style={({ pressed }) => [
            styles.iconBtn,
            !hasNext && styles.disabled,
            pressed && hasNext && styles.pressed,
          ]}>
          <MaterialIcons name="chevron-right" size={24} color={colors.text} />
        </Pressable>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  topWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    paddingHorizontal: 12,
  },
  bottomWrapper: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    zIndex: 30,
    paddingHorizontal: 12,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    alignSelf: 'center',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.12,
        shadowRadius: 10,
      },
      android: {
        elevation: 5,
      },
      default: {},
    }),
  },
  topBarMax: {
    maxWidth: 896,
  },
  bottomBarMax: {
    maxWidth: 680,
  },
  titleCenter: {
    flex: 1,
    alignItems: 'center',
    minWidth: 0,
    paddingHorizontal: 4,
  },
  comicTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 14,
  },
  chapterLabel: {
    fontFamily: FontFamilies.medium,
    fontSize: 11,
    marginTop: 1,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  scrubberRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 4,
  },
  trackHitArea: {
    flex: 1,
    height: 28,
    justifyContent: 'center',
  },
  track: {
    height: 4,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  thumb: {
    position: 'absolute',
    width: 14,
    height: 14,
    borderRadius: Radius.full,
    marginLeft: -7,
  },
  counter: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    minWidth: 44,
    textAlign: 'right',
  },
});
