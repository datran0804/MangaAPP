/**
 * Learn more about light and dark modes:
 * https://docs.expo.dev/guides/color-schemes/
 */

import { Colors } from '@/constants/theme';
import { useOptionalAuth } from '@/context/auth-context';
import { useColorScheme } from '@/hooks/use-color-scheme';

export function useResolvedColorScheme(): 'light' | 'dark' {
  const systemScheme = useColorScheme();
  const auth = useOptionalAuth();
  const pref = auth?.profile.appTheme;
  if (pref === 'light' || pref === 'dark') {
    return pref;
  }
  return systemScheme === 'dark' ? 'dark' : 'light';
}

export function useTheme() {
  const theme = useResolvedColorScheme();

  return Colors[theme];
}
