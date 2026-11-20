import { FlatList, RefreshControl, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { svc } from '../api/services';
import type { CampusEvent } from '../api/types';
import { Chip, EmptyState } from '../components/common';
import { Screen, StackHeader } from '../components/Screen';
import { SkeletonCard } from '../components/Skeleton';
import { useAsync } from '../hooks/useAsync';
import { gradients, radius, useTheme } from '../theme';

const TYPE: Record<string, { c: string; icon: any }> = {
  Holiday: { c: gradients.mint[0], icon: 'sunny' },
  Exam: { c: gradients.sunset[1], icon: 'create' },
  Event: { c: gradients.violet[0], icon: 'sparkles' },
  Deadline: { c: gradients.amber[0], icon: 'alarm' },
};

export default function Calendar() {
  const t = useTheme();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.events());
  const sorted = [...(data ?? [])].sort((a, b) => +new Date(a.date) - +new Date(b.date));

  return (
    <Screen>
      <StackHeader title="Calendar" subtitle="Events, exams & holidays" />
      {loading ? (
        <View style={{ padding: 20, gap: 12 }}><SkeletonCard /><SkeletonCard /></View>
      ) : (
        <FlatList
          data={sorted}
          keyExtractor={(e) => e.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}
          ListEmptyComponent={<EmptyState icon="calendar-outline" title="No upcoming events" />}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
              <Row e={item} />
            </Animated.View>
          )}
        />
      )}
    </Screen>
  );
}

function Row({ e }: { e: CampusEvent }) {
  const t = useTheme();
  const meta = TYPE[e.type] ?? { c: t.tint, icon: 'calendar' };
  const d = new Date(e.date);
  return (
    <View style={{ flexDirection: 'row', gap: 14, marginBottom: 12 }}>
      <View style={{ width: 58, alignItems: 'center', backgroundColor: meta.c + '18', borderRadius: radius.md, paddingVertical: 8 }}>
        <Text style={{ color: meta.c, fontSize: 22, fontWeight: '900' }}>{d.getDate()}</Text>
        <Text style={{ color: meta.c, fontSize: 11, fontWeight: '700' }}>{d.toLocaleDateString('en-US', { month: 'short' })}</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 14, borderWidth: 1, borderColor: t.outline, justifyContent: 'center' }}>
        <Text style={{ fontWeight: '700', color: t.text, fontSize: 15 }}>{e.title}</Text>
        {e.description && <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }}>{e.description}</Text>}
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <Chip label={e.type} color={meta.c} icon={meta.icon} />
        </View>
      </View>
    </View>
  );
}
