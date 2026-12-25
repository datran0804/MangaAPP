import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import Animated, {
  Easing,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

interface AnimatedBookmarkButtonProps {
  bookmarked: boolean;
  onPress: () => void;
  size?: number;
  activeColor: string;
  inactiveColor: string;
  label?: string;
  labelStyle?: StyleProp<TextStyle>;
  containerStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

const SPARKLES = [
  { angle: 0, color: '#22B8CF' },
  { angle: 60, color: '#FBBF24' },
  { angle: 120, color: '#FB7185' },
  { angle: 180, color: '#22B8CF' },
  { angle: 240, color: '#FBBF24' },
  { angle: 300, color: '#FB7185' },
];

function SparkleParticle({
  angle,
  color,
  burst,
}: {
  angle: number;
  color: string;
  burst: SharedValue<number>;
}) {
  const rad = (angle * Math.PI) / 180;
  const dx = Math.cos(rad) * 20;
  const dy = Math.sin(rad) * 20;

  const animStyle = useAnimatedStyle(() => {
    const t = burst.get();
    return {
      opacity: interpolate(t, [0, 0.25, 0.85, 1], [0, 1, 0.8, 0]),
      transform: [
        { translateX: t * dx },
        { translateY: t * dy },
        { scale: interpolate(t, [0, 0.35, 1], [0.2, 1.15, 0]) },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.sparkle, { backgroundColor: color }, animStyle]}
    />
  );
}

export function AnimatedBookmarkButton({
  bookmarked,
  onPress,
  size = 22,
  activeColor,
  inactiveColor,
  label,
  labelStyle,
  containerStyle,
  accessibilityLabel,
}: AnimatedBookmarkButtonProps) {
  const reducedMotion = useReducedMotion();
  const prevBookmarkedRef = useRef(bookmarked);
  const iconScale = useSharedValue(1);
  const iconRotate = useSharedValue(0);
  const burst = useSharedValue(0);

  useEffect(() => {
    const wasBookmarked = prevBookmarkedRef.current;
    prevBookmarkedRef.current = bookmarked;

    if (!wasBookmarked && bookmarked && !reducedMotion) {
      iconScale.set(
        withSequence(
          withTiming(0.72, { duration: 70, easing: Easing.out(Easing.quad) }),
          withSpring(1.28, { damping: 8, stiffness: 320 }),
          withSpring(1, { damping: 14, stiffness: 260 })
        )
      );
      iconRotate.set(
        withSequence(
          withTiming(-12, { duration: 70 }),
          withSpring(6, { damping: 10, stiffness: 280 }),
          withSpring(0, { damping: 14, stiffness: 240 })
        )
      );
      burst.set(0);
      burst.set(withTiming(1, { duration: 480, easing: Easing.out(Easing.cubic) }));
    }
  }, [bookmarked, burst, iconRotate, iconScale, reducedMotion]);

  const iconAnimStyle = useAnimatedStyle(() => ({
    transform: [{ scale: iconScale.get() }, { rotate: `${iconRotate.get()}deg` }],
  }));

  const ringAnimStyle = useAnimatedStyle(() => {
    const t = burst.get();
    return {
      opacity: interpolate(t, [0, 0.15, 1], [0, 0.75, 0]),
      transform: [{ scale: interpolate(t, [0, 1], [0.3, 1.85]) }],
    };
  });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? (bookmarked ? 'Remove bookmark' : 'Bookmark comic')}
      accessibilityState={{ selected: bookmarked }}
      onPress={onPress}
      style={({ pressed }) => [containerStyle, pressed && styles.pressed]}>
      <View style={styles.iconStage}>
        <Animated.View
          pointerEvents="none"
          style={[styles.ring, { borderColor: activeColor }, ringAnimStyle]}
        />
        {SPARKLES.map((s) => (
          <SparkleParticle key={s.angle} angle={s.angle} color={s.color} burst={burst} />
        ))}
        <Animated.View style={iconAnimStyle}>
          <MaterialIcons
            name={bookmarked ? 'bookmark' : 'bookmark-border'}
            size={size}
            color={bookmarked ? activeColor : inactiveColor}
          />
        </Animated.View>
      </View>
      {label ? <Text style={labelStyle}>{label}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  iconStage: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ring: {
    position: 'absolute',
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
  },
  sparkle: {
    position: 'absolute',
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
});
