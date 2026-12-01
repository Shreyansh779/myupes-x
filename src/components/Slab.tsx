import { Pressable, View, type PressableProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { radius as R, shadowOffset, stroke, useTheme } from '../theme';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  /** Outer layout (flex, margins, width). */
  style?: ViewStyle;
  /** The face: fill, padding, alignment. Border and radius are added here. */
  face?: ViewStyle;
  offset?: number;
  radius?: number;
  borderColor?: string;
  shadowColor?: string;
  children?: React.ReactNode;
};

/**
 * The neo-brutalist block: a bordered face sitting on a solid, unblurred shadow
 * block offset down-right. Pressable when given onPress/onLongPress — the face
 * then sinks into its shadow on touch. The shadow is a real view (not
 * shadowOffset or elevation) so it renders the same on iOS, Android and web.
 */
export function Slab({ style, face, offset = shadowOffset.tile, radius = R.lg, borderColor, shadowColor, children, onPress, onLongPress, onPressIn, onPressOut, ...rest }: Props) {
  const t = useTheme();
  const p = useSharedValue(0);
  const sink = useAnimatedStyle(() => ({ transform: [{ translateX: p.value * offset }, { translateY: p.value * offset }] }));
  const pressable = !!(onPress || onLongPress);

  const shadow = (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', top: offset, left: offset, right: -offset, bottom: -offset, borderRadius: radius, backgroundColor: shadowColor ?? t.shadow }}
    />
  );
  // flexGrow: the face fills its slot (e.g. a stretched grid cell), so the shadow behind it always matches.
  const faceStyle: ViewStyle = { flexGrow: 1, borderWidth: stroke, borderColor: borderColor ?? t.edge, borderRadius: radius, ...face };

  if (!pressable) {
    return (
      <View style={[{ marginRight: offset, marginBottom: offset }, style]}>
        {shadow}
        <View style={faceStyle}>{children}</View>
      </View>
    );
  }
  return (
    <Pressable
      {...rest}
      onPress={onPress}
      onLongPress={onLongPress}
      onPressIn={(e) => {
        p.value = withTiming(1, { duration: 70 });
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        p.value = withTiming(0, { duration: 120 });
        onPressOut?.(e);
      }}
      style={[{ marginRight: offset, marginBottom: offset }, style]}>
      {shadow}
      <Animated.View style={[faceStyle, sink]}>{children}</Animated.View>
    </Pressable>
  );
}
