import { StyleSheet, View } from 'react-native';

import { ShimmerBox } from '@/components/ui/shimmer-box';
import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function HomeSkeleton() {
  const colors = useTheme();

  return (
    <View style={styles.container}>
      <View style={[styles.spotlight, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <ShimmerBox style={styles.spotlightCover} />
        <View style={styles.spotlightRight}>
          <ShimmerBox style={styles.pill} />
          <ShimmerBox style={styles.lineLg} />
          <ShimmerBox style={styles.lineSm} />
          <ShimmerBox style={styles.button} />
        </View>
      </View>

      <ShimmerBox style={styles.sectionTitle} />
      <View style={styles.row}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.continueItem}>
            <ShimmerBox style={styles.continueCover} />
            <ShimmerBox style={styles.lineSm} />
          </View>
        ))}
      </View>

      <ShimmerBox style={styles.sectionTitle} />
      <View style={styles.row}>
        {[0, 1].map((i) => (
          <View key={i} style={[styles.gridCard, { backgroundColor: colors.card }]}>
            <ShimmerBox style={styles.gridCover} />
            <ShimmerBox style={styles.lineSm} />
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 20,
  },
  spotlight: {
    flexDirection: 'row',
    gap: 14,
    padding: 16,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  spotlightCover: {
    width: 120,
    aspectRatio: 3 / 4,
    borderRadius: Radius.sm,
  },
  spotlightRight: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 8,
  },
  pill: {
    width: 72,
    height: 20,
    borderRadius: Radius.full,
  },
  lineLg: {
    width: '90%',
    height: 20,
    borderRadius: 6,
  },
  lineSm: {
    width: '70%',
    height: 14,
    borderRadius: 6,
  },
  button: {
    width: '100%',
    height: 44,
    borderRadius: Radius.sm,
  },
  sectionTitle: {
    width: 140,
    height: 18,
    borderRadius: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  continueItem: {
    width: 112,
    gap: 8,
  },
  continueCover: {
    width: '100%',
    aspectRatio: 3 / 4,
    borderRadius: Radius.md,
  },
  gridCard: {
    flex: 1,
    padding: 10,
    borderRadius: Radius.md,
    gap: 8,
  },
  gridCover: {
    width: '100%',
    aspectRatio: 4 / 5,
    borderRadius: Radius.sm,
  },
});
