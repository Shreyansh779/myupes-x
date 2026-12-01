import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { isoDate, monday, svc, ttKey } from '../../api/services';
import type { AttendanceSummary, ClassSlot } from '../../api/types';
import { Page } from '../../components/Page';
import { Press } from '../../components/Press';
import { PillButton, StatusBadge, statusOf, Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { matchCourse } from '../../store/marks';
import { pastel, radius, tileInk, useTheme } from '../../theme';
import { crossfade, enter, pageIn } from '../../theme/motion';

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Timetable() {
  const t = useTheme();
  const fg = useForeground();
  const [week, setWeek] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const { data, loading, refreshing, refresh } = useAsync(() => svc.timetable(week), [week, fg], peek<ClassSlot[]>(ttKey(week))?.data ?? null);
  const subjectColor = useSubjectColor();
  const courses = peek<AttendanceSummary>('attendance')?.data.courses ?? [];

  const mon = monday(week);
  const dates = Array.from({ length: 7 }, (_, i) => new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + i));
  const now = new Date();
  const today = isoDate(now);
  const [day, setDay] = useState(today);
  const selected = dates.find((d) => isoDate(d) === day) ?? dates[0];
  // Either arrow lands on that week's Monday.
  const goWeek = (w: number) => {
    setDir(w >= week ? 1 : -1);
    setWeek(w);
    setDay(isoDate(monday(w)));
  };
  const goToday = () => {
    setDir(week > 0 ? -1 : 1);
    setWeek(0);
    setDay(today);
  };
  const onToday = week === 0 && day === today;
  const sel = isoDate(selected);
  const slots = (data ?? []).filter((c) => c.date === sel).sort((a, b) => a.start.localeCompare(b.start));
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const classesOn = (iso: string) => (data ?? []).filter((c) => c.date === iso).length;

  return (
    <Page
      eyebrow={week === 0 ? 'This week' : `${fmt(dates[0])} – ${fmt(dates[6])}`}
      title="Timetable"
      refreshing={refreshing}
      onRefresh={refresh}
      right={
        <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}>
          {!onToday && (
            <Press onPress={goToday} accessibilityLabel="Go to today" hitSlop={8}>
              <View style={{ borderWidth: 3, borderColor: t.edge, borderRadius: radius.sm, backgroundColor: pastel.butter, paddingHorizontal: 10, paddingVertical: 4, marginRight: 4 }}>
                <Text style={{ color: tileInk, fontSize: 12, fontWeight: '900', letterSpacing: 0.5, textTransform: 'uppercase' }}>Today</Text>
              </View>
            </Press>
          )}
          <Press onPress={() => goWeek(week - 1)} accessibilityLabel="Previous week" hitSlop={8} style={{ padding: 6 }}>
            <Ionicons name="chevron-back" size={24} color={t.text} />
          </Press>
          <Press onPress={() => goWeek(week + 1)} accessibilityLabel="Next week" hitSlop={8} style={{ padding: 6 }}>
            <Ionicons name="chevron-forward" size={24} color={t.text} />
          </Press>
        </View>
      }>
      <Animated.View key={`w${week}`} entering={pageIn(dir)} style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 18 }}>
        {dates.map((d) => {
          const iso = isoDate(d);
          const active = iso === sel;
          const n = classesOn(iso);
          return (
            <Press key={iso} onPress={() => setDay(iso)} accessibilityLabel={`${d.toDateString()}, ${n} classes`} accessibilityState={{ selected: active }}>
              <View
                style={{
                  width: 44, paddingVertical: 8, borderRadius: radius.sm, alignItems: 'center',
                  backgroundColor: active ? t.tint : iso === today ? pastel.butter : t.paper,
                  borderWidth: active || iso === today ? 3 : 2, borderColor: t.edge,
                }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? t.tintOn : iso === today ? tileInk : t.textMuted, textTransform: 'uppercase' }}>{d.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
                <Text style={{ fontSize: 17, fontWeight: '900', color: active ? t.tintOn : iso === today ? tileInk : t.text }}>{d.getDate()}</Text>
                {/* one dot per class, up to 4 */}
                <View style={{ flexDirection: 'row', gap: 2, height: 4, marginTop: 4 }}>
                  {Array.from({ length: Math.min(n, 4) }, (_, i) => (
                    <View key={i} style={{ width: 4, height: 4, backgroundColor: active ? t.tintOn : iso === today ? tileInk : t.textMuted }} />
                  ))}
                </View>
              </View>
            </Press>
          );
        })}
      </Animated.View>

      {slots.length > 0 && (
        <Text style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 10 }}>
          {selected.toLocaleDateString('en-IN', { weekday: 'long' })} · {slots.length} class{slots.length > 1 ? 'es' : ''} · {slots[0].start}–{slots[slots.length - 1].end}
        </Text>
      )}

      {loading ? (
        <Tile>
          <TileText muted>Loading…</TileText>
        </Tile>
      ) : slots.length === 0 ? (
        <Tile>
          <TileText style={{ fontSize: 16, fontWeight: '800' }}>No classes</TileText>
          <TileText muted style={{ fontSize: 13, marginTop: 2 }}>Nothing scheduled for {selected.toLocaleDateString('en-IN', { weekday: 'long' })}.</TileText>
        </Tile>
      ) : (
        <Animated.View key={sel} entering={crossfade} style={{ gap: 12 }}>
          {slots.map((c, i) => {
            const col = subjectColor(c.courseName);
            const m = matchCourse(courses, c.courseName);
            const live = sel === today && c.start <= hm(now) && hm(now) < c.end;
            return (
              <Animated.View key={c.id} entering={enter(i)} style={{ flexDirection: 'row', gap: 10 }}>
                {/* time rail */}
                <View style={{ width: 48, paddingTop: 12 }}>
                  <Text style={{ fontSize: 15, fontWeight: '900', color: t.text, fontVariant: ['tabular-nums'] }}>{c.start}</Text>
                  <Text style={{ fontSize: 12, fontWeight: '600', color: t.textMuted, fontVariant: ['tabular-nums'] }}>{c.end}</Text>
                </View>
                <Tile color={col} style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                    {live && <Tag label="NOW" />}
                    {m && <StatusBadge status={statusOf(m.present, m.total)} />}
                  </View>
                  <TileText on={col} style={{ fontSize: 16, fontWeight: '800', marginTop: live || (m && statusOf(m.present, m.total) !== 'ok') ? 6 : 0 }}>{c.courseName}</TileText>
                  <TileText on={col} muted style={{ fontSize: 13, fontWeight: '600', marginTop: 3 }}>
                    {[c.room, c.faculty].filter(Boolean).join(' · ')}
                  </TileText>
                  {c.link && (
                    <View style={{ flexDirection: 'row', marginTop: 10 }}>
                      <PillButton filled label="Join class ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
                    </View>
                  )}
                </Tile>
              </Animated.View>
            );
          })}
        </Animated.View>
      )}
    </Page>
  );
}

function Tag({ label }: { label: string }) {
  return (
    <View style={{ backgroundColor: '#FFFFFF', borderWidth: 2, borderColor: tileInk, borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ fontSize: 10.5, fontWeight: '900', letterSpacing: 0.4, color: tileInk }}>{label}</Text>
    </View>
  );
}
