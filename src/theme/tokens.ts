/**
 * MyUPES-X tokens — soft neubrutalist bento: flat pastel tiles, ink outlines,
 * hard offset shadows (light mode only), no gradients. Follows the phone's
 * light/dark setting.
 */

/** Subject colours: each subject keeps one of these on every screen. Text on them is `tileInk`. */
export const pastel = {
  peach: '#FFCFAE',
  sky: '#C4E1FF',
  mint: '#BFEBD2',
  butter: '#FFE68F',
  rose: '#FFC2CF',
  lilac: '#DCD3FF',
  sage: '#D9EBB3',
  aqua: '#B5EAE6',
  sand: '#EBDDC6',
  powder: '#D3DAE8',
} as const;
export const tileInk = '#111111';

export interface AppTheme {
  mode: 'light' | 'dark';
  bg: string;
  paper: string; // neutral tile fill
  edge: string; // tile outline
  hardShadow: boolean; // offset shadow only reads on a light ground
  text: string;
  textMuted: string;
  textFaint: string;
  tint: string; // primary action fill (ink)
  tintOn: string; // text on tint
  outline: string; // hairlines, inputs
  danger: string;
  // legacy names still read by login/common components
  bgElevated: string;
  cardSolid: string;
}

export const lightTheme: AppTheme = {
  mode: 'light',
  bg: '#F3F2EE',
  paper: '#FFFFFF',
  edge: '#111111',
  hardShadow: true,
  text: '#111111',
  textMuted: 'rgba(17,17,17,0.62)',
  textFaint: 'rgba(17,17,17,0.45)',
  tint: '#111111',
  tintOn: '#FFFFFF',
  outline: 'rgba(17,17,17,0.14)',
  danger: '#C2183D',
  bgElevated: '#FFFFFF',
  cardSolid: '#FFFFFF',
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  bg: '#141414',
  paper: '#232323',
  edge: '#000000',
  hardShadow: false,
  text: '#F3F2EE',
  textMuted: 'rgba(243,242,238,0.62)',
  textFaint: 'rgba(243,242,238,0.45)',
  tint: '#F3F2EE',
  tintOn: '#111111',
  outline: 'rgba(243,242,238,0.14)',
  danger: '#FF8FA6',
  bgElevated: '#232323',
  cardSolid: '#232323',
};

export const radius = { sm: 10, md: 14, lg: 18, xl: 26, pill: 999 };
