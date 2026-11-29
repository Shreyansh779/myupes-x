import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { courseContents, courseGrades, openFile } from '../../api/lms';
import type { LmsModule, LmsSection } from '../../api/types';
import { Press } from '../../components/Press';
import { Tile, TileText } from '../../components/Tile';
import { useAsync } from '../../hooks/useAsync';
import { enter, layout } from '../../theme/motion';
import { useTheme } from '../../theme';

const ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  assign: 'document-text-outline',
  quiz: 'help-circle-outline',
  resource: 'document-outline',
  folder: 'folder-outline',
  url: 'link-outline',
  page: 'reader-outline',
  forum: 'chatbubbles-outline',
};

export default function Course() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const content = useAsync(() => courseContents(Number(id)), [id]);
  const grades = useAsync(() => courseGrades(Number(id)), [id]);
  const sections = content.data ?? [];

  // A single file opens in the native viewer; a link opens out; else the activity screen.
  const open = async (m: LmsModule) => {
    if (m.files.length === 1 && (m.kind === 'resource' || m.kind === 'folder')) {
      try {
        await openFile(m.files[0].url, m.files[0].name);
      } catch (e: any) {
        Alert.alert("Couldn't open file", e?.message ?? 'Try again.');
      }
      return;
    }
    if (m.kind === 'url' && m.link) return Linking.openURL(m.link);
    router.push({ pathname: '/item/[cmid]', params: { cmid: String(m.id), courseId: id, title: m.name } });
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
        {content.loading && !content.data ? (
          <Tile>
            <TileText muted>Loading…</TileText>
          </Tile>
        ) : sections.length ? (
          sections.map((s, i) => <TopSection key={s.id} s={s} index={i} onOpen={open} />)
        ) : (
          <Tile>
            <TileText style={{ fontSize: 15, fontWeight: '800' }}>No content</TileText>
            <TileText muted style={{ fontSize: 13, marginTop: 2 }}>This course has nothing posted yet.</TileText>
          </Tile>
        )}
      </ScrollView>
    </View>
  );
}

/** A teacher/top-level section: heading, its own activities, then its Units below. */
function TopSection({ s, index, onOpen }: { s: LmsSection; index: number; onOpen: (m: LmsModule) => void }) {
  const t = useTheme();
  return (
    <Animated.View entering={enter(index + 1)} style={{ marginBottom: 16 }}>
      <TileText style={{ fontSize: 15, fontWeight: '900', marginBottom: 8 }}>{s.name}</TileText>
      {s.modules.length > 0 && (
        <Tile style={{ paddingVertical: 4 }}>
          {s.modules.map((m, j) => <Row key={m.id} m={m} first={j === 0} onOpen={onOpen} />)}
        </Tile>
      )}
      {s.subsections.map((sub) => <Unit key={sub.id} s={sub} depth={1} onOpen={onOpen} />)}
      {!s.modules.length && !s.subsections.length && (
        <Tile>
          <TileText muted style={{ fontSize: 13 }}>Nothing here.</TileText>
        </Tile>
      )}
    </Animated.View>
  );
}

/** A Unit (delegated subsection): a collapsible group of activities and sub-units. */
function Unit({ s, depth, onOpen }: { s: LmsSection; depth: number; onOpen: (m: LmsModule) => void }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  const empty = s.modules.length === 0 && s.subsections.length === 0;
  return (
    <Animated.View layout={layout} style={{ marginTop: 8, marginLeft: Math.min(depth - 1, 2) * 12 }}>
      <Press onPress={() => !empty && setOpen((v) => !v)} accessibilityRole="button" accessibilityLabel={`${s.name}${empty ? ', empty' : open ? ', collapse' : ', expand'}`}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 6 }}>
          <Ionicons name={empty ? 'remove' : open ? 'chevron-down' : 'chevron-forward'} size={18} color={empty ? t.textFaint : t.text} />
          <TileText muted={empty} style={{ flex: 1, fontSize: 14, fontWeight: '800' }}>{s.name}</TileText>
        </View>
      </Press>
      {open && !empty && (
        <View style={{ gap: 8 }}>
          {s.modules.length > 0 && (
            <Tile style={{ paddingVertical: 4 }}>
              {s.modules.map((m, j) => <Row key={m.id} m={m} first={j === 0} onOpen={onOpen} />)}
            </Tile>
          )}
          {s.subsections.map((sub) => <Unit key={sub.id} s={sub} depth={depth + 1} onOpen={onOpen} />)}
        </View>
      )}
    </Animated.View>
  );
}

function Row({ m, first, onOpen }: { m: LmsModule; first: boolean; onOpen: (m: LmsModule) => void }) {
  const t = useTheme();
  return (
    <Press onPress={() => onOpen(m)} accessibilityRole="button" accessibilityLabel={m.name}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: t.outline }}>
        <Ionicons name={ICON[m.kind] ?? 'ellipse-outline'} size={20} color={t.text} />
        <TileText style={{ flex: 1, fontSize: 14, fontWeight: '700' }} numberOfLines={2}>{m.name || m.kind}</TileText>
        <Ionicons name={m.kind === 'url' ? 'open-outline' : 'chevron-forward'} size={18} color={t.textFaint} />
      </View>
    </Press>
  );
}
