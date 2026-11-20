import { useEffect } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useSharedValue,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme';

const ACircle = Animated.createAnimatedComponent(Circle);

/** Animated circular progress ring with a gradient stroke. */
export function ProgressRing({
  percent,
  size = 130,
  stroke = 12,
  colors = ['#FF2D78', '#8B5CF6'],
  label,
  sub,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  colors?: [string, string];
  label?: string;
  sub?: string;
}) {
  const t = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = useSharedValue(0);

  useEffect(() => {
    p.value = withTiming(Math.max(0, Math.min(100, percent)) / 100, {
      duration: 1100,
      easing: Easing.out(Easing.cubic),
    });
  }, [percent, p]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: c * (1 - p.value),
  }));

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Defs>
          <LinearGradient id="ring" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={colors[0]} />
            <Stop offset="1" stopColor={colors[1]} />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.outline} strokeWidth={stroke} fill="none" />
        <ACircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="url(#ring)"
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={c}
          animatedProps={animatedProps}
        />
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center' }}>
        <Text style={{ fontSize: size * 0.26, fontWeight: '800', color: t.text }}>
          {label ?? `${Math.round(percent)}%`}
        </Text>
        {sub && <Text style={{ fontSize: 12, color: t.textMuted, fontWeight: '600' }}>{sub}</Text>}
      </View>
    </View>
  );
}
