import { useSyncExternalStore } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { beQuiet, getFailures, subscribeFailures } from '../api/diag';
import { useTheme } from '../theme';
import { Tile, TileText } from './Tile';

/**
 * A tab screen: eyebrow + large title, pull to refresh, failures shown inline.
 * The scroll view starts BELOW the safe area, so the refresh spinner sits under
 * the Dynamic Island instead of behind it.
 */
export function Page({
  eyebrow,
  title,
  right,
  refreshing,
  onRefresh,
  children,
}: {
  eyebrow?: string;
  title: string;
  right?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 10, paddingBottom: 120 }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            // A pull is deliberate, so a failure should be reported even right after a quiet reopen.
            <RefreshControl refreshing={!!refreshing} onRefresh={() => { beQuiet(0); onRefresh(); }} tintColor={t.text} />
          ) : undefined
        }>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 16 }}>
          <View style={{ flex: 1 }}>
            {eyebrow ? (
              <View style={{ alignSelf: 'flex-start', backgroundColor: t.tint, paddingHorizontal: 8, paddingVertical: 3, marginBottom: 6, transform: [{ rotate: '-1.5deg' }] }}>
                <Text style={{ fontSize: 12, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase', color: t.tintOn }}>{eyebrow}</Text>
              </View>
            ) : null}
            <Text style={{ fontSize: 38, fontWeight: '900', color: t.text, letterSpacing: -1.5, textTransform: 'uppercase' }} accessibilityRole="header">
              {title}
            </Text>
          </View>
          {right}
        </View>
        <Failures />
        {children}
      </ScrollView>
    </View>
  );
}

function Failures() {
  const failures = useSyncExternalStore(subscribeFailures, getFailures);
  if (!failures.length) return null;
  return (
    <Tile color="rose" style={{ marginBottom: 12 }}>
      <TileText on="rose" style={{ fontWeight: '800', fontSize: 14 }}>Couldn't load live data</TileText>
      {failures.map((f) => (
        <TileText key={f.what} on="rose" muted selectable style={{ fontSize: 12, marginTop: 3 }}>
          {f.what}: {f.message}
        </TileText>
      ))}
      <TileText on="rose" muted style={{ fontSize: 11, marginTop: 4 }}>Pull down to retry.</TileText>
    </Tile>
  );
}
