import AsyncStorage from '@react-native-async-storage/async-storage';
import type { Session, User } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { Platform } from 'react-native';

import { isSupabaseConfigured, supabase } from '@/lib/supabase';

const GUEST_PROFILE_KEY = 'mangaapp:guest_profile_v1';

export const DEFAULT_AVATAR_URL =
  'https://lh3.googleusercontent.com/aida-public/AB6AXuCa5a4NBlwvSCazOkv3bN492e-aNACpU82nBOdBNujwefAWk4Z7d4V1Ji031ZlhsqFS-CbW4XCZmVTnFM-fuMozjbAimdai3pohRJGGlaRogBrSXYgkxpjGn8TXfgLMLZ-yjq_OFB0nERTGdWVVyhBUHalb8Lz1fX93siIWsy8ZGFHK2EHJZlnmFq3i8RGvjeD91qe2bDPt8jaBPgpzbTBzQpntnFMcwWBc1jQ4UMGquuZ-JjuhqZpM6YT9fQMJtA';

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  favoriteGenres: string[];
  readerMode: 'webtoon' | 'manga';
  autoHideToolbar: boolean;
  appTheme: 'light' | 'dark' | 'system';
}

const DEFAULT_PROFILE: UserProfile = {
  id: 'guest',
  username: 'guest_reader',
  displayName: 'Guest Reader',
  avatarUrl: DEFAULT_AVATAR_URL,
  bio: '',
  favoriteGenres: ['Action', 'Sci-Fi', 'Fantasy'],
  readerMode: 'webtoon',
  autoHideToolbar: true,
  appTheme: 'system',
};

function buildFallbackProfile(authUser: User): UserProfile {
  const emailHandle = authUser.email?.split('@')[0] || 'reader';
  const metaName = (authUser.user_metadata?.display_name as string | undefined)?.trim();
  return {
    ...DEFAULT_PROFILE,
    id: authUser.id,
    username: emailHandle,
    displayName: metaName || emailHandle,
  };
}

function decodeBase64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/^data:[^;]+;base64,/, '').replace(/[^A-Za-z0-9+/=]/g, '');
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const len = clean.length;
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const bytes = new Uint8Array((len * 3) / 4 - padding);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const e1 = chars.indexOf(clean[i]);
    const e2 = chars.indexOf(clean[i + 1]);
    const e3 = chars.indexOf(clean[i + 2]);
    const e4 = chars.indexOf(clean[i + 3]);
    const n = (e1 << 18) | (e2 << 12) | ((e3 & 63) << 6) | (e4 & 63);
    bytes[p++] = (n >> 16) & 255;
    if (e3 !== -1 && clean[i + 2] !== '=') bytes[p++] = (n >> 8) & 255;
    if (e4 !== -1 && clean[i + 3] !== '=') bytes[p++] = n & 255;
  }
  return bytes;
}

