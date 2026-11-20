import { FlatList, RefreshControl, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { svc } from '../api/services';
import type { CourseProgress } from '../api/types';
import { Chip, EmptyState } from '../components/common';
import { Screen, StackHeader } from '../components/Screen';
import { SkeletonCard } from '../components/Skeleton';
import { useAsync } from '../hooks/useAsync';
import { radius, useTheme } from '../theme';

const STATUS: Record<string, string> = { Completed: '#2DD4A7', Ongoing: '#2F6BFF', Upcoming: '#8A8F9C' };

export default function Progress() {
  const t = useTheme();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.progress());
  const done = (data ?? []).filter((c) => c.status === 'Completed');
  const credits = done.reduce((s, c) => s + c.credits, 0);

  return (
    <Screen>
      <StackHeader title="Progress" subtitle="Your academic journey" />
      {loading ? (
        <View style={{ padding: 20, gap: 12 }}><SkeletonCard /><SkeletonCard /></View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(c) => c.courseCode}
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}
          ListHeaderComponent={
            <View style={{ flexDirection: 'row', gap: 12, marginBottom: 16 }}>
              <Stat label="Credits earned" value={String(credits)} />
              <Stat label="Courses done" value={`${done.length}/${data?.length ?? 0}`} />
            </View>
          }
          ListEmptyComponent={<EmptyState icon="school-outline" title="No courses yet" />}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
              <Row c={item} />
            </Animated.View>
          )}
        />
      )}
    </Screen>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    <View style={{ flex: 1, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: t.outline }}>
      <Text style={{ fontSize: 26, fontWeight: '900', color: t.tint }}>{value}</Text>
      <Text style={{ color: t.textMuted, fontWeight: '600', fontSize: 13, marginTop: 2 }}>{label}</Text>
    </View>
  );
}

function Row({ c }: { c: CourseProgress }) {
  const t = useTheme();
  const col = STATUS[c.status] ?? t.tint;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 15, marginBottom: 10, borderWidth: 1, borderColor: t.outline }}>
      <View style={{ width: 4, height: 40, borderRadius: 2, backgroundColor: col }} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: t.text, fontSize: 15 }} numberOfLines={1}>{c.courseName}</Text>
        <Text style={{ color: t.textFaint, fontSize: 12, marginTop: 2 }}>{c.courseCode} · {c.credits} credits</Text>
      </View>
      {c.grade ? (
        <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: col + '20', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: col, fontWeight: '900', fontSize: 15 }}>{c.grade}</Text>
        </View>
      ) : (
        <Chip label={c.status} color={col} />
      )}
    </View>
  );
}
