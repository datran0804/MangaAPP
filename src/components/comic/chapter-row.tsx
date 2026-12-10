import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { FontFamilies, Radius } from '@/constants/theme';
import { useResolvedColorScheme, useTheme } from '@/hooks/use-theme';
import type { ChapterItem } from '@/types/manga';

interface ChapterRowProps {
  chapter: ChapterItem;
  isLastRead: boolean;
  isRead: boolean;
  onPress: () => void;
}

function formatChapterLabel(chapter: ChapterItem): string {
  const num = chapter.chapter ? `Ch. ${chapter.chapter}` : 'Oneshot';
  return chapter.title ? `${num} — ${chapter.title}` : num;
}

function formatPublishDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function ChapterRow({ chapter, isLastRead, isRead, onPress }: ChapterRowProps) {
  const colors = useTheme();
  const scheme = useResolvedColorScheme();
  const isDark = scheme === 'dark';

  const rowBg = isLastRead
    ? isDark
      ? 'rgba(34, 184, 207, 0.16)'
      : 'rgba(161, 239, 255, 0.35)'
    : isRead
      ? colors.surfaceLow
      : colors.card;

  const metaParts = [
    formatPublishDate(chapter.publishAt),
    chapter.translatedLanguage.toUpperCase(),
    chapter.scanlationGroup,
  ].filter(Boolean);

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: rowBg,
          borderColor: isLastRead ? colors.primaryContainer : colors.border,
        },
        pressed && styles.pressed,
      ]}>
      <View style={styles.left}>
        {isLastRead ? (
          <MaterialIcons name="bookmark" size={18} color={colors.primary} />
        ) : isRead ? (
          <MaterialIcons name="check-circle-outline" size={18} color={colors.textMuted} />
        ) : (
          <View style={[styles.unreadDot, { backgroundColor: colors.primaryContainer }]} />
        )}

        <View style={styles.textWrap}>
          <View style={styles.titleRow}>
            <Text
              numberOfLines={1}
              style={[
                styles.title,
                {
                  color: isLastRead
                    ? colors.onPrimaryFixed
                    : isRead
                      ? colors.textSecondary
                      : colors.text,
                  fontFamily: isRead && !isLastRead ? FontFamilies.medium : FontFamilies.bold,
                },
              ]}>
              {formatChapterLabel(chapter)}
            </Text>

            {isLastRead ? (
              <View style={[styles.lastReadPill, { backgroundColor: colors.primaryContainer }]}>
                <Text style={[styles.lastReadText, { color: colors.onPrimaryContainer }]}>
                  Last Read
                </Text>
              </View>
            ) : null}

            {chapter.externalUrl ? (
              <View style={[styles.externalPill, { backgroundColor: colors.surfaceContainer }]}>
                <Text style={[styles.externalText, { color: colors.textSecondary }]}>External</Text>
              </View>
            ) : null}
          </View>

          <Text numberOfLines={1} style={[styles.meta, { color: colors.textMuted }]}>
            {metaParts.join(' • ')}
          </Text>
        </View>
      </View>

      <MaterialIcons
        name={chapter.externalUrl ? 'open-in-new' : 'chevron-right'}
        size={18}
        color={isLastRead ? colors.primary : colors.textMuted}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 10,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.04,
        shadowRadius: 4,
      },
      android: {
        elevation: 1,
      },
      default: {},
    }),
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  left: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minWidth: 0,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
    marginHorizontal: 5,
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    flexShrink: 1,
    fontSize: 14,
  },
  lastReadPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  lastReadText: {
    fontFamily: FontFamilies.bold,
    fontSize: 10,
  },
  externalPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  externalText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 10,
  },
  meta: {
    fontFamily: FontFamilies.regular,
    fontSize: 11,
  },
});
