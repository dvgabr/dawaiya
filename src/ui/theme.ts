import type { TextStyle } from 'react-native';

export const palette = {
  bg: '#F5F2EC',
  card: '#FFFFFF',
  ink: '#1C2A26',
  inkSoft: '#3E4E49',
  muted: '#6D7F79',
  line: '#E6E1D8',
  primary: '#2F6F62',
  primaryPressed: '#255A50',
  primaryInk: '#FFFFFF',
  softPrimary: '#E7F0ED',
  warn: '#9A5B1E',
  softWarn: '#FBEEDF',
  danger: '#A63A2E',
  softDanger: '#FBE9E6',
  softNeutral: '#EFECE5',
} as const;

export const personColors: readonly string[] = [
  '#2F6F62',
  '#3B6FB6',
  '#A6552F',
  '#7A4FA3',
  '#2E8B57',
  '#B03A6E',
  '#8A6D1F',
  '#4A5568',
];

export const space = (steps: number): number => steps * 4;

export const radius = { sm: 10, md: 16, lg: 22, pill: 999 } as const;

export const typography = {
  display: { fontSize: 30, fontWeight: '800', letterSpacing: 0.2 } as TextStyle,
  title: { fontSize: 22, fontWeight: '700' } as TextStyle,
  h2: { fontSize: 19, fontWeight: '700' } as TextStyle,
  body: { fontSize: 17, fontWeight: '400' } as TextStyle,
  strong: { fontSize: 17, fontWeight: '600' } as TextStyle,
  label: { fontSize: 15, fontWeight: '600' } as TextStyle,
  small: { fontSize: 13, fontWeight: '500' } as TextStyle,
  tiny: { fontSize: 12, fontWeight: '500' } as TextStyle,
};

export const MIN_TOUCH = 48;
