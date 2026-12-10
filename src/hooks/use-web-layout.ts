import { useSyncExternalStore } from 'react';
import { Platform, useWindowDimensions } from 'react-native';

const emptySubscribe = () => () => {};

export interface WebLayoutMetrics {
  isWeb: boolean;
  width: number;
  height: number;
  isTablet: boolean;
  isDesktop: boolean;
  isWideWeb: boolean;
  containerMaxWidth: number;
  horizontalPadding: number;
  exploreCols: number;
  libraryCols: number;
  recentlyUpdatedCols: number;
  trendingHomeCols: number;
}

export function useWebLayout(): WebLayoutMetrics {
  const { width: rawWidth, height: rawHeight } = useWindowDimensions();
  const isWeb = Platform.OS === 'web';
  const hasHydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const width = isWeb && !hasHydrated ? 0 : rawWidth;
  const height = isWeb && !hasHydrated ? 0 : rawHeight;
  const isTablet = isWeb && width >= 768;
  const isDesktop = isWeb && width >= 1024;
  const isWideWeb = isTablet;

  const exploreCols = !isWeb
    ? 2
    : width >= 1150
      ? 5
      : width >= 900
        ? 4
        : width >= 640
          ? 3
          : 2;

  const libraryCols = !isWeb ? 1 : width >= 1150 ? 3 : width >= 768 ? 2 : 1;

  const recentlyUpdatedCols = !isWeb
    ? 2
    : width >= 1024
      ? 5
      : width >= 640
        ? 3
        : 2;

  const trendingHomeCols = !isWeb ? 2 : width >= 1024 ? 5 : 3;

  return {
    isWeb,
    width,
    height,
    isTablet,
    isDesktop,
    isWideWeb,
    containerMaxWidth: 1280,
    horizontalPadding: isWideWeb ? 24 : 16,
    exploreCols,
    libraryCols,
    recentlyUpdatedCols,
    trendingHomeCols,
  };
}