interface AuthContextValue {
  user: User | null;
  session: Session | null;
  profile: UserProfile;
  loading: boolean;
  isConfigured: boolean;
  syncError: string | null;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string
  ) => Promise<{ error: string | null; needsVerification?: boolean }>;
  signOut: () => Promise<void>;
  updateProfile: (patch: Partial<UserProfile>) => Promise<{ error: string | null }>;
  uploadAvatar: (asset: {
    uri: string;
    base64?: string | null;
    mimeType?: string | null;
  }) => Promise<{ url?: string; error: string | null }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  const loadGuestProfile = useCallback(async () => {
    if (Platform.OS === 'web' && typeof window === 'undefined') return;
    try {
      const raw = await AsyncStorage.getItem(GUEST_PROFILE_KEY);
      if (raw) {
        setProfile({ ...DEFAULT_PROFILE, ...JSON.parse(raw) });
      } else {
        setProfile(DEFAULT_PROFILE);
      }
    } catch {
      setProfile(DEFAULT_PROFILE);
    }
  }, []);

  const fetchRemoteProfile = useCallback(async (authUser: User) => {
    const fallback = buildFallbackProfile(authUser);
    setProfile((prev) => (prev.id === authUser.id ? prev : fallback));

    if (!supabase) return;
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .maybeSingle();

    if (error) {
      setSyncError(`Lỗi tải hồ sơ: ${error.message}`);
      return;
    }

    setSyncError(null);

    if (data) {
      setProfile({
        id: data.id,
        username: data.username || fallback.username,
        displayName: data.display_name || fallback.displayName,
        avatarUrl: data.avatar_url || DEFAULT_AVATAR_URL,
        bio: data.bio ?? '',
        favoriteGenres: Array.isArray(data.favorite_genres)
          ? data.favorite_genres
          : DEFAULT_PROFILE.favoriteGenres,
        readerMode: data.reader_mode === 'manga' ? 'manga' : 'webtoon',
        autoHideToolbar: data.auto_hide_toolbar ?? true,
        appTheme:
          data.app_theme === 'light' || data.app_theme === 'dark' ? data.app_theme : 'system',
      });
    } else {
      await supabase.from('profiles').upsert({
        id: authUser.id,
        username: fallback.username,
        display_name: fallback.displayName,
        avatar_url: fallback.avatarUrl,
        bio: fallback.bio,
        favorite_genres: fallback.favoriteGenres,
        reader_mode: fallback.readerMode,
        auto_hide_toolbar: fallback.autoHideToolbar,
        app_theme: fallback.appTheme,
      });
    }
  }, []);

  useEffect(() => {
    let active = true;

    if (!supabase) {
      Promise.resolve()
        .then(() => loadGuestProfile())
        .finally(() => {
          if (active) setLoading(false);
        });
      return () => {
        active = false;
      };
    }

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session?.user) {
          await fetchRemoteProfile(data.session.user);
        } else {
          await loadGuestProfile();
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
      if (nextSession?.user) {
        fetchRemoteProfile(nextSession.user);
      } else {
        setSyncError(null);
        loadGuestProfile();
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [fetchRemoteProfile, loadGuestProfile]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (!supabase) {
        return { error: 'Chưa cấu hình Supabase (.env).' };
      }
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) return { error: error.message };
      if (data.session && data.user) {
        setSession(data.session);
        setUser(data.user);
        await fetchRemoteProfile(data.user);
      }
      return { error: null };
    },
    [fetchRemoteProfile]
  );

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      if (!supabase) {
        return { error: 'Chưa cấu hình Supabase (.env).' };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { display_name: displayName.trim() || email.split('@')[0] },
        },
      });
      if (error) return { error: error.message };
      if (data.session && data.user) {
        setSession(data.session);
        setUser(data.user);
        await fetchRemoteProfile(data.user);
      }
      return { error: null, needsVerification: !data.session };
    },
    [fetchRemoteProfile]
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setSession(null);
    setSyncError(null);
    await loadGuestProfile();
  }, [loadGuestProfile]);

  const updateProfile = useCallback(
    async (patch: Partial<UserProfile>) => {
      const next = { ...profile, ...patch };
      setProfile(next);

      if (supabase && user) {
        const { error } = await supabase.from('profiles').upsert({
          id: user.id,
          username: next.username,
          display_name: next.displayName,
          avatar_url: next.avatarUrl,
          bio: next.bio,
          favorite_genres: next.favoriteGenres,
          reader_mode: next.readerMode,
          auto_hide_toolbar: next.autoHideToolbar,
          app_theme: next.appTheme,
          updated_at: new Date().toISOString(),
        });
        if (error) {
          setSyncError(`Lỗi lưu hồ sơ: ${error.message}`);
          return { error: error.message };
        }
        setSyncError(null);
        return { error: null };
      }

      if (Platform.OS !== 'web' || typeof window !== 'undefined') {
        await AsyncStorage.setItem(GUEST_PROFILE_KEY, JSON.stringify(next));
      }
      return { error: null };
    },
    [profile, user]
  );

  const uploadAvatar = useCallback(
    async (asset: { uri: string; base64?: string | null; mimeType?: string | null }) => {
      if (!supabase || !user) {
        await updateProfile({ avatarUrl: asset.uri });
        return { url: asset.uri, error: null };
      }

      try {
        const bytes = asset.base64
          ? decodeBase64ToBytes(asset.base64)
          : new Uint8Array(await (await fetch(asset.uri)).arrayBuffer());
        if (bytes.byteLength > 5 * 1024 * 1024) {
          return { error: 'Ảnh đại diện vượt quá giới hạn 5 MB.' };
        }
        const rawMime = (asset.mimeType || 'image/jpeg').toLowerCase();
        const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
        const contentType = allowedMimes.includes(rawMime) ? rawMime : 'image/jpeg';
        const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
        const filePath = `${user.id}/avatar.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from('avatars')
          .upload(filePath, bytes, { contentType, upsert: true });

        if (uploadError) {
          return { error: uploadError.message };
        }

        const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
        const publicUrl = `${data.publicUrl}?t=${Date.now()}`;
        const { error: saveError } = await updateProfile({ avatarUrl: publicUrl });
        if (saveError) {
          return { error: saveError };
        }
        return { url: publicUrl, error: null };
      } catch (err) {
        return {
          error: err instanceof Error ? err.message : 'Không thể tải ảnh đại diện lên',
        };
      }
    },
    [updateProfile, user]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        profile,
        loading,
        isConfigured: isSupabaseConfigured,
        syncError,
        signIn,
        signUp,
        signOut,
        updateProfile,
        uploadAvatar,
      }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useOptionalAuth() {
  return useContext(AuthContext);
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
