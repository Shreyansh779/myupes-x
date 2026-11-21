import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { useAuth } from '../../store/auth';
import { useTheme } from '../../theme';

type IoniconName = keyof typeof Ionicons.glyphMap;

/** Standard, reliable bottom tab bar (expo-router / react-navigation). */
export default function TabsLayout() {
  const { signedIn } = useAuth();
  const t = useTheme();
  if (!signedIn) return <Redirect href="/login" />;

  const icon = (base: IoniconName) =>
    ({ color, size, focused }: { color: string; size: number; focused: boolean }) => (
      <Ionicons name={focused ? base : (`${base}-outline` as IoniconName)} size={size ?? 24} color={color} />
    );
  // react-navigation's tabBarIcon signature (loosely typed to avoid ColorValue mismatch)
  const tabIcon = (base: IoniconName) => icon(base) as unknown as (p: any) => any;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: t.tint,
        tabBarInactiveTintColor: t.textMuted,
        tabBarStyle: { backgroundColor: t.cardSolid, borderTopColor: t.outline },
        tabBarLabelStyle: { fontWeight: '700', fontSize: 11 },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="attendance" options={{ title: 'Attendance', tabBarIcon: tabIcon('checkmark-done-circle') }} />
      <Tabs.Screen name="timetable" options={{ title: 'Classes', tabBarIcon: tabIcon('calendar') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: tabIcon('person') }} />
    </Tabs>
  );
}
