import { LinearGradient } from 'expo-linear-gradient';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { svc } from '../../api/services';
import type { AttendanceCourse } from '../../api/types';
import { Chip } from '../../components/common';
import { GlassCard } from '../../components/GlassCard';
import { ProgressRing } from '../../components/ProgressRing';
import { SkeletonCard } from '../../components/Skeleton';
import { useAsync } from '../../hooks/useAsync';
import { gradients, radius, useTheme } from '../../theme';

export default function Attendance() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.attendance());

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}>
        <Text style={{ fontSize: 30, fontWeight: '900', color: t.text, letterSpacing: -0.8, marginBottom: 4 }}>Attendance</Text>
        <Text style={{ color: t.textMuted, fontWeight: '600', marginBottom: 20 }}>Stay above the 75% line</Text>

        {loading || !data ? (
          <SkeletonCard />
        ) : (
          <>
            <Animated.View entering={FadeInDown.springify()}>
              <GlassCard pad={22} intensity={70}>
                <View style={{ alignItems: 'center', gap: 6 }}>
                  <ProgressRing
                    percent={data.overallPercent}
                    size={168}
                    stroke={15}
                    colors={data.overallPercent >= 75 ? [gradients.mint[0], gradients.mint[1]] : [gradients.amber[0], gradients.sunset[1]]}
                    sub="overall"
                  />
                  <Text style={{ color: t.textMuted, fontWeight: '600', textAlign: 'center', marginTop: 8 }}>
                    {data.overallPercent >= 75
                      ? `You can miss a few and stay safe. Keep it up! 💪`
                      : `You're below 75% — attend upcoming classes to recover.`}
                  </Text>
                </View>
              </GlassCard>
            </Animated.View>

            <Text style={{ fontSize: 19, fontWeight: '800', color: t.text, marginTop: 26, marginBottom: 12 }}>By course</Text>
            {data.courses.map((c, i) => (
              <Animated.View key={c.courseCode} entering={FadeInDown.delay(i * 50).springify()}>
                <CourseRow c={c} />
              </Animated.View>
            ))}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function CourseRow({ c }: { c: AttendanceCourse }) {
  const t = useTheme();
  const safe = c.percent >= 75;
  const color = safe ? t.success : c.percent >= 65 ? t.warning : t.danger;
  // classes you can still bunk while staying >=75%
  const canSkip = Math.max(0, Math.floor(c.present / 0.75 - c.total));
  const needed = safe ? 0 : Math.ceil((0.75 * c.total - c.present) / 0.25);

  return (
    <View style={{ backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: t.outline }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ fontWeight: '700', color: t.text, fontSize: 15 }} numberOfLines={1}>{c.courseName}</Text>
          <Text style={{ color: t.textFaint, fontSize: 12, marginTop: 2 }}>{c.courseCode} · {c.present}/{c.total} classes</Text>
        </View>
        <Text style={{ fontSize: 22, fontWeight: '900', color }}>{c.percent}%</Text>
      </View>
      {/* bar */}
      <View style={{ height: 8, borderRadius: 4, backgroundColor: t.outline, marginTop: 12, overflow: 'hidden' }}>
        <LinearGradient colors={[color, color]} style={{ width: `${Math.min(100, c.percent)}%`, height: 8, borderRadius: 4 }} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        {safe ? (
          <Chip label={canSkip > 0 ? `Can skip ${canSkip}` : 'On the edge'} color={t.success} icon="shield-checkmark" />
        ) : (
          <Chip label={`Attend ${needed} to reach 75%`} color={t.danger} icon="alert-circle" />
        )}
      </View>
    </View>
  );
}
