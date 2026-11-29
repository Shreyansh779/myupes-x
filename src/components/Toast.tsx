import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { FadeInUp, FadeOutUp, runOnJS, useAnimatedStyle, useSharedValue, withSpring, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { onStale } from '../api/diag';
import { tileInk } from '../theme';
import { Tile, TileText } from './Tile';

/** "Couldn't refresh" toast: a tile like the rest of the app, shown when a deliberate
 *  refresh failed and cached data is on screen. Swipe it up to dismiss. */
export function StaleToast() {
  const insets = useSafeAreaInsets();
  const [at, setAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastShown = useRef(0);
  const y = useSharedValue(0);

  useEffect(
    () =>
      onStale((when) => {
        // Once per 2 minutes at most: several reads failing together is one problem, not five.
        if (Date.now() - lastShown.current < 120_000) return;
        lastShown.current = Date.now();
        y.value = 0;
        setAt(when);
        AccessibilityInfo.announceForAccessibility("Couldn't refresh. Showing saved data.");
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAt(null), 6000);
      }),
    [y],
  );

  const hide = () => setAt(null);
  const swipe = Gesture.Pan()
    .onUpdate((e) => {
      // Follows the finger upward; resists being pulled down.
      y.value = e.translationY < 0 ? e.translationY : e.translationY * 0.15;
    })
    .onEnd((e) => {
      if (e.translationY < -40 || e.velocityY < -500) {
        y.value = withTiming(-200, { duration: 160 }, () => runOnJS(hide)());
      } else {
        y.value = withSpring(0, { damping: 18, stiffness: 260 });
      }
    });
  const style = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }], opacity: 1 + Math.min(0, y.value) / 160 }));

  if (at === null) return null;
  const when = new Date(at);
  const sameDay = when.toDateString() === new Date().toDateString();
  const label = sameDay
    ? `today at ${when.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
    : when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View entering={FadeInUp.duration(220)} exiting={FadeOutUp.duration(140)} style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, zIndex: 10 }}>
      <GestureDetector gesture={swipe}>
        <Animated.View style={style} accessibilityRole="alert" accessibilityHint="Swipe up to dismiss" accessibilityActions={[{ name: 'escape' }]} onAccessibilityAction={hide}>
          <Tile color="butter">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="cloud-offline" size={26} color={tileInk} />
              <View style={{ flex: 1 }}>
                <TileText on="butter" style={{ fontSize: 16, fontWeight: '900' }}>Couldn't refresh</TileText>
                <TileText on="butter" muted style={{ fontSize: 13, fontWeight: '700', marginTop: 1 }}>
                  UPES server didn't answer. Showing data from {label}.
                </TileText>
              </View>
            </View>
            {/* grab handle: says "swipe me" without a button */}
            <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: tileInk, opacity: 0.35, marginTop: 10 }} />
          </Tile>
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}
