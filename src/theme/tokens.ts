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

export const gradients = {
  brand: ['#FF2D78', '#C40150'] as const,
  sunset: ['#FF6B5E', '#E6005C', '#8B5CF6'] as const,
  ocean: ['#22D3EE', '#2F6BFF'] as const,
  violet: ['#8B5CF6', '#2F6BFF'] as const,
  mint: ['#2DD4A7', '#22D3EE'] as const,
  amber: ['#FFB020', '#FF6B5E'] as const,
  night: ['#0B0D16', '#141A2E'] as const,
  aurora: ['#E6005C', '#8B5CF6', '#2F6BFF'] as const,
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
