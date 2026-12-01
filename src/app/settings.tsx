import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { peek } from '../api/cache';
import { beQuiet } from '../api/diag';
import { clearCache, svc } from '../api/services';
import type { AttendanceSummary, StudentInfo } from '../api/types';
import { Press } from '../components/Press';
import { PillButton, statusOf, Tile, TileText } from '../components/Tile';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../store/auth';
import { radius, tileInk, useTheme } from '../theme';

const ago = (at?: number) => {
  if (!at) return 'never';
  const m = Math.round((Date.now() - at) / 60000);
  return m < 1 ? 'just now' : m < 60 ? `${m} min ago` : new Date(at).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
};

export default function Settings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const { data: s } = useAsync(() => svc.profile(), [], peek<StudentInfo>('profile')?.data ?? null);
  const att = peek<AttendanceSummary>('attendance');
  const [, bump] = useState(0);
  const [busy, setBusy] = useState(false);

  const courses = att?.data.courses ?? [];
  const below = courses.filter((c) => statusOf(c.present, c.total) === 'below').length;
  const edge = courses.filter((c) => statusOf(c.present, c.total) === 'edge').length;
  const initials = (s?.name ?? '').split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  const refreshNow = async () => {
    setBusy(true);
    beQuiet(0);
    clearCache();
    await Promise.all([svc.attendance(true), svc.profile()]);
    setBusy(false);
    bump((n) => n + 1);
  };

  const onSignOut = () =>
    Alert.alert('Sign out?', 'Your saved login and cached data will be removed from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: async () => { await signOut(); router.replace('/login'); } },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 40, gap: 12 }}>
        <Press onPress={() => router.back()} accessibilityLabel="Back" hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Ionicons name="chevron-back" size={20} color={t.text} />
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>Today</Text>
          </View>
        </Press>
        <Text style={{ fontSize: 38, fontWeight: '900', color: t.text, letterSpacing: -1.5, textTransform: 'uppercase', marginBottom: 4 }} accessibilityRole="header">
          Settings
        </Text>

        {/* you */}
        <Tile color="sky">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <View style={{ width: 56, height: 56, borderRadius: radius.sm, backgroundColor: '#FFFFFF', borderWidth: 3, borderColor: tileInk, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 20, fontWeight: '900', color: tileInk }}>{initials || '?'}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <TileText on="sky" style={{ fontSize: 19, fontWeight: '900' }}>{s?.name || '—'}</TileText>
              <TileText on="sky" muted style={{ fontSize: 13, fontWeight: '600', marginTop: 2 }}>{[s?.program, s?.campus].filter(Boolean).join(' · ')}</TileText>
            </View>
          </View>
          <View style={{ marginTop: 12, gap: 2 }}>
            {s?.enrollmentNo ? <TileText on="sky" muted style={{ fontSize: 13, fontWeight: '600' }}>ID {s.enrollmentNo}</TileText> : null}
            {s?.email ? <TileText on="sky" muted style={{ fontSize: 13, fontWeight: '600' }}>{s.email}</TileText> : null}
          </View>
        </Tile>

        {/* attendance at a glance */}
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Stat n={courses.length} label="subjects" color="mint" />
          <Stat n={edge} label="can't miss" color="butter" />
          <Stat n={below} label="below 75%" color="rose" />
        </View>

        {/* data */}
        <Tile>
          <TileText muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>DATA</TileText>
          <TileText style={{ fontSize: 15, fontWeight: '800', marginTop: 3 }}>Updated {ago(att?.at)}</TileText>
          <TileText muted style={{ fontSize: 13, marginTop: 2 }}>
            Saved on this phone, so the app still works when the UPES server is down. Refreshes every time you open the app.
          </TileText>
          <View style={{ flexDirection: 'row', marginTop: 12 }}>
            <PillButton filled label={busy ? 'Refreshing…' : 'Refresh now'} onPress={refreshNow} />
          </View>
        </Tile>

        <Press onPress={onSignOut} accessibilityRole="button" accessibilityLabel="Sign out">
          <View style={{ height: 54, borderRadius: radius.md, borderWidth: 3, borderColor: t.danger, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: t.danger, fontSize: 16, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' }}>Sign out</Text>
          </View>
        </Press>

        <Text style={{ textAlign: 'center', color: t.textFaint, fontSize: 12, marginTop: 4 }}>
          Today · build {process.env.EXPO_PUBLIC_BUILD_SHA ?? 'dev'} · unofficial client
        </Text>
      </ScrollView>
    </View>
  );
}

function Stat({ n, label, color }: { n: number; label: string; color: 'mint' | 'butter' | 'rose' }) {
  return (
    <Tile color={color} style={{ flex: 1 }}>
      <TileText on={color} style={{ fontSize: 30, fontWeight: '900', letterSpacing: -1, fontVariant: ['tabular-nums'] }}>{n}</TileText>
      <TileText on={color} muted style={{ fontSize: 12, fontWeight: '800' }}>{label}</TileText>
    </Tile>
  );
}
