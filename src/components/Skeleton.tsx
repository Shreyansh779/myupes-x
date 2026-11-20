import { useEffect } from 'react';
import { type DimensionValue, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { radius, useTheme } from '../theme';

/** Shimmering placeholder block for loading states. */
export function Skeleton({
  w = '100%',
  h = 16,
  r = radius.sm,
  style,
}: {
  w?: DimensionValue;
  h?: number;
  r?: number;
  style?: any;
}) {
  const t = useTheme();
  const o = useSharedValue(0.4);
  useEffect(() => {
    o.value = withRepeat(withTiming(0.9, { duration: 800 }), -1, true);
  }, [o]);
  const anim = useAnimatedStyle(() => ({ opacity: o.value }));
  return (
    <Animated.View
      style={[
        { width: w, height: h, borderRadius: r, backgroundColor: t.outline },
        anim,
        style,
      ]}
    />
  );
}

export function SkeletonCard() {
  const t = useTheme();
  return (
    <View
      style={{
        padding: 16,
        borderRadius: radius.lg,
        backgroundColor: t.cardSolid,
        gap: 12,
      }}>
      <Skeleton w="55%" h={18} />
      <Skeleton w="85%" h={12} />
      <Skeleton w="40%" h={12} />
    </View>
  );
}
