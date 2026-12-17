import idolsRaw from './generated/idols.json';
import pIdolsRaw from './generated/p_idols.json';
import supportCardsRaw from './generated/support_cards.json';
import skillCardsRaw from './generated/skill_cards.json';
import pItemsRaw from './generated/p_items.json';
import pDrinksRaw from './generated/p_drinks.json';
import customizationsRaw from './generated/customizations.json';
import eventsRaw from './generated/events.json';
import bannersRaw from './generated/banners.json';
import stagesRaw from './generated/stages.json';
import idolRoadRaw from './generated/idol_road.json';
import manifestRaw from './generated/manifest.json';
import tiersRaw from './generated/tiers.json';
import missionsRaw from './generated/missions.json';

import {
  CardCustomization,
  GachaBanner,
  GameEvent,
  Idol,
  IdolRoadStage,
  MissionsData,
  PDrink,
  PIdol,
  PItem,
  SkillCard,
  Stage,
  SupportCard,
} from '../types/gakumas';

export const IDOLS = idolsRaw as Idol[];
export const P_IDOLS = pIdolsRaw as PIdol[];
export const SUPPORT_CARDS = supportCardsRaw as SupportCard[];
export const SKILL_CARDS = skillCardsRaw as SkillCard[];
export const P_ITEMS = pItemsRaw as PItem[];
export const P_DRINKS = pDrinksRaw as PDrink[];
export const CUSTOMIZATIONS = customizationsRaw as CardCustomization[];
export const EVENTS = eventsRaw as GameEvent[];
export const BANNERS = bannersRaw as GachaBanner[];
export const STAGES = stagesRaw as Stage[];
export const IDOL_ROAD_STAGES = idolRoadRaw as IdolRoadStage[];
export const CATALOG_MANIFEST = manifestRaw as {
  syncedAt: string;
  source: string;
  counts: Record<string, number>;
};

export type TierRank = 'SS' | 'S' | 'A' | 'B' | 'C';

export interface TierDatabase {
  pIdols: {
    legend: Partial<Record<TierRank, number[]>>;
    hif: Partial<Record<TierRank, number[]>>;
  };
  supports: {
    hif: Partial<Record<TierRank, string[]>>;
    legend: Partial<Record<TierRank, string[]>>;
  };
  pIdolTierById: Record<string, TierRank>;
  supportTierById: Record<string, TierRank>;
}

export const TIERS = tiersRaw as TierDatabase;
export const MISSIONS = missionsRaw as MissionsData;

export function getPIdolTier(id: number): TierRank | null {
  return TIERS.pIdolTierById[String(id)] ?? null;
}

export function getSupportTier(id: string): TierRank | null {
  return TIERS.supportTierById[id] ?? null;
}

export const idolById = new Map<number, Idol>(IDOLS.map((i) => [i.id, i]));
export const pIdolById = new Map<number, PIdol>(P_IDOLS.map((p) => [p.id, p]));
export const supportById = new Map<string, SupportCard>(SUPPORT_CARDS.map((s) => [s.id, s]));
export const skillById = new Map<number, SkillCard>(SKILL_CARDS.map((s) => [s.id, s]));
export const pItemById = new Map<number, PItem>(P_ITEMS.map((it) => [it.id, it]));
export const pDrinkById = new Map<number, PDrink>(P_DRINKS.map((d) => [d.id, d]));
export const customizationById = new Map<number, CardCustomization>(CUSTOMIZATIONS.map((c) => [c.id, c]));

// Base (non-upgraded) skill cards for clean Dex browsing, with paired '+' card lookup
export const BASE_SKILL_CARDS = SKILL_CARDS.filter((s) => !s.upgraded);

// Contest seasons grouped newest-first directly from real stages.json
export interface ContestSeasonGroup {
  season: number;
  stages: Stage[];
}

export const CONTEST_SEASONS: ContestSeasonGroup[] = (() => {
  const map = new Map<number, Stage[]>();
  for (const st of STAGES) {
    if (st.type === 'contest' && st.season != null) {
      const list = map.get(st.season) || [];
      list.push(st);
      map.set(st.season, list);
    }
  }
  return [...map.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([season, stages]) => ({
      season,
      stages: stages.sort((a, b) => (a.stage ?? 0) - (b.stage ?? 0)),
    }));
})();

export function findPlusSkill(base: SkillCard): SkillCard | undefined {
  return (
    SKILL_CARDS.find((s) => s.upgraded && s.nameJp === `${base.nameJp}+` && s.plan === base.plan) ||
    SKILL_CARDS.find((s) => s.id === base.id + 1 && s.upgraded)
  );
}
