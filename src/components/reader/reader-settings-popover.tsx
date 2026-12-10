import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface ReaderSettingsPopoverProps {
  visible: boolean;
  readerMode: 'webtoon' | 'manga';
  quality: 'dataSaver' | 'data';
  tapToHide: boolean;
  onToggleReaderMode: () => void;
  onToggleQuality: () => void;
  onToggleTapToHide: () => void;
  onClose: () => void;
}

export function ReaderSettingsPopover({
  visible,
  readerMode,
  quality,
  tapToHide,
  onToggleReaderMode,
  onToggleQuality,
  onToggleTapToHide,
  onClose,
}: ReaderSettingsPopoverProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();

  if (!visible) return null;

  return (
    <View
      style={[
        styles.popover,
        {
          top: Math.max(insets.top, 10) + 66,
          backgroundColor: colors.card,
          borderColor: colors.border,
        },
      ]}>
      <View style={styles.header}>
        <Text style={[styles.headerTitle, { color: colors.textMuted }]}>DISPLAY</Text>
        <Pressable onPress={onClose} hitSlop={8}>
          <MaterialIcons name="close" size={18} color={colors.textSecondary} />
        </Pressable>
      </View>

      <Pressable onPress={onToggleReaderMode} style={styles.settingRow}>
        <Text style={[styles.settingText, { color: colors.text }]}>Reading Mode</Text>
        <Text style={[styles.settingValue, { color: colors.primary }]}>
          {readerMode === 'webtoon' ? 'Vertical Webtoon' : 'Page-by-Page'}
        </Text>
      </Pressable>

      <Pressable onPress={onToggleQuality} style={styles.settingRow}>
        <Text style={[styles.settingText, { color: colors.text }]}>Image Quality</Text>
        <Text style={[styles.settingValue, { color: colors.primary }]}>
          {quality === 'dataSaver' ? 'Data Saver' : 'HD Original'}
        </Text>
      </Pressable>

      <Pressable onPress={onToggleTapToHide} style={styles.settingRow}>
        <Text style={[styles.settingText, { color: colors.text }]}>Tap to Hide Bars</Text>
        <Text style={[styles.settingValue, { color: tapToHide ? colors.primary : colors.textMuted }]}>
          {tapToHide ? 'On' : 'Off'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  popover: {
    position: 'absolute',
    right: 14,
    zIndex: 40,
    width: 268,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    gap: 12,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.18,
        shadowRadius: 16,
      },
      android: {
        elevation: 8,
      },
      default: {},
    }),
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  settingText: {
    fontFamily: FontFamilies.medium,
    fontSize: 13,
  },
  settingValue: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
});
