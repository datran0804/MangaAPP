import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
import { getAvatarSource, useAuth } from '@/context/auth-context';
import { useLibrary } from '@/context/library-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';

export default function ProfileScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isWideWeb, isDesktop, horizontalPadding } = useWebLayout();
  const { user, profile, syncError: authSyncError, updateProfile, uploadAvatar, signOut } = useAuth();
  const {
    bookmarkedIds,
    totalChaptersRead,
    topReadGenres,
    syncing,
    syncError: libSyncError,
    syncNow,
  } = useLibrary();
  const combinedSyncError = authSyncError || libSyncError;

  const [editOpen, setEditOpen] = useState(false);
  const [draftName, setDraftName] = useState(profile.displayName);
  const [draftUsername, setDraftUsername] = useState(profile.username);
  const [draftBio, setDraftBio] = useState(profile.bio);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  const openEditModal = () => {
    setDraftName(profile.displayName);
    setDraftUsername(profile.username);
    setDraftBio(profile.bio);
    setAvatarError(null);
    setEditOpen(true);
  };

  const handlePickAvatar = async () => {
    setAvatarError(null);
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setAvatarError('Bạn cần cấp quyền truy cập thư viện ảnh để đổi avatar.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
      base64: true,
    });

    if (result.canceled || !result.assets?.[0]) return;

    setUploadingAvatar(true);
    const res = await uploadAvatar(result.assets[0]);
    setUploadingAvatar(false);
    if (res.error) {
      setAvatarError(res.error);
    }
  };

  const saveEditModal = async () => {
    await updateProfile({
      displayName: draftName.trim() || profile.displayName,
      username: draftUsername.trim() || profile.username,
      bio: draftBio.trim(),
    });
    setEditOpen(false);
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          user ? (
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => {
                void syncNow();
              }}
              tintColor={colors.primaryContainer}
            />
          ) : undefined
        }
        contentContainerStyle={[
          styles.scrollContent,
          {
            maxWidth: isWideWeb ? 1152 : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingHorizontal: horizontalPadding,
            paddingTop: isWideWeb ? 24 : Math.max(insets.top, 12) + 8,
            paddingBottom: isWideWeb ? 48 : 112 + insets.bottom,
          },
        ]}>
        {/* Top Bar */}
        <View style={styles.topBar}>
          <Text style={[styles.pageTitle, { color: colors.text }]}>Profile</Text>
          <Pressable
            accessibilityLabel="Edit Profile"
            onPress={openEditModal}
            style={({ pressed }) => [
              styles.editBtn,
              { backgroundColor: colors.card, borderColor: colors.border },
              pressed && styles.pressed,
            ]}>
            <MaterialIcons name="edit" size={20} color={colors.textSecondary} />
          </Pressable>
        </View>

        <View style={isDesktop ? styles.desktopGrid : styles.mobileStack}>
          {/* 1. Profile Header & 3-Column Summary */}
          <View
            style={[
              styles.card,
              isDesktop && styles.leftColCard,
              { backgroundColor: colors.card, borderColor: colors.border },
            ]}>
          <View style={styles.avatarWrap}>
            <View style={[styles.avatarRing, { backgroundColor: colors.primaryFixed }]}>
              <Image
                source={getAvatarSource(profile.avatarUrl)}
                style={styles.avatar}
                contentFit="cover"
                transition={200}
              />
            </View>
            {user ? (
              <View style={[styles.verifiedBadge, { backgroundColor: colors.primaryContainer }]}>
                <MaterialIcons name="verified" size={14} color={colors.onPrimaryContainer} />
              </View>
            ) : null}
          </View>

          <Text style={[styles.displayName, { color: colors.text }]}>{profile.displayName}</Text>
          <Text style={[styles.username, { color: colors.textSecondary }]}>
            @{profile.username}
          </Text>
          {user?.email ? (
            <Text style={[styles.emailText, { color: colors.textMuted }]}>{user.email}</Text>
          ) : null}
          {profile.bio ? (
            <Text style={[styles.bio, { color: colors.textMuted }]}>{profile.bio}</Text>
          ) : null}

          {!user ? (
            <Pressable
              onPress={() => router.push('/auth' as never)}
              style={({ pressed }) => [
                styles.authCta,
                { backgroundColor: colors.primaryContainer },
                pressed && styles.pressed,
              ]}>
              <MaterialIcons name="login" size={18} color={colors.onPrimaryContainer} />
              <Text style={[styles.authCtaText, { color: colors.onPrimaryContainer }]}>
                Đăng nhập
              </Text>
            </Pressable>
          ) : null}

          {user && combinedSyncError ? (
            <View style={[styles.syncErrorBox, { backgroundColor: 'rgba(220, 38, 38, 0.10)' }]}>
              <Text style={styles.syncErrorText}>{combinedSyncError}</Text>
            </View>
          ) : null}

          <View style={[styles.summaryBar, { backgroundColor: colors.surfaceLow }]}>
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryVal, { color: colors.text }]}>{totalChaptersRead}</Text>
              <Text style={[styles.summaryLbl, { color: colors.textSecondary }]}>
                Chapters Read
              </Text>
            </View>
            <View style={[styles.summaryCol, styles.summaryMid, { borderColor: colors.border }]}>
              <Text style={[styles.summaryVal, { color: colors.text }]}>
                {bookmarkedIds.length}
              </Text>
              <Text style={[styles.summaryLbl, { color: colors.textSecondary }]}>Bookmarks</Text>
            </View>
            <View style={styles.summaryCol}>
              <Text style={[styles.summaryVal, { color: colors.primary }]}>
                {user ? 'Synced' : 'Local'}
              </Text>
              <Text style={[styles.summaryLbl, { color: colors.textSecondary }]}>Status</Text>
            </View>
          </View>
        </View>

          <View style={isDesktop ? styles.rightColStack : styles.mobileStack}>
            {/* 2. Favorite Genres */}
        <View style={styles.section}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Favorite Genres</Text>
            <Text style={[styles.sectionSub, { color: colors.textMuted }]}>
              Tự động đề xuất từ truyện bạn hay đọc & lưu
            </Text>
          </View>
          {topReadGenres.length > 0 ? (
            <View style={styles.genresWrap}>
              {topReadGenres.map(({ genre }) => (
                <View
                  key={genre}
                  style={[styles.genreChip, { backgroundColor: colors.primaryFixed }]}>
                  <Text style={[styles.genreText, { color: colors.onPrimaryFixed }]}>{genre}</Text>
                </View>
              ))}
            </View>
          ) : (
            <View
              style={[
                styles.emptyGenreCard,
                { backgroundColor: colors.surfaceLow, borderColor: colors.border },
              ]}>
              <Text style={[styles.emptyGenreText, { color: colors.textSecondary }]}>
                Đọc hoặc lưu vài bộ truyện để hệ thống tự động nhận diện thể loại bạn thích.
              </Text>
            </View>
          )}
        </View>

        {/* 3. Reading Preferences */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Reading Preferences</Text>
          <View
            style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={[styles.groupItem, { borderBottomColor: colors.border }]}>
              <View style={styles.groupLabelRow}>
                <MaterialIcons name="chrome-reader-mode" size={20} color={colors.primary} />
                <Text style={[styles.groupLabel, { color: colors.text }]}>Reading Mode</Text>
              </View>
              <View style={[styles.segmented, { backgroundColor: colors.surfaceLow }]}>
                {(
                  [
                    { key: 'webtoon', label: 'Vertical Webtoon' },
                    { key: 'manga', label: 'Page-by-Page' },
                  ] as const
                ).map((item) => {
                  const active = profile.readerMode === item.key;
                  return (
                    <Pressable
                      key={item.key}
                      onPress={() => updateProfile({ readerMode: item.key })}
                      style={[styles.segBtn, active && { backgroundColor: colors.card }]}>
                      <Text
                        style={[
                          styles.segText,
                          {
                            color: active ? colors.primary : colors.textSecondary,
                            fontFamily: active ? FontFamilies.semibold : FontFamilies.medium,
                          },
                        ]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.switchRow}>
              <View style={styles.groupLabelRow}>
                <MaterialIcons name="visibility-off" size={20} color={colors.primary} />
                <View>
                  <Text style={[styles.groupLabel, { color: colors.text }]}>Auto-hide Toolbar</Text>
                  <Text style={[styles.groupSub, { color: colors.textMuted }]}>
                    Hide controls while reading
                  </Text>
                </View>
              </View>
              <Switch
                value={profile.autoHideToolbar}
                onValueChange={(val) => {
                  void updateProfile({ autoHideToolbar: val });
                }}
                trackColor={{ false: colors.surfaceContainer, true: colors.primaryContainer }}
              />
            </View>
          </View>
        </View>

        {/* 4. Appearance */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
          <View
            style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.groupItem}>
              <View style={styles.groupLabelRow}>
                <MaterialIcons name="contrast" size={20} color={colors.primary} />
                <Text style={[styles.groupLabel, { color: colors.text }]}>App Theme</Text>
              </View>
              <View style={[styles.segmented, { backgroundColor: colors.surfaceLow }]}>
                {(['light', 'dark', 'system'] as const).map((t) => {
                  const active = profile.appTheme === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => updateProfile({ appTheme: t })}
                      style={[styles.segBtn, active && { backgroundColor: colors.card }]}>
                      <Text
                        style={[
                          styles.segText,
                          {
                            color: active ? colors.primary : colors.textSecondary,
                            fontFamily: active ? FontFamilies.semibold : FontFamilies.medium,
                          },
                        ]}>
                        {t.charAt(0).toUpperCase() + t.slice(1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>
        </View>

        {/* 5. Account */}
        {user ? (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
            <View
              style={[styles.groupCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
              <Pressable onPress={signOut} style={styles.menuRow}>
                <View style={styles.groupLabelRow}>
                  <MaterialIcons name="logout" size={20} color="#DC2626" />
                  <Text style={[styles.groupLabel, { color: '#DC2626' }]}>Sign Out</Text>
                </View>
                <MaterialIcons name="chevron-right" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
          </View>
        ) : null}
          </View>
        </View>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditOpen(false)}>
          <Pressable
            style={[styles.modalCard, { backgroundColor: colors.card }]}
            onPress={(e) => e.stopPropagation()}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Chỉnh sửa hồ sơ</Text>

            <View style={styles.modalAvatarRow}>
              <Image
                source={getAvatarSource(profile.avatarUrl)}
                style={[styles.modalAvatar, { backgroundColor: colors.surfaceContainer }]}
                contentFit="cover"
              />
              <Pressable
                disabled={uploadingAvatar}
                onPress={handlePickAvatar}
                style={({ pressed }) => [
                  styles.pickAvatarBtn,
                  { backgroundColor: colors.primaryFixed },
                  pressed && styles.pressed,
                ]}>
                {uploadingAvatar ? (
                  <ActivityIndicator size="small" color={colors.onPrimaryFixed} />
                ) : (
                  <MaterialIcons name="photo-library" size={18} color={colors.onPrimaryFixed} />
                )}
                <Text style={[styles.pickAvatarText, { color: colors.onPrimaryFixed }]}>
                  {uploadingAvatar ? 'Đang tải lên...' : 'Chọn ảnh từ thư viện'}
                </Text>
              </Pressable>
            </View>
            {avatarError ? <Text style={styles.avatarError}>{avatarError}</Text> : null}

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Tên hiển thị</Text>
            <TextInput
              value={draftName}
              onChangeText={setDraftName}
              style={[
                styles.input,
                { backgroundColor: colors.surfaceLow, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Username</Text>
            <TextInput
              value={draftUsername}
              onChangeText={setDraftUsername}
              autoCapitalize="none"
              style={[
                styles.input,
                { backgroundColor: colors.surfaceLow, borderColor: colors.border, color: colors.text },
              ]}
            />

            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Bio</Text>
            <TextInput
              value={draftBio}
              onChangeText={setDraftBio}
              placeholder="Giới thiệu ngắn..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                { backgroundColor: colors.surfaceLow, borderColor: colors.border, color: colors.text },
              ]}
            />

            <View style={styles.modalActions}>
              <Pressable
                onPress={() => setEditOpen(false)}
                style={[styles.modalBtn, { backgroundColor: colors.surfaceLow }]}>
                <Text style={[styles.modalBtnText, { color: colors.textSecondary }]}>Hủy</Text>
              </Pressable>
              <Pressable
                onPress={saveEditModal}
                style={[styles.modalBtn, { backgroundColor: colors.primaryContainer }]}>
                <Text style={[styles.modalBtnText, { color: colors.onPrimaryContainer }]}>Lưu</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, gap: 20 },
  mobileStack: { gap: 20 },
  desktopGrid: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  leftColCard: {
    width: 340,
  },
  rightColStack: {
    flex: 1,
    gap: 20,
    minWidth: 0,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 22,
  },
  editBtn: {
    width: 40,
    height: 40,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 18,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.06,
        shadowRadius: 8,
      },
      android: { elevation: 2 },
      default: {},
    }),
  },
  avatarWrap: { position: 'relative', marginBottom: 10 },
  avatarRing: {
    width: 88,
    height: 88,
    borderRadius: Radius.full,
    padding: 3,
  },
  avatar: { width: '100%', height: '100%', borderRadius: Radius.full },
  verifiedBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 24,
    height: 24,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  displayName: { fontFamily: FontFamilies.bold, fontSize: 18 },
  username: { fontFamily: FontFamilies.medium, fontSize: 13, marginTop: 2 },
  emailText: { fontFamily: FontFamilies.regular, fontSize: 12, marginTop: 2 },
  bio: { fontFamily: FontFamilies.regular, fontSize: 12, marginTop: 6, textAlign: 'center' },
  syncErrorBox: {
    width: '100%',
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
  },
  syncErrorText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    color: '#DC2626',
    textAlign: 'center',
  },
  authCta: {
    marginTop: 14,
    minHeight: 42,
    paddingHorizontal: 18,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  authCtaText: { fontFamily: FontFamilies.bold, fontSize: 13 },
  summaryBar: {
    width: '100%',
    flexDirection: 'row',
    borderRadius: Radius.md,
    paddingVertical: 12,
    marginTop: 16,
  },
  summaryCol: { flex: 1, alignItems: 'center' },
  summaryMid: { borderLeftWidth: StyleSheet.hairlineWidth, borderRightWidth: StyleSheet.hairlineWidth },
  summaryVal: { fontFamily: FontFamilies.bold, fontSize: 16 },
  summaryLbl: { fontFamily: FontFamilies.medium, fontSize: 11, marginTop: 2 },
  section: { gap: 10 },
  sectionTitle: { fontFamily: FontFamilies.bold, fontSize: 15, paddingHorizontal: 2 },
  sectionSub: { fontFamily: FontFamilies.regular, fontSize: 12, paddingHorizontal: 2, marginTop: 2 },
  genresWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  genreChip: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: Radius.full },
  genreText: { fontFamily: FontFamilies.semibold, fontSize: 12 },
  emptyGenreCard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
  },
  emptyGenreText: { fontFamily: FontFamilies.regular, fontSize: 12, lineHeight: 18 },
  groupCard: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  groupItem: { padding: 14, gap: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  groupLabelRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  groupLabel: { fontFamily: FontFamilies.semibold, fontSize: 14 },
  groupSub: { fontFamily: FontFamilies.regular, fontSize: 11 },
  segmented: { flexDirection: 'row', borderRadius: Radius.sm, padding: 4, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 8, borderRadius: Radius.sm - 2, alignItems: 'center' },
  segText: { fontSize: 12 },
  switchRow: {
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuRow: {
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  pressed: { opacity: 0.8 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { borderRadius: Radius.md, padding: 18, gap: 10 },
  modalTitle: { fontFamily: FontFamilies.bold, fontSize: 17, marginBottom: 4 },
  modalAvatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  modalAvatar: {
    width: 60,
    height: 60,
    borderRadius: Radius.full,
  },
  pickAvatarBtn: {
    flex: 1,
    minHeight: 42,
    borderRadius: Radius.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 12,
  },
  pickAvatarText: {
    fontFamily: FontFamilies.semibold,
    fontSize: 13,
  },
  avatarError: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    color: '#DC2626',
  },
  inputLabel: { fontFamily: FontFamilies.semibold, fontSize: 12 },
  input: {
    minHeight: 42,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontFamily: FontFamilies.regular,
    fontSize: 14,
  },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 8 },
  modalBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBtnText: { fontFamily: FontFamilies.bold, fontSize: 14 },
});
