import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { svc } from '../../api/services';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
import type { ClassSlot } from '../../api/types';
import { EmptyState } from '../../components/common';
import { Press } from '../../components/Press';
import { SkeletonCard } from '../../components/Skeleton';
import { useAsync } from '../../hooks/useAsync';
import { gradients, radius, useTheme } from '../../theme';

const TYPE_COLOR: Record<string, string> = { Lecture: gradients.ocean[0], Lab: gradients.mint[0], Tutorial: gradients.violet[0] };

export default function Timetable() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.timetable());
  const todayShort = new Date().toLocaleDateString('en-US', { weekday: 'short' });
  const [day, setDay] = useState(DAYS.includes(todayShort) ? todayShort : 'Mon');

  const slots = (data ?? []).filter((c) => c.day === day).sort((a, b) => a.start.localeCompare(b.start));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 18 }}>
        <Text style={{ fontSize: 30, fontWeight: '900', color: t.text, letterSpacing: -0.8 }}>Timetable</Text>
        <Text style={{ color: t.textMuted, fontWeight: '600', marginBottom: 14 }}>Your weekly schedule</Text>
        {/* day selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 9, paddingBottom: 4 }}>
          {DAYS.map((d) => {
            const active = d === day;
            return (
              <Press key={d} onPress={() => setDay(d)}>
                <View style={{ paddingHorizontal: 18, paddingVertical: 10, borderRadius: radius.pill, backgroundColor: active ? t.tint : t.cardSolid, borderWidth: 1, borderColor: active ? t.tint : t.outline }}>
                  <Text style={{ fontWeight: '800', color: active ? '#fff' : t.textMuted }}>{d}</Text>
                </View>
              </Press>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}>
        {loading ? (
          <SkeletonCard />
        ) : slots.length === 0 ? (
          <EmptyState icon="cafe-outline" title="No classes" sub={`Nothing scheduled for ${day}. Time to recharge.`} />
        ) : (
          <Animated.View key={day} entering={FadeIn}>
            {slots.map((c, i) => (
              <Animated.View key={c.id} entering={FadeInDown.delay(i * 50).springify()}>
                <SlotRow c={c} />
              </Animated.View>
            ))}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function SlotRow({ c }: { c: ClassSlot }) {
  const t = useTheme();
  const col = TYPE_COLOR[c.type ?? 'Lecture'] ?? t.tint;
  return (
    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
      <View style={{ alignItems: 'center', width: 52, paddingTop: 4 }}>
        <Text style={{ fontWeight: '800', color: t.text }}>{c.start}</Text>
        <Text style={{ color: t.textFaint, fontSize: 11 }}>{c.end}</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 15, borderWidth: 1, borderColor: t.outline, borderLeftWidth: 4, borderLeftColor: col }}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Text style={{ fontWeight: '800', color: t.text, fontSize: 15, flex: 1 }} numberOfLines={1}>{c.courseName}</Text>
          <View style={{ backgroundColor: col + '20', borderRadius: 7, paddingHorizontal: 8, paddingVertical: 3 }}>
            <Text style={{ color: col, fontSize: 11, fontWeight: '700' }}>{c.type}</Text>
          </View>
        </View>
        <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>{c.courseCode}</Text>
        <View style={{ flexDirection: 'row', gap: 14, marginTop: 8 }}>
          <Text style={{ color: t.textFaint, fontSize: 12 }}>📍 {c.room}</Text>
          <Text style={{ color: t.textFaint, fontSize: 12 }}>👤 {c.faculty}</Text>
        </View>
      </View>
    </View>
  );
}
