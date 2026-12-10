import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useCallback, useEffect, useRef } from 'react';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';
import type { MangaItem } from '@/types/manga';

interface HeroBannerCarouselProps {
  items: MangaItem[];
  onPressItem: (id: string) => void;
}

const AUTO_PLAY_MS = 3500;

export function HeroBannerCarousel({ items, onPressItem }: HeroBannerCarouselProps) {
  const colors = useTheme();
  const { width: windowWidth, isWideWeb, isDesktop } = useWebLayout();
  const reducedMotion = useReducedMotion();
  const bannerHeight = isDesktop ? 340 : isWideWeb ? 288 : 248;
  const bannerWidth = isWideWeb
    ? Math.max(280, Math.min(windowWidth - 48, 1232))
    : Math.max(280, Math.min(windowWidth - 32, 720));

  const scrollRef = useRef<Animated.ScrollView>(null);
  const scrollX = useSharedValue(0);
  const currentIndexRef = useRef(0);
  const isInteractingRef = useRef(false);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollX.set(event.contentOffset.x);
    },
  });

  const scrollToIndex = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, items.length - 1));
      currentIndexRef.current = clamped;
      if (Platform.OS === 'web') {
        scrollX.set(
          withTiming(clamped * bannerWidth, {
            duration: reducedMotion ? 0 : 480,
            easing: Easing.out(Easing.cubic),
          })
        );
      } else {
        scrollRef.current?.scrollTo({
          x: clamped * bannerWidth,
          animated: !reducedMotion,
        });
      }
    },
    [bannerWidth, items.length, reducedMotion, scrollX]
  );

  useEffect(() => {
    currentIndexRef.current = 0;
    if (Platform.OS === 'web') {
      scrollX.set(0);
    } else {
      scrollRef.current?.scrollTo({ x: 0, animated: false });
    }
  }, [items, scrollX]);

  useEffect(() => {
    if (Platform.OS === 'web') {
      scrollX.set(currentIndexRef.current * bannerWidth);
    }
  }, [bannerWidth, scrollX]);

  useEffect(() => {
    if (items.length <= 1) return;
    if (Platform.OS !== 'web' && reducedMotion) return;

    const timer = setInterval(() => {
      if (isInteractingRef.current) return;
      const nextIndex = (currentIndexRef.current + 1) % items.length;
      scrollToIndex(nextIndex);
    }, AUTO_PLAY_MS);

    return () => clearInterval(timer);
  }, [items.length, reducedMotion, scrollToIndex]);

  const webTrackStyle = useAnimatedStyle(() => {
    return {
      transform: [{ translateX: -scrollX.get() }],
    };
  }, []);

  if (items.length === 0) return null;

  return (
    <View style={styles.container}>
      <View style={styles.stageWrap}>
        {Platform.OS === 'web' ? (
          <View style={{ width: bannerWidth, overflow: 'hidden', borderRadius: Radius.lg }}>
            <Animated.View
              style={[
                { flexDirection: 'row', width: bannerWidth * items.length },
                webTrackStyle,
              ]}>
              {items.map((item, index) => (
                <HeroSlide
                  key={item.id}
                  item={item}
                  index={index}
                  bannerWidth={bannerWidth}
                  bannerHeight={bannerHeight}
                  isWideWeb={isWideWeb}
                  isDesktop={isDesktop}
                  scrollX={scrollX}
                  reducedMotion={reducedMotion}
                  onPress={() => onPressItem(item.id)}
                  onHoverChange={(hovered) => {
                    isInteractingRef.current = hovered;
                  }}
                />
              ))}
            </Animated.View>
          </View>
        ) : (
          <Animated.ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            decelerationRate="fast"
            showsHorizontalScrollIndicator={false}
            scrollEventThrottle={16}
            onScroll={onScroll}
            onScrollBeginDrag={() => {
              isInteractingRef.current = true;
            }}
            onMomentumScrollEnd={(event) => {
              const nextIdx = Math.round(event.nativeEvent.contentOffset.x / bannerWidth);
              currentIndexRef.current = Math.max(0, Math.min(nextIdx, items.length - 1));
              isInteractingRef.current = false;
            }}
            style={{ width: bannerWidth }}
            contentContainerStyle={styles.scrollContent}>
            {items.map((item, index) => (
              <HeroSlide
                key={item.id}
                item={item}
                index={index}
                bannerWidth={bannerWidth}
                bannerHeight={bannerHeight}
                isWideWeb={isWideWeb}
                isDesktop={isDesktop}
                scrollX={scrollX}
                reducedMotion={reducedMotion}
                onPress={() => onPressItem(item.id)}
                onHoverChange={(hovered) => {
                  isInteractingRef.current = hovered;
                }}
              />
            ))}
          </Animated.ScrollView>
        )}

        {isWideWeb && items.length > 1 ? (
          <>
            <Pressable
              accessibilityLabel="Previous spotlight"
              onPress={() => {
                const prev = (currentIndexRef.current - 1 + items.length) % items.length;
                scrollToIndex(prev);
              }}
              style={({ pressed }) => [
                styles.arrowBtn,
                styles.arrowLeft,
                pressed && styles.arrowPressed,
              ]}>
              <MaterialIcons name="chevron-left" size={24} color="#FFFFFF" />
            </Pressable>
            <Pressable
              accessibilityLabel="Next spotlight"
              onPress={() => {
                const next = (currentIndexRef.current + 1) % items.length;
                scrollToIndex(next);
              }}
              style={({ pressed }) => [
                styles.arrowBtn,
                styles.arrowRight,
                pressed && styles.arrowPressed,
              ]}>
              <MaterialIcons name="chevron-right" size={24} color="#FFFFFF" />
            </Pressable>
          </>
        ) : null}
      </View>

      {items.length > 1 ? (
        <View style={styles.dotsRow}>
          {items.map((item, index) => (
            <PaginationDot
              key={item.id}
              index={index}
              bannerWidth={bannerWidth}
              scrollX={scrollX}
              activeColor={colors.primaryContainer}
              inactiveColor={colors.textSecondary}
              onPress={() => scrollToIndex(index)}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

interface HeroSlideProps {
  item: MangaItem;
  index: number;
  bannerWidth: number;
  bannerHeight: number;
  isWideWeb: boolean;
  isDesktop: boolean;
  scrollX: SharedValue<number>;
  reducedMotion: boolean;
  onPress: () => void;
  onHoverChange?: (hovered: boolean) => void;
}

function HeroSlide({
  item,
  index,
  bannerWidth,
  bannerHeight,
  isWideWeb,
  isDesktop,
  scrollX,
  reducedMotion,
  onPress,
  onHoverChange,
}: HeroSlideProps) {
  const colors = useTheme();

  const cardAnimatedStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { opacity: 1, transform: [{ scale: 1 }] };
    }
    const inputRange = [
      (index - 1) * bannerWidth,
      index * bannerWidth,
      (index + 1) * bannerWidth,
    ];
    const scale = interpolate(scrollX.get(), inputRange, [0.94, 1, 0.94], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.get(), inputRange, [0.72, 1, 0.72], Extrapolation.CLAMP);
    return {
      opacity,
      transform: [{ scale }],
    };
  }, [bannerWidth, index, reducedMotion]);

  const bgParallaxStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { transform: [{ translateX: 0 }, { scale: 1.08 }] };
    }
    const inputRange = [
      (index - 1) * bannerWidth,
      index * bannerWidth,
      (index + 1) * bannerWidth,
    ];
    const translateX = interpolate(scrollX.get(), inputRange, [-24, 0, 24], Extrapolation.CLAMP);
    return {
      transform: [{ translateX }, { scale: 1.08 }],
    };
  }, [bannerWidth, index, reducedMotion]);

  const fgParallaxStyle = useAnimatedStyle(() => {
    if (reducedMotion) {
      return { transform: [{ translateX: 0 }] };
    }
    const inputRange = [
      (index - 1) * bannerWidth,
      index * bannerWidth,
      (index + 1) * bannerWidth,
    ];
    const translateX = interpolate(scrollX.get(), inputRange, [16, 0, -16], Extrapolation.CLAMP);
    return {
      transform: [{ translateX }],
    };
  }, [bannerWidth, index, reducedMotion]);

  return (
    <View style={{ width: bannerWidth }}>
      <Animated.View style={[styles.cardOuter, cardAnimatedStyle]}>
        <Pressable
          onPress={onPress}
          onHoverIn={() => onHoverChange?.(true)}
          onHoverOut={() => onHoverChange?.(false)}
          style={({ pressed }) => [
            styles.card,
            { height: bannerHeight },
            pressed && styles.cardPressed,
          ]}>
          <Animated.View style={[styles.bgWrap, bgParallaxStyle]} pointerEvents="none">
            <Image
              source={{ uri: item.coverUrl }}
              style={styles.bgImage}
              contentFit="cover"
              blurRadius={Platform.OS === 'web' ? 14 : 18}
            />
          </Animated.View>

          <View style={styles.scrimTop} pointerEvents="none" />
          <View style={styles.scrimBottom} pointerEvents="none" />

          <Animated.View
            style={[
              styles.contentRow,
              isWideWeb && styles.contentRowWide,
              fgParallaxStyle,
            ]}>
            <View
              style={[
                styles.coverWrap,
                isDesktop
                  ? styles.coverWrapDesktop
                  : isWideWeb
                    ? styles.coverWrapTablet
                    : null,
              ]}>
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
                  <View style={[styles.featuredBadge, { backgroundColor: colors.primaryContainer }]}>
                    <Text style={[styles.featuredText, { color: colors.onPrimaryContainer }]}>
                      Spotlight
                    </Text>
                  </View>

                  <View style={styles.glassBadge}>
                    <Text numberOfLines={1} style={styles.glassBadgeText}>
                      {item.primaryGenre}
                    </Text>
                  </View>

                  {item.rating !== null ? (
                    <View style={styles.glassBadge}>
                      <MaterialIcons name="star" size={12} color="#FBBF24" />
                      <Text style={styles.glassBadgeText}>{item.rating.toFixed(1)}</Text>
                    </View>
                  ) : null}
                </View>

                <Text
                  numberOfLines={2}
                  style={[styles.title, isDesktop && styles.titleDesktop]}>
                  {item.title}
                </Text>
                <Text
                  numberOfLines={isWideWeb ? 3 : 2}
                  style={[styles.description, isWideWeb && styles.descriptionWide]}>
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
                <Text style={[styles.ctaText, { color: colors.onPrimaryContainer }]}>
                  Read Now
                </Text>
                <MaterialIcons name="arrow-forward" size={16} color={colors.onPrimaryContainer} />
              </Pressable>
            </View>
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

interface PaginationDotProps {
  index: number;
  bannerWidth: number;
  scrollX: SharedValue<number>;
  activeColor: string;
  inactiveColor: string;
  onPress: () => void;
}

function PaginationDot({
  index,
  bannerWidth,
  scrollX,
  activeColor,
  inactiveColor,
  onPress,
}: PaginationDotProps) {
  const dotStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * bannerWidth,
      index * bannerWidth,
      (index + 1) * bannerWidth,
    ];
    const width = interpolate(scrollX.get(), inputRange, [7, 24, 7], Extrapolation.CLAMP);
    const opacity = interpolate(scrollX.get(), inputRange, [0.35, 1, 0.35], Extrapolation.CLAMP);
    return {
      width,
      opacity,
    };
  }, [bannerWidth, index]);

  const activeOverlayStyle = useAnimatedStyle(() => {
    const inputRange = [
      (index - 1) * bannerWidth,
      index * bannerWidth,
      (index + 1) * bannerWidth,
    ];
    const opacity = interpolate(scrollX.get(), inputRange, [0, 1, 0], Extrapolation.CLAMP);
    return { opacity };
  }, [bannerWidth, index]);

  return (
    <Pressable onPress={onPress} hitSlop={8}>
      <Animated.View style={[styles.dotBase, { backgroundColor: inactiveColor }, dotStyle]}>
        <Animated.View
          style={[StyleSheet.absoluteFill, styles.dotActive, { backgroundColor: activeColor }, activeOverlayStyle]}
        />
      </Animated.View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 10,
  },
  stageWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  arrowBtn: {
    position: 'absolute',
    top: '50%',
    marginTop: -20,
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(15, 23, 42, 0.72)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  arrowLeft: {
    left: 12,
  },
  arrowRight: {
    right: 12,
  },
  arrowPressed: {
    opacity: 0.75,
  },
  scrollContent: {
    alignItems: 'center',
  },
  cardOuter: {
    width: '100%',
  },
  card: {
    height: 248,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    backgroundColor: '#080E1A',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.16,
        shadowRadius: 14,
      },
      android: {
        elevation: 4,
      },
      default: {},
    }),
  },
  cardPressed: {
    opacity: 0.96,
  },
  bgWrap: {
    ...StyleSheet.absoluteFill,
  },
  bgImage: {
    width: '100%',
    height: '100%',
  },
  scrimTop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8, 14, 26, 0.62)',
  },
  scrimBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '58%',
    backgroundColor: 'rgba(8, 14, 26, 0.36)',
  },
  contentRow: {
    flex: 1,
    flexDirection: 'row',
    padding: 16,
    gap: 14,
    alignItems: 'center',
  },
  contentRowWide: {
    paddingHorizontal: 56,
    paddingVertical: 24,
    gap: 24,
  },
  coverWrap: {
    width: 112,
    aspectRatio: 3 / 4,
    borderRadius: Radius.sm,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.22)',
    backgroundColor: '#121A2B',
  },
  coverWrapTablet: {
    width: 136,
    borderRadius: Radius.md,
  },
  coverWrapDesktop: {
    width: 176,
    borderRadius: Radius.md,
  },
  cover: {
    width: '100%',
    height: '100%',
  },
  details: {
    flex: 1,
    height: '100%',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  featuredBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  featuredText: {
    fontFamily: FontFamilies.bold,
    fontSize: 11,
  },
  glassBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  glassBadgeText: {
    fontFamily: FontFamilies.medium,
    fontSize: 11,
    color: '#F8FAFC',
  },
  title: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 18,
    lineHeight: 23,
    color: '#FFFFFF',
  },
  titleDesktop: {
    fontSize: 28,
    lineHeight: 34,
  },
  description: {
    fontFamily: FontFamilies.regular,
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(241, 245, 249, 0.85)',
    marginTop: 5,
  },
  descriptionWide: {
    fontSize: 14,
    lineHeight: 21,
    maxWidth: 680,
  },
  ctaButton: {
    minHeight: 42,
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
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dotBase: {
    height: 7,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  dotActive: {
    borderRadius: Radius.full,
  },
});
