import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Redirect, Tabs } from 'expo-router';
import { Platform, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from '../../components/Press';
import { useAuth } from '../../store/auth';
import { useTheme } from '../../theme';

const TABS = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'attendance', label: 'Attendance', icon: 'checkmark-done-circle' },
  { name: 'timetable', label: 'Classes', icon: 'calendar' },
  { name: 'profile', label: 'Profile', icon: 'person' },
] as const;

export default function TabsLayout() {
  const { signedIn } = useAuth();
  if (!signedIn) return <Redirect href="/login" />;
  return (
    <Tabs tabBar={(p) => <SolidTabBar {...p} />} screenOptions={{ headerShown: false }}>
      {TABS.map((tb) => (
        <Tabs.Screen key={tb.name} name={tb.name} />
      ))}
    </Tabs>
  );
}

function SolidTabBar({ state, navigation }: any) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const routes = state.routes.filter((r: any) => TABS.some((tb) => tb.name === r.name));
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: t.cardSolid,
        borderTopWidth: 1,
        borderTopColor: t.outline,
        paddingBottom: insets.bottom,
      }}>
      {routes.map((route: any) => {
        const meta = TABS.find((tb) => tb.name === route.name)!;
        const index = state.routes.findIndex((r: any) => r.key === route.key);
        const focused = state.index === index;
        return (
          <TabButton
            key={route.key}
            label={meta.label}
            icon={meta.icon}
            focused={focused}
            onPress={() => {
              const ev = navigation?.emit?.({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!focused && !ev?.defaultPrevented) navigation?.navigate?.(route.name);
            }}
          />
        );
      })}
    </View>
  );
}

function TabButton({ label, icon, focused, onPress }: { label: string; icon: any; focused: boolean; onPress: () => void }) {
  const t = useTheme();
  const s = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    s.value = withSpring(focused ? 1 : 0, { damping: 15, stiffness: 240 });
  }, [focused, s]);
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -s.value * 2 }] }));
  const dot = useAnimatedStyle(() => ({ opacity: s.value, transform: [{ scale: s.value }] }));
  return (
    <Press onPress={onPress} style={{ flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: Platform.OS === 'ios' ? 6 : 10 }}>
      <Animated.View style={[{ alignItems: 'center', gap: 3 }, lift]}>
        <Ionicons name={focused ? icon : (`${icon}-outline` as any)} size={24} color={focused ? t.tint : t.textMuted} />
        <Text style={{ fontSize: 10.5, fontWeight: '700', color: focused ? t.tint : t.textMuted }}>{label}</Text>
        <Animated.View style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: t.tint, position: 'absolute', bottom: -7 }, dot]} />
      </Animated.View>
    </Press>
  );
}
