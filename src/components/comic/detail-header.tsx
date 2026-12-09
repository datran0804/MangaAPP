import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

interface DetailHeaderProps {
  isBookmarked: boolean;
  onPressBack: () => void;
  onPressShare: () => void;
  onPressBookmark: () => void;
}

export function DetailHeader({
  isBookmarked,
  onPressBack,
  onPressShare,
  onPressBookmark,
}: DetailHeaderProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.wrapper,
        {
          paddingTop: Math.max(insets.top, 10) + 4,
        },
      ]}>
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surfaceGlass,
            borderColor: colors.border,
          },
        ]}>
        <Pressable
          accessibilityLabel="Go back"
          onPress={onPressBack}
          style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
          <MaterialIcons name="arrow-back-ios-new" size={19} color={colors.text} />
        </Pressable>

        <View style={styles.rightActions}>
          <Pressable
            accessibilityLabel="Share comic"
            onPress={onPressShare}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <MaterialIcons name="ios-share" size={20} color={colors.textSecondary} />
          </Pressable>

          <Pressable
            accessibilityLabel={isBookmarked ? 'Remove bookmark' : 'Bookmark comic'}
            onPress={onPressBookmark}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.pressed]}>
            <MaterialIcons
              name={isBookmarked ? 'bookmark' : 'bookmark-border'}
              size={22}
              color={isBookmarked ? colors.primaryContainer : colors.textSecondary}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingHorizontal: 12,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 8,
    paddingVertical: 6,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
      default: {},
    }),
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
});
