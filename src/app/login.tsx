import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { GradientButton, GhostButton } from '../components/GradientButton';
import { Press } from '../components/Press';
import { useAuth } from '../store/auth';
import { gradients, useTheme } from '../theme';

export default function Login() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { enterDemo } = useAuth();

  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [drift]);
  const blob = useAnimatedStyle(() => ({
    transform: [{ translateX: -40 + drift.value * 80 }, { translateY: -20 + drift.value * 40 }, { scale: 1 + drift.value * 0.15 }],
  }));

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 520, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', top: -120, left: 20, width: 400, height: 400, borderRadius: 200 }, blob]}>
          <LinearGradient colors={gradients.aurora} style={{ flex: 1, borderRadius: 200, opacity: 0.9 }} />
        </Animated.View>
      </View>

      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: insets.top, paddingBottom: insets.bottom + 24, justifyContent: 'space-between' }}>
        <Animated.View entering={FadeInDown.springify()} style={{ alignItems: 'center', marginTop: 90 }}>
          <View style={{ width: 86, height: 86, borderRadius: 26, overflow: 'hidden', marginBottom: 18 }}>
            <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 44, fontWeight: '900', color: '#fff' }}>U</Text>
            </LinearGradient>
          </View>
          <Text style={{ fontSize: 34, fontWeight: '900', color: '#fff', letterSpacing: -1 }}>MyUPES‑X</Text>
          <Text style={{ fontSize: 16, color: 'rgba(255,255,255,0.92)', fontWeight: '600', marginTop: 4 }}>Your campus, reimagined ✨</Text>
        </Animated.View>

        <Animated.View entering={FadeInDown.delay(150).springify()} style={{ gap: 14 }}>
          <Text style={{ color: t.textMuted, fontWeight: '600', textAlign: 'center', fontSize: 13, marginBottom: 2 }}>
            Sign in securely with your UPES account
          </Text>
          <GradientButton label="Continue with UPES" icon="shield-checkmark" onPress={() => router.push('/webview-login')} />
          <GhostButton label="Explore in demo mode" icon="sparkles" onPress={() => { enterDemo(); router.replace('/(tabs)'); }} />
          <Press haptic={false} onPress={() => {}}>
            <Text style={{ color: t.textFaint, fontSize: 11, textAlign: 'center', marginTop: 8 }}>
              Unofficial student client · myupes-beta.upes.ac.in
            </Text>
          </Press>
        </Animated.View>
      </View>
    </View>
  );
}
