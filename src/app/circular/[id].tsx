import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';
import { demoCirculars } from '../../api/demo';
import { svc } from '../../api/services';
import { Chip, IconBadge } from '../../components/common';
import { GradientButton, GhostButton } from '../../components/GradientButton';
import { Screen, StackHeader } from '../../components/Screen';
import { useAsync } from '../../hooks/useAsync';
import { gradients, radius, useTheme } from '../../theme';

export default function CircularDetail() {
  const t = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data } = useAsync(() => svc.circulars());
  const list = data ?? demoCirculars;
  const c = list.find((x) => x.id === id) ?? list[0];

  return (
    <Screen>
      <StackHeader title="Circular" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <IconBadge icon="megaphone" color={gradients.violet[0]} size={52} />
          <View style={{ flex: 1 }}>
            <Chip label={c.category ?? 'General'} color={gradients.violet[0]} />
            <Text style={{ color: t.textFaint, fontSize: 12, marginTop: 6 }}>
              {new Date(c.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 23, fontWeight: '900', color: t.text, letterSpacing: -0.5, lineHeight: 30 }}>{c.title}</Text>
        <Text style={{ color: t.textMuted, fontWeight: '600', marginTop: 8 }}>From · {c.from}</Text>

        <View style={{ height: 1, backgroundColor: t.outline, marginVertical: 18 }} />

        <Text style={{ color: t.text, fontSize: 15, lineHeight: 24 }}>
          {c.body ?? 'No further details were attached to this circular.'}
        </Text>

        {c.attachmentUrl !== undefined && (
          <View style={{ marginTop: 22, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: t.outline }}>
            <Ionicons name="document-attach" size={24} color={t.tint} />
            <View style={{ flex: 1 }}>
              <Text style={{ color: t.text, fontWeight: '700' }}>Attachment.pdf</Text>
              <Text style={{ color: t.textFaint, fontSize: 12 }}>Tap to download</Text>
            </View>
            <Ionicons name="download-outline" size={20} color={t.tint} />
          </View>
        )}

        <View style={{ marginTop: 26, gap: 12 }}>
          {c.consentRequired ? (
            <GradientButton label="Acknowledge & Consent" icon="checkmark-circle" grad="mint" onPress={() => Alert.alert('Consent recorded', 'Your acknowledgement has been submitted.')} />
          ) : null}
          <GhostButton label="Share" icon="share-outline" onPress={() => Alert.alert('Share', 'Sharing circular…')} />
        </View>
      </ScrollView>
    </Screen>
  );
}
