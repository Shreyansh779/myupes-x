import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { courseContents, courseGrades, withToken } from '../../api/lms';
import type { LmsModule, LmsSection } from '../../api/types';
import { Press } from '../../components/Press';
import { Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { enter } from '../../theme/motion';
import { useTheme } from '../../theme';

const ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  assign: 'document-text-outline',
  quiz: 'help-circle-outline',
  resource: 'document-outline',
  folder: 'folder-outline',
  url: 'link-outline',
  page: 'reader-outline',
  forum: 'chatbubbles-outline',
  label: 'pricetag-outline',
};

export default function Course() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const courseId = Number(id);
  const content = useAsync(() => courseContents(courseId), [id]);
  const grades = useAsync(() => courseGrades(courseId), [id]);

  const openModule = async (m: LmsModule) => {
    if (m.files.length === 1) return Linking.openURL(await withToken(m.files[0].url));
    if (m.url) return Linking.openURL(m.url);
    if (m.files[0]) return Linking.openURL(await withToken(m.files[0].url));
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 40 }}>
        <Press onPress={() => router.back()} accessibilityLabel="Back to LMS" hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Ionicons name="chevron-back" size={20} color={t.text} />
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>LMS</Text>
          </View>
        </Press>
        <Text style={{ fontSize: 24, fontWeight: '900', color: t.text, letterSpacing: -0.6, marginTop: 8, marginBottom: 16 }} accessibilityRole="header">
          {name}
        </Text>

        {grades.data && grades.data.length > 0 && (
          <Animated.View entering={enter(0)}>
            <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 8 }}>GRADES</TileText>
            <Tile style={{ paddingVertical: 4, marginBottom: 20 }}>
              {grades.data.map((g, i) => (
                <View key={i} style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 11, borderTopWidth: i ? 1 : 0, borderTopColor: t.outline }}>
                  <TileText style={{ flex: 1, fontSize: 14, fontWeight: '700', paddingRight: 12 }}>{g.item}</TileText>
                  <TileText style={{ fontSize: 14, fontWeight: '800' }}>{g.grade}</TileText>
                </View>
              ))}
            </Tile>
          </Animated.View>
        )}

        <TileText style={{ fontSize: 13, fontWeight: '800', color: t.textMuted, marginBottom: 8 }}>CONTENT</TileText>
        {content.loading ? (
          <Tile>
            <TileText muted>Loading…</TileText>
          </Tile>
        ) : content.data && content.data.length ? (
          content.data.filter((s) => s.modules.length).map((s, i) => <Section key={s.id} s={s} i={i} onOpen={openModule} iconFor={(k) => ICON[k] ?? 'ellipse-outline'} />)
        ) : (
          <Tile>
            <TileText style={{ fontSize: 15, fontWeight: '800' }}>No content</TileText>
            <TileText muted style={{ fontSize: 13, marginTop: 2 }}>This course has nothing to show, or the LMS hid it.</TileText>
          </Tile>
        )}
      </ScrollView>
    </View>
  );
}

function Section({ s, i, onOpen, iconFor }: { s: LmsSection; i: number; onOpen: (m: LmsModule) => void; iconFor: (k: string) => keyof typeof Ionicons.glyphMap }) {
  const t = useTheme();
  return (
    <Animated.View entering={enter(i + 1)} style={{ marginBottom: 14 }}>
      <TileText style={{ fontSize: 15, fontWeight: '900', marginBottom: 8 }}>{s.name}</TileText>
      <Tile style={{ paddingVertical: 4 }}>
        {s.modules.map((m, j) => {
          const tappable = !!(m.url || m.files.length);
          return (
            <Press key={m.id} onPress={tappable ? () => onOpen(m) : undefined} accessibilityRole={tappable ? 'button' : undefined} accessibilityLabel={m.name}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: j ? 1 : 0, borderTopColor: t.outline }}>
                <Ionicons name={iconFor(m.kind)} size={20} color={t.text} />
                <TileText style={{ flex: 1, fontSize: 14, fontWeight: '700' }} numberOfLines={2}>{m.name || m.kind}</TileText>
                {tappable && <Ionicons name="chevron-forward" size={18} color={t.textFaint} />}
              </View>
            </Press>
          );
        })}
      </Tile>
    </Animated.View>
  );
}
