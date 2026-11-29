import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { budget, isoDate, svc, ttKey } from '../../api/services';
import type { AttendanceCourse, AttendanceSummary, ClassSlot } from '../../api/types';
import { Page } from '../../components/Page';
import { Press } from '../../components/Press';
import { PillButton, StatusBadge, statusOf, Tile, TileText, type Status, type TileColor } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { markKey, matchCourse, useMarks, withMarks } from '../../store/marks';
import { useTheme } from '../../theme';
import { enter, layout, pop } from '../../theme/motion';

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Today() {
  const t = useTheme();
  const now = new Date();
  const today = isoDate(now);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const tomorrow = isoDate(tomorrowDate);

  // This week + next, so "tomorrow" works on a Sunday too.
  const fg = useForeground(); // refetch every time the app is opened
  const cachedTT = [...(peek<ClassSlot[]>(ttKey(0))?.data ?? []), ...(peek<ClassSlot[]>(ttKey(1))?.data ?? [])];
  const tt = useAsync(async () => [...(await svc.timetable(0)), ...(await svc.timetable(1))], [fg], cachedTT.length ? cachedTT : null);
  const att = useAsync((force) => svc.attendance(force), [fg], peek<AttendanceSummary>('attendance')?.data ?? null);
  const subjectColor = useSubjectColor();
  const [showTomorrow, setShowTomorrow] = useState(false);
  const { marks, setMark } = useMarks();

  const todays = (tt.data ?? []).filter((c) => c.date === today).sort((a, b) => a.start.localeCompare(b.start));
  const tomorrows = (tt.data ?? []).filter((c) => c.date === tomorrow).sort((a, b) => a.start.localeCompare(b.start));
  const nowHM = hm(now);
  const featured = todays.find((c) => c.start <= nowHM && nowHM < c.end) ?? todays.find((c) => c.start > nowHM) ?? null;
  const rest = todays.filter((c) => c !== featured);

  const courseFor = (c: ClassSlot): AttendanceCourse | null => {
    const m = matchCourse(att.data?.courses ?? [], c.courseName);
    return m && withMarks(m, todays, marks);
  };
  const statusFor = (c: ClassSlot): Status => {
    const m = courseFor(c);
    return m ? statusOf(m.present, m.total) : 'ok';
  };

  // Subjects on today's list that can't take another absence.
  const warn = [...new Map(todays.map((c) => [c.courseName, courseFor(c)])).values()]
    .filter((m): m is AttendanceCourse => !!m && !(budget(m.present, m.total).safe && budget(m.present, m.total).n > 0));

  const refreshing = tt.refreshing || att.refreshing;
  const onRefresh = () => {
    tt.refresh();
    att.refresh();
  };

  return (
    <Page
      eyebrow={now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
      title="Today"
      refreshing={refreshing}
      onRefresh={onRefresh}
      right={
        <Press onPress={() => router.push('/settings')} accessibilityLabel="Settings" hitSlop={10}>
          <Ionicons name="settings-outline" size={24} color={t.text} />
        </Press>
      }>
      {tt.loading ? (
        <Tile>
          <TileText muted>Loading your day…</TileText>
        </Tile>
      ) : todays.length === 0 ? (
        <Tile>
          <TileText style={{ fontSize: 18, fontWeight: '800' }}>No classes today</TileText>
        </Tile>
      ) : (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 }}>
          {featured && <Animated.View entering={enter(0)} style={{ width: '100%' }}><Featured c={featured} color={subjectColor(featured.courseName)} status={statusFor(featured)} live={featured.start <= nowHM} mark={marks[markKey(featured)]} onMark={(v) => setMark(markKey(featured), v)} /></Animated.View>}
          {rest.map((c, i) => (
            <Animated.View key={c.id} entering={enter(i + 1)} style={{ width: '48%' }}>
            <Small c={c} color={subjectColor(c.courseName)} status={statusFor(c)} started={c.start <= nowHM} mark={marks[markKey(c)]} onMark={(v) => setMark(markKey(c), v)} />
            </Animated.View>
          ))}
        </View>
      )}

      {warn.length > 0 && (
        <Animated.View entering={enter(todays.length + 1)} layout={layout}>
        <Tile style={{ marginTop: 12 }}>
          <TileText muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>HEADS UP</TileText>
          {warn.map((m) => {
            const b = budget(m.present, m.total);
            return (
              <View key={m.courseCode} style={{ marginTop: 8, gap: 4 }}>
                <StatusBadge status={statusOf(m.present, m.total)} />
                <TileText style={{ fontSize: 15, fontWeight: '800' }}>
                  {b.safe ? `Can't miss ${m.courseName}` : `${m.courseName}: attend the next ${b.n}`}
                </TileText>
              </View>
            );
          })}
        </Tile>
        </Animated.View>
      )}

      {!tt.loading && (
        <Animated.View entering={enter(todays.length + 2)} layout={layout}>
        <Tile
          style={{ marginTop: 12 }}
          onPress={tomorrows.length ? () => setShowTomorrow((v) => !v) : undefined}
          label={showTomorrow ? "Hide tomorrow's classes" : "Show tomorrow's classes"}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <View style={{ flex: 1 }}>
              <TileText muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>TOMORROW</TileText>
              <TileText style={{ fontSize: 15, fontWeight: '800', marginTop: 3 }}>
                {tomorrows.length ? `${tomorrows.length} class${tomorrows.length > 1 ? 'es' : ''} · first at ${tomorrows[0].start}` : 'No classes'}
              </TileText>
            </View>
            {tomorrows.length > 0 && <Ionicons name={showTomorrow ? 'chevron-up' : 'chevron-down'} size={20} color={t.text} />}
          </View>
          {showTomorrow &&
            tomorrows.map((c, i) => {
              const col = subjectColor(c.courseName);
              return (
                <Animated.View key={c.id} entering={enter(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 10 }}>
                  <TileText style={{ width: 44, fontSize: 13, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{c.start}</TileText>
                  <Tile color={col} style={{ flex: 1, paddingVertical: 9 }}>
                    <TileText on={col} numberOfLines={1} style={{ fontSize: 14, fontWeight: '800' }}>{c.courseName}</TileText>
                    <TileText on={col} muted numberOfLines={1} style={{ fontSize: 12, fontWeight: '600' }}>{[c.room, c.faculty].filter(Boolean).join(' · ')}</TileText>
                  </Tile>
                </Animated.View>
              );
            })}
        </Tile>
        </Animated.View>
      )}
    </Page>
  );
}

/** The class happening now (or next): the big tile, with Join for online classes. */
function Featured({ c, color, status, live, mark, onMark }: { c: ClassSlot; color: TileColor; status: Status; live: boolean; mark?: boolean; onMark: (v: boolean | null) => void }) {
  return (
    <Tile color={color} style={{ width: '100%' }}>
      <StatusBadge status={status} />
      <TileText on={color} muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>
        {live ? 'NOW' : 'NEXT'} · {c.start}–{c.end}
      </TileText>
      <TileText on={color} style={{ fontSize: 19, fontWeight: '900', marginTop: 3, letterSpacing: -0.3 }}>{c.courseName}</TileText>
      <TileText on={color} muted style={{ fontSize: 13, fontWeight: '600', marginTop: 2 }}>
        {[c.room, c.faculty].filter(Boolean).join(' · ')}
      </TileText>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' }}>
        {c.link && <PillButton filled label="Join class ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />}
        {live && <Attend mark={mark} onMark={onMark} on={color} />}
      </View>
    </Tile>
  );
}

/** Any other class today: half width, in the subject's colour, status as a badge. */
function Small({ c, color, status, started, mark, onMark }: { c: ClassSlot; color: TileColor; status: Status; started: boolean; mark?: boolean; onMark: (v: boolean | null) => void }) {
  return (
    <Tile color={color} style={{ flex: 1 }}>
      <StatusBadge status={status} />
      <TileText on={color} muted style={{ fontSize: 11, fontWeight: '800' }}>
        {c.start}
      </TileText>
      <TileText on={color} numberOfLines={2} style={{ fontSize: 14, fontWeight: '800', marginTop: 2 }}>
        {c.courseName}
      </TileText>
      {started ? (
        <View style={{ marginTop: 8 }}>
          <Attend mark={mark} onMark={onMark} on={color} />
        </View>
      ) : (
        <TileText on={color} muted style={{ fontSize: 12, fontWeight: '600', marginTop: 4 }} numberOfLines={1}>
          {c.room ?? ''}
        </TileText>
      )}
    </Tile>
  );
}

/** "Attended?" ✓ / ✕, or the mark with an Undo. */
function Attend({ mark, onMark, on }: { mark?: boolean; onMark: (v: boolean | null) => void; on: TileColor }) {
  if (mark !== undefined)
    return (
      <Animated.View entering={pop} style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <TileText on={on} style={{ fontSize: 13, fontWeight: '800' }}>{mark ? '✓ Attended' : '✕ Missed'}</TileText>
        <Press onPress={() => onMark(null)} accessibilityLabel="Undo mark" hitSlop={10}>
          <TileText on={on} muted style={{ fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>Undo</TileText>
        </Press>
      </Animated.View>
    );
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <PillButton label="✓" a11y="Mark attended" onPress={() => onMark(true)} />
      <PillButton label="✕" a11y="Mark missed" onPress={() => onMark(false)} />
    </View>
  );
}
