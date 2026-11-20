import * as Haptics from 'expo-haptics';
import { Pressable, type PressableProps, type ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

const AP = Animated.createAnimatedComponent(Pressable);

type Props = PressableProps & {
  style?: ViewStyle | ViewStyle[];
  scaleTo?: number;
  haptic?: boolean;
};

/** A pressable that springs down on touch — the base feel for the whole app. */
export function Press({ style, scaleTo = 0.955, haptic = true, onPressIn, onPress, ...rest }: Props) {
  const s = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: s.value }] }));
  return (
    <AP
      onPressIn={(e) => {
        s.value = withSpring(scaleTo, { damping: 15, stiffness: 320 });
        onPressIn?.(e);
      }}
      onPressOut={() => {
        s.value = withSpring(1, { damping: 12, stiffness: 260 });
      }}
      onPress={(e) => {
        if (haptic) {
          try {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          } catch {
            /* haptics unavailable on some devices — never let it break a tap */
          }
        }
        onPress?.(e);
      }}
      style={[anim, style as any]}
      {...rest}
    />
  );
}
