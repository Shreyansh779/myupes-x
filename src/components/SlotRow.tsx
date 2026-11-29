import { Ionicons } from '@expo/vector-icons';
import { Linking, Text, View } from 'react-native';
import type { ClassSlot } from '../api/types';
import { radius, useTheme } from '../theme';
import { Press } from './Press';

/** One class: time, subject, room/teacher, and a Join button for online classes. */
export function SlotRow({ c }: { c: ClassSlot }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 12 }}>
      <View style={{ alignItems: 'center', width: 52, paddingTop: 4 }}>
        <Text style={{ fontWeight: '800', color: t.text }}>{c.start}</Text>
        <Text style={{ color: t.textFaint, fontSize: 11 }}>{c.end}</Text>
      </View>
      <View style={{ flex: 1, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 15, borderWidth: 1, borderColor: t.outline, borderLeftWidth: 4, borderLeftColor: t.tint }}>
        <Text style={{ fontWeight: '800', color: t.text, fontSize: 15 }} numberOfLines={2}>{c.courseName}</Text>
        <Text style={{ color: t.textMuted, fontSize: 13, marginTop: 4 }}>{c.courseCode}</Text>
        <View style={{ flexDirection: 'row', gap: 14, marginTop: 8, flexWrap: 'wrap' }}>
          {c.room ? <Text style={{ color: t.textFaint, fontSize: 12 }}>📍 {c.room}</Text> : null}
          {c.faculty ? <Text style={{ color: t.textFaint, fontSize: 12 }}>👤 {c.faculty}</Text> : null}
        </View>
        {c.link ? (
          <Press onPress={() => Linking.openURL(c.link!)} accessibilityLabel={`Join ${c.courseName} online`} style={{ marginTop: 10, alignSelf: 'flex-start' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: t.tint, borderRadius: radius.pill, paddingHorizontal: 14, paddingVertical: 8 }}>
              <Ionicons name="videocam" size={16} color="#fff" />
              <Text style={{ color: '#fff', fontWeight: '800' }}>Join class</Text>
            </View>
          </Press>
        ) : null}
      </View>
    </View>
  );
}
