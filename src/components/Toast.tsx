import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { onStale } from '../api/diag';
import { tileInk } from '../theme';
import { Press } from './Press';
import { Tile, TileText } from './Tile';

/** "Couldn't refresh" toast: a tile like the rest of the app, shown when a deliberate
 *  refresh failed and cached data is on screen. Tap ✕ (or anywhere) to dismiss. */
export function StaleToast() {
  const insets = useSafeAreaInsets();
  const [at, setAt] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () =>
      onStale((when) => {
        setAt(when);
        AccessibilityInfo.announceForAccessibility("Couldn't refresh. Showing saved data.");
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setAt(null), 6000);
      }),
    [],
  );

  if (at === null) return null;
  const when = new Date(at);
  const sameDay = when.toDateString() === new Date().toDateString();
  const label = sameDay
    ? `today at ${when.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`
    : when.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <Animated.View entering={FadeInUp} exiting={FadeOutUp} style={{ position: 'absolute', top: insets.top + 8, left: 16, right: 16, zIndex: 10 }}>
      <Tile color="butter" onPress={() => setAt(null)} label="Dismiss">
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ionicons name="cloud-offline" size={26} color={tileInk} />
          <View style={{ flex: 1 }}>
            <TileText on="butter" style={{ fontSize: 16, fontWeight: '900' }}>Couldn't refresh</TileText>
            <TileText on="butter" muted style={{ fontSize: 13, fontWeight: '700', marginTop: 1 }}>
              UPES server didn't answer. Showing data from {label}.
            </TileText>
          </View>
          <Press onPress={() => setAt(null)} accessibilityLabel="Dismiss" hitSlop={12}>
            <Ionicons name="close" size={22} color={tileInk} />
          </Press>
        </View>
      </Tile>
    </Animated.View>
  );
}
