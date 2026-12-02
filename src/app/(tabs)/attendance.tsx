import { router } from 'expo-router';
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { budget, svc } from '../../api/services';
import type { AttendanceCourse, AttendanceSummary } from '../../api/types';
import { Page } from '../../components/Page';
import { StatusBadge, statusOf, Tile, TileText, type TileColor } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { useMarks, withMarks } from '../../store/marks';
import { enter, layout } from '../../theme/motion';

export default function Attendance() {
  const fg = useForeground();
  const { data, loading, refreshing, refresh } = useAsync((force) => svc.attendance(force), [fg], peek<AttendanceSummary>('attendance')?.data ?? null);
  const subjectColor = useSubjectColor();
  const { marks } = useMarks();
  // Tightest first: below 75% (most classes to make up first), then by how many you can miss; ties by percentage.
  const slack = (c: AttendanceCourse) => {
    const b = budget(c.present, c.total);
    return b.safe ? b.n : -b.n - 1;
  };
  const courses = (data?.courses ?? [])
    .map((c) => withMarks(c, marks))
    .sort((a, b) => slack(a) - slack(b) || a.present * b.total - b.present * a.total);
  const below = courses.filter((c) => statusOf(c.present, c.total) === 'below').length;
  const edge = courses.filter((c) => statusOf(c.present, c.total) === 'edge').length;
  const eyebrow = !courses.length
    ? 'Every subject needs 75%'
    : [`${courses.length} subjects`, below ? `${below} below 75%` : 'all above 75%', edge ? `${edge} can't miss` : ''].filter(Boolean).join(' · ');

  return (
    <Page eyebrow={eyebrow} title="Attendance" refreshing={refreshing} onRefresh={refresh}>
      {loading || !data ? (
        <Tile>
          <TileText muted>Loading attendance…</TileText>
        </Tile>
      ) : courses.length ? (
        <View style={{ gap: 12 }}>
          {courses.map((c, i) => (
            <Animated.View key={c.courseCode} entering={enter(i)} layout={layout}>
              <Row c={c} color={subjectColor(c.courseName)} />
            </Animated.View>
          ))}
        </View>
      ) : (
        <Tile>
          <TileText>No subject-wise data yet. Overall: {data.overallPercent}%</TileText>
        </Tile>
      )}
    </Page>
  );
}

function Row({ c, color }: { c: AttendanceCourse; color: TileColor }) {
  const b = budget(c.present, c.total);
  const status = statusOf(c.present, c.total);
  return (
    <Tile
      color={color}
      label={`${c.courseName}, ${b.safe ? `can miss ${b.n}` : `must attend ${b.n}`}, ${c.percent} percent`}
      onPress={() => router.push({ pathname: '/subject/[code]', params: { code: c.courseCode } })}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ flex: 1, gap: 4 }}>
          <StatusBadge status={status} />
          <TileText on={color} style={{ fontSize: 16, fontWeight: '800', letterSpacing: -0.2 }}>{c.courseName}</TileText>
          <TileText on={color} muted style={{ fontSize: 13, fontWeight: '700' }}>
            {c.percent}% · {c.present} of {c.total}
          </TileText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <TileText on={color} style={{ fontSize: 46, fontWeight: '900', letterSpacing: -1.5, lineHeight: 48, fontVariant: ['tabular-nums'] }}>
            {b.n}
          </TileText>
          <TileText on={color} muted style={{ fontSize: 11, fontWeight: '800' }}>{b.safe ? 'can miss' : 'must attend'}</TileText>
        </View>
      </View>
    </Tile>
  );
}
