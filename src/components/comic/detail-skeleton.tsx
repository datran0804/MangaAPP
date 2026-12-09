import { StyleSheet, View } from 'react-native';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function DetailSkeleton() {
  const colors = useTheme();
  const blockBg = colors.surfaceContainer;

  return (
    <View style={styles.container}>
      <View style={styles.heroRow}>
        <View style={[styles.cover, { backgroundColor: blockBg }]} />
        <View style={styles.heroMeta}>
          <View style={[styles.pill, { backgroundColor: blockBg }]} />
          <View style={[styles.titleLine, { backgroundColor: blockBg }]} />
          <View style={[styles.subLine, { backgroundColor: blockBg }]} />
          <View style={[styles.subLineSm, { backgroundColor: blockBg }]} />
        </View>
      </View>

      <View style={[styles.synopsis, { backgroundColor: colors.card, borderColor: colors.border }]}>
        <View style={[styles.lineFull, { backgroundColor: blockBg }]} />
        <View style={[styles.lineFull, { backgroundColor: blockBg }]} />
        <View style={[styles.subLine, { backgroundColor: blockBg }]} />
      </View>

      <View style={[styles.button, { backgroundColor: blockBg }]} />
      <View style={[styles.buttonSm, { backgroundColor: blockBg }]} />

      <View style={styles.chapters}>
        {[0, 1, 2, 3].map((idx) => (
          <View key={idx} style={[styles.chapterRow, { backgroundColor: colors.card }]} />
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
