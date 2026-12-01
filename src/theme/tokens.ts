/**
 * MyUPES-X tokens — neo-brutalism: loud flat colour blocks, thick ink outlines,
 * hard offset shadows (no blur) in both modes, near-square corners, heavy type.
 * No gradients. Follows the phone's light/dark setting.
 */

/**
 * Subject colours: each subject keeps one of these on every screen. Saturated,
 * but all light enough that `tileInk` on them stays above 7:1 contrast.
 */
export const pastel = {
  peach: '#FF9F5A',
  sky: '#5CB8FF',
  mint: '#4BE08A',
  butter: '#FFDE3B',
  rose: '#FF7A9A',
  lilac: '#B79CFF',
  sage: '#B8E34F',
  aqua: '#3DDCD6',
  sand: '#F2C98A',
  powder: '#A9B8FF',
} as const;
export const tileInk = '#000000';

export interface AppTheme {
  mode: 'light' | 'dark';
  bg: string;
  paper: string; // neutral tile fill
  edge: string; // tile outline
  shadow: string; // hard offset shadow block
  text: string;
  textMuted: string;
  textFaint: string;
  tint: string; // primary action fill
  tintOn: string; // text on tint
  outline: string; // hairlines, inputs
  danger: string;
  // legacy names still read by login/common components
  bgElevated: string;
  cardSolid: string;
}

export const lightTheme: AppTheme = {
  mode: 'light',
  bg: '#FFF6E3',
  paper: '#FFFFFF',
  edge: '#000000',
  shadow: '#000000',
  text: '#000000',
  textMuted: 'rgba(0,0,0,0.68)',
  textFaint: 'rgba(0,0,0,0.5)',
  tint: '#000000',
  tintOn: '#FFFFFF',
  outline: '#000000',
  danger: '#D1123F',
  bgElevated: '#FFFFFF',
  cardSolid: '#FFFFFF',
};

/** Dark: same blocks on a near-black ground; outlines and shadows flip to cream so they still read. */
export const darkTheme: AppTheme = {
  mode: 'dark',
  bg: '#121212',
  paper: '#1F1F1F',
  edge: '#FFF6E3',
  shadow: '#FFF6E3',
  text: '#FFF6E3',
  textMuted: 'rgba(255,246,227,0.7)',
  textFaint: 'rgba(255,246,227,0.5)',
  tint: '#FFDE3B',
  tintOn: '#000000',
  outline: '#FFF6E3',
  danger: '#FF7A9A',
  bgElevated: '#1F1F1F',
  cardSolid: '#1F1F1F',
};

export const radius = { sm: 2, md: 4, lg: 6, xl: 8, pill: 6 };

/** Border width and shadow offsets. */
export const stroke = 3;
export const shadowOffset = { tile: 5, control: 3 };
