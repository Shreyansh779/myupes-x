import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { svc } from '../api/services';
import type { ServiceRequest } from '../api/types';
import { Chip, EmptyState, IconBadge } from '../components/common';
import { GradientButton } from '../components/GradientButton';
import { Screen, StackHeader } from '../components/Screen';
import { SkeletonCard } from '../components/Skeleton';
import { useAsync } from '../hooks/useAsync';
import { radius, useTheme } from '../theme';

const STATUS: Record<string, string> = {
  Open: '#2F6BFF', 'In Progress': '#FFB020', Resolved: '#2DD4A7', Closed: '#8A8F9C',
};

export default function ServiceRequests() {
  const t = useTheme();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.serviceRequests());

  return (
    <Screen>
      <StackHeader title="Requests" subtitle="Raise & track service requests" />
      {loading ? (
        <View style={{ padding: 20, gap: 12 }}><SkeletonCard /><SkeletonCard /></View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(s) => s.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}
          ListEmptyComponent={<EmptyState icon="help-buoy-outline" title="No requests yet" sub="Raise a new request to get help from campus services." />}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
              <Row s={item} />
            </Animated.View>
          )}
        />
      )}
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 30 }}>
        <GradientButton label="New request" icon="add-circle" onPress={() => Alert.alert('New request', 'Choose a request type (Bonafide, Transcript, ID card…)')} />
      </View>
    </Screen>
  );
}

function Row({ s }: { s: ServiceRequest }) {
  const t = useTheme();
  const col = STATUS[s.status] ?? t.tint;
  return (
    <View style={{ flexDirection: 'row', gap: 12, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 15, marginBottom: 10, borderWidth: 1, borderColor: t.outline }}>
      <IconBadge icon="document-text" color={col} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: t.text, fontSize: 15 }}>{s.type}</Text>
        <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 2 }} numberOfLines={1}>{s.subject}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8 }}>
          <Chip label={s.status} color={col} />
          <Text style={{ marginLeft: 'auto', color: t.textFaint, fontSize: 11 }}>
            {new Date(s.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
          </Text>
        </View>
      </View>
    </View>
  );
}
