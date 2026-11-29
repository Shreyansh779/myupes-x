import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { isoDate, svc } from '../../api/services';
import { Page } from '../../components/Page';
import { Press } from '../../components/Press';
import { PillButton, Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { radius, useTheme } from '../../theme';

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
  const [week, setWeek] = useState(0);
  const { data, loading, refreshing, refresh } = useAsync(() => svc.timetable(week), [week]);
  const dates = weekDates(week);
  const today = isoDate(new Date());
  const [day, setDay] = useState(today);
  // Paging weeks keeps the same weekday selected.
  const selected = dates.find((d) => isoDate(d) === day) ?? dates[(new Date(`${day}T00:00:00`).getDay() + 6) % 7];
  const sel = isoDate(selected);
  const slots = (data ?? []).filter((c) => c.date === sel).sort((a, b) => a.start.localeCompare(b.start));
  const fmt = (d: Date) => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });

  return (
    <Page eyebrow={week === 0 ? 'This week' : `${fmt(dates[0])} – ${fmt(dates[6])}`} title="Timetable" refreshing={refreshing} onRefresh={refresh}
      right={
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <Press onPress={() => setWeek(week - 1)} accessibilityLabel="Previous week" hitSlop={8} style={{ padding: 6 }}>
            <Ionicons name="chevron-back" size={24} color={t.text} />
          </Press>
          <Press onPress={() => setWeek(week + 1)} accessibilityLabel="Next week" hitSlop={8} style={{ padding: 6 }}>
            <Ionicons name="chevron-forward" size={24} color={t.text} />
          </Press>
        </View>
      }>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 16 }}>
        {dates.map((d) => {
          const iso = isoDate(d);
          const active = iso === sel;
          return (
            <Press key={iso} onPress={() => setDay(iso)} accessibilityLabel={d.toDateString()} accessibilityState={{ selected: active }}>
              <View
                style={{
                  width: 44, paddingVertical: 8, borderRadius: radius.md, alignItems: 'center',
                  backgroundColor: active ? t.tint : 'transparent',
                  borderWidth: 2, borderColor: active || iso === today ? t.tint : t.outline,
                }}>
                <Text style={{ fontSize: 11, fontWeight: '700', color: active ? t.tintOn : t.textMuted }}>{d.toLocaleDateString('en-US', { weekday: 'short' })}</Text>
                <Text style={{ fontSize: 17, fontWeight: '900', color: active ? t.tintOn : t.text }}>{d.getDate()}</Text>
              </View>
            </Press>
          );
        })}
      </View>

      {loading ? (
        <Tile>
          <TileText muted>Loading…</TileText>
        </Tile>
      ) : slots.length === 0 ? (
        <Tile>
          <TileText style={{ fontSize: 16, fontWeight: '800' }}>No classes</TileText>
        </Tile>
      ) : (
        <View style={{ gap: 12 }}>
          {slots.map((c) => (
            <Tile key={c.id}>
              <TileText muted style={{ fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{c.start} – {c.end}</TileText>
              <TileText style={{ fontSize: 16, fontWeight: '800', marginTop: 3 }}>{c.courseName}</TileText>
              <TileText muted style={{ fontSize: 13, fontWeight: '600', marginTop: 2 }}>{[c.room, c.faculty].filter(Boolean).join(' · ')}</TileText>
              {c.link && (
                <View style={{ flexDirection: 'row', marginTop: 10 }}>
                  <PillButton filled label="Join class ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
                </View>
              )}
            </Tile>
          ))}
        </View>
      )}
    </Page>
  );
}
