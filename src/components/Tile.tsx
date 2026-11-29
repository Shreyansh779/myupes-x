import { Text, View, type TextProps, type ViewStyle } from 'react-native';
import { budget } from '../api/services';
import { pastel, radius, tileInk, useTheme } from '../theme';
import { Press } from './Press';

export type TileColor = keyof typeof pastel | 'paper';

export type Status = 'ok' | 'edge' | 'below';
/** below: under 75% · edge: can't miss the next one · ok: has room. */
export function statusOf(present: number, total: number): Status {
  const b = budget(present, total);
  return !b.safe ? 'below' : b.n === 0 ? 'edge' : 'ok';
}

/** Attendance status, independent of the subject's colour: filled ink = below 75%, outlined = can't miss. */
export function StatusBadge({ status }: { status: Status }) {
  if (status === 'ok') return null;
  const below = status === 'below';
  return (
    <View style={{ alignSelf: 'flex-start', borderWidth: 2, borderColor: tileInk, backgroundColor: below ? tileInk : 'transparent', borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 2 }}>
      <Text style={{ fontSize: 10.5, fontWeight: '900', letterSpacing: 0.4, color: below ? '#FFFFFF' : tileInk }}>{below ? 'BELOW 75%' : "CAN'T MISS"}</Text>
    </View>
  );
}

/** The one card of the app: flat fill, ink outline, hard offset shadow in light mode. */
export function Tile({
  color = 'paper',
  onPress,
  onLongPress,
  style,
  children,
  label,
}: {
  color?: TileColor;
  onPress?: () => void;
  onLongPress?: () => void;
  style?: ViewStyle;
  children: React.ReactNode;
  label?: string;
}) {
  const t = useTheme();
  const pressable = onPress || onLongPress;
  const body = (
    <View
      style={[
        {
          backgroundColor: color === 'paper' ? t.paper : pastel[color],
          borderWidth: 2,
          borderColor: color === 'paper' && t.mode === 'dark' ? t.outline : t.edge,
          borderRadius: radius.lg,
          padding: 13,
        },
        t.hardShadow && { shadowColor: t.edge, shadowOffset: { width: 3, height: 3 }, shadowOpacity: 1, shadowRadius: 0 },
        !pressable && style,
      ]}>
      {children}
    </View>
  );
  return pressable ? (
    <Press onPress={onPress} onLongPress={onLongPress} accessibilityRole="button" accessibilityLabel={label} style={style}>
      {body}
    </Press>
  ) : (
    body
  );
}

/** Text that is ink on pastel tiles and theme text on paper tiles. */
export function TileText({ on = 'paper', muted, style, ...rest }: TextProps & { on?: TileColor; muted?: boolean }) {
  const t = useTheme();
  const base = on === 'paper' ? t.text : tileInk;
  return <Text {...rest} style={[{ color: base, opacity: muted ? 0.68 : 1 }, style]} />;
}

/** Small pill button with a hard edge (✓ / ✕ / Join). `small` for tight tiles. */
export function PillButton({ label, onPress, filled, a11y, small }: { label: string; onPress: () => void; filled?: boolean; a11y?: string; small?: boolean }) {
  const t = useTheme();
  return (
    <Press onPress={onPress} accessibilityRole="button" accessibilityLabel={a11y ?? label} hitSlop={10}>
      <View
        style={[
          { paddingHorizontal: small ? 10 : 13, paddingVertical: small ? 5 : 7, borderRadius: radius.pill, borderWidth: 2, borderColor: tileInk, backgroundColor: filled ? tileInk : '#FFFFFF' },
          t.hardShadow && { shadowColor: tileInk, shadowOffset: { width: 2, height: 2 }, shadowOpacity: 1, shadowRadius: 0 },
        ]}>
        <Text style={{ fontSize: small ? 12 : 13, fontWeight: '800', color: filled ? '#FFFFFF' : tileInk }}>{label}</Text>
      </View>
    </Press>
  );
}
