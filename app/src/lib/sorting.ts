import {
  AttrType,
  GachaBanner,
  GameEvent,
  LangMode,
  PDrink,
  PIdol,
  PItem,
  RarityType,
  SkillCard,
  SupportCard,
} from '../types/gakumas';

export type SortDir = 'desc' | 'asc';

export type PIdolSortKey =
  | 'releaseDate'
  | 'rarity'
  | 'character'
  | 'name'
  | 'totalStats'
  | 'vo'
  | 'da'
  | 'vi'
  | 'stamina';

export type SupportSortKey = 'releaseDate' | 'rarity' | 'type' | 'name';
export type SkillSortKey = 'rarity' | 'contestPower' | 'unlockPlv' | 'name';
export type PItemSortKey = 'rarity' | 'contestPower' | 'name';
export type PDrinkSortKey = 'rarity' | 'unlockPlv' | 'name';
export type EventSortKey = 'releaseOrder' | 'type' | 'name';
export type BannerSortKey = 'releaseDate' | 'pool' | 'name';

export interface SortOption<K extends string> {
  key: K;
  label: string;
  defaultDir: SortDir;
  descLabel: string;
  ascLabel: string;
}

export const PIDOL_SORT_OPTIONS: SortOption<PIdolSortKey>[] = [
  { key: 'releaseDate', label: 'Release Date', defaultDir: 'desc', descLabel: 'Newest First', ascLabel: 'Oldest First' },
  { key: 'rarity', label: 'Rarity', defaultDir: 'desc', descLabel: 'SSR → R', ascLabel: 'R → SSR' },
  { key: 'character', label: 'Character', defaultDir: 'asc', descLabel: 'Roster Z → A', ascLabel: 'Roster Order' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
  { key: 'totalStats', label: 'Total Stats', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
  { key: 'vo', label: 'Vocal', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
  { key: 'da', label: 'Dance', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
  { key: 'vi', label: 'Visual', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
  { key: 'stamina', label: 'Stamina', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
];

export const SUPPORT_SORT_OPTIONS: SortOption<SupportSortKey>[] = [
  { key: 'releaseDate', label: 'Release Date', defaultDir: 'desc', descLabel: 'Newest First', ascLabel: 'Oldest First' },
  { key: 'rarity', label: 'Rarity', defaultDir: 'desc', descLabel: 'SSR → R', ascLabel: 'R → SSR' },
  { key: 'type', label: 'Stat Type', defaultDir: 'asc', descLabel: 'Assist → Vo', ascLabel: 'Vo → Assist' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
];

export const SKILL_SORT_OPTIONS: SortOption<SkillSortKey>[] = [
  { key: 'rarity', label: 'Rarity', defaultDir: 'desc', descLabel: 'LR → N', ascLabel: 'N → LR' },
  { key: 'contestPower', label: 'Contest Power', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
  { key: 'unlockPlv', label: 'Unlock PLv', defaultDir: 'asc', descLabel: 'Highest PLv', ascLabel: 'Lowest PLv' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
];

export const PITEM_SORT_OPTIONS: SortOption<PItemSortKey>[] = [
  { key: 'rarity', label: 'Rarity', defaultDir: 'desc', descLabel: 'SSR → R', ascLabel: 'R → SSR' },
  { key: 'contestPower', label: 'Contest Power', defaultDir: 'desc', descLabel: 'Highest First', ascLabel: 'Lowest First' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
];

export const PDRINK_SORT_OPTIONS: SortOption<PDrinkSortKey>[] = [
  { key: 'rarity', label: 'Rarity', defaultDir: 'desc', descLabel: 'SSR → R', ascLabel: 'R → SSR' },
  { key: 'unlockPlv', label: 'Unlock PLv', defaultDir: 'asc', descLabel: 'Highest PLv', ascLabel: 'Lowest PLv' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
];

export const EVENT_SORT_OPTIONS: SortOption<EventSortKey>[] = [
  { key: 'releaseOrder', label: 'Release Date', defaultDir: 'desc', descLabel: 'Newest First', ascLabel: 'Oldest First' },
  { key: 'type', label: 'Event Type', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
];

export const BANNER_SORT_OPTIONS: SortOption<BannerSortKey>[] = [
  { key: 'releaseDate', label: 'Release Date', defaultDir: 'desc', descLabel: 'Newest First', ascLabel: 'Oldest First' },
  { key: 'pool', label: 'Pool Type', defaultDir: 'desc', descLabel: 'Fes → Platina', ascLabel: 'Platina → Fes' },
  { key: 'name', label: 'Name', defaultDir: 'asc', descLabel: 'Z → A', ascLabel: 'A → Z' },
];

const RARITY_RANK: Record<RarityType, number> = {
  LR: 5,
  SSR: 4,
  SR: 3,
  R: 2,
  N: 1,
};

const ATTR_RANK: Record<AttrType, number> = {
  Vocal: 1,
  Dance: 2,
  Visual: 3,
  Assist: 4,
};

const BANNER_POOL_RANK: Record<GachaBanner['type'], number> = {
  Fes: 4,
  Limited: 3,
  Birthday: 2,
  Platina: 1,
};

function compareText(a: string, b: string): number {
  return a.localeCompare(b, undefined, { sensitivity: 'base', numeric: true });
}

function compareDateStr(a?: string, b?: string): number {
  const sa = a || '';
  const sb = b || '';
  if (sa === sb) return 0;
  return sa < sb ? -1 : 1;
}

function localizedName(lang: LangMode, en: string, jp: string): string {
  return lang === 'ruby' ? jp || en : en || jp;
}

export function pIdolTotalStats(p: PIdol): number {
  if (!p.stats) return 0;
  return p.stats.vo + p.stats.da + p.stats.vi;
}

export function sortPIdols(list: PIdol[], key: PIdolSortKey, dir: SortDir, lang: LangMode): PIdol[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'releaseDate':
        diff = compareDateStr(a.releaseDate, b.releaseDate);
        break;
      case 'rarity':
        diff = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
        break;
      case 'character':
        diff = a.idolId - b.idolId;
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.titleEn, a.titleJp), localizedName(lang, b.titleEn, b.titleJp));
        break;
      case 'totalStats':
        diff = pIdolTotalStats(a) - pIdolTotalStats(b);
        break;
      case 'vo':
        diff = (a.stats?.vo ?? 0) - (b.stats?.vo ?? 0);
        if (diff === 0) diff = (a.stats?.voGrowth ?? 0) - (b.stats?.voGrowth ?? 0);
        break;
      case 'da':
        diff = (a.stats?.da ?? 0) - (b.stats?.da ?? 0);
        if (diff === 0) diff = (a.stats?.daGrowth ?? 0) - (b.stats?.daGrowth ?? 0);
        break;
      case 'vi':
        diff = (a.stats?.vi ?? 0) - (b.stats?.vi ?? 0);
        if (diff === 0) diff = (a.stats?.viGrowth ?? 0) - (b.stats?.viGrowth ?? 0);
        break;
      case 'stamina':
        diff = (a.stats?.stamina ?? 0) - (b.stats?.stamina ?? 0);
        break;
    }
    if (diff !== 0) return diff * factor;
    // Deterministic secondary tiebreakers: newest releaseDate, higher rarity, higher id
    const dateTie = compareDateStr(b.releaseDate, a.releaseDate);
    if (dateTie !== 0) return dateTie;
    const rarTie = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (rarTie !== 0) return rarTie;
    return b.id - a.id;
  });
}

export function sortSupportCards(
  list: SupportCard[],
  key: SupportSortKey,
  dir: SortDir,
  lang: LangMode,
): SupportCard[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'releaseDate':
        diff = compareDateStr(a.releaseDate, b.releaseDate);
        break;
      case 'rarity':
        diff = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
        break;
      case 'type':
        diff = (ATTR_RANK[a.type] ?? 99) - (ATTR_RANK[b.type] ?? 99);
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.nameEn, a.nameJp), localizedName(lang, b.nameEn, b.nameJp));
        break;
    }
    if (diff !== 0) return diff * factor;
    const dateTie = compareDateStr(b.releaseDate, a.releaseDate);
    if (dateTie !== 0) return dateTie;
    const rarTie = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (rarTie !== 0) return rarTie;
    return compareText(a.id, b.id);
  });
}

export function sortSkillCards(list: SkillCard[], key: SkillSortKey, dir: SortDir, lang: LangMode): SkillCard[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'rarity':
        diff = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
        break;
      case 'contestPower':
        diff = (a.contestPower ?? 0) - (b.contestPower ?? 0);
        break;
      case 'unlockPlv':
        diff = (a.unlockPlv ?? 0) - (b.unlockPlv ?? 0);
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.nameEn, a.nameJp), localizedName(lang, b.nameEn, b.nameJp));
        break;
    }
    if (diff !== 0) return diff * factor;
    const rarTie = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (rarTie !== 0) return rarTie;
    const powTie = (b.contestPower ?? 0) - (a.contestPower ?? 0);
    if (powTie !== 0) return powTie;
    return a.id - b.id;
  });
}

