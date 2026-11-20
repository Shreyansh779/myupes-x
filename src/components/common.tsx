import { Ionicons } from '@expo/vector-icons';
import { Text, View, type ViewStyle } from 'react-native';
import { radius, useTheme } from '../theme';

export function SectionTitle({ title, action }: { title: string; action?: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
      <Text style={{ fontSize: 19, fontWeight: '800', color: t.text, letterSpacing: -0.3 }}>{title}</Text>
      {action}
    </View>
  );
}

export function Chip({
  label,
  color,
  bg,
  icon,
}: {
  label: string;
  color?: string;
  bg?: string;
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const t = useTheme();
  const c = color ?? t.tint;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: radius.pill,
        backgroundColor: bg ?? c + '22',
      }}>
      {icon && <Ionicons name={icon} size={12} color={c} />}
      <Text style={{ fontSize: 12, fontWeight: '700', color: c }}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  icon = 'file-tray-outline',
  title,
  sub,
}: {
  icon?: keyof typeof Ionicons.glyphMap;
  title: string;
  sub?: string;
}) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: 60, gap: 10 }}>
      <View
        style={{
          width: 72,
          height: 72,
          borderRadius: 36,
          backgroundColor: t.outline,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Ionicons name={icon} size={32} color={t.textMuted} />
      </View>
      <Text style={{ fontSize: 16, fontWeight: '700', color: t.text }}>{title}</Text>
      {sub && <Text style={{ fontSize: 13, color: t.textMuted, textAlign: 'center', maxWidth: 260 }}>{sub}</Text>}
    </View>
  );
}

export function Divider({ style }: { style?: ViewStyle }) {
  const t = useTheme();
  return <View style={[{ height: 1, backgroundColor: t.outline }, style]} />;
}

/** Small circular icon badge with a tinted background. */
export function IconBadge({
  icon,
  color,
  size = 44,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  size?: number;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 3.2,
        backgroundColor: color + '22',
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Ionicons name={icon} size={size * 0.5} color={color} />
    </View>
  );
}
