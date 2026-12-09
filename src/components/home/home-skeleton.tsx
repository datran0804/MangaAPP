import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function HomeSkeleton() {
  const colors = useTheme();
  const blockBg = colors.surfaceContainer;

  return (
    <View style={styles.container}>
      <View style={[styles.spotlight, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.spotlightCover, { backgroundColor: blockBg }]} />
        <View style={styles.spotlightRight}>
          <View style={[styles.pill, { backgroundColor: blockBg }]} />
          <View style={[styles.lineLg, { backgroundColor: blockBg }]} />
          <View style={[styles.lineSm, { backgroundColor: blockBg }]} />
          <View style={[styles.button, { backgroundColor: blockBg }]} />
        </View>
      </View>

      <View style={[styles.sectionTitle, { backgroundColor: blockBg }]} />
      <View style={styles.row}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={styles.continueItem}>
            <View style={[styles.continueCover, { backgroundColor: blockBg }]} />
            <View style={[styles.lineSm, { backgroundColor: blockBg }]} />
          </View>
        ))}
      </View>

      <View style={[styles.sectionTitle, { backgroundColor: blockBg }]} />
      <View style={styles.row}>
        {[0, 1].map((i) => (
          <View key={i} style={[styles.gridCard, { backgroundColor: colors.card }]}>
            <View style={[styles.gridCover, { backgroundColor: blockBg }]} />
            <View style={[styles.lineSm, { backgroundColor: blockBg }]} />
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
