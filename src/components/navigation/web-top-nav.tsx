import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { usePathname, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { FontFamilies, Radius } from '@/constants/theme';
import { getAvatarSource, useAuth } from '@/context/auth-context';
import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';

const NAV_ITEMS: {
  label: string;
  href: string;
  match: (pathname: string) => boolean;
  icon: keyof typeof MaterialIcons.glyphMap;
}[] = [
  { label: 'Home', href: '/', match: (p) => p === '/' || p === '/index', icon: 'home' },
  { label: 'Explore', href: '/explore', match: (p) => p.startsWith('/explore'), icon: 'explore' },
  { label: 'Library', href: '/library', match: (p) => p.startsWith('/library'), icon: 'bookmarks' },
  { label: 'History', href: '/history', match: (p) => p.startsWith('/history'), icon: 'history' },
  { label: 'Profile', href: '/profile', match: (p) => p.startsWith('/profile'), icon: 'person' },
];

export function WebTopNav() {
  const colors = useTheme();
  const resolvedScheme = useResolvedColorScheme();
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, updateProfile } = useAuth();
  const reducedMotion = useReducedMotion();
  const [itemLayouts, setItemLayouts] = useState<Record<string, { x: number; width: number }>>({});
  const pillX = useSharedValue(0);
  const pillW = useSharedValue(0);

  const activeItem = NAV_ITEMS.find((item) => item.match(pathname));
  const activeLayout = activeItem ? itemLayouts[activeItem.href] : undefined;

  useEffect(() => {
    if (!activeLayout) return;
    const springConfig = { damping: 22, stiffness: 260, mass: 0.7 };
    pillX.set(reducedMotion ? activeLayout.x : withSpring(activeLayout.x, springConfig));
    pillW.set(reducedMotion ? activeLayout.width : withSpring(activeLayout.width, springConfig));
  }, [activeLayout, pillW, pillX, reducedMotion]);

  const slidingPillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.get() }],
    width: pillW.get(),
  }));

  const webGlassStyle: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({
          position: 'sticky',
          top: 0,
          backdropFilter: 'blur(20px) saturate(160%)',
          WebkitBackdropFilter: 'blur(20px) saturate(160%)',
          boxShadow: '0 4px 20px rgba(0, 0, 0, 0.06)',
        } as unknown as ViewStyle)
      : undefined;

  const webBtnTransition: ViewStyle | undefined =
    Platform.OS === 'web'
      ? ({ transition: 'background-color 180ms ease, transform 180ms ease, opacity 180ms ease' } as unknown as ViewStyle)
      : undefined;

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: colors.surfaceGlass,
          borderBottomColor: colors.border,
        },
        webGlassStyle,
      ]}>
      <View style={styles.inner}>
        {/* Brand */}
        <Pressable
          accessibilityRole="link"
          onPress={() => router.push('/' as never)}
          style={({ pressed }) => [styles.brandBtn, pressed && styles.pressed]}>
          <View style={[styles.logoBox, { backgroundColor: colors.primaryContainer }]}>
            <MaterialIcons name="auto-stories" size={18} color={colors.onPrimaryContainer} />
          </View>
          <Text style={[styles.brandTitle, { color: colors.text }]}>MangaApp</Text>
        </Pressable>

        {/* Center Navigation */}
        <View
          style={[
            styles.navRail,
            { backgroundColor: colors.surfaceLow, borderColor: colors.border },
          ]}>
          {activeLayout ? (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.slidingPill,
                { backgroundColor: colors.tabActiveBg },
                slidingPillStyle,
              ]}
            />
          ) : null}
          {NAV_ITEMS.map((item) => {
            const active = item.match(pathname);
            return (
              <Pressable
                key={item.href}
                accessibilityRole="link"
                accessibilityState={active ? { selected: true } : {}}
                onLayout={(e) => {
                  const { x, width } = e.nativeEvent.layout;
                  setItemLayouts((prev) => {
                    const existing = prev[item.href];
                    if (existing && existing.x === x && existing.width === width) return prev;
                    return { ...prev, [item.href]: { x, width } };
                  });
                }}
                onPress={() => router.push(item.href as never)}
                style={(state) => {
                  const hovered = Boolean((state as { hovered?: boolean }).hovered);
                  return [
                    styles.navItem,
                    !active && hovered && { backgroundColor: colors.surfaceContainer },
                    webBtnTransition,
                    state.pressed && styles.pressed,
                  ];
                }}>
                <MaterialIcons
                  name={item.icon}
                  size={18}
                  color={active ? colors.tabActiveText : colors.tabInactiveText}
                />
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: active ? colors.tabActiveText : colors.tabInactiveText,
                      fontFamily: active ? FontFamilies.bold : FontFamilies.medium,
                    },
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Right Actions */}
        <View style={styles.rightRow}>
          <Pressable
            accessibilityLabel="Toggle theme"
            onPress={() => {
              const next = resolvedScheme === 'dark' ? 'light' : 'dark';
              void updateProfile({ appTheme: next });
            }}
            style={({ pressed }) => [
              styles.themeBtn,
              { backgroundColor: colors.surfaceLow, borderColor: colors.border },
              pressed && styles.pressed,
            ]}>
            <MaterialIcons
              name={resolvedScheme === 'dark' ? 'light-mode' : 'dark-mode'}
              size={18}
              color={colors.textSecondary}
            />
          </Pressable>

          {!user ? (
            <Pressable
              onPress={() => router.push('/auth' as never)}
              style={({ pressed }) => [
                styles.signInBtn,
                { backgroundColor: colors.primaryContainer },
                pressed && styles.pressed,
              ]}>
              <Text style={[styles.signInText, { color: colors.onPrimaryContainer }]}>
                Sign In
              </Text>
            </Pressable>
          ) : null}

          <Pressable
            accessibilityLabel="Profile"
            onPress={() => router.push('/profile' as never)}
            style={({ pressed }) => [
              styles.avatarBtn,
              { borderColor: colors.primaryContainer, backgroundColor: colors.surfaceContainer },
              pressed && styles.pressed,
            ]}>
            <Image
              source={getAvatarSource(profile.avatarUrl)}
              style={styles.avatarImg}
              contentFit="cover"
              transition={200}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: 64,
    zIndex: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: 1280,
    alignSelf: 'center',
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  brandBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  navRail: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 4,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    position: 'relative',
  },
  slidingPill: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 0,
    borderRadius: Radius.full,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    minHeight: 36,
    zIndex: 1,
  },
  navLabel: {
    fontSize: 13,
  },
  rightRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  themeBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInBtn: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signInText: {
    fontFamily: FontFamilies.bold,
    fontSize: 13,
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 2,
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.8,
  },
});
