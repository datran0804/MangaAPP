import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FontFamilies, Radius } from '@/constants/theme';
import { useAuth } from '@/context/auth-context';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';

export default function AuthScreen() {
  const colors = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { signIn, signUp, isConfigured } = useAuth();
  const { isWideWeb } = useWebLayout();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleSubmit = async () => {
    setErrorMsg(null);
    setInfoMsg(null);
    if (!email.trim() || !password) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mật khẩu.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await signIn(email, password);
        if (res.error) {
          setErrorMsg(res.error);
        } else {
          router.back();
        }
      } else {
        const res = await signUp(email, password, displayName);
        if (res.error) {
          setErrorMsg(res.error);
        } else if (res.needsVerification) {
          setInfoMsg('Đăng ký thành công! Vui lòng kiểm tra email để xác nhận tài khoản.');
        } else {
          router.back();
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          {
            maxWidth: isWideWeb ? 460 : undefined,
            width: '100%',
            alignSelf: 'center',
            paddingTop: isWideWeb ? 40 : Math.max(insets.top, 14),
            paddingBottom: Math.max(insets.bottom, 24),
          },
        ]}
        keyboardShouldPersistTaps="handled">
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <MaterialIcons name="arrow-back-ios-new" size={18} color={colors.text} />
        </Pressable>

        <View style={styles.brandBlock}>
          <View style={[styles.logoBox, { backgroundColor: colors.primaryContainer }]}>
            <MaterialIcons name="auto-stories" size={26} color={colors.onPrimaryContainer} />
          </View>
          <Text style={[styles.title, { color: colors.text }]}>MangaApp Account</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Đồng bộ tủ truyện, lịch sử đọc và hồ sơ cá nhân trên mọi thiết bị.
          </Text>
        </View>

        {!isConfigured ? (
          <View
            style={[
              styles.noticeCard,
              { backgroundColor: colors.primaryFixed, borderColor: colors.primaryContainer },
            ]}>
            <Text style={[styles.noticeTitle, { color: colors.onPrimaryFixed }]}>
              Chưa kết nối Supabase (.env)
            </Text>
            <Text style={[styles.noticeText, { color: colors.onPrimaryFixed }]}>
              Tạo project miễn phí tại supabase.com, chạy file supabase/schema.sql trong SQL Editor,
              rồi điền EXPO_PUBLIC_SUPABASE_URL và EXPO_PUBLIC_SUPABASE_ANON_KEY vào file .env.
            </Text>
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <View style={[styles.segmented, { backgroundColor: colors.surfaceLow }]}>
            <Pressable
              onPress={() => {
                setMode('signin');
                setErrorMsg(null);
              }}
              style={[
                styles.segBtn,
                mode === 'signin' && { backgroundColor: colors.card },
              ]}>
              <Text
                style={[
                  styles.segText,
                  {
                    color: mode === 'signin' ? colors.primary : colors.textSecondary,
                    fontFamily: mode === 'signin' ? FontFamilies.bold : FontFamilies.medium,
                  },
                ]}>
                Đăng nhập
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setMode('signup');
                setErrorMsg(null);
              }}
              style={[
                styles.segBtn,
                mode === 'signup' && { backgroundColor: colors.card },
              ]}>
              <Text
                style={[
                  styles.segText,
                  {
                    color: mode === 'signup' ? colors.primary : colors.textSecondary,
                    fontFamily: mode === 'signup' ? FontFamilies.bold : FontFamilies.medium,
                  },
                ]}>
                Đăng ký
              </Text>
            </Pressable>
          </View>

          {mode === 'signup' ? (
            <View style={styles.field}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>Tên hiển thị</Text>
              <TextInput
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Sora Takahashi"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.surfaceLow,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
          ) : null}

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Email</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholder="reader@example.com"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>Mật khẩu</Text>
            <TextInput
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              placeholder="••••••••"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceLow,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
          </View>

          {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}
          {infoMsg ? <Text style={[styles.infoText, { color: colors.primary }]}>{infoMsg}</Text> : null}

          <Pressable
            onPress={handleSubmit}
            disabled={submitting}
            style={({ pressed }) => [
              styles.submitBtn,
              { backgroundColor: colors.primaryContainer },
              pressed && styles.pressed,
            ]}>
            {submitting ? (
              <ActivityIndicator size="small" color={colors.onPrimaryContainer} />
            ) : (
              <Text style={[styles.submitText, { color: colors.onPrimaryContainer }]}>
                {mode === 'signin' ? 'Đăng nhập' : 'Tạo tài khoản'}
              </Text>
            )}
          </Pressable>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 18,
    gap: 20,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandBlock: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  logoBox: {
    width: 52,
    height: 52,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontFamily: FontFamilies.extrabold,
    fontSize: 22,
  },
  subtitle: {
    fontFamily: FontFamilies.regular,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  noticeCard: {
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: 14,
    gap: 4,
  },
  noticeTitle: {
    fontFamily: FontFamilies.bold,
    fontSize: 13,
  },
  noticeText: {
    fontFamily: FontFamilies.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  card: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 14,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: Radius.sm,
    padding: 4,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.sm - 2,
    alignItems: 'center',
  },
  segText: {
    fontSize: 13,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: FontFamilies.semibold,
    fontSize: 12,
  },
  input: {
    minHeight: 44,
    borderRadius: Radius.sm,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 12,
    fontFamily: FontFamilies.regular,
    fontSize: 14,
  },
  errorText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
    color: '#DC2626',
  },
  infoText: {
    fontFamily: FontFamilies.medium,
    fontSize: 12,
  },
  submitBtn: {
    minHeight: 48,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: {
    fontFamily: FontFamilies.bold,
    fontSize: 15,
  },
  pressed: {
    opacity: 0.85,
  },
});
