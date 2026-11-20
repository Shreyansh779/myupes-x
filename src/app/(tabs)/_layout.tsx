import { useEffect } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Redirect, Tabs } from 'expo-router';
import { Platform, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Press } from '../../components/Press';
import { useAuth } from '../../store/auth';
import { useTheme } from '../../theme';

const TABS = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'attendance', label: 'Attend', icon: 'checkmark-done-circle' },
  { name: 'timetable', label: 'Classes', icon: 'calendar' },
  { name: 'fees', label: 'Fees', icon: 'card' },
  { name: 'profile', label: 'Profile', icon: 'person' },
] as const;

export default function TabsLayout() {
  const { signedIn } = useAuth();
  if (!signedIn) return <Redirect href="/login" />;
  return (
    <Tabs tabBar={(p) => <GlassTabBar {...p} />} screenOptions={{ headerShown: false }}>
      {TABS.map((tb) => (
        <Tabs.Screen key={tb.name} name={tb.name} />
      ))}
    </Tabs>
  );
}

function GlassTabBar({ state, navigation }: any) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ position: 'absolute', left: 16, right: 16, bottom: insets.bottom ? insets.bottom + 4 : 14 }}>
      <View
        style={{
          flexDirection: 'row',
          borderRadius: 28,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: t.glassBorder,
          backgroundColor: t.tabBar,
          shadowColor: '#000',
          shadowOpacity: 0.18,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
          elevation: 12,
        }}>
        <BlurView intensity={60} tint={t.mode === 'dark' ? 'dark' : 'light'} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }} />
        {state.routes
          .filter((r: any) => TABS.some((tb) => tb.name === r.name))
          .map((route: any) => {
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
    </View>
  );
}

function TabButton({ label, icon, focused, onPress }: { label: string; icon: any; focused: boolean; onPress: () => void }) {
  const t = useTheme();
  const s = useSharedValue(focused ? 1 : 0);
  useEffect(() => {
    s.value = withSpring(focused ? 1 : 0, { damping: 14, stiffness: 240 });
  }, [focused, s]);
  const dot = useAnimatedStyle(() => ({ opacity: s.value, transform: [{ scale: s.value }] }));
  const lift = useAnimatedStyle(() => ({ transform: [{ translateY: -s.value * 2 }] }));
  return (
    <Press onPress={onPress} haptic style={{ flex: 1, alignItems: 'center', paddingVertical: Platform.OS === 'ios' ? 12 : 10 }}>
      <Animated.View style={[{ alignItems: 'center', gap: 3 }, lift]}>
        <Ionicons name={focused ? icon : (`${icon}-outline` as any)} size={23} color={focused ? t.tint : t.textMuted} />
        <Text style={{ fontSize: 10.5, fontWeight: '700', color: focused ? t.tint : t.textMuted }}>{label}</Text>
        <Animated.View style={[{ width: 5, height: 5, borderRadius: 3, backgroundColor: t.tint, position: 'absolute', bottom: -8 }, dot]} />
      </Animated.View>
    </Press>
  );
}
