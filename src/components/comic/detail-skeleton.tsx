import { StyleSheet, View } from 'react-native';

import { ShimmerBox } from '@/components/ui/shimmer-box';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function DetailSkeleton() {
  const colors = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.heroRow}>
        <ShimmerBox style={styles.cover} />
        <View style={styles.heroMeta}>
          <ShimmerBox style={styles.pill} />
          <ShimmerBox style={styles.titleLine} />
          <ShimmerBox style={styles.subLine} />
          <ShimmerBox style={styles.subLineSm} />
        </View>
      </View>

      <View style={[styles.synopsis, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ShimmerBox style={styles.lineFull} />
        <ShimmerBox style={styles.lineFull} />
        <ShimmerBox style={styles.subLine} />
      </View>

      <ShimmerBox style={styles.button} />
      <ShimmerBox style={styles.buttonSm} />

      <View style={styles.chapters}>
        {[0, 1, 2, 3].map((idx) => (
          <ShimmerBox key={idx} style={styles.chapterRow} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  heroRow: {
    flexDirection: 'row',
    gap: 16,
  },
  cover: {
    width: 132,
    aspectRatio: 2 / 3,
    borderRadius: Radius.md,
  },
  heroMeta: {
    flex: 1,
    gap: 10,
    paddingTop: 4,
  },
  pill: {
    width: 76,
    height: 22,
    borderRadius: Radius.full,
  },
  titleLine: {
    width: '92%',
    height: 24,
    borderRadius: 6,
  },
  subLine: {
    width: '65%',
    height: 15,
    borderRadius: 6,
  },
  subLineSm: {
    width: '48%',
    height: 14,
    borderRadius: 6,
  },
  synopsis: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 8,
  },
  lineFull: {
    width: '100%',
    height: 14,
    borderRadius: 6,
  },
  button: {
    width: '100%',
    height: 48,
    borderRadius: Radius.md,
  },
  buttonSm: {
    width: '100%',
    height: 44,
    borderRadius: Radius.md,
  },
  chapters: {
    gap: 10,
    marginTop: 4,
  },
  chapterRow: {
    height: 58,
    borderRadius: Radius.md,
  },
});
