import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { budget, pct, svc } from '../../api/services';
import { Press } from '../../components/Press';
import { StatusBadge, statusOf, Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { useSubjectColor } from '../../hooks/useSubjectColor';
import { useMarks, withMarks } from '../../store/marks';
import { tileInk, useTheme } from '../../theme';
import { enter } from '../../theme/motion';

const day = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });

/** One subject: how many you can miss, the register strip, then every session. */
export default function Subject() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { code } = useLocalSearchParams<{ code: string }>();
  const { data } = useAsync(() => svc.attendance());
  const { marks } = useMarks();
  const found = data?.courses.find((x) => x.courseCode === code);
  const c = found && withMarks(found, marks);
  const subjectColor = useSubjectColor();

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 40 }}>
        <Press onPress={() => router.back()} accessibilityLabel="Back to Attendance" hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Ionicons name="chevron-back" size={20} color={t.text} />
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>Attendance</Text>
          </View>
        </Press>

        {!c ? (
          <Text style={{ color: t.textMuted, marginTop: 20 }}>{data ? 'Subject not found.' : 'Loading…'}</Text>
        ) : (
          <>
            <Text style={{ fontSize: 26, fontWeight: '900', color: t.text, letterSpacing: -0.6, marginTop: 8, marginBottom: 16 }} accessibilityRole="header">
              {c.courseName}
            </Text>

            {(() => {
              const b = budget(c.present, c.total);
              const color = subjectColor(c.courseName);
              return (
                <Animated.View entering={enter(0)}>
                <Tile color={color}>
                  <StatusBadge status={statusOf(c.present, c.total)} style={{ marginBottom: 6 }} />
                  <TileText on={color} style={{ fontSize: 64, fontWeight: '900', letterSpacing: -2, lineHeight: 66, fontVariant: ['tabular-nums'] }}>{b.n}</TileText>
                  <TileText on={color} style={{ fontSize: 16, fontWeight: '800' }}>
                    {b.safe ? (b.n === 1 ? 'class you can miss' : 'classes you can miss') : `more in a row to reach 75%`}
                  </TileText>
                  <TileText on={color} muted style={{ fontSize: 13, fontWeight: '700', marginTop: 6 }}>
                    {c.percent}% · {c.present} of {c.total} attended · next absence → {pct(c.present, c.total + 1)}%
                  </TileText>
                  {/* the register: filled = present, outlined = absent, oldest first */}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, marginTop: 14 }} accessibilityLabel={`${c.present} present, ${c.total - c.present} absent`}>
                    {[...c.sessions].reverse().map((s, i) => (
                      <View key={i} style={{ width: 11, height: 11, borderRadius: 0, borderWidth: 2, borderColor: tileInk, backgroundColor: s.present ? tileInk : 'transparent' }} />
                    ))}
                  </View>
                </Tile>
                </Animated.View>
              );
            })()}

            <Text style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginTop: 24, marginBottom: 8 }}>DAY BY DAY</Text>
            <Animated.View entering={enter(2)}>
            <Tile style={{ paddingVertical: 4 }}>
              {c.sessions.map((s, i) => (
                <View
                  key={i}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.outline }}>
                  <TileText style={{ flex: 1, fontSize: 15, fontWeight: '700' }}>{day(s.date)}</TileText>
                  <TileText muted style={{ fontSize: 13, marginRight: 12, fontVariant: ['tabular-nums'] }}>{s.time}</TileText>
                  <Text style={{ fontSize: 13, fontWeight: '800', color: s.present ? t.text : t.danger, width: 58, textAlign: 'right' }}>
                    {s.present ? 'Present' : 'Absent'}
                  </Text>
                </View>
              ))}
            </Tile>
            </Animated.View>
          </>
        )}
      </ScrollView>
    </View>
  );
}
