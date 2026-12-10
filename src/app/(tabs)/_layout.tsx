import { Tabs } from 'expo-router';
import { View } from 'react-native';

import { FloatingTabBar } from '@/components/navigation/floating-tab-bar';
import { WebTopNav } from '@/components/navigation/web-top-nav';
import { useTheme } from '@/hooks/use-theme';
import { useWebLayout } from '@/hooks/use-web-layout';

export default function TabsLayout() {
  const colors = useTheme();
  const { isWideWeb } = useWebLayout();

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      {isWideWeb ? <WebTopNav /> : null}
      <Tabs
        screenOptions={{ headerShown: false }}
        tabBar={(props) => <FloatingTabBar {...props} />}>
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
        <Tabs.Screen name="library" options={{ title: 'Library' }} />
        <Tabs.Screen name="history" options={{ title: 'History' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
    </View>
  );
}
