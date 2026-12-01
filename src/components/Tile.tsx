import { Text, View, type TextProps, type ViewStyle } from 'react-native';
import { budget } from '../api/services';
import { pastel, radius, shadowOffset, tileInk, useTheme } from '../theme';
import { Slab } from './Slab';

export type TileColor = keyof typeof pastel | 'paper';

export type Status = 'ok' | 'edge' | 'below';
/** below: under 75% · edge: can't miss the next one · ok: has room. */
export function statusOf(present: number, total: number): Status {
  const b = budget(present, total);
  return !b.safe ? 'below' : b.n === 0 ? 'edge' : 'ok';
}

/** Attendance status, independent of the subject's colour: filled ink = below 75%, outlined = can't miss. */
export function StatusBadge({ status, style }: { status: Status; style?: ViewStyle }) {
  if (status === 'ok') return null;
  const below = status === 'below';
  return (
    <View style={[{ alignSelf: 'flex-start', borderWidth: 2, borderColor: tileInk, backgroundColor: below ? tileInk : '#FFFFFF', borderRadius: radius.sm, paddingHorizontal: 8, paddingVertical: 2 }, style]}>
      <Text style={{ fontSize: 10.5, fontWeight: '900', letterSpacing: 0.4, color: below ? '#FFFFFF' : tileInk }}>{below ? 'BELOW 75%' : "CAN'T MISS"}</Text>
    </View>
  );
}

/** The one card of the app: flat colour block, thick ink outline, hard offset shadow; sinks when pressed. */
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
  return (
    <Slab
      style={style}
      face={{ backgroundColor: color === 'paper' ? t.paper : pastel[color], padding: 14 }}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityRole={pressable ? 'button' : undefined}
      accessibilityLabel={label}>
      {children}
    </Slab>
  );
}

/** Text that is ink on pastel tiles and theme text on paper tiles. */
export function TileText({ on = 'paper', muted, style, ...rest }: TextProps & { on?: TileColor; muted?: boolean }) {
  const t = useTheme();
  const base = on === 'paper' ? t.text : tileInk;
  return <Text {...rest} style={[{ color: base, opacity: muted ? 0.68 : 1 }, style]} />;
}

/** Small chunky button with a hard edge (✓ / ✕ / Join). `small` for tight tiles. */
export function PillButton({ label, onPress, filled, a11y, small }: { label: string; onPress: () => void; filled?: boolean; a11y?: string; small?: boolean }) {
  return (
    <Slab
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={a11y ?? label}
      hitSlop={10}
      offset={shadowOffset.control}
      radius={radius.md}
      borderColor={tileInk}
      shadowColor={tileInk}
      face={{ paddingHorizontal: small ? 10 : 13, paddingVertical: small ? 5 : 7, backgroundColor: filled ? tileInk : '#FFFFFF' }}>
      <Text style={{ fontSize: small ? 12 : 13, fontWeight: '900', letterSpacing: 0.3, textTransform: 'uppercase', color: filled ? '#FFFFFF' : tileInk }}>{label}</Text>
    </Slab>
  );
}