export function sortPItems(list: PItem[], key: PItemSortKey, dir: SortDir, lang: LangMode): PItem[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'rarity':
        diff = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
        break;
      case 'contestPower':
        diff = (a.contestPower ?? 0) - (b.contestPower ?? 0);
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.nameEn, a.nameJp), localizedName(lang, b.nameEn, b.nameJp));
        break;
    }
    if (diff !== 0) return diff * factor;
    const rarTie = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (rarTie !== 0) return rarTie;
    return a.id - b.id;
  });
}

export function sortPDrinks(list: PDrink[], key: PDrinkSortKey, dir: SortDir, lang: LangMode): PDrink[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'rarity':
        diff = (RARITY_RANK[a.rarity] ?? 0) - (RARITY_RANK[b.rarity] ?? 0);
        break;
      case 'unlockPlv':
        diff = (a.unlockPlv ?? 0) - (b.unlockPlv ?? 0);
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.nameEn, a.nameJp), localizedName(lang, b.nameEn, b.nameJp));
        break;
    }
    if (diff !== 0) return diff * factor;
    const rarTie = (RARITY_RANK[b.rarity] ?? 0) - (RARITY_RANK[a.rarity] ?? 0);
    if (rarTie !== 0) return rarTie;
    return a.id - b.id;
  });
}

