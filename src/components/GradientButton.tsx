import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { gradients, radius, useTheme } from '../theme';
import { Press } from './Press';

export function GradientButton({
  label,
  onPress,
  grad = 'brand',
  icon,
  loading,
  disabled,
  style,
}: {
  label: string;
  onPress?: () => void;
  grad?: keyof typeof gradients;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Press
      onPress={disabled || loading ? undefined : onPress}
      style={[{ borderRadius: radius.pill, opacity: disabled ? 0.5 : 1 }, style as any]}>
      <LinearGradient
        colors={gradients[grad]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.btn}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <View style={styles.row}>
            {icon && <Ionicons name={icon} size={18} color="#fff" />}
            <Text style={styles.label}>{label}</Text>
          </View>
        )}
      </LinearGradient>
    </Press>
  );
}

/** Outline / ghost variant. */
export function GhostButton({
  label,
  onPress,
  icon,
}: {
  label: string;
  onPress?: () => void;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const t = useTheme();
  return (
    <Press onPress={onPress} style={{ borderRadius: radius.pill }}>
      <View style={[styles.btn, { borderWidth: 1.5, borderColor: t.outline }]}>
        <View style={styles.row}>
          {icon && <Ionicons name={icon} size={18} color={t.text} />}
          <Text style={[styles.label, { color: t.text }]}>{label}</Text>
        </View>
      </View>
    </Press>
  );
}

const styles = StyleSheet.create({
  btn: { height: 54, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  label: { color: '#fff', fontSize: 16, fontWeight: '700', letterSpacing: 0.2 },
});
