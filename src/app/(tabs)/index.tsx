import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { isoDate, svc, ttKey } from '../../api/services';
import type { AttendanceCourse, AttendanceSummary, ClassSlot, LmsDeadline } from '../../api/types';
import { Page } from '../../components/Page';
import { Press } from '../../components/Press';
import { PillButton, StatusBadge, statusOf, Tile, TileText, type Status, type TileColor } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useHiddenDeadlines } from '../../store/hiddenDeadlines';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { markKey, matchCourse, useMarks, withMarks } from '../../store/marks';
import { useTheme } from '../../theme';
import { enter, pop } from '../../theme/motion';

const hm = (d: Date) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

export default function Today() {
  const t = useTheme();
  const now = new Date();
  const today = isoDate(now);
  const fg = useForeground(); // refetch every time the app is opened
  const tt = useAsync(() => svc.timetable(0), [fg], peek<ClassSlot[]>(ttKey(0))?.data ?? null);
  const att = useAsync((force) => svc.attendance(force), [fg], peek<AttendanceSummary>('attendance')?.data ?? null);
  const dl = useAsync(() => svc.lmsDeadlines(), [fg], peek<LmsDeadline[]>('lms:deadlines')?.data ?? null);
  const { hidden } = useHiddenDeadlines();
  const subjectColor = useSubjectColor();
  const { marks, setMark } = useMarks();

  const todays = (tt.data ?? []).filter((c) => c.date === today).sort((a, b) => a.start.localeCompare(b.start));
  const nowHM = hm(now);
  const featured = todays.find((c) => c.start <= nowHM && nowHM < c.end) ?? todays.find((c) => c.start > nowHM) ?? null;
  const rest = todays.filter((c) => c !== featured);

  const courseFor = (c: ClassSlot): AttendanceCourse | null => {
    const m = matchCourse(att.data?.courses ?? [], c.courseName);
    return m && withMarks(m, marks);
  };
  const statusFor = (c: ClassSlot): Status => {
    const m = courseFor(c);
    return m ? statusOf(m.present, m.total) : 'ok';
  };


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

      {(() => { const vis = (dl.data ?? []).filter((d) => !hidden.has(d.id)); return vis.length > 0 ? <Deadlines items={vis.slice(0, 3)} /> : null; })()}
    </Page>
  );
}

/** The next few LMS deadlines, as compact rows that open the native item screen. */
function Deadlines({ items }: { items: LmsDeadline[] }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: 20 }}>
      <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 10 }}>DEADLINES</TileText>
      <View style={{ gap: 10 }}>
        {items.map((d) => {
          const days = Math.round((d.due - Date.now()) / 86400000);
          const soon = days <= 2;
          const when = days < 0 ? 'Overdue' : days === 0 ? 'Today' : days === 1 ? 'Tomorrow' : `In ${days} days`;
          return (
            <Tile
              key={d.id}
              color={soon ? 'rose' : 'sky'}
              label={`${d.title}, ${when}`}
              onPress={d.cmid > 0 && d.courseId > 0 ? () => router.push({ pathname: '/item/[cmid]', params: { cmid: String(d.cmid), courseId: String(d.courseId), title: d.title } }) : undefined}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View style={{ flex: 1 }}>
                  <TileText on={soon ? 'rose' : 'sky'} style={{ fontSize: 15, fontWeight: '800' }} numberOfLines={1}>{d.title}</TileText>
                  <TileText on={soon ? 'rose' : 'sky'} muted style={{ fontSize: 12, fontWeight: '700', marginTop: 1 }} numberOfLines={1}>{d.course}</TileText>
                </View>
                <TileText on={soon ? 'rose' : 'sky'} style={{ fontSize: 13, fontWeight: '800' }}>{when}</TileText>
              </View>
            </Tile>
          );
        })}
      </View>
    </View>
  );
}

/** The class happening now (or next): the big tile, with Join for online classes. */
function Featured({ c, color, status, live, mark, onMark }: { c: ClassSlot; color: TileColor; status: Status; live: boolean; mark?: boolean; onMark: (v: boolean | null) => void }) {
  return (
    <Tile color={color} style={{ width: '100%' }}>
      <StatusBadge status={status} style={{ marginBottom: 6 }} />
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
      <StatusBadge status={status} style={{ marginBottom: 6 }} />
      <TileText on={color} muted style={{ fontSize: 11, fontWeight: '800' }}>
        {c.start}
      </TileText>
      <TileText on={color} numberOfLines={2} style={{ fontSize: 14, fontWeight: '800', marginTop: 2 }}>
        {c.courseName}
      </TileText>
      <TileText on={color} muted style={{ fontSize: 12, fontWeight: '600', marginTop: 4 }} numberOfLines={1}>
        {c.room ?? ''}
      </TileText>
      {started ? (
        <View style={{ marginTop: 8 }}>
          <Attend mark={mark} onMark={onMark} on={color} />
        </View>
      ) : c.link ? (
        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          <PillButton small filled label="Join ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
        </View>
      ) : null}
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