export function sortEvents(list: GameEvent[], key: EventSortKey, dir: SortDir, lang: LangMode): GameEvent[] {
  // Input array is already ordered newest-first; track index for exact release order tie-breaking
  const indexMap = new Map<string, number>();
  list.forEach((ev, idx) => indexMap.set(ev.id, idx));

  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'releaseOrder': {
        // Higher index = older, so negate index so "desc" = newest first and "asc" = oldest first
        const ia = indexMap.get(a.id) ?? 0;
        const ib = indexMap.get(b.id) ?? 0;
        diff = ib - ia;
        break;
      }
      case 'type':
        diff = compareText(a.type, b.type);
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.nameEn, a.nameJp), localizedName(lang, b.nameEn, b.nameJp));
        break;
    }
    if (diff !== 0) return diff * factor;
    return (indexMap.get(a.id) ?? 0) - (indexMap.get(b.id) ?? 0);
  });
}

export function sortBanners(list: GachaBanner[], key: BannerSortKey, dir: SortDir, lang: LangMode): GachaBanner[] {
  const factor = dir === 'asc' ? 1 : -1;
  return [...list].sort((a, b) => {
    let diff = 0;
    switch (key) {
      case 'releaseDate':
        diff = compareDateStr(a.startDate, b.startDate);
        break;
      case 'pool':
        diff = (BANNER_POOL_RANK[a.type] ?? 0) - (BANNER_POOL_RANK[b.type] ?? 0);
        break;
      case 'name':
        diff = compareText(localizedName(lang, a.nameEn, a.nameJp), localizedName(lang, b.nameEn, b.nameJp));
        break;
    }
    if (diff !== 0) return diff * factor;
    const dateTie = compareDateStr(b.startDate, a.startDate);
    if (dateTie !== 0) return dateTie;
    return compareText(a.id, b.id);
  });
}

export function pIdolSortHint(p: PIdol, key: PIdolSortKey): string | null {
  switch (key) {
    case 'releaseDate':
      return p.releaseDate || null;
    case 'totalStats':
      return p.stats ? `Total ${pIdolTotalStats(p)}` : null;
    case 'vo':
      return p.stats ? `Vo ${p.stats.vo} (+${p.stats.voGrowth}%)` : null;
    case 'da':
      return p.stats ? `Da ${p.stats.da} (+${p.stats.daGrowth}%)` : null;
    case 'vi':
      return p.stats ? `Vi ${p.stats.vi} (+${p.stats.viGrowth}%)` : null;
    case 'stamina':
      return p.stats ? `Stamina ${p.stats.stamina}` : null;
    default:
      return null;
  }
}
