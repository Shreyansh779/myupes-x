import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { budget, svc } from '../../api/services';
import type { AttendanceCourse } from '../../api/types';
import { Chip } from '../../components/common';
import { SkeletonCard } from '../../components/Skeleton';
import { useAsync } from '../../hooks/useAsync';
import { radius, useTheme } from '../../theme';

export default function Attendance() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.attendance());
  // Every subject must be >= 75% on its own, so the closest one to the line goes first.
  const courses = [...(data?.courses ?? [])].sort((a, b) => a.percent - b.percent);
  const below = courses.filter((c) => !budget(c.present, c.total).safe).length;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}>
        <Text style={{ fontSize: 30, fontWeight: '900', color: t.text, letterSpacing: -0.8, marginBottom: 4 }}>Attendance</Text>
        <Text style={{ color: below ? t.danger : t.textMuted, fontWeight: '700', marginBottom: 20 }}>
          {!courses.length ? 'Every subject needs 75%' : below ? `${below} subject${below > 1 ? 's' : ''} below 75%` : 'All subjects above 75%'}
        </Text>

        {loading || !data ? (
          <SkeletonCard />
        ) : courses.length ? (
          courses.map((c, i) => (
            <Animated.View key={c.courseCode} entering={FadeInDown.delay(i * 50).springify()}>
              <CourseRow c={c} />
            </Animated.View>
          ))
        ) : (
          <Text style={{ color: t.textMuted }}>No subject-wise data yet. Overall: {data.overallPercent}%</Text>
        )}
      </ScrollView>
    </View>
  );
}

function CourseRow({ c }: { c: AttendanceCourse }) {
  const t = useTheme();
  const b = budget(c.present, c.total);
  const color = b.safe ? (b.n === 0 ? t.warning : t.success) : t.danger;

  return (
    <View style={{ backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: t.outline }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={{ fontWeight: '700', color: t.text, fontSize: 15 }} numberOfLines={2}>{c.courseName}</Text>
          <Text style={{ color: t.textFaint, fontSize: 12, marginTop: 2 }}>{c.present}/{c.total} classes attended</Text>
        </View>
        <Text style={{ fontSize: 22, fontWeight: '900', color }}>{c.percent}%</Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: t.outline, marginTop: 12, overflow: 'hidden' }}>
        <View style={{ width: `${Math.min(100, c.percent)}%`, height: 8, borderRadius: 4, backgroundColor: color }} />
      </View>
      <View style={{ flexDirection: 'row', marginTop: 10 }}>
        {b.safe ? (
          <Chip label={b.n > 0 ? `Can miss ${b.n}` : "Can't miss the next one"} color={color} icon="shield-checkmark" />
        ) : (
          <Chip label={`Attend next ${b.n} to reach 75%`} color={color} icon="alert-circle" />
        )}
      </View>
    </View>
  );
}
