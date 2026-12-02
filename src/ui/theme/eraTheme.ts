import type { CSSProperties } from 'react';
import { RankingPhase, SleevePaletteKey } from '../../domain/model/beatlesModels';

export interface EraPaletteTokens {
  bg: string;
  onBg: string;
  surfaceLowest: string;
  surfaceLow: string;
  surface: string;
  surfaceHigh: string;
  muted: string;
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  outline: string;
  outlineVariant: string;
  radiusSm: string;
  radiusMd: string;
  radiusLg: string;
  vinylLabelColor: string;
  vinylRimColor: string;
}

export const DEFAULT_STUDIO_TOKENS: EraPaletteTokens = {
  bg: '#FAF5E8',
  onBg: '#1D1B18',
  surfaceLowest: '#FFFBF2',
  surfaceLow: '#F2E9D5',
  surface: '#E8DEC6',
  surfaceHigh: '#DFD2B5',
  muted: '#5E574C',
  primary: '#B68322',
  onPrimary: '#FFFBF2',
  primaryContainer: '#F5E1B3',
  onPrimaryContainer: '#3B2700',
  secondary: '#3A463B',
  onSecondary: '#FFFBF2',
  secondaryContainer: '#D7E2D4',
  onSecondaryContainer: '#152016',
  tertiary: '#9A3B2E',
  onTertiary: '#FFFBF2',
  tertiaryContainer: '#F9DCD7',
  onTertiaryContainer: '#410E08',
  outline: '#8C7E65',
  outlineVariant: '#D4C7AE',
  radiusSm: '8px',
  radiusMd: '14px',
  radiusLg: '20px',
  vinylLabelColor: '#C99733',
  vinylRimColor: '#B68322',
};

export const ERA_PALETTE_TOKENS: Record<RankingPhase, EraPaletteTokens> = {
  [RankingPhase.EARLY_SIXTIES]: {
    bg: '#F4F4F4',
    onBg: '#0E0E0E',
    surfaceLowest: '#FFFFFF',
    surfaceLow: '#ECECEC',
    surface: '#E0E0E0',
    surfaceHigh: '#D2D2D2',
    muted: '#4E4E4E',
    primary: '#141414',
    onPrimary: '#FFFFFF',
    primaryContainer: '#DCDCDC',
    onPrimaryContainer: '#0E0E0E',
    secondary: '#3A3A3A',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#E2E2E2',
    onSecondaryContainer: '#0E0E0E',
    tertiary: '#262626',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#D6D6D6',
    onTertiaryContainer: '#0E0E0E',
    outline: '#4E4E4E',
    outlineVariant: '#9E9E9E',
    radiusSm: '4px',
    radiusMd: '8px',
    radiusLg: '12px',
    vinylLabelColor: '#E5E5E5',
    vinylRimColor: '#5A5A5A',
  },
  [RankingPhase.BEATLEMANIA]: {
    bg: '#F9F4E8',
    onBg: '#131D33',
    surfaceLowest: '#FFFDF7',
    surfaceLow: '#F1E9D6',
    surface: '#E7DCBF',
    surfaceHigh: '#DDD0AE',
    muted: '#47556F',
    primary: '#1D4ED8',
    onPrimary: '#FFFFFF',
    primaryContainer: '#DBEAFE',
    onPrimaryContainer: '#0F2557',
    secondary: '#D97706',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#FEF3C7',
    onSecondaryContainer: '#451A03',
    tertiary: '#C81E3A',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FFE4E6',
    onTertiaryContainer: '#4C0519',
    outline: '#47556F',
    outlineVariant: '#C2B79B',
    radiusSm: '8px',
    radiusMd: '14px',
    radiusLg: '20px',
    vinylLabelColor: '#1D4ED8',
    vinylRimColor: '#D97706',
  },
  [RankingPhase.PSYCHEDELIC]: {
    bg: '#FFF5FA',
    onBg: '#231042',
    surfaceLowest: '#FFFBF2',
    surfaceLow: '#FDF0D5',
    surface: '#F7E4F8',
    surfaceHigh: '#E0F7FA',
    muted: '#5D3A7A',
    primary: '#C2186A',
    onPrimary: '#FFFFFF',
    primaryContainer: '#FFD6EB',
    onPrimaryContainer: '#4A0427',
    secondary: '#00838F',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#B2EBF2',
    onSecondaryContainer: '#00363A',
    tertiary: '#E65100',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#FFE0B2',
    onTertiaryContainer: '#4E1A00',
    outline: '#C2186A',
    outlineVariant: '#D99BC4',
    radiusSm: '14px',
    radiusMd: '22px',
    radiusLg: '28px',
    vinylLabelColor: '#C2186A',
    vinylRimColor: '#00838F',
  },
  [RankingPhase.WHITE_ALBUM]: {
    bg: '#FFFFFF',
    onBg: '#171717',
    surfaceLowest: '#FFFFFF',
    surfaceLow: '#FAFAFA',
    surface: '#F4F4F4',
    surfaceHigh: '#EDEDED',
    muted: '#737373',
    primary: '#1C1C1C',
    onPrimary: '#FFFFFF',
    primaryContainer: '#F2F2F2',
    onPrimaryContainer: '#1C1C1C',
    secondary: '#525252',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#F5F5F5',
    onSecondaryContainer: '#171717',
    tertiary: '#404040',
    onTertiary: '#FFFFFF',
    tertiaryContainer: '#EFEFEF',
    onTertiaryContainer: '#171717',
    outline: '#737373',
    outlineVariant: '#E5E5E5',
    radiusSm: '2px',
    radiusMd: '6px',
    radiusLg: '8px',
    vinylLabelColor: '#FFFFFF',
    vinylRimColor: '#D4D4D4',
  },
  [RankingPhase.LATE_SIXTIES]: {
    bg: '#EDE8DF',
    onBg: '#1E2421',
    surfaceLowest: '#F6F3EC',
    surfaceLow: '#E4DDD1',
    surface: '#D9D0C1',
    surfaceHigh: '#CBC1B0',
    muted: '#525B55',
    primary: '#354F52',
    onPrimary: '#F7F5F0',
    primaryContainer: '#CAD6D4',
    onPrimaryContainer: '#162527',
    secondary: '#8C532B',
    onSecondary: '#F7F5F0',
    secondaryContainer: '#E8D5C5',
    onSecondaryContainer: '#3A1E0A',
    tertiary: '#6E3B3B',
    onTertiary: '#F7F5F0',
    tertiaryContainer: '#E4CFCB',
    onTertiaryContainer: '#331414',
    outline: '#525B55',
    outlineVariant: '#B5AC9B',
    radiusSm: '8px',
    radiusMd: '14px',
    radiusLg: '20px',
    vinylLabelColor: '#8C532B',
    vinylRimColor: '#354F52',
  },
};

