import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { peek } from '../../api/cache';
import { svc } from '../../api/services';
import type { LmsCourse, LmsDeadline, LmsGrade } from '../../api/types';
import { Page } from '../../components/Page';
import { PillButton, Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useForeground } from '../../hooks/useForeground';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { enter } from '../../theme/motion';
import { useTheme } from '../../theme';

const dueLabel = (ms: number) => {
  const days = Math.round((ms - Date.now()) / 86400000);
  const d = new Date(ms);
  const date = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
  const time = d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  if (days < 0) return `Overdue · ${date}`;
  if (days === 0) return `Due today · ${time}`;
  if (days === 1) return `Due tomorrow · ${time}`;
  if (days <= 7) return `In ${days} days · ${date}`;
  return `Due ${date}`;
};

export default function Lms() {
  const t = useTheme();
  const fg = useForeground();
  const dl = useAsync((f) => svc.lmsDeadlines(), [fg], peek<LmsDeadline[]>('lms:deadlines')?.data ?? null);
  const co = useAsync((f) => svc.lmsCourses(), [fg], peek<LmsCourse[]>('lms:courses')?.data ?? null);
  const gr = useAsync((f) => svc.lmsGrades(), [fg], peek<Record<number, LmsGrade>>('lms:grades')?.data ?? null);
  const subjectColor = useSubjectColor();

  const onRefresh = () => {
    dl.refresh();
    co.refresh();
    gr.refresh();
  };
  const deadlines = (dl.data ?? []).slice(0, 10);

  return (
    <Page eyebrow="Moodle coursework" title="LMS" refreshing={dl.refreshing || co.refreshing} onRefresh={onRefresh}>
      <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 10 }}>DEADLINES</TileText>
      {dl.loading && !dl.data ? (
        <Tile>
          <TileText muted>Loading deadlines…</TileText>
        </Tile>
      ) : deadlines.length ? (
        <View style={{ gap: 12 }}>
          {deadlines.map((d, i) => {
            const soon = d.due - Date.now() < 2 * 86400000;
            return (
              <Animated.View key={d.id} entering={enter(i)}>
                <Tile color={soon ? 'rose' : subjectColor(d.course)}>
                  <TileText on={soon ? 'rose' : subjectColor(d.course)} muted style={{ fontSize: 11, fontWeight: '800', letterSpacing: 0.3 }}>
                    {d.kind.toUpperCase()} · {dueLabel(d.due)}
                  </TileText>
                  <TileText on={soon ? 'rose' : subjectColor(d.course)} style={{ fontSize: 16, fontWeight: '800', marginTop: 3 }}>{d.title}</TileText>
                  <TileText on={soon ? 'rose' : subjectColor(d.course)} muted style={{ fontSize: 13, fontWeight: '600', marginTop: 1 }}>{d.course}</TileText>
                  {d.url && (
                    <View style={{ flexDirection: 'row', marginTop: 10 }}>
                      <PillButton filled label="Open ↗" onPress={() => Linking.openURL(d.url!)} />
                    </View>
                  )}
                </Tile>
              </Animated.View>
            );
          })}
        </View>
      ) : (
        <Tile>
          <TileText style={{ fontSize: 16, fontWeight: '800' }}>Nothing due</TileText>
          <TileText muted style={{ fontSize: 13, marginTop: 2 }}>No upcoming assignments or quizzes.</TileText>
        </Tile>
      )}

      <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginTop: 24, marginBottom: 10 }}>MY COURSES</TileText>
      {co.loading && !co.data ? (
        <Tile>
          <TileText muted>Loading courses…</TileText>
        </Tile>
      ) : (
        <View style={{ gap: 12 }}>
          {(co.data ?? []).map((c, i) => {
            const g = gr.data?.[c.id]?.grade;
            return (
              <Animated.View key={c.id} entering={enter(i)}>
                <Tile
                  color={subjectColor(c.name)}
                  label={c.name}
                  onPress={() => router.push({ pathname: '/course/[id]', params: { id: String(c.id), name: c.name } })}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <View style={{ flex: 1 }}>
                      <TileText on={subjectColor(c.name)} style={{ fontSize: 16, fontWeight: '800' }}>{c.name}</TileText>
                      {c.progress != null && (
                        <TileText on={subjectColor(c.name)} muted style={{ fontSize: 13, fontWeight: '700', marginTop: 2 }}>{Math.round(c.progress)}% complete</TileText>
                      )}
                    </View>
                    {g ? (
                      <View style={{ alignItems: 'flex-end' }}>
                        <TileText on={subjectColor(c.name)} style={{ fontSize: 20, fontWeight: '900' }}>{g}</TileText>
                        <TileText on={subjectColor(c.name)} muted style={{ fontSize: 11, fontWeight: '800' }}>grade</TileText>
                      </View>
                    ) : null}
                  </View>
                </Tile>
              </Animated.View>
            );
          })}
        </View>
      )}
    </Page>
  );
}
