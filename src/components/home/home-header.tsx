import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { getAvatarSource, useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';

interface HomeHeaderProps {
  onPressProfile: () => void;
}

export function HomeHeader({ onPressProfile }: HomeHeaderProps) {
  const colors = useTheme();
  const { profile } = useAuth();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surfaceGlass,
          borderColor: colors.border,
        },
      ]}>
      <View style={styles.brandRow}>
        <View style={[styles.logoBox, { backgroundColor: colors.primaryContainer }]}>
          <MaterialIcons name="auto-stories" size={18} color={colors.onPrimaryContainer} />
        </View>
        <Text style={[styles.brandTitle, { color: colors.text }]}>MangaApp</Text>
      </View>

      <Pressable
        accessibilityLabel="User profile"
        onPress={onPressProfile}
        style={({ pressed }) => [
          styles.avatarButton,
          { borderColor: colors.primaryContainer, backgroundColor: colors.surfaceContainer },
          pressed && styles.pressed,
        ]}>
        <Image
          source={getAvatarSource(profile.avatarUrl)}
          style={styles.avatarImage}
          contentFit="cover"
          transition={200}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: {
        elevation: 2,
      },
      default: {},
    }),
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    width: 32,
    height: 32,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 18,
    letterSpacing: -0.3,
  },
  avatarButton: {
    width: 38,
    height: 38,
    borderRadius: Radius.full,
    borderWidth: 2,
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  pressed: {
    opacity: 0.75,
    transform: [{ scale: 0.96 }],
  },
});
