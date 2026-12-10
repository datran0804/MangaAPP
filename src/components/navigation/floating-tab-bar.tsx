import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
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

export function FloatingTabBar({ state, descriptors, emitter, navigateToTab }: TabBarProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const { isWideWeb } = useWebLayout();

  if (isWideWeb) {
    return null;
  }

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
        ]}>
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
                isFocused && { backgroundColor: colors.tabActiveBg },
                pressed && styles.pressed,
              ]}>
              <MaterialIcons
                name={config.icon}
                size={21}
                color={isFocused ? colors.tabActiveText : colors.tabInactiveText}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 6,
    paddingVertical: 8,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.12,
        shadowRadius: 16,
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 6,
    borderRadius: Radius.sm,
    minHeight: 44,
  },
  label: {
    fontSize: 11,
    marginTop: 2,
  },
  pressed: {
    opacity: 0.75,
  },
});