export function getEraTokens(era: RankingPhase | null): EraPaletteTokens {
  return era ? ERA_PALETTE_TOKENS[era] : DEFAULT_STUDIO_TOKENS;
}

export function eraCssVariables(era: RankingPhase | null): CSSProperties {
  const t = getEraTokens(era);
  return {
    '--era-bg': t.bg,
    '--era-on-bg': t.onBg,
    '--era-surface-lowest': t.surfaceLowest,
    '--era-surface-low': t.surfaceLow,
    '--era-surface': t.surface,
    '--era-surface-high': t.surfaceHigh,
    '--era-muted': t.muted,
    '--era-primary': t.primary,
    '--era-on-primary': t.onPrimary,
    '--era-primary-container': t.primaryContainer,
    '--era-on-primary-container': t.onPrimaryContainer,
    '--era-secondary': t.secondary,
    '--era-on-secondary': t.onSecondary,
    '--era-secondary-container': t.secondaryContainer,
    '--era-on-secondary-container': t.onSecondaryContainer,
    '--era-tertiary': t.tertiary,
    '--era-on-tertiary': t.onTertiary,
    '--era-tertiary-container': t.tertiaryContainer,
    '--era-on-tertiary-container': t.onTertiaryContainer,
    '--era-outline': t.outline,
    '--era-outline-variant': t.outlineVariant,
    '--era-radius-sm': t.radiusSm,
    '--era-radius-md': t.radiusMd,
    '--era-radius-lg': t.radiusLg,
  } as CSSProperties;
}

export const SLEEVE_PALETTE_HEX: Record<SleevePaletteKey, { main: string; deep: string }> = {
  [SleevePaletteKey.GOLD]: { main: '#C99733', deep: '#5A3E0A' },
  [SleevePaletteKey.CRIMSON]: { main: '#9E3629', deep: '#45120C' },
  [SleevePaletteKey.TEAL]: { main: '#2B5B63', deep: '#122B30' },
  [SleevePaletteKey.FOREST]: { main: '#36543D', deep: '#162619' },
  [SleevePaletteKey.INDIGO]: { main: '#2E3B61', deep: '#141B30' },
  [SleevePaletteKey.AMBER]: { main: '#B86524', deep: '#4F280B' },
  [SleevePaletteKey.PLUM]: { main: '#5E3454', deep: '#2B1325' },
  [SleevePaletteKey.OBSIDIAN]: { main: '#262320', deep: '#0E0D0C' },
};
