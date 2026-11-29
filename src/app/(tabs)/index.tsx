import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { budget, isoDate, svc } from '../../api/services';
import type { AttendanceCourse, ClassSlot } from '../../api/types';
import { Page } from '../../components/Page';
import { Press } from '../../components/Press';
import { PillButton, statusColor, Tile, TileText, type TileColor } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { markKey, matchCourse, useMarks, withMarks } from '../../store/marks';
import { useTheme } from '../../theme';

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Today() {
  const t = useTheme();
  const now = new Date();
  const today = isoDate(now);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const tomorrow = isoDate(tomorrowDate);

  // This week + next, so "tomorrow" works on a Sunday too.
  const tt = useAsync(async () => [...(await svc.timetable(0)), ...(await svc.timetable(1))]);
  const att = useAsync((force) => svc.attendance(force));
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
  const colorFor = (c: ClassSlot): TileColor => {
    const m = courseFor(c);
    return m ? statusColor(m.present, m.total) : 'sky';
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
          {featured && <Featured c={featured} live={featured.start <= nowHM} mark={marks[markKey(featured)]} onMark={(v) => setMark(markKey(featured), v)} />}
          {rest.map((c) => (
            <Small key={c.id} c={c} color={colorFor(c)} started={c.start <= nowHM} mark={marks[markKey(c)]} onMark={(v) => setMark(markKey(c), v)} />
          ))}
        </View>
      )}

      {warn.length > 0 && (
        <Tile color={warn.some((m) => !budget(m.present, m.total).safe) ? 'rose' : 'butter'} style={{ marginTop: 12 }}>
          <TileText on="butter" muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>HEADS UP</TileText>
          {warn.map((m) => {
            const b = budget(m.present, m.total);
            return (
              <TileText key={m.courseCode} on="butter" style={{ fontSize: 15, fontWeight: '800', marginTop: 4 }}>
                {b.safe ? `Can't miss ${m.courseName}` : `${m.courseName}: attend the next ${b.n}`}
              </TileText>
            );
          })}
        </Tile>
      )}

      {!tt.loading && (
        <Tile style={{ marginTop: 12 }}>
          <TileText muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>TOMORROW</TileText>
          <TileText style={{ fontSize: 15, fontWeight: '800', marginTop: 3 }}>
            {tomorrows.length ? `${tomorrows.length} class${tomorrows.length > 1 ? 'es' : ''} · first at ${tomorrows[0].start}` : 'No classes'}
          </TileText>
        </Tile>
      )}
    </Page>
  );
}

/** The class happening now (or next): the big tile, with Join for online classes. */
function Featured({ c, live, mark, onMark }: { c: ClassSlot; live: boolean; mark?: boolean; onMark: (v: boolean | null) => void }) {
  return (
    <Tile style={{ width: '100%' }}>
      <TileText muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>
        {live ? 'NOW' : 'NEXT'} · {c.start}–{c.end}
      </TileText>
      <TileText style={{ fontSize: 19, fontWeight: '900', marginTop: 3, letterSpacing: -0.3 }}>{c.courseName}</TileText>
      <TileText muted style={{ fontSize: 13, fontWeight: '600', marginTop: 2 }}>
        {[c.room, c.faculty].filter(Boolean).join(' · ')}
      </TileText>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 12, alignItems: 'center' }}>
        {c.link && <PillButton filled label="Join class ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />}
        {live && <Attend mark={mark} onMark={onMark} on="paper" />}
      </View>
    </Tile>
  );
}

/** Any other class today: half width, coloured by that subject's status. */
function Small({ c, color, started, mark, onMark }: { c: ClassSlot; color: TileColor; started: boolean; mark?: boolean; onMark: (v: boolean | null) => void }) {
  return (
    <Tile color={color} style={{ width: '48%' }}>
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
      <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
        <TileText on={on} style={{ fontSize: 13, fontWeight: '800' }}>{mark ? '✓ Attended' : '✕ Missed'}</TileText>
        <Press onPress={() => onMark(null)} accessibilityLabel="Undo mark" hitSlop={10}>
          <TileText on={on} muted style={{ fontSize: 13, fontWeight: '700', textDecorationLine: 'underline' }}>Undo</TileText>
        </Press>
      </View>
    );
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      <PillButton label="✓" a11y="Mark attended" onPress={() => onMark(true)} />
      <PillButton label="✕" a11y="Mark missed" onPress={() => onMark(false)} />
    </View>
  );
}
