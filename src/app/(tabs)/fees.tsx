import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Alert, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { svc } from '../../api/services';
import type { FeeRecord } from '../../api/types';
import { GradientButton } from '../../components/GradientButton';
import { IconBadge } from '../../components/common';
import { Press } from '../../components/Press';
import { SkeletonCard } from '../../components/Skeleton';
import { useAuth } from '../../store/auth';
import { useAsync } from '../../hooks/useAsync';
import { gradients, radius, useTheme } from '../../theme';

export default function Fees() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { demoMode } = useAuth();
  const { data, loading, refreshing, refresh } = useAsync(() => svc.fees());
  const [tab, setTab] = useState<'due' | 'history'>('due');
  const cur = data?.currency ?? '₹';

  const pay = () => {
    Alert.alert(
      'Proceed to payment',
      demoMode
        ? 'Demo mode: the real app opens the Paytm secure gateway here. No charge is made.'
        : 'This will open the UPES Paytm secure payment gateway.',
      [{ text: 'Cancel', style: 'cancel' }, { text: 'Open gateway' }],
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView
        contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: 18, paddingBottom: 130 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={t.tint} />}>
        <Text style={{ fontSize: 30, fontWeight: '900', color: t.text, letterSpacing: -0.8, marginBottom: 16 }}>Fees & Payments</Text>

        {loading || !data ? (
          <SkeletonCard />
        ) : (
          <>
            {/* balance hero */}
            <Animated.View entering={FadeInDown.springify()}>
              <LinearGradient colors={data.totalDue > 0 ? gradients.sunset : gradients.mint} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                style={{ borderRadius: radius.xl, padding: 22 }}>
                <Text style={{ color: 'rgba(255,255,255,0.9)', fontWeight: '700', fontSize: 13 }}>TOTAL OUTSTANDING</Text>
                <Text style={{ color: '#fff', fontWeight: '900', fontSize: 40, letterSpacing: -1, marginTop: 4 }}>
                  {cur}{data.totalDue.toLocaleString('en-IN')}
                </Text>
                {data.totalDue > 0 ? (
                  <View style={{ marginTop: 14 }}>
                    <GradientButton label={`Pay ${cur}${data.totalDue.toLocaleString('en-IN')}`} grad="brand" icon="card" onPress={pay} />
                  </View>
                ) : (
                  <Text style={{ color: '#fff', fontWeight: '700', marginTop: 8 }}>All clear — no dues! 🎉</Text>
                )}
              </LinearGradient>
            </Animated.View>

            {/* tab switch */}
            <View style={{ flexDirection: 'row', backgroundColor: t.cardSolid, borderRadius: radius.pill, padding: 4, marginTop: 20, borderWidth: 1, borderColor: t.outline }}>
              {(['due', 'history'] as const).map((k) => {
                const active = tab === k;
                return (
                  <Press key={k} haptic={false} onPress={() => setTab(k)} style={{ flex: 1, borderRadius: radius.pill }}>
                    <View style={{ paddingVertical: 11, borderRadius: radius.pill, backgroundColor: active ? t.tint : 'transparent', alignItems: 'center' }}>
                      <Text style={{ fontWeight: '800', color: active ? '#fff' : t.textMuted }}>{k === 'due' ? 'Due' : 'History'}</Text>
                    </View>
                  </Press>
                );
              })}
            </View>

            <View style={{ marginTop: 16 }}>
              {(tab === 'due' ? data.dues : data.history).map((f, i) => (
                <Animated.View key={f.id} entering={FadeInDown.delay(i * 50).springify()}>
                  <FeeRow f={f} cur={cur} />
                </Animated.View>
              ))}
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

function FeeRow({ f, cur }: { f: FeeRecord; cur: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: t.cardSolid, borderRadius: radius.lg, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: t.outline }}>
      <IconBadge icon={f.paid ? 'checkmark-circle' : 'time'} color={f.paid ? t.success : t.warning} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontWeight: '700', color: t.text }} numberOfLines={1}>{f.head}</Text>
        <Text style={{ color: t.textMuted, fontSize: 12, marginTop: 2 }}>
          {f.paid ? `Receipt ${f.receiptNo}` : `Due ${f.dueDate ? new Date(f.dueDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'}`}
        </Text>
      </View>
      <View style={{ alignItems: 'flex-end' }}>
        <Text style={{ fontWeight: '800', color: t.text }}>{cur}{f.amount.toLocaleString('en-IN')}</Text>
        {f.paid && (
          <Press haptic={false} onPress={() => {}}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 2 }}>
              <Ionicons name="download-outline" size={13} color={t.tint} />
              <Text style={{ color: t.tint, fontSize: 12, fontWeight: '700' }}>Receipt</Text>
            </View>
          </Press>
        )}
      </View>
    </View>
  );
}
