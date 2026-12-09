import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const STITCH_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCa5a4NBlwvSCazOkv3bN492e-aNACpU82nBOdBNujwefAWk4Z7d4V1Ji031ZlhsqFS-CbW4XCZmVTnFM-fuMozjbAimdai3pohRJGGlaRogBrSXYgkxpjGn8TXfgLMLZ-yjq_OFB0nERTGdWVVyhBUHalb8Lz1fX93siIWsy8ZGFHK2EHJZlnmFq3i8RGvjeD91qe2bDPt8jaBPgpzbTBzQpntnFMcwWBc1jQ4UMGquuZ-JjuhqZpM6YT9fQMJtA';

interface HomeHeaderProps {
  onPressSearch: () => void;
  onPressProfile: () => void;
}

export function HomeHeader({ onPressSearch, onPressProfile }: HomeHeaderProps) {
  const colors = useTheme();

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

      <View style={styles.actionsRow}>
        <Pressable
          accessibilityLabel="Search comics"
          onPress={onPressSearch}
          style={({ pressed }) => [
            styles.iconButton,
            { backgroundColor: colors.surfaceLow },
            pressed && styles.pressed,
          ]}>
          <MaterialIcons name="search" size={22} color={colors.textSecondary} />
        </Pressable>

        <Pressable
          accessibilityLabel="User profile"
          onPress={onPressProfile}
          style={({ pressed }) => [
            styles.avatarButton,
            { borderColor: colors.primaryContainer, backgroundColor: colors.surfaceContainer },
            pressed && styles.pressed,
          ]}>
          <Image
            source={{ uri: STITCH_AVATAR_URL }}
            style={styles.avatarImage}
            contentFit="cover"
            transition={200}
          />
        </Pressable>
      </View>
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
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
