import { useState } from 'react';
import { Alert, FlatList, RefreshControl, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { svc } from '../api/services';
import type { Placement } from '../api/types';
import { Chip, EmptyState } from '../components/common';
import { GradientButton } from '../components/GradientButton';
import { Screen, StackHeader } from '../components/Screen';
import { SkeletonCard } from '../components/Skeleton';
import { useAsync } from '../hooks/useAsync';
import { radius, useTheme } from '../theme';

export default function Placements() {
  const t = useTheme();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.placements());
  const [applied, setApplied] = useState<Record<string, boolean>>({});

  return (
    <Screen>
      <StackHeader title="Placements" subtitle="Opportunities & drives" />
      {loading ? (
        <View style={{ padding: 20, gap: 12 }}><SkeletonCard /><SkeletonCard /></View>
      ) : (
        <FlatList
          data={data ?? []}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 20, paddingBottom: 60 }}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}
          ListEmptyComponent={<EmptyState icon="briefcase-outline" title="No open drives" />}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInDown.delay(index * 50).springify()}>
              <Card
                p={item}
                applied={applied[item.id] ?? item.applied ?? false}
                onApply={() => {
                  if (!item.eligible) return Alert.alert('Not eligible', 'You do not meet the eligibility criteria for this drive.');
                  setApplied((s) => ({ ...s, [item.id]: true }));
                  Alert.alert('Applied', `Your application to ${item.company} has been submitted.`);
                }}
              />
            </Animated.View>
          )}
        />
      )}
    </Screen>
  );
}

function Card({ p, applied, onApply }: { p: Placement; applied: boolean; onApply: () => void }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: t.outline }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: t.tint + '18', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 20, fontWeight: '900', color: t.tint }}>{p.company[0]}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontWeight: '800', color: t.text, fontSize: 16 }}>{p.company}</Text>
          <Text style={{ color: t.textMuted, fontSize: 13 }}>{p.role}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 12 }}>
        {p.ctc && <Chip label={p.ctc} color={t.success} icon="cash" />}
        {p.location && <Chip label={p.location} color={t.textMuted} icon="location" />}
        <Chip label={p.eligible ? 'Eligible' : 'Not eligible'} color={p.eligible ? t.success : t.danger} icon={p.eligible ? 'checkmark-circle' : 'close-circle'} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14 }}>
        <Text style={{ color: t.textFaint, fontSize: 12 }}>
          Apply by {p.deadline ? new Date(p.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}
        </Text>
        <View style={{ width: 130 }}>
          <GradientButton
            label={applied ? 'Applied ✓' : 'Apply'}
            grad={applied ? 'mint' : 'brand'}
            disabled={applied}
            onPress={onApply}
            style={{ height: 42 } as any}
          />
        </View>
      </View>
    </View>
  );
}
