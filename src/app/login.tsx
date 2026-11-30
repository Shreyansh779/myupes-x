import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../components/Button';
import { Press } from '../components/Press';
import { Tile, TileText } from '../components/Tile';
import { useAuth } from '../store/auth';
import { radius, useTheme } from '../theme';

export default function Login() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const onLogin = async () => {
    if (!userId || !password) return Alert.alert('Missing details', 'Enter your UPES email and password.');
    setLoading(true);
    try {
      await signIn(userId, password);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert('Could not sign in', e?.message ?? 'Please check your UPES email and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 22, paddingTop: insets.top + 24, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          <View style={{ marginBottom: 24 }}>
            <Tile color="butter" style={{ width: 64, alignItems: 'center', marginBottom: 16 }}>
              <TileText on="butter" style={{ fontSize: 30, fontWeight: '900' }}>T</TileText>
            </Tile>
            <Text style={{ fontSize: 34, fontWeight: '900', color: t.text, letterSpacing: -1 }}>Today</Text>
            <Text style={{ fontSize: 15, color: t.textMuted, fontWeight: '600', marginTop: 2 }}>Sign in with your UPES email</Text>
          </View>

          <Field
            icon="person-outline"
            placeholder="UPES email"
            value={userId}
            onChangeText={setUserId}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            textContentType="username"
            autoComplete="username"
            importantForAutofill="yes"
          />
          <View style={{ height: 12 }} />
          <Field
            icon="lock-closed-outline"
            placeholder="Password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!show}
            textContentType="password"
            autoComplete="current-password"
            importantForAutofill="yes"
            right={
              <Press onPress={() => setShow((v) => !v)} accessibilityLabel={show ? 'Hide password' : 'Show password'} hitSlop={10}>
                <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={t.textMuted} />
              </Press>
            }
          />

          <View style={{ height: 20 }} />
          <Button label="Sign in" icon="arrow-forward" onPress={onLogin} loading={loading} />

          <Text style={{ color: t.textFaint, fontSize: 11, textAlign: 'center', marginTop: 18 }}>
            Unofficial student client · myupes-beta.upes.ac.in
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({ icon, right, ...props }: React.ComponentProps<typeof TextInput> & { icon: keyof typeof Ionicons.glyphMap; right?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 54, borderRadius: radius.md, paddingHorizontal: 14, backgroundColor: t.paper, borderWidth: 2, borderColor: t.mode === 'dark' ? t.outline : t.edge }}>
      <Ionicons name={icon} size={20} color={t.textMuted} />
      <TextInput placeholderTextColor={t.textFaint} style={{ flex: 1, color: t.text, fontSize: 16, fontWeight: '600' }} {...props} />
      {right}
    </View>
  );
}
