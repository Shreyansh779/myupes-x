/**
 * MyUPES-X design tokens.
 * Brand pink #C40150 (the original SLCM brand) reimagined into a vivid,
 * high-energy system: deep ink surfaces, glassy cards, electric gradients.
 */

export const palette = {
  // Brand
  pink: '#E6005C',
  pinkDeep: '#C40150',
  pinkSoft: '#FF4D94',
  magenta: '#FF2D78',
  blue: '#2F6BFF',
  blueDeep: '#1B3BE0',
  cyan: '#22D3EE',
  violet: '#8B5CF6',
  mint: '#2DD4A7',
  amber: '#FFB020',
  coral: '#FF6B5E',

  white: '#FFFFFF',
  black: '#05060A',
} as const;

// Flat, solid colours (no gradients, no purple/blue). Kept as 2-stop arrays so
// existing call sites keep working; both stops are identical => renders solid.
// `X[0]` is also used directly as an icon/accent colour.
export const gradients = {
  brand: ['#C40150', '#C40150'] as const, // UPES pink
  sunset: ['#FF6B5E', '#FF6B5E'] as const, // coral
  ocean: ['#17B890', '#17B890'] as const, // green (was blue)
  violet: ['#E6005C', '#E6005C'] as const, // pink (was purple)
  mint: ['#17B890', '#17B890'] as const, // green
  amber: ['#F5A524', '#F5A524'] as const, // amber
  night: ['#111113', '#111113'] as const,
  aurora: ['#C40150', '#C40150'] as const, // pink
};

export interface AppTheme {
  mode: 'light' | 'dark';
  bg: string;
  bgElevated: string;
  card: string;
  cardSolid: string;
  glassBorder: string;
  text: string;
  textMuted: string;
  textFaint: string;
  tint: string;
  tintOn: string;
  outline: string;
  shadow: string;
  success: string;
  warning: string;
  danger: string;
  tabBar: string;
}

export const lightTheme: AppTheme = {
  mode: 'light',
  bg: '#F5F6FB',
  bgElevated: '#FFFFFF',
  card: 'rgba(255,255,255,0.72)',
  cardSolid: '#FFFFFF',
  glassBorder: 'rgba(255,255,255,0.65)',
  text: '#10121A',
  textMuted: '#6B7180',
  textFaint: '#9AA0AE',
  tint: palette.pinkDeep,
  tintOn: '#FFFFFF',
  outline: 'rgba(16,18,26,0.08)',
  shadow: 'rgba(23,25,40,0.18)',
  success: palette.mint,
  warning: palette.amber,
  danger: palette.coral,
  tabBar: 'rgba(255,255,255,0.86)',
};

export const darkTheme: AppTheme = {
  mode: 'dark',
  bg: '#07080E',
  bgElevated: '#10121C',
  card: 'rgba(22,25,38,0.66)',
  cardSolid: '#141828',
  glassBorder: 'rgba(255,255,255,0.10)',
  text: '#F2F3F8',
  textMuted: '#9BA1B2',
  textFaint: '#6A7084',
  tint: palette.pink,
  tintOn: '#FFFFFF',
  outline: 'rgba(255,255,255,0.08)',
  shadow: 'rgba(0,0,0,0.5)',
  success: palette.mint,
  warning: palette.amber,
  danger: palette.coral,
  tabBar: 'rgba(14,16,26,0.82)',
};

export const radius = { sm: 10, md: 16, lg: 22, xl: 30, pill: 999 };
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const font = {
  // System rounded gives the friendly gen-z feel without bundling a font.
  display: 'System',
  weightBlack: '800' as const,
  weightBold: '700' as const,
  weightSemi: '600' as const,
  weightMed: '500' as const,
};

export const shadow = (c: string, e = 1) => ({
  shadowColor: c,
  shadowOpacity: 0.28 * e,
  shadowRadius: 18 * e,
  shadowOffset: { width: 0, height: 8 * e },
  elevation: 8 * e,
});
