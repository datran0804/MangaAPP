import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ReaderPageImageProps {
  uri: string;
  pageNumber: number;
  width: number;
  mode?: 'webtoon' | 'manga';
  viewportHeight?: number;
  onPressPage: () => void;
  onHeightChange?: (height: number) => void;
}

export function ReaderPageImage({
  uri,
  pageNumber,
  width,
  mode = 'webtoon',
  viewportHeight,
  onPressPage,
  onHeightChange,
}: ReaderPageImageProps) {
  const colors = useTheme();
  const [aspectRatio, setAspectRatio] = useState(0.7);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  const computedHeight =
    mode === 'manga'
      ? Math.max(320, viewportHeight ?? 600)
      : Math.max(240, Math.round(width / aspectRatio));

  useEffect(() => {
    if (mode === 'webtoon') {
      onHeightChange?.(computedHeight);
    }
  }, [computedHeight, mode, onHeightChange]);

  return (
    <Pressable
      onPress={onPressPage}
      style={[styles.container, { width, height: computedHeight }]}>
      {!loaded && !failed ? (
        <View style={styles.placeholder}>
          <Text style={[styles.placeholderText, { color: colors.textMuted }]}>
            Page {pageNumber}
          </Text>
        </View>
      ) : null}

      {failed ? (
        <Pressable
          onPress={() => {
            setFailed(false);
            setLoaded(false);
            setRetryKey((k) => k + 1);
          }}
          style={styles.errorBox}>
          <Text style={[styles.errorText, { color: colors.textSecondary }]}>
            Không tải được trang {pageNumber}. Chạm để thử lại.
          </Text>
        </Pressable>
      ) : (
        <Image
          key={`${uri}-${retryKey}`}
          source={{ uri }}
          style={styles.image}
          contentFit="contain"
          transition={150}
          onLoad={(e) => {
            setLoaded(true);
            const w = e.source?.width;
            const h = e.source?.height;
            if (w && h && h > 0) {
              setAspectRatio(w / h);
            }
          }}
          onError={() => setFailed(true)}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
  },
  errorBox: {
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
    textAlign: 'center',
  },
});
