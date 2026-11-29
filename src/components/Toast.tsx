import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Text, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { onStale } from '../api/diag';
import { useTheme } from '../theme';

/** "Couldn't refresh" toast: shown when a live read failed and cached data is on screen. */
export function StaleToast() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [at, setAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () =>
      onStale((when) => {
        setAt(when);
        AccessibilityInfo.announceForAccessibility("Couldn't refresh. Showing saved data.");
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAt(null), 3500);
      }),
    [],
  );

  if (at === null) return null;
  const when = new Date(at);
  const sameDay = when.toDateString() === new Date().toDateString();
  const label = sameDay
    ? when.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
    : when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return (
    <Animated.View
      entering={FadeInUp}
      exiting={FadeOutUp}
      pointerEvents="none"
      style={{ position: 'absolute', top: insets.top + 6, left: 0, right: 0, alignItems: 'center', zIndex: 10 }}>
      <View style={{ backgroundColor: t.tint, borderRadius: 999, paddingHorizontal: 16, paddingVertical: 10 }}>
        <Text style={{ color: t.tintOn, fontSize: 13, fontWeight: '700' }}>Couldn't refresh · showing data from {label}</Text>
      </View>
    </Animated.View>
  );
}
