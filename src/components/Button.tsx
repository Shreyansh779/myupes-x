import { Ionicons } from '@expo/vector-icons';
import { ActivityIndicator, Text, View, type ViewStyle } from 'react-native';
import { radius, useTheme } from '../theme';
import { Press } from './Press';

/** Full-width primary action: flat ink fill, no gradient. */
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
    <Press onPress={loading ? undefined : onPress} accessibilityRole="button" accessibilityLabel={label} style={style}>
      <View style={{ height: 54, borderRadius: radius.pill, backgroundColor: t.tint, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 }}>
        {loading ? (
          <ActivityIndicator color={t.tintOn} />
        ) : (
          <>
            <Text style={{ color: t.tintOn, fontSize: 16, fontWeight: '800' }}>{label}</Text>
            {icon && <Ionicons name={icon} size={18} color={t.tintOn} />}
          </>
        )}
      </View>
    </Press>
  );
}
