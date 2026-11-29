import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { isoDate, svc } from '../../api/services';
import { EmptyState } from '../../components/common';
import { SlotRow } from '../../components/SlotRow';
import { Press } from '../../components/Press';
import { SkeletonCard } from '../../components/Skeleton';
import { useAsync } from '../../hooks/useAsync';
import { useTheme } from '../../theme';

/** The 7 dates (Mon..Sun) of the week `offset` weeks from this one. */
function weekDates(offset: number) {
  const mon = new Date();
  mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7) + offset * 7);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(mon);
    d.setDate(mon.getDate() + i);
    return d;
  });
}

export default function Timetable() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [week, setWeek] = useState(0);
  const { data, loading, refreshing, refresh } = useAsync(() => svc.timetable(week), [week]);
  const dates = weekDates(week);
  const today = isoDate(new Date());
  const [day, setDay] = useState(today);
  // Changing week keeps the same weekday selected.
  const selected = dates.find((d) => isoDate(d) === day) ?? dates[(new Date(day).getDay() + 6) % 7];
  const sel = isoDate(selected);

  const slots = (data ?? []).filter((c) => c.date === sel).sort((a, b) => a.start.localeCompare(b.start));
  const range = `${dates[0].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} – ${dates[6].toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ paddingTop: insets.top + 12, paddingHorizontal: 18 }}>
        <Text style={{ fontSize: 30, fontWeight: '900', color: t.text, letterSpacing: -0.8 }}>Timetable</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <Press onPress={() => setWeek(week - 1)} accessibilityLabel="Previous week" style={{ padding: 8 }}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Press>
          <Press onPress={() => { setWeek(0); setDay(today); }} accessibilityLabel="Back to this week">
            <Text style={{ color: t.textMuted, fontWeight: '700' }}>{week === 0 ? 'This week' : range}</Text>
          </Press>
          <Press onPress={() => setWeek(week + 1)} accessibilityLabel="Next week" style={{ padding: 8 }}>
            <Ionicons name="chevron-forward" size={22} color={t.text} />
          </Press>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 4 }}>
          {dates.map((d) => {
            const iso = isoDate(d);
            const active = iso === sel;
            return (
              <Press key={iso} onPress={() => setDay(iso)}>
                <View style={{ width: 44, paddingVertical: 8, borderRadius: 14, alignItems: 'center', backgroundColor: active ? t.tint : t.cardSolid, borderWidth: 1, borderColor: iso === today && !active ? t.tint : active ? t.tint : t.outline }}>
                  <Text style={{ fontSize: 11, fontWeight: '700', color: active ? '#fff' : t.textMuted }}>{d.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
                  <Text style={{ fontSize: 16, fontWeight: '800', color: active ? '#fff' : t.text }}>{d.getDate()}</Text>
                </View>
              </Press>
            );
          })}
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}>
        {loading ? (
          <SkeletonCard />
        ) : slots.length === 0 ? (
          <EmptyState icon="cafe-outline" title="No classes" sub="Nothing scheduled for this day." />
        ) : (
          <Animated.View key={sel} entering={FadeIn}>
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
