import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useAuth } from '../store/auth';
import { useTheme } from '../theme';

export default function Index() {
  const { ready, signedIn } = useAuth();
  const t = useTheme();
  if (!ready)
    return (
      <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={t.tint} />
      </View>
    );
  return <Redirect href={signedIn ? '/(tabs)' : '/login'} />;
}
