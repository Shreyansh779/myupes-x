import { BlurView } from 'expo-blur';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { radius, useTheme } from '../theme';

/** Frosted-glass surface. Falls back to a translucent view where blur is weak. */
export function GlassCard({
  children,
  style,
  intensity = 40,
  pad = 16,
  r = radius.lg,
}: {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  intensity?: number;
  pad?: number;
  r?: number;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          borderRadius: r,
          overflow: 'hidden',
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: t.glassBorder,
          backgroundColor: t.card,
        },
        style,
      ]}>
      <BlurView
        intensity={intensity}
        tint={t.mode === 'dark' ? 'dark' : 'light'}
        style={[StyleSheet.absoluteFill]}
      />
      <View style={{ padding: pad }}>{children}</View>
    </View>
  );
}
