import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, type ViewStyle } from 'react-native';
import { radius, shadowOffset, useTheme } from '../theme';
import { Slab } from './Slab';

/** Full-width primary action: solid block on a hard shadow, uppercase label. */
export function Button({
  label,
  onPress,
  icon,
  loading,
  style,
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  style?: ViewStyle;
}) {
  const t = useTheme();
  return (
    <Slab
      onPress={loading ? () => {} : onPress ?? (() => {})}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ busy: !!loading }}
      style={style}
      offset={shadowOffset.control + 1}
      radius={radius.md}
      face={{ height: 56, backgroundColor: t.tint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
      {loading ? (
        <ActivityIndicator color={t.tintOn} />
      ) : (
        <>
          <Text style={{ color: t.tintOn, fontSize: 16, fontWeight: '900', letterSpacing: 0.8, textTransform: 'uppercase' }}>{label}</Text>
          {icon && <Ionicons name={icon} size={18} color={t.tintOn} />}
        </>
      )}
    </Slab>
  );
}
