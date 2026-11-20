import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { getSsoConfig, setSsoConfig, testSsoConfig } from '../api/client';
import { GradientButton } from '../components/GradientButton';
import { Screen, StackHeader } from '../components/Screen';
import { radius, useTheme } from '../theme';

export default function DevSettings() {
  const t = useTheme();
  const [id, setId] = useState('');
  const [secret, setSecret] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [ok, setOk] = useState<boolean | null>(null);

  useEffect(() => {
    getSsoConfig().then((c) => { setId(c.clientId); setSecret(c.clientSecret); });
  }, []);

  const save = async () => {
    setSaving(true);
    await setSsoConfig(id, secret);
    setSaving(false);
    setResult('Saved. Sign out and log in again to go live.');
    setOk(true);
  };

  const test = async () => {
    setTesting(true);
    setResult(null);
    const r = await testSsoConfig(id, secret);
    setTesting(false);
    if (r.status === 0) { setOk(false); setResult(`No response — ${r.error}. Check your network / campus VPN.`); }
    else if (r.keysOk) { setOk(true); setResult(`Keys accepted (HTTP ${r.status}). You're good — Save, then log in.`); }
    else { setOk(false); setResult(`Server returned HTTP ${r.status} — the ClientId/Secret pair looks wrong.`); }
  };

  return (
    <Screen>
      <StackHeader title="Live setup" subtitle="Connect to the real UPES server" />
      <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 60 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: t.tint + '12', borderRadius: radius.lg, padding: 14, marginBottom: 20, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Ionicons name="information-circle" size={18} color={t.tint} />
            <Text style={{ color: t.text, fontWeight: '800', fontSize: 14 }}>How to get your keys</Text>
          </View>
          <Text style={{ color: t.textMuted, fontSize: 13, lineHeight: 19 }}>
            1. Open <Text style={{ fontWeight: '700', color: t.text }}>myupes-beta.upes.ac.in</Text> in a desktop browser.{'\n'}
            2. Open DevTools → Network tab, then log in.{'\n'}
            3. Find the <Text style={{ fontWeight: '700', color: t.text }}>oauth2/token</Text> request. Its URL contains{' '}
            <Text style={{ fontWeight: '700', color: t.text }}>?client_id=…&clientSecret=…</Text>.{'\n'}
            4. Copy both values here. (They're the same for every student.)
          </Text>
        </View>

        <Label text="Client ID" />
        <Input value={id} onChangeText={setId} placeholder="client_id from the token request" />
        <View style={{ height: 14 }} />
        <Label text="Client Secret" />
        <Input value={secret} onChangeText={setSecret} placeholder="clientSecret from the token request" />

        <View style={{ height: 22 }} />
        <GradientButton label={testing ? 'Testing…' : 'Test connection'} grad="ocean" icon="pulse" loading={testing} onPress={test} />
        <View style={{ height: 12 }} />
        <GradientButton label={saving ? 'Saving…' : 'Save & go live'} grad="mint" icon="checkmark-circle" loading={saving} onPress={save} />

        {result && (
          <View style={{ marginTop: 18, flexDirection: 'row', gap: 8, backgroundColor: (ok ? t.success : t.danger) + '18', borderRadius: radius.md, padding: 12 }}>
            <Ionicons name={ok ? 'checkmark-circle' : 'alert-circle'} size={18} color={ok ? t.success : t.danger} />
            <Text style={{ flex: 1, color: t.text, fontSize: 13, lineHeight: 18 }}>{result}</Text>
          </View>
        )}

        <Text style={{ color: t.textFaint, fontSize: 11, marginTop: 20, lineHeight: 16 }}>
          Keys are stored only on this device. Clearing them reverts the app to demo mode.
        </Text>
      </ScrollView>
    </Screen>
  );
}

function Label({ text }: { text: string }) {
  const t = useTheme();
  return <Text style={{ color: t.textMuted, fontWeight: '700', fontSize: 13, marginBottom: 6 }}>{text}</Text>;
}

function Input(props: React.ComponentProps<typeof TextInput>) {
  const t = useTheme();
  return (
    <TextInput
      autoCapitalize="none"
      autoCorrect={false}
      placeholderTextColor={t.textFaint}
      style={{ backgroundColor: t.cardSolid, borderWidth: 1, borderColor: t.outline, borderRadius: radius.md, padding: 14, color: t.text, fontSize: 15, fontWeight: '600' }}
      {...props}
    />
  );
}
