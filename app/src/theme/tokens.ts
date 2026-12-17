import { OshiId, ThemeMode } from '../types/gakumas';

export interface ThemePalette {
  mode: ThemeMode;
  oshi: OshiId;
  bgCanvas: string;
  surfaceCard: string;
  surfaceElevated: string;
  borderHairline: string;
  borderControl: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  brand: string;
  brandTint: string;
  brandInk: string;
  vo: string;
  voTint: string;
  voInk: string;
  da: string;
  daTint: string;
  daInk: string;
  vi: string;
  viTint: string;
  viInk: string;
  as: string;
  asTint: string;
  asInk: string;
  sr: string;
  srTint: string;
  r: string;
  rTint: string;
  lr: string;
  lrTint: string;
  pos: string;
  posTint: string;
  neg: string;
  negTint: string;
  warn: string;
  warnTint: string;
  chRed: string;
  chRedTint: string;
  chPurple: string;
  chPurpleTint: string;
}

export const SSR_RAINBOW_COLORS = ['#27D9E6', '#4B7BFF', '#DF4BFF', '#FF5FA2', '#FFB732'] as const;
export const LR_PRISM_COLORS = ['#6D28D9', '#C026D3', '#F59E0B'] as const;

export const OSHI_OPTIONS: Array<{ id: OshiId; name: string; idolId?: number; color: string }> = [
  { id: 'hatsuboshi', name: 'Hatsuboshi', color: '#FF6B1A' },
  { id: 'saki', name: 'Saki', idolId: 1, color: '#E84D4D' },
  { id: 'temari', name: 'Temari', idolId: 2, color: '#3F7CE6' },
  { id: 'kotone', name: 'Kotone', idolId: 3, color: '#D99B08' },
  { id: 'mao', name: 'Mao', idolId: 4, color: '#9C54CC' },
  { id: 'lilja', name: 'Lilja', idolId: 5, color: '#4A96A8' },
  { id: 'china', name: 'China', idolId: 6, color: '#EE7B33' },
  { id: 'sumika', name: 'Sumika', idolId: 7, color: '#65A30D' },
  { id: 'hiro', name: 'Hiro', idolId: 8, color: '#1F9D9D' },
  { id: 'rinami', name: 'Rinami', idolId: 9, color: '#EC729C' },
  { id: 'ume', name: 'Ume', idolId: 10, color: '#E65C3E' },
  { id: 'sena', name: 'Sena', idolId: 11, color: '#C98916' },
  { id: 'misuzu', name: 'Misuzu', idolId: 12, color: '#5A7394' },
  { id: 'tsubame', name: 'Tsubame', idolId: 13, color: '#7D66CC' },
  { id: 'kanae', name: 'Kanae', idolId: 15, color: '#0EA5E9' },
];

const OSHI_LIGHT: Record<OshiId, { brand: string; brandTint: string; brandInk: string }> = {
  hatsuboshi: { brand: '#FF6B1A', brandTint: '#FFF1E6', brandInk: '#B84200' },
  saki: { brand: '#E84D4D', brandTint: '#FDECEC', brandInk: '#A81F1F' },
  temari: { brand: '#3F7CE6', brandTint: '#EBF3FE', brandInk: '#1A4EA8' },
  kotone: { brand: '#D99B08', brandTint: '#FEF5DC', brandInk: '#8A5E00' },
  mao: { brand: '#9C54CC', brandTint: '#F5ECFC', brandInk: '#6B2899' },
  lilja: { brand: '#4A96A8', brandTint: '#E8F6F9', brandInk: '#1E6170' },
  china: { brand: '#EE7B33', brandTint: '#FFF2E8', brandInk: '#B34D0D' },
  sumika: { brand: '#65A30D', brandTint: '#F1FAD9', brandInk: '#3F6B06' },
  hiro: { brand: '#1F9D9D', brandTint: '#E6F7F7', brandInk: '#0F6363' },
  rinami: { brand: '#EC729C', brandTint: '#FDEEF3', brandInk: '#AD2E5A' },
  ume: { brand: '#E65C3E', brandTint: '#FDEEE9', brandInk: '#A33219' },
  sena: { brand: '#C98916', brandTint: '#FCF3DE', brandInk: '#805404' },
  misuzu: { brand: '#5A7394', brandTint: '#EDF2F8', brandInk: '#344966' },
  tsubame: { brand: '#7D66CC', brandTint: '#F2EEFC', brandInk: '#4C3799' },
  kanae: { brand: '#0EA5E9', brandTint: '#E6F6FE', brandInk: '#0369A1' },
};

