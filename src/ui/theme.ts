import type { TextStyle, ViewStyle } from 'react-native';

export const palette = {
  bg: '#F4F6FB',
  surface: '#FFFFFF',
  surfaceSoft: '#F0F3F9',
  ink: '#101828',
  inkSoft: '#3B475B',
  muted: '#8490A3',
  line: '#E6EAF2',
  primary: '#2563EB',
  primaryDark: '#1D4ED8',
  primaryTint: '#E8F0FE',
  danger: '#E5484D',
  dangerTint: '#FDECEC',
  warn: '#D97706',
  warnTint: '#FEF3E1',
  success: '#0E9F6E',
  successTint: '#E4F7EE',
  neutralTint: '#EEF1F6',
  white: '#FFFFFF',
} as const;

export const radius = { card: 24, sheet: 32, control: 18, small: 14, pill: 999 } as const;

export const gradients = {
  primary: ['#3B82F6', '#2563EB', '#1D4ED8'] as const,
  indigo: ['#6366F1', '#4F46E5'] as const,
  teal: ['#14B8A6', '#0D9488', '#0F766E'] as const,
  soft: ['#EEF4FF', '#F8FAFF'] as const,
} as const;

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
    shadowColor: '#0B1B3A',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  } as ViewStyle,
  floating: {
    shadowColor: '#0B1B3A',
    shadowOpacity: 0.12,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 10,
  } as ViewStyle,
  sheet: {
    shadowColor: '#0B1B3A',
    shadowOpacity: 0.18,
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
  '#2563EB',
  '#0D9488',
  '#D97706',
  '#7C3AED',
  '#DB2777',
  '#059669',
  '#EA580C',
  '#475569',
];

export const MIN_TOUCH = 48;
