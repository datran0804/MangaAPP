import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';

import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';

interface ShimmerBoxProps {
  style?: StyleProp<ViewStyle>;
}

const BEAM_WIDTH = 90;

export function ShimmerBox({ style }: ShimmerBoxProps) {
  const colors = useTheme();
  const scheme = useResolvedColorScheme();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (width <= 0 || reducedMotion) {
      progress.set(0);
      return;
    }
    progress.set(0);
    progress.set(
      withRepeat(
        withTiming(1, { duration: 1350, easing: Easing.inOut(Easing.ease) }),
        -1,
        false
      )
    );
  }, [progress, reducedMotion, width]);

  const beamStyle = useAnimatedStyle(() => {
    const startX = -BEAM_WIDTH * 1.4;
    const endX = width + BEAM_WIDTH * 0.6;
    const tx = startX + progress.get() * (endX - startX);
    return {
      transform: [{ translateX: tx }, { rotate: '18deg' }],
    };
  });

  const beamColor = scheme === 'dark' ? 'rgba(255, 255, 255, 0.09)' : 'rgba(255, 255, 255, 0.34)';

  return (
    <View
      onLayout={(e) => {
        const nextW = Math.round(e.nativeEvent.layout.width);
        if (nextW > 0 && nextW !== width) setWidth(nextW);
      }}
      style={[styles.base, { backgroundColor: colors.surfaceContainer }, style]}>
      {width > 0 && !reducedMotion ? (
        <Animated.View
          pointerEvents="none"
          style={[styles.beam, { backgroundColor: beamColor }, beamStyle]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    overflow: 'hidden',
    position: 'relative',
  },
  beam: {
    position: 'absolute',
    top: '-50%',
    bottom: '-50%',
    left: 0,
    width: BEAM_WIDTH,
  },
});
