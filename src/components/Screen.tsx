import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Press } from './Press';

/** Full-screen background in the app's base colour. */
export function Screen({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return <View style={{ flex: 1, backgroundColor: t.bg }}>{children}</View>;
}

/** Large stack-screen header with a circular back button. */
export function StackHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 6, paddingHorizontal: 20, paddingBottom: 10 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        {router.canGoBack() && (
          <Press
            onPress={() => router.back()}
            style={{
              width: 42,
              height: 42,
              borderRadius: 21,
              backgroundColor: t.cardSolid,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: 1,
              borderColor: t.outline,
            }}>
            <Ionicons name="chevron-back" size={22} color={t.text} />
          </Press>
        )}
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 26, fontWeight: '800', color: t.text, letterSpacing: -0.6 }}>{title}</Text>
          {subtitle && <Text style={{ fontSize: 13, color: t.textMuted, fontWeight: '600' }}>{subtitle}</Text>}
        </View>
        {right}
      </View>
    </View>
  );
}