const OSHI_DARK: Record<OshiId, { brand: string; brandTint: string; brandInk: string }> = {
  hatsuboshi: { brand: '#FF7C33', brandTint: '#2E1A0E', brandInk: '#FF9C66' },
  saki: { brand: '#FF6B6B', brandTint: '#331518', brandInk: '#FF9494' },
  temari: { brand: '#639BFF', brandTint: '#14243B', brandInk: '#92BBFF' },
  kotone: { brand: '#F2BE35', brandTint: '#30240B', brandInk: '#FAD775' },
  mao: { brand: '#BA78E8', brandTint: '#291738', brandInk: '#D8B4FE' },
  lilja: { brand: '#6AC1D4', brandTint: '#12292E', brandInk: '#99DFEE' },
  china: { brand: '#F59352', brandTint: '#301C0E', brandInk: '#FFB685' },
  sumika: { brand: '#8ED42A', brandTint: '#1E2C0B', brandInk: '#B8EC68' },
  hiro: { brand: '#38C9C9', brandTint: '#102A2A', brandInk: '#72E5E5' },
  rinami: { brand: '#F48FB1', brandTint: '#331622', brandInk: '#F9B8CE' },
  ume: { brand: '#FF7C5E', brandTint: '#331914', brandInk: '#FFA591' },
  sena: { brand: '#EBB244', brandTint: '#2E220C', brandInk: '#F7D488' },
  misuzu: { brand: '#8BA6C9', brandTint: '#182230', brandInk: '#B6CAE6' },
  tsubame: { brand: '#A38FF0', brandTint: '#211938', brandInk: '#C4B5FD' },
  kanae: { brand: '#38BDF8', brandTint: '#0E2636', brandInk: '#7DD3FC' },
};

export function buildTheme(mode: ThemeMode, oshi: OshiId): ThemePalette {
  const accent = (mode === 'dark' ? OSHI_DARK : OSHI_LIGHT)[oshi] || OSHI_LIGHT.hatsuboshi;
  if (mode === 'dark') {
    return {
      mode,
      oshi,
      bgCanvas: '#121110',
      surfaceCard: '#1C1A19',
      surfaceElevated: '#262321',
      borderHairline: '#2D2927',
      borderControl: '#423C38',
      textPrimary: '#FAF8F5',
      textSecondary: '#B8B0A8',
      textMuted: '#8F877F',
      ...accent,
      vo: '#FF6699',
      voTint: '#311520',
      voInk: '#FF8CB2',
      da: '#5AA5FF',
      daTint: '#13253B',
      daInk: '#8AC0FF',
      vi: '#F5B938',
      viTint: '#30240B',
      viInk: '#F8CC6B',
      as: '#38CF8B',
      asTint: '#112B1F',
      asInk: '#6EE0AB',
      sr: '#F5B938',
      srTint: '#30240B',
      r: '#A3B3C9',
      rTint: '#1F252E',
      lr: '#C4B5FD',
      lrTint: '#24173A',
      pos: '#38CF8B',
      posTint: '#122A1F',
      neg: '#FF6B7A',
      negTint: '#33161A',
      warn: '#F5B938',
      warnTint: '#30240B',
      chRed: '#F87171',
      chRedTint: '#361518',
      chPurple: '#C084FC',
      chPurpleTint: '#27173B',
    };
  }
  return {
    mode,
    oshi,
    bgCanvas: '#F7F5F0',
    surfaceCard: '#FFFFFF',
    surfaceElevated: '#F2EFE9',
    borderHairline: '#E7E2D9',
    borderControl: '#D6CFC4',
    textPrimary: '#1B1816',
    textSecondary: '#5A534C',
    textMuted: '#787068',
    ...accent,
    vo: '#E83D78',
    voTint: '#FDEBF2',
    voInk: '#A61C4E',
    da: '#2589F5',
    daTint: '#EBF4FF',
    daInk: '#1258A8',
    vi: '#E09600',
    viTint: '#FEF5DC',
    viInk: '#8F5C00',
    as: '#1EA86B',
    asTint: '#E7F7EF',
    asInk: '#116B43',
    sr: '#C98600',
    srTint: '#FFF3D1',
    r: '#5B6B82',
    rTint: '#EDF1F7',
    lr: '#7C3AED',
    lrTint: '#F3ECFF',
    pos: '#15803D',
    posTint: '#DCFCE7',
    neg: '#C82333',
    negTint: '#FDEBEC',
    warn: '#B45309',
    warnTint: '#FEF3C7',
    chRed: '#DC2626',
    chRedTint: '#FEE2E2',
    chPurple: '#7C3AED',
    chPurpleTint: '#F3E8FF',
  };
}
