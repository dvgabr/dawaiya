import type { TextStyle, ViewStyle } from 'react-native';

export const palette = {
  bg: '#FBFAF6',
  surface: '#FFFFFF',
  surfaceSoft: '#F4F2EC',
  ink: '#12211D',
  inkSoft: '#3B4A45',
  muted: '#7C8A85',
  line: '#EDEAE2',
  primary: '#1F6F5C',
  primaryDark: '#175848',
  primaryTint: '#E4F1EC',
  danger: '#B3392B',
  dangerTint: '#FBEAE7',
  warn: '#A8661A',
  warnTint: '#FCF1E1',
  neutralTint: '#EFEDE7',
  white: '#FFFFFF',
} as const;

export const radius = { card: 24, sheet: 28, control: 16, pill: 999 } as const;

export const space = (steps: number): number => steps * 4;

export const fonts = {
  regular: 'ReadexPro_400Regular',
  medium: 'ReadexPro_500Medium',
  semibold: 'ReadexPro_600SemiBold',
  bold: 'ReadexPro_700Bold',
} as const;

export const typography = {
  display: { fontFamily: fonts.bold, fontSize: 32, lineHeight: 44 } as TextStyle,
  title: { fontFamily: fonts.bold, fontSize: 24, lineHeight: 34 } as TextStyle,
  headline: { fontFamily: fonts.semibold, fontSize: 19, lineHeight: 28 } as TextStyle,
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26 } as TextStyle,
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 26 } as TextStyle,
  caption: { fontFamily: fonts.medium, fontSize: 13, lineHeight: 20 } as TextStyle,
  tiny: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 18 } as TextStyle,
} as const;

export type TypeVariant = keyof typeof typography;

export const shadows = {
  card: {
    shadowColor: '#0E1B17',
    shadowOpacity: 0.06,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  } as ViewStyle,
  floating: {
    shadowColor: '#0E1B17',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  } as ViewStyle,
  sheet: {
    shadowColor: '#0E1B17',
    shadowOpacity: 0.16,
    shadowRadius: 28,
    shadowOffset: { width: 0, height: -6 },
    elevation: 16,
  } as ViewStyle,
};

/** Soft background tint of a person colour, used instead of heavy rails. */
export function tint(hex: string, alpha = 0.14): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export const personColors: readonly string[] = [
  '#1F6F5C',
  '#C2762C',
  '#3B6FB6',
  '#7A4FA3',
  '#2E8B57',
  '#B03A6E',
  '#8A6D1F',
  '#4A5568',
];

export const MIN_TOUCH = 48;
