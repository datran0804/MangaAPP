import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#191C1E',
    background: '#F7F9FB',
    surface: '#F7F9FB',
    surfaceGlass: 'rgba(247, 249, 251, 0.88)',
    card: '#FFFFFF',
    surfaceLow: '#F2F4F6',
    surfaceContainer: '#ECEEF0',
    backgroundElement: '#F0F0F3',
    backgroundSelected: '#E0E1E6',
    textSecondary: '#3D494C',
    textMuted: '#64748B',
    primary: '#006876',
    primaryContainer: '#22B8CF',
    onPrimaryContainer: '#00444E',
    primaryFixed: '#A1EFFF',
    onPrimaryFixed: '#001F25',
    secondaryFixed: '#C0E8FF',
    onSecondaryFixed: '#001E2B',
    border: '#E2E8F0',
    tabActiveBg: '#22B8CF',
    tabActiveText: '#00444E',
    tabInactiveText: '#3D494C',
  },
  dark: {
    text: '#F1F5F9',
    background: '#0F172A',
    surface: '#121E20',
    surfaceGlass: 'rgba(15, 23, 42, 0.90)',
    card: '#1E293B',
    surfaceLow: '#1E293B',
    surfaceContainer: '#263348',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#94A3B8',
    textMuted: '#94A3B8',
    primary: '#22B8CF',
    primaryContainer: '#22B8CF',
    onPrimaryContainer: '#0B0E14',
    primaryFixed: 'rgba(34, 184, 207, 0.20)',
    onPrimaryFixed: '#22B8CF',
    secondaryFixed: 'rgba(125, 211, 252, 0.18)',
    onSecondaryFixed: '#7DD3FC',
    border: '#334155',
    tabActiveBg: 'rgba(34, 184, 207, 0.16)',
    tabActiveText: '#22B8CF',
    tabInactiveText: '#94A3B8',
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const FontFamilies = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extrabold: 'PlusJakartaSans_800ExtraBold',
} as const;

export const Fonts = Platform.select({
  ios: {
    sans: 'PlusJakartaSans_400Regular',
    serif: 'ui-serif',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'PlusJakartaSans_400Regular',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'PlusJakartaSans_400Regular, sans-serif',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  full: 9999,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
