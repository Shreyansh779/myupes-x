import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { svc } from '../../api/services';
import { Divider } from '../../components/common';
import { Press } from '../../components/Press';
import { Skeleton } from '../../components/Skeleton';
import { useAuth } from '../../store/auth';
import { useAsync } from '../../hooks/useAsync';
import { gradients, radius, useTheme } from '../../theme';

const ROWS: { icon: keyof typeof Ionicons.glyphMap; label: string; route?: string; color: string }[] = [
  { icon: 'school', label: 'Program progress', route: '/progress', color: gradients.violet[0] },
  { icon: 'briefcase', label: 'Placements', route: '/placements', color: gradients.ocean[0] },
  { icon: 'help-buoy', label: 'Service requests', route: '/service-requests', color: gradients.mint[0] },
  { icon: 'calendar', label: 'Academic calendar', route: '/calendar', color: gradients.amber[0] },
  { icon: 'document-text', label: 'Documents & receipts', color: gradients.sunset[0] },
  { icon: 'flash', label: 'Go live (SSO setup)', route: '/dev-settings', color: gradients.amber[0] },
  { icon: 'settings', label: 'Settings', color: '#8A8F9C' },
];

export default function Profile() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut, demoMode } = useAuth();
  const { data: s } = useAsync(() => svc.profile());

  const onSignOut = () =>
    Alert.alert('Sign out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: async () => { await signOut(); router.replace('/login'); } },
    ]);

  const initials = s?.name?.split(' ').map((n) => n[0]).slice(0, 2).join('') ?? '';

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 130 }} showsVerticalScrollIndicator={false}>
        {/* header card */}
        <LinearGradient colors={gradients.aurora} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          style={{ paddingTop: insets.top + 24, paddingBottom: 30, paddingHorizontal: 20, borderBottomLeftRadius: 34, borderBottomRightRadius: 34, alignItems: 'center' }}>
          <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: 'rgba(255,255,255,0.25)', alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(255,255,255,0.6)' }}>
            <Text style={{ fontSize: 34, fontWeight: '900', color: '#fff' }}>{initials}</Text>
          </View>
          {s ? (
            <>
              <Text style={{ fontSize: 23, fontWeight: '900', color: '#fff', marginTop: 12 }}>{s.name}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.9)', fontWeight: '600', marginTop: 2 }}>{s.program}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, marginTop: 2 }}>{s.enrollmentNo} · {s.campus}</Text>
            </>
          ) : (
            <Skeleton w={180} h={24} style={{ marginTop: 14, backgroundColor: 'rgba(255,255,255,0.3)' }} />
          )}
          {s && (
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Stat label="CGPA" value={s.cgpa?.toFixed(2) ?? '—'} />
              <Stat label="Semester" value={String(s.semester ?? '—')} />
              <Stat label="Term" value={s.term?.split(' ')[0] ?? '—'} />
            </View>
          )}
        </LinearGradient>

        {demoMode && (
          <View style={{ marginHorizontal: 18, marginTop: 14, backgroundColor: t.tint + '18', borderRadius: radius.md, padding: 12, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
            <Ionicons name="sparkles" size={16} color={t.tint} />
            <Text style={{ color: t.tint, fontWeight: '700', fontSize: 13, flex: 1 }}>Demo mode — showing sample data</Text>
          </View>
        )}

        <View style={{ paddingHorizontal: 18, marginTop: 18 }}>
          <View style={{ backgroundColor: t.cardSolid, borderRadius: radius.lg, borderWidth: 1, borderColor: t.outline, overflow: 'hidden' }}>
            {ROWS.map((r, i) => (
              <Animated.View key={r.label} entering={FadeInDown.delay(i * 40).springify()}>
                <Press haptic={false} onPress={() => (r.route ? router.push(r.route as any) : Alert.alert(r.label, 'Coming soon'))}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 15 }}>
                    <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: r.color + '20', alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={r.icon} size={19} color={r.color} />
                    </View>
                    <Text style={{ flex: 1, fontWeight: '700', color: t.text, fontSize: 15 }}>{r.label}</Text>
                    <Ionicons name="chevron-forward" size={18} color={t.textFaint} />
                  </View>
                  {i < ROWS.length - 1 && <Divider style={{ marginLeft: 65 }} />}
                </Press>
              </Animated.View>
            ))}
          </View>

          <Press onPress={onSignOut} style={{ marginTop: 18 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 15, borderRadius: radius.lg, backgroundColor: t.danger + '15' }}>
              <Ionicons name="log-out-outline" size={20} color={t.danger} />
              <Text style={{ color: t.danger, fontWeight: '800', fontSize: 15 }}>Sign out</Text>
            </View>
          </Press>

          <Text style={{ textAlign: 'center', color: t.textFaint, fontSize: 12, marginTop: 20 }}>MyUPES‑X · v1.0.0</Text>
          <Text style={{ textAlign: 'center', color: t.textFaint, fontSize: 11, marginTop: 2 }}>Unofficial student client</Text>
        </View>
      </ScrollView>
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 14, paddingHorizontal: 16, paddingVertical: 8, alignItems: 'center', minWidth: 72 }}>
      <Text style={{ color: '#fff', fontWeight: '900', fontSize: 18 }}>{value}</Text>
      <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}
