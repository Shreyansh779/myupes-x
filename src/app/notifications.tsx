import { FlatList, RefreshControl } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Text, View } from 'react-native';
import { svc } from '../api/services';
import type { AppNotification } from '../api/types';
import { EmptyState, IconBadge } from '../components/common';
import { Screen, StackHeader } from '../components/Screen';
import { SkeletonCard } from '../components/Skeleton';
import { useAsync } from '../hooks/useAsync';
import { gradients, radius, useTheme } from '../theme';

const ICON_COLOR: Record<string, string> = {
  'alert-circle': gradients.sunset[1], megaphone: gradients.violet[0], card: gradients.amber[0],
  school: gradients.ocean[0], briefcase: gradients.mint[0],
};

export default function Notifications() {
  const t = useTheme();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.notifications());

  return (
    <Screen>
      <StackHeader title="Notifications" subtitle="Stay in the loop" />
      {loading ? (
        <View style={{ padding: 20, gap: 12 }}><SkeletonCard /><SkeletonCard /></View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}
          ListEmptyComponent={<EmptyState icon="notifications-off-outline" title="You're all caught up" />}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 40).springify()}>
              <Row n={item} />
            </Animated.View>
          )}
        />
      )}
    </Screen>
  );
}

function Row({ n }: { n: AppNotification }) {
  const t = useTheme();
  const col = ICON_COLOR[n.icon ?? 'megaphone'] ?? t.tint;
  return (
    <View style={{ flexDirection: 'row', gap: 12, padding: 14, borderRadius: radius.lg, marginBottom: 10, backgroundColor: n.read ? t.cardSolid : t.tint + '12', borderWidth: 1, borderColor: n.read ? t.outline : t.tint + '30' }}>
      <IconBadge icon={(n.icon ?? 'notifications') as any} color={col} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: t.text, fontSize: 14.5 }}>{n.title}</Text>
        {n.body && <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 2 }}>{n.body}</Text>}
        <Text style={{ color: t.textFaint, fontSize: 11, marginTop: 6 }}>
          {new Date(n.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
        </Text>
      </View>
      {!n.read && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: t.tint, marginTop: 4 }} />}
    </View>
  );
}
