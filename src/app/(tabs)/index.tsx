import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Linking, Text, View, type TextStyle } from 'react-native';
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
import { tileInk, useTheme } from '../../theme';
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
  const later = todays.filter((c) => c !== featured && c.start > nowHM);
  const earlier = todays.filter((c) => c !== featured && c.start <= nowHM);

  const courseFor = (c: ClassSlot): AttendanceCourse | null => {
    const m = matchCourse(att.data?.courses ?? [], c.courseName);
    return m && withMarks(m, marks);
  };
  const statusFor = (c: ClassSlot): Status => {
    const m = courseFor(c);
    return m ? statusOf(m.present, m.total) : 'ok';
  };
  const cls =(c: ClassSlot) => ({ c, color: subjectColor(c.courseName), status: statusFor(c), mark: marks[markKey(c)], onMark: (v: boolean | null) => setMark(markKey(c), v) });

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
        <View style={{ gap: 12 }}>
          {featured ? (
            <Animated.View entering={enter(0)}>
              <Featured {...cls(featured)} live={featured.start <= nowHM} now={now} />
            </Animated.View>
          ) : (
            <Tile>
              <TileText style={{ fontSize: 18, fontWeight: '900' }}>Done for today</TileText>
              <TileText muted style={{ fontSize: 13, marginTop: 2 }}>No more classes. Mark the ones below if you haven&apos;t.</TileText>
            </Tile>
          )}

          {later.length > 0 && (
            <>
              <SectionLabel>Later today</SectionLabel>
              {later.map((c, i) => (
                <Animated.View key={c.id} entering={enter(i + 1)}>
                  <Upcoming {...cls(c)} />
                </Animated.View>
              ))}
            </>
          )}

          {earlier.length > 0 && (
            <>
              <SectionLabel>Earlier today</SectionLabel>
              {earlier.map((c, i) => (
                <Animated.View key={c.id} entering={enter(later.length + i + 1)}>
                  <Past {...cls(c)} />
                </Animated.View>
              ))}
            </>
          )}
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
    <View style={{ marginTop: 24 }}>
      <SectionLabel style={{ marginBottom: 10 }}>Deadlines</SectionLabel>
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

type ClassProps = { c: ClassSlot; color: TileColor; status: Status; mark?: boolean; onMark: (v: boolean | null) => void };

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const span = (min: number) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${min % 60} min` : ''}`);

function SectionLabel({ children, style }: { children: string; style?: TextStyle }) {
  const t = useTheme();
  return (
    <Text accessibilityRole="header" style={[{ fontSize: 13, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase', color: t.textMuted, marginTop: 8 }, style]}>
      {children}
    </Text>
  );
}

/** The class happening now (or next): where to be is the biggest thing on the screen. */
function Featured({ c, color, status, mark, onMark, live, now }: ClassProps & { live: boolean; now: Date }) {
  const mins = toMin(hm(now));
  const when = live ? `${span(toMin(c.end) - mins)} left` : `starts in ${span(toMin(c.start) - mins)}`;
  return (
    <Tile color={color}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <View style={{ backgroundColor: tileInk, paddingHorizontal: 8, paddingVertical: 3 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 12, fontWeight: '900', letterSpacing: 0.8 }}>{live ? 'NOW' : 'NEXT'}</Text>
        </View>
        <TileText on={color} style={{ fontSize: 14, fontWeight: '900', fontVariant: ['tabular-nums'] }}>
          {c.start}–{c.end}
        </TileText>
        <TileText on={color} muted style={{ fontSize: 13, fontWeight: '800' }}>· {when}</TileText>
      </View>
      <TileText on={color} style={{ fontSize: 21, fontWeight: '900', marginTop: 10, letterSpacing: -0.3 }}>{c.courseName}</TileText>
      {c.room ? (
        <View style={{ marginTop: 8 }}>
          <TileText on={color} muted style={{ fontSize: 11, fontWeight: '900', letterSpacing: 0.8 }}>ROOM</TileText>
          <TileText on={color} style={{ fontSize: 40, fontWeight: '900', letterSpacing: -1, lineHeight: 44, fontVariant: ['tabular-nums'] }}>{c.room}</TileText>
        </View>
      ) : null}
      {c.faculty ? <TileText on={color} muted style={{ fontSize: 13, fontWeight: '700', marginTop: 4 }}>{c.faculty}</TileText> : null}
      <StatusBadge status={status} style={{ marginTop: 10 }} />
      {(c.link || live) && (
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          {c.link && <PillButton filled label="Join class ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />}
          {live && <Attend mark={mark} onMark={onMark} on={color} />}
        </View>
      )}
    </Tile>
  );
}

/** A class still to come: time on the left, one per row, in order. */
function Upcoming({ c, color, status }: ClassProps) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ width: 48, paddingTop: 14 }}>
        <Text style={{ fontSize: 15, fontWeight: '900', color: t.text, fontVariant: ['tabular-nums'] }}>{c.start}</Text>
        <Text style={{ fontSize: 12, fontWeight: '600', color: t.textMuted, fontVariant: ['tabular-nums'] }}>{c.end}</Text>
      </View>
      <Tile color={color} style={{ flex: 1 }}>
        <StatusBadge status={status} style={{ marginBottom: 6 }} />
        <TileText on={color} style={{ fontSize: 16, fontWeight: '900' }}>{c.courseName}</TileText>
        <TileText on={color} style={{ fontSize: 14, fontWeight: '800', marginTop: 3 }}>
          {[c.room, c.faculty].filter(Boolean).join(' · ')}
        </TileText>
        {c.link && (
          <View style={{ flexDirection: 'row', marginTop: 10 }}>
            <PillButton small filled label="Join ↗" a11y={`Join ${c.courseName} online`} onPress={() => Linking.openURL(c.link!)} />
          </View>
        )}
      </Tile>
    </View>
  );
}

/** A class already over: plain and compact, just there to mark attendance. */
function Past({ c, mark, onMark }: ClassProps) {
  const t = useTheme();
  return (
    <Tile>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <Text style={{ width: 44, fontSize: 13, fontWeight: '900', color: t.textMuted, fontVariant: ['tabular-nums'] }}>{c.start}</Text>
        <View style={{ flex: 1, gap: 6 }}>
          <TileText numberOfLines={1} style={{ fontSize: 14, fontWeight: '800' }}>{c.courseName}</TileText>
          <Attend mark={mark} onMark={onMark} on="paper" />
        </View>
      </View>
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
