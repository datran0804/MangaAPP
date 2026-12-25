import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';

interface TabBarProps {
  state: {
    index: number;
    routes: { key: string; name: string; params?: object }[];
  };
  descriptors: Record<string, { options: { tabBarAccessibilityLabel?: string } }>;
  emitter?: {
    emit: (options: { type: 'tabPress' | 'tabLongPress'; target?: string; canPreventDefault?: boolean }) => {
      defaultPrevented?: boolean;
    } | unknown;
  };
  navigateToTab?: (routeKey: string) => void;
}

const TAB_CONFIG: Record<string, { label: string; icon: keyof typeof MaterialIcons.glyphMap }> = {
  index: { label: 'Home', icon: 'home' },
  explore: { label: 'Explore', icon: 'explore' },
  library: { label: 'Library', icon: 'bookmarks' },
  history: { label: 'History', icon: 'history' },
  profile: { label: 'Profile', icon: 'person' },
};

function AnimatedTabIcon({
  name,
  color,
  focused,
  reducedMotion,
}: {
  name: keyof typeof MaterialIcons.glyphMap;
  color: string;
  focused: boolean;
  reducedMotion: boolean;
}) {
  const scale = useSharedValue(focused ? 1.06 : 1);
  const translateY = useSharedValue(focused ? -2 : 0);

  useEffect(() => {
    if (reducedMotion) {
      scale.set(focused ? 1.06 : 1);
      translateY.set(focused ? -2 : 0);
      return;
    }
    if (focused) {
      scale.set(
        withSequence(
          withTiming(1.16, { duration: 110 }),
          withSpring(1.06, { damping: 12, stiffness: 260 })
        )
      );
      translateY.set(withSpring(-2, { damping: 14, stiffness: 260 }));
    } else {
      scale.set(withSpring(1, { damping: 16, stiffness: 240 }));
      translateY.set(withSpring(0, { damping: 16, stiffness: 240 }));
    }
  }, [focused, reducedMotion, scale, translateY]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.get() }, { scale: scale.get() }],
  }));

  return (
    <Animated.View style={animStyle}>
      <MaterialIcons name={name} size={21} color={color} />
    </Animated.View>
  );
}

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { isWideWeb } = useWebLayout();
  const reducedMotion = useReducedMotion();
  const [trackWidth, setTrackWidth] = useState(0);
  const indicatorX = useSharedValue(0);

  const tabCount = Math.max(1, state.routes.length);
  const tabWidth = trackWidth > 0 ? trackWidth / tabCount : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    const targetX = state.index * tabWidth;
    indicatorX.set(
      reducedMotion
        ? targetX
        : withSpring(targetX, { damping: 20, stiffness: 240, mass: 0.7 })
    );
  }, [indicatorX, reducedMotion, state.index, tabWidth]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.get() }],
  }));

  if (isWideWeb) {
    return null;
  }

  const webGlassStyle: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          boxShadow: '0 10px 30px rgba(0, 0, 0, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.25)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          paddingBottom: Math.max(insets.bottom, 12),
        },
      ]}>
      <View
        style={[
          styles.container,
          {
            backgroundColor: colors.surfaceGlass,
            borderColor: colors.border,
          },
          webGlassStyle,
        ]}>
        <View
          style={styles.track}
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}>
          {tabWidth > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.activePill,
                {
                  width: tabWidth,
                  backgroundColor: colors.tabActiveBg,
                },
                indicatorStyle,
              ]}
            />
          ) : null}

          {state.routes.map((route, index) => {
            const isFocused = state.index === index;
            const config = TAB_CONFIG[route.name] ?? { label: route.name, icon: 'circle' };
            const { options } = descriptors[route.key];

            const onPress = () => {
              const event = emitter?.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              }) as { defaultPrevented?: boolean } | undefined;
              if (!isFocused && !event?.defaultPrevented) {
                navigateToTab?.(route.key);
              }
            };

            const onLongPress = () => {
              emitter?.emit({
                type: 'tabLongPress',
                target: route.key,
              });
            };

            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={options.tabBarAccessibilityLabel ?? config.label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => [
                  styles.tabItem,
                  pressed && styles.pressed,
                ]}>
                <AnimatedTabIcon
                  name={config.icon}
                  color={isFocused ? colors.tabActiveText : colors.tabInactiveText}
                  focused={isFocused}
                  reducedMotion={reducedMotion}
                />
                <Text
                  numberOfLines={1}
                  style={[
                    styles.label,
                    {
                      color: isFocused ? colors.tabActiveText : colors.tabInactiveText,
                      fontFamily: isFocused ? FontFamilies.semibold : FontFamilies.medium,
                    },
                  ]}>
                  {config.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 12,
  },
  container: {
    borderRadius: 28,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.14,
        shadowRadius: 20,
      },
      android: {
        elevation: 10,
      },
      default: {},
    }),
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    position: 'relative',
  },
  activePill: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    borderRadius: 22,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 7,
    paddingHorizontal: 6,
    borderRadius: 22,
    minHeight: 46,
    zIndex: 1,
  },
  label: {
    fontSize: 11,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.75,
  },
});
