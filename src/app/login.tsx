import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { forgotPassword } from '../api/client';
import { GlassCard } from '../components/GlassCard';
import { GradientButton } from '../components/GradientButton';
import { Press } from '../components/Press';
import { useAuth } from '../store/auth';
import { gradients, radius, useTheme } from '../theme';

export default function Login() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { signIn, enterDemo } = useAuth();
  const [userId, setUserId] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);

  // Slowly drifting aurora blob behind the form.
  const drift = useSharedValue(0);
  useEffect(() => {
    drift.value = withRepeat(withTiming(1, { duration: 6000, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [drift]);
  const blob = useAnimatedStyle(() => ({
    transform: [
      { translateX: -40 + drift.value * 80 },
      { translateY: -20 + drift.value * 40 },
      { scale: 1 + drift.value * 0.15 },
    ],
  }));

  const onLogin = async () => {
    if (!userId || !password) {
      Alert.alert('Missing details', 'Enter your Student ID and password.');
      return;
    }
    setLoading(true);
    try {
      await signIn(userId.trim(), password);
      router.replace('/(tabs)');
    } catch (e: any) {
      Alert.alert(
        'Could not sign in',
        'The live UPES server rejected the login (it may need provisioned SSO keys or a campus network). You can explore the app in demo mode.',
      );
    } finally {
      setLoading(false);
    }
  };

  const onForgot = () => {
    if (!userId) return Alert.alert('Enter your Student ID first');
    forgotPassword(userId.trim());
    Alert.alert('Password reset', `If ${userId} exists, a reset link has been sent to your UPES email.`);
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      {/* aurora backdrop */}
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 420, overflow: 'hidden' }}>
        <Animated.View style={[{ position: 'absolute', top: -120, left: 20, width: 360, height: 360, borderRadius: 180 }, blob]}>
          <LinearGradient colors={gradients.aurora} style={{ flex: 1, borderRadius: 180, opacity: 0.9 }} />
        </Animated.View>
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 22, paddingTop: insets.top + 60, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
          {/* Brand mark (original) */}
          <Animated.View entering={FadeInDown.springify()} style={{ alignItems: 'center', marginBottom: 28 }}>
            <View style={{ width: 78, height: 78, borderRadius: 24, overflow: 'hidden', marginBottom: 14 }}>
              <LinearGradient colors={gradients.brand} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
                <Text style={{ fontSize: 40, fontWeight: '900', color: '#fff' }}>U</Text>
              </LinearGradient>
            </View>
            <Text style={{ fontSize: 30, fontWeight: '900', color: '#fff', letterSpacing: -0.8 }}>MyUPES‑X</Text>
            <Text style={{ fontSize: 15, color: 'rgba(255,255,255,0.9)', fontWeight: '600', marginTop: 2 }}>
              Your campus, reimagined ✨
            </Text>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120).springify()}>
            <GlassCard pad={20} intensity={60}>
              <Text style={{ fontSize: 20, fontWeight: '800', color: t.text, marginBottom: 4 }}>Welcome back</Text>
              <Text style={{ fontSize: 13, color: t.textMuted, marginBottom: 18 }}>Sign in with your SAP / Student ID</Text>

              <Field icon="person-outline" placeholder="Student ID" value={userId} onChangeText={setUserId} autoCapitalize="none" keyboardType="number-pad" />
              <View style={{ height: 12 }} />
              <Field
                icon="lock-closed-outline"
                placeholder="Password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!show}
                right={
                  <Press haptic={false} onPress={() => setShow((s) => !s)}>
                    <Ionicons name={show ? 'eye-off-outline' : 'eye-outline'} size={20} color={t.textMuted} />
                  </Press>
                }
              />

              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginVertical: 16 }}>
                <Press haptic={false} onPress={() => setRemember((r) => !r)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ width: 22, height: 22, borderRadius: 7, borderWidth: 2, borderColor: remember ? t.tint : t.outline, backgroundColor: remember ? t.tint : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
                    {remember && <Ionicons name="checkmark" size={14} color="#fff" />}
                  </View>
                  <Text style={{ color: t.textMuted, fontWeight: '600', fontSize: 13 }}>Remember me</Text>
                </Press>
                <Press haptic={false} onPress={onForgot}>
                  <Text style={{ color: t.tint, fontWeight: '700', fontSize: 13 }}>Forgot password?</Text>
                </Press>
              </View>

              <GradientButton label="Sign In" icon="arrow-forward" onPress={onLogin} loading={loading} />
            </GlassCard>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(220).springify()} style={{ marginTop: 18, alignItems: 'center' }}>
            <Press onPress={() => { enterDemo(); router.replace('/(tabs)'); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10 }}>
              <Ionicons name="sparkles" size={16} color={t.text} />
              <Text style={{ color: t.text, fontWeight: '700' }}>Explore in demo mode</Text>
            </Press>
            <Press haptic={false} onPress={() => router.push('/dev-settings')} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 6 }}>
              <Ionicons name="flash-outline" size={14} color={t.textMuted} />
              <Text style={{ color: t.textMuted, fontWeight: '700', fontSize: 12 }}>Set up live login (SSO keys)</Text>
            </Press>
            <Text style={{ color: t.textFaint, fontSize: 11, textAlign: 'center', marginTop: 6, maxWidth: 300 }}>
              Unofficial student-built client for myupes-beta.upes.ac.in
            </Text>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

function Field({
  icon,
  right,
  ...props
}: React.ComponentProps<typeof TextInput> & {
  icon: keyof typeof Ionicons.glyphMap;
  right?: React.ReactNode;
}) {
  const t = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        height: 54,
        borderRadius: radius.md,
        paddingHorizontal: 14,
        backgroundColor: t.bgElevated,
        borderWidth: 1,
        borderColor: t.outline,
      }}>
      <Ionicons name={icon} size={20} color={t.textMuted} />
      <TextInput
        placeholderTextColor={t.textFaint}
        style={{ flex: 1, color: t.text, fontSize: 16, fontWeight: '600' }}
        {...props}
      />
      {right}
    </View>
  );
}
