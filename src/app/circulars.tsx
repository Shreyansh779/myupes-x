import { useState } from 'react';
import { FlatList, RefreshControl, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { router } from 'expo-router';
import { svc } from '../api/services';
import type { Circular } from '../api/types';
import { Chip, EmptyState, IconBadge } from '../components/common';
import { Press } from '../components/Press';
import { Screen, StackHeader } from '../components/Screen';
import { SkeletonCard } from '../components/Skeleton';
import { useAsync } from '../hooks/useAsync';
import { gradients, radius, useTheme } from '../theme';

const CAT_COLOR: Record<string, string> = {
  Examination: gradients.sunset[1], Events: gradients.violet[0], Finance: gradients.amber[0],
  Academics: gradients.ocean[0], General: gradients.mint[0],
};

export default function Circulars() {
  const t = useTheme();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.circulars());
  const [filter, setFilter] = useState('All');
  const cats = ['All', ...Array.from(new Set((data ?? []).map((c) => c.category ?? 'General')))];
  const list = (data ?? []).filter((c) => filter === 'All' || c.category === filter);

  return (
    <Screen>
      <StackHeader title="Circulars" subtitle="Notices & announcements" />
      <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
        <FlatList
          horizontal
          data={cats}
          keyExtractor={(c) => c}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8 }}
          renderItem={({ item }) => {
            const active = item === filter;
            return (
              <Press haptic={false} onPress={() => setFilter(item)}>
                <View style={{ paddingHorizontal: 15, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: active ? t.tint : t.cardSolid, borderWidth: 1, borderColor: active ? t.tint : t.outline }}>
                  <Text style={{ fontWeight: '700', fontSize: 13, color: active ? '#fff' : t.textMuted }}>{item}</Text>
                </View>
              </Press>
            );
          }}
        />
      </View>

      {loading ? (
        <View style={{ padding: 20, gap: 12 }}><SkeletonCard /><SkeletonCard /></View>
      ) : (
        <FlatList
          data={list}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 120 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}
          ListEmptyComponent={<EmptyState icon="megaphone-outline" title="No circulars" />}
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

function Row({ c }: { c: Circular }) {
  const t = useTheme();
  const col = CAT_COLOR[c.category ?? 'General'] ?? t.tint;
  return (
    <Press onPress={() => router.push(`/circular/${c.id}`)} style={{ marginBottom: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 15, borderWidth: 1, borderColor: t.outline }}>
        <IconBadge icon="megaphone" color={col} />
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {c.unread && <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: t.tint }} />}
            <Text style={{ flex: 1, fontWeight: '700', color: t.text, fontSize: 15 }} numberOfLines={2}>{c.title}</Text>
          </View>
          <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 3 }} numberOfLines={1}>{c.from}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <Chip label={c.category ?? 'General'} color={col} />
            {c.consentRequired && <Chip label="Consent" color={t.warning} icon="hand-left" />}
            <Text style={{ marginLeft: 'auto', color: t.textFaint, fontSize: 11 }}>
              {new Date(c.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
            </Text>
          </View>
        </View>
      </View>
    </Press>
  );
}
