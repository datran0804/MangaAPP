import { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface CelestialThemeToggleProps {
  isDark: boolean;
  onToggle: () => void;
  accessibilityLabel?: string;
}

const STARS = [
  { top: 7, left: 10, size: 4 },
  { top: 18, left: 16, size: 3 },
  { top: 8, left: 24, size: 3 },
  { top: 21, left: 8, size: 2.5 },
];

export function CelestialThemeToggle({
  isDark,
  onToggle,
  accessibilityLabel = 'Toggle dark mode',
}: CelestialThemeToggleProps) {
  const reducedMotion = useReducedMotion();
  const progress = useSharedValue(isDark ? 1 : 0);
  const twinkle = useSharedValue(isDark ? 1 : 0.4);

  useEffect(() => {
    const target = isDark ? 1 : 0;
    progress.set(
      reducedMotion
        ? target
        : withSpring(target, { damping: 16, stiffness: 185, mass: 0.8 })
    );
  }, [isDark, progress, reducedMotion]);

  useEffect(() => {
    if (isDark && !reducedMotion) {
      twinkle.set(
        withRepeat(
          withSequence(
            withTiming(1, { duration: 1100, easing: Easing.inOut(Easing.ease) }),
            withTiming(0.35, { duration: 1100, easing: Easing.inOut(Easing.ease) })
          ),
          -1,
          true
        )
      );
    } else {
      twinkle.set(isDark ? 1 : 0);
    }
  }, [isDark, reducedMotion, twinkle]);

  const trackStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.get(), [0, 1], ['#7DD3FC', '#0F172A']),
    borderColor: interpolateColor(progress.get(), [0, 1], ['#38BDF8', '#334155']),
  }));

  const orbStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      transform: [
        { translateX: interpolate(p, [0, 1], [4, 36]) },
        { rotate: `${interpolate(p, [0, 1], [0, 180])}deg` },
      ],
      backgroundColor: interpolateColor(p, [0, 1], ['#FBBF24', '#F1F5F9']),
    };
  });

  const raysStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.55], [1, 0]),
      transform: [
        { scale: interpolate(p, [0, 0.65], [1, 0.3]) },
        { rotate: `${interpolate(p, [0, 1], [0, 60])}deg` },
      ],
    };
  });

  const eclipseCutoutStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0.3, 0.65], [0, 1]),
      transform: [
        { translateX: interpolate(p, [0.25, 1], [14, 7]) },
        { translateY: interpolate(p, [0.25, 1], [-14, -6]) },
        { scale: interpolate(p, [0.25, 1], [0.5, 1]) },
      ],
    };
  });

  const cratersStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0.55, 1], [0, 1]),
  }));

  const cloudsStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0, 0.5], [1, 0]),
      transform: [
        { translateY: interpolate(p, [0, 1], [0, 18]) },
        { scale: interpolate(p, [0, 1], [1, 0.75]) },
      ],
    };
  });

  const starsStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0.35, 0.9], [0, 1]) * interpolate(twinkle.get(), [0, 1], [0.45, 1]),
      transform: [
        { translateY: interpolate(p, [0.3, 1], [-10, 0]) },
        { scale: interpolate(p, [0.35, 1], [0.5, 1]) },
      ],
    };
  });

  const webShadow: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          boxShadow: isDark
            ? 'inset 0 2px 6px rgba(0, 0, 0, 0.45), 0 0 12px rgba(56, 189, 248, 0.14)'
            : 'inset 0 2px 5px rgba(14, 116, 144, 0.22), 0 2px 8px rgba(56, 189, 248, 0.28)',
          cursor: 'pointer',
          transition: 'box-shadow 260ms ease',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: isDark }}
      accessibilityLabel={accessibilityLabel}
      onPress={onToggle}
      style={({ pressed }) => [pressed && styles.pressed]}>
      <Animated.View style={[styles.track, trackStyle, webShadow]}>
        {/* Day clouds */}
        <Animated.View pointerEvents="none" style={[styles.cloudsWrap, cloudsStyle]}>
          <View style={[styles.cloudPuff, styles.cloudA]} />
          <View style={[styles.cloudPuff, styles.cloudB]} />
          <View style={[styles.cloudPuff, styles.cloudC]} />
        </Animated.View>

        {/* Night stars */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, starsStyle]}>
          {STARS.map((star, idx) => (
            <View
              key={idx}
              style={[
                styles.star,
                {
                  top: star.top,
                  left: star.left,
                  width: star.size,
                  height: star.size,
                  borderRadius: star.size / 2,
                },
              ]}
            />
          ))}
        </Animated.View>

        {/* Sun / Moon morphing orb */}
        <Animated.View style={[styles.orb, orbStyle]}>
          <Animated.View pointerEvents="none" style={[styles.raysWrap, raysStyle]}>
            <View style={[styles.rayBar, { transform: [{ rotate: '0deg' }] }]} />
            <View style={[styles.rayBar, { transform: [{ rotate: '45deg' }] }]} />
            <View style={[styles.rayBar, { transform: [{ rotate: '90deg' }] }]} />
            <View style={[styles.rayBar, { transform: [{ rotate: '135deg' }] }]} />
          </Animated.View>

          <Animated.View pointerEvents="none" style={[styles.cratersWrap, cratersStyle]}>
            <View style={[styles.crater, styles.craterLg]} />
            <View style={[styles.crater, styles.craterSm]} />
          </Animated.View>

          <Animated.View pointerEvents="none" style={[styles.eclipseCutout, eclipseCutoutStyle]} />
        </Animated.View>
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  track: {
    width: 66,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.96 }],
  },
  cloudsWrap: {
    position: 'absolute',
    right: 6,
    bottom: 4,
    width: 28,
    height: 16,
  },
  cloudPuff: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    borderRadius: 99,
  },
  cloudA: {
    width: 14,
    height: 10,
    bottom: 0,
    right: 10,
  },
  cloudB: {
    width: 12,
    height: 12,
    bottom: 3,
    right: 5,
  },
  cloudC: {
    width: 16,
    height: 9,
    bottom: 0,
    right: 0,
  },
  star: {
    position: 'absolute',
    backgroundColor: '#F8FAFC',
  },
  orb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
      },
      android: { elevation: 3 },
      default: {},
    }),
  },
  raysWrap: {
    position: 'absolute',
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rayBar: {
    position: 'absolute',
    width: 2,
    height: 32,
    borderRadius: 1,
    backgroundColor: 'rgba(251, 191, 36, 0.55)',
  },
  eclipseCutout: {
    position: 'absolute',
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#0F172A',
  },
  cratersWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  crater: {
    position: 'absolute',
    borderRadius: 99,
    backgroundColor: 'rgba(148, 163, 184, 0.45)',
  },
  craterLg: {
    width: 6,
    height: 6,
    bottom: 5,
    left: 6,
  },
  craterSm: {
    width: 4,
    height: 4,
    bottom: 12,
    left: 11,
  },
});
