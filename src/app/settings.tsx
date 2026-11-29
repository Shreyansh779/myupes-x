import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Alert, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { svc } from '../api/services';
import { Button } from '../components/Button';
import { Press } from '../components/Press';
import { Tile, TileText } from '../components/Tile';
import { useAsync } from '../hooks/useAsync';
import { useAuth } from '../store/auth';
import { useTheme } from '../theme';

export default function Settings() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const { data: s } = useAsync(() => svc.profile());

  const onSignOut = () =>
    Alert.alert('Sign out?', 'Your saved login will be removed from this phone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: async () => { await signOut(); router.replace('/login'); } },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 6, paddingBottom: insets.bottom + 40 }}>
        <Press onPress={() => router.back()} accessibilityLabel="Back" hitSlop={10} style={{ alignSelf: 'flex-start', paddingVertical: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Ionicons name="chevron-back" size={20} color={t.text} />
            <Text style={{ color: t.text, fontSize: 16, fontWeight: '700' }}>Today</Text>
          </View>
        </Press>
        <Text style={{ fontSize: 34, fontWeight: '900', color: t.text, letterSpacing: -1, marginTop: 8, marginBottom: 16 }} accessibilityRole="header">
          Settings
        </Text>

        <Tile>
          <TileText style={{ fontSize: 20, fontWeight: '900' }}>{s?.name || '—'}</TileText>
          <TileText muted style={{ fontSize: 13, fontWeight: '600', marginTop: 4 }}>
            {[s?.program, s?.enrollmentNo, s?.campus].filter(Boolean).join(' · ')}
          </TileText>
          {s?.email ? <TileText muted style={{ fontSize: 13, fontWeight: '600', marginTop: 2 }}>{s.email}</TileText> : null}
        </Tile>

        <Button label="Sign out" onPress={onSignOut} style={{ marginTop: 20 }} />

        <Text style={{ textAlign: 'center', color: t.textFaint, fontSize: 12, marginTop: 20 }}>
          MyUPES-X · build {process.env.EXPO_PUBLIC_BUILD_SHA ?? 'dev'}
        </Text>
      </ScrollView>
    </View>
  );
}
