import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { ChapterItem } from '@/types/manga';

interface ChapterPickerModalProps {
  visible: boolean;
  chapters: ChapterItem[];
  activeChapterId: string;
  languageLabel?: string;
  sortOrder: 'asc' | 'desc';
  onToggleSort: () => void;
  onSelectChapter: (chapter: ChapterItem) => void;
  onClose: () => void;
}

export function ChapterPickerModal({
  visible,
  chapters,
  activeChapterId,
  languageLabel,
  sortOrder,
  onToggleSort,
  onSelectChapter,
  onClose,
}: ChapterPickerModalProps) {
  const colors = useTheme();
  const insets = useSafeAreaInsets();

  const headerTitle = languageLabel
    ? `Chapters • ${languageLabel} (${chapters.length})`
    : `Chapters (${chapters.length})`;

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: colors.card,
              paddingBottom: Math.max(insets.bottom, 16),
            },
          ]}
          onPress={(e) => e.stopPropagation()}>
          <View style={[styles.sheetHeader, { borderBottomColor: colors.border }]}>
            <Text numberOfLines={1} style={[styles.sheetTitle, { color: colors.text }]}>
              {headerTitle}
            </Text>

            <View style={styles.headerActions}>
              <Pressable
                onPress={onToggleSort}
                style={[styles.sortBtn, { backgroundColor: colors.surfaceLow }]}>
                <MaterialIcons name="swap-vert" size={16} color={colors.textSecondary} />
                <Text style={[styles.sortText, { color: colors.textSecondary }]}>
                  {sortOrder === 'asc' ? '1 → N' : 'N → 1'}
                </Text>
              </Pressable>

              <Pressable onPress={onClose} hitSlop={8}>
                <MaterialIcons name="close" size={22} color={colors.textSecondary} />
              </Pressable>
            </View>
          </View>

          <FlatList
            data={chapters}
            keyExtractor={(item) => item.id}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const isActive = item.id === activeChapterId;
              const num = item.chapter ? `Ch. ${item.chapter}` : 'Oneshot';
              const label = item.title ? `${num} — ${item.title}` : num;
              const metaParts = [item.translatedLanguage.toUpperCase(), item.scanlationGroup].filter(
                Boolean
              );

              return (
                <Pressable
                  onPress={() => onSelectChapter(item)}
                  style={[
                    styles.row,
                    {
                      backgroundColor: isActive ? colors.primaryFixed : colors.surfaceLow,
                    },
                  ]}>
                  <View style={styles.rowTextWrap}>
                    <View style={styles.rowTitleLine}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowText,
                          {
                            color: isActive ? colors.onPrimaryFixed : colors.text,
                            fontFamily: isActive ? FontFamilies.bold : FontFamilies.medium,
                          },
                        ]}>
                        {label}
                      </Text>
                      {item.externalUrl ? (
                        <View style={[styles.extBadge, { backgroundColor: colors.surfaceContainer }]}>
                          <Text style={[styles.extText, { color: colors.textSecondary }]}>
                            External
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    {metaParts.length > 0 ? (
                      <Text numberOfLines={1} style={[styles.metaText, { color: colors.textMuted }]}>
                        {metaParts.join(' • ')}
                      </Text>
                    ) : null}
                  </View>

                  {isActive ? (
                    <MaterialIcons name="check" size={18} color={colors.primary} />
                  ) : null}
                </Pressable>
              );
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    maxHeight: '72%',
    borderTopLeftRadius: Radius.lg,
    borderTopRightRadius: Radius.lg,
    overflow: 'hidden',
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  sheetTitle: {
    flex: 1,
    fontFamily: FontFamilies.bold,
    fontSize: 16,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
  },
  sortText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 11,
  },
  listContent: {
    padding: 14,
    gap: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radius.sm,
    gap: 10,
  },
  rowTextWrap: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowText: {
    flexShrink: 1,
    fontSize: 14,
  },
  extBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: Radius.full,
  },
  extText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 10,
  },
  metaText: {
    fontFamily: FontFamilies.regular,
    fontSize: 11,
  },
});
