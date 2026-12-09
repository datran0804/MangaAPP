import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function ReaderPlaceholderScreen() {
  const { chapterId, comicTitle, chapterLabel } = useLocalSearchParams<{
    chapterId: string;
    comicTitle?: string;
    chapterLabel?: string;
  }>();
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.background,
          paddingTop: Math.max(insets.top, 16),
          paddingBottom: Math.max(insets.bottom, 20),
        },
      ]}>
      <Pressable
        onPress={() => router.back()}
        style={({ pressed }) => [
          styles.backBtn,
          { backgroundColor: colors.card, borderColor: colors.border },
          pressed && styles.pressed,
        ]}>
        <MaterialIcons name="arrow-back-ios-new" size={18} color={colors.text} />
      </Pressable>

      <View style={styles.center}>
        <Text style={[styles.title, { color: colors.text }]}>
          {comicTitle ?? 'Comic Reader'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.primary }]}>
          {chapterLabel ?? `Chapter ${chapterId}`}
        </Text>
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          Trình đọc truyện (Comic Reader) với nền đọc solid, chuyển chương và tải trang từ MangaDex
          sẽ được triển khai ở Milestone 3.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    gap: 8,
  },
  title: {
    fontFamily: FontFamilies.bold,
    fontSize: 20,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: FontFamilies.semibold,
    fontSize: 15,
  },
  note: {
    fontFamily: FontFamilies.regular,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
  },
  pressed: {
    opacity: 0.75,
  },
});
