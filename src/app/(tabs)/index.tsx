import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useSyncExternalStore } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getFailures, subscribeFailures } from '../../api/diag';
import { budget, isoDate, svc } from '../../api/services';
import { SectionTitle } from '../../components/common';
import { Press } from '../../components/Press';
import { ProgressRing } from '../../components/ProgressRing';
import { Skeleton } from '../../components/Skeleton';
import { SlotRow } from '../../components/SlotRow';
import { useAsync } from '../../hooks/useAsync';
import { gradients, radius, useTheme } from '../../theme';

const GRAD_MAP: Record<string, keyof typeof gradients> = {
  mint: 'mint', ocean: 'ocean', amber: 'amber', violet: 'violet', sunset: 'sunset', brand: 'brand',
};

const QUICK_LINKS = [
  { key: 'attendance', label: 'Attendance', icon: 'checkmark-done-circle', grad: 'mint', route: '/attendance' },
  { key: 'timetable', label: 'Timetable', icon: 'calendar', grad: 'brand', route: '/timetable' },
  { key: 'events', label: 'Events', icon: 'sparkles', grad: 'sunset', route: '/calendar' },
  { key: 'notifications', label: 'Alerts', icon: 'notifications', grad: 'amber', route: '/notifications' },
] as const;

export default function Home() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const profile = useAsync(() => svc.profile());
  const att = useAsync(() => svc.attendance());
  const tt = useAsync(() => svc.timetable());

  const refreshing = profile.refreshing || att.refreshing || tt.refreshing;
  const onRefresh = () => { profile.refresh(); att.refresh(); tt.refresh(); };

  const s = profile.data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const todays = (tt.data ?? []).filter((c) => c.date === isoDate(new Date())).sort((a, b) => a.start.localeCompare(b.start));
  const weakest = [...(att.data?.courses ?? [])].sort((a, b) => a.percent - b.percent)[0];
  const wb = weakest && budget(weakest.present, weakest.total);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 18, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.tint} />}>

        {/* Pink header lives inside the scroll content so it moves with it. */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute', left: 0, right: 0, top: 0, height: insets.top + 150,
            backgroundColor: gradients.brand[0], borderBottomLeftRadius: 36, borderBottomRightRadius: 36,
          }}
        />

        <FailureBanner />

        {/* greeting row */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 14, fontWeight: '600' }}>{greeting} 👋</Text>
            {s ? (
              <Text style={{ color: '#fff', fontSize: 24, fontWeight: '900', letterSpacing: -0.5 }} numberOfLines={1}>
                {s.name.split(' ')[0]}
              </Text>
            ) : (
              <Skeleton w={160} h={26} style={{ marginTop: 4, backgroundColor: 'rgba(255,255,255,0.3)' }} />
            )}
          </View>
          <Press onPress={() => router.push('/notifications')} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: 'rgba(255,255,255,0.22)', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="notifications" size={22} color="#fff" />
            <View style={{ position: 'absolute', top: 10, right: 11, width: 9, height: 9, borderRadius: 5, backgroundColor: '#FFE14D', borderWidth: 1.5, borderColor: '#fff' }} />
          </Press>
        </View>

        {/* hero: the subject closest to (or under) 75% — every subject needs 75% on its own */}
        <Animated.View entering={FadeInDown.springify()}>
          <Press onPress={() => router.push('/attendance')}>
            <View style={{ padding: 18, borderRadius: radius.lg, backgroundColor: t.cardSolid, borderWidth: 1, borderColor: t.outline, flexDirection: 'row', alignItems: 'center' }}>
              <View style={{ flex: 1, gap: 8, paddingRight: 12 }}>
                <Text style={{ fontSize: 13, color: t.textMuted, fontWeight: '700' }}>{weakest ? 'LOWEST SUBJECT' : 'ATTENDANCE'}</Text>
                {att.data ? (
                  <>
                    <Text style={{ fontSize: 15, color: t.text, fontWeight: '700' }} numberOfLines={2}>
                      {weakest ? weakest.courseName : `${att.data.overallPercent}% overall`}
                    </Text>
                    {wb ? (
                      <Text style={{ fontSize: 13, fontWeight: '700', color: wb.safe ? t.success : t.danger }}>
                        {wb.safe ? (wb.n ? `Can miss ${wb.n}` : "Can't miss the next one") : `Attend next ${wb.n} to reach 75%`}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Skeleton w={120} h={14} />
                )}
              </View>
              {att.data ? (
                <ProgressRing percent={weakest ? weakest.percent : att.data.overallPercent} size={112} stroke={11} sub={weakest ? 'lowest' : 'overall'} />
              ) : (
                <Skeleton w={112} h={112} r={56} />
              )}
            </View>
          </Press>
        </Animated.View>

        {/* quick links */}
        <View style={{ marginTop: 26 }}>
          <SectionTitle title="Quick access" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {QUICK_LINKS.map((q, i) => (
              <Animated.View key={q.key} entering={FadeInDown.delay(60 + i * 40).springify()} style={{ width: '22%' }}>
                <Press onPress={() => router.push(q.route as any)} style={{ alignItems: 'center', gap: 7 }}>
                  <LinearGradient colors={gradients[GRAD_MAP[q.grad] ?? 'brand']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    style={{ width: 58, height: 58, borderRadius: 18, alignItems: 'center', justifyContent: 'center' }}>
                    <Ionicons name={q.icon as any} size={25} color="#fff" />
                  </LinearGradient>
                  <Text style={{ fontSize: 11, color: t.textMuted, fontWeight: '700', textAlign: 'center' }}>{q.label}</Text>
                </Press>
              </Animated.View>
            ))}
          </View>
        </View>

        {/* next class */}
        <View style={{ marginTop: 26 }}>
          <SectionTitle title="Today's classes" action={<Press onPress={() => router.push('/timetable')}><Text style={{ color: t.tint, fontWeight: '700' }}>See all</Text></Press>} />
          {!tt.data ? (
            <Skeleton h={70} r={radius.lg} />
          ) : todays.length ? (
            todays.map((c) => <SlotRow key={c.id} c={c} />)
          ) : (
            <View style={{ backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 20, alignItems: 'center', borderWidth: 1, borderColor: t.outline }}>
              <Text style={{ fontSize: 28 }}>🎉</Text>
              <Text style={{ color: t.text, fontWeight: '700', marginTop: 6 }}>No classes today</Text>
              <Text style={{ color: t.textMuted, fontSize: 13 }}>Enjoy your day off!</Text>
            </View>
          )}
        </View>

      </ScrollView>
    </View>
  );
}

/** Shows which live calls failed and why, so an empty screen is never silent. */
function FailureBanner() {
  const t = useTheme();
  const failures = useSyncExternalStore(subscribeFailures, getFailures);
  if (!failures.length) return null;
  return (
    <View style={{ backgroundColor: t.cardSolid, borderRadius: 14, padding: 12, marginBottom: 14, borderWidth: 1, borderColor: t.danger, gap: 4 }}>
      <Text style={{ color: t.danger, fontWeight: '800', fontSize: 13 }}>Couldn't load live data</Text>
      {failures.map((f) => (
        <Text key={f.what} style={{ color: t.textMuted, fontSize: 12 }} selectable>
          {f.what}: {f.message}
        </Text>
      ))}
      <Text style={{ color: t.textFaint, fontSize: 11 }}>Pull down to retry.</Text>
    </View>
  );
}
