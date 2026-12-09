import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onPressAction?: () => void;
}

export function SectionHeader({ title, actionLabel, onPressAction }: SectionHeaderProps) {
  const colors = useTheme();

  return (
    <View style={styles.row}>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {actionLabel && onPressAction ? (
        <Pressable
          onPress={onPressAction}
          hitSlop={8}
          style={({ pressed }) => pressed && styles.pressed}>
          <Text style={[styles.action, { color: colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  title: {
    fontFamily: FontFamilies.bold,
    fontSize: 16,
    letterSpacing: -0.2,
  },
  action: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.7,
  },
});
