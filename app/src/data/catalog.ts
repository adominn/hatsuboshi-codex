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
export const CATALOG_MANIFEST = {
  ...(manifestRaw as {
    syncedAt: string;
    source: string;
    dataVersion?: string;
    counts: Record<string, number>;
    otaImages?: string[];
    dataFiles?: string[];
  }),
};

export type TierRank = 'SS' | 'S' | 'A' | 'B' | 'C' | 'D';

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

export const TIERS: TierDatabase = {
  ...(tiersRaw as TierDatabase),
};
export const MISSIONS: MissionsData = {
  ...(missionsRaw as MissionsData),
};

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

function buildContestSeasons(stagesList: Stage[]): ContestSeasonGroup[] {
  const map = new Map<number, Stage[]>();
  for (const st of stagesList) {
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
}

export const CONTEST_SEASONS: ContestSeasonGroup[] = buildContestSeasons(STAGES);

export interface CatalogOverrideBundle {
  idols?: Idol[];
  pIdols?: PIdol[];
  supportCards?: SupportCard[];
  skillCards?: SkillCard[];
  pItems?: PItem[];
  pDrinks?: PDrink[];
  customizations?: CardCustomization[];
  events?: GameEvent[];
  banners?: GachaBanner[];
  stages?: Stage[];
  idolRoadStages?: IdolRoadStage[];
  tiers?: TierDatabase;
  missions?: MissionsData;
  manifest?: typeof CATALOG_MANIFEST;
}

function replaceArray<T>(target: T[], next: T[]) {
  target.splice(0, target.length, ...next);
}

function rebuildIndexes() {
  idolById.clear();
  for (const i of IDOLS) idolById.set(i.id, i);

  pIdolById.clear();
  for (const p of P_IDOLS) pIdolById.set(p.id, p);

  supportById.clear();
  for (const s of SUPPORT_CARDS) supportById.set(s.id, s);

  skillById.clear();
  for (const s of SKILL_CARDS) skillById.set(s.id, s);

  pItemById.clear();
  for (const it of P_ITEMS) pItemById.set(it.id, it);

  pDrinkById.clear();
  for (const d of P_DRINKS) pDrinkById.set(d.id, d);

  customizationById.clear();
  for (const c of CUSTOMIZATIONS) customizationById.set(c.id, c);

  replaceArray(BASE_SKILL_CARDS, SKILL_CARDS.filter((s) => !s.upgraded));
  replaceArray(CONTEST_SEASONS, buildContestSeasons(STAGES));
}

/**
 * Hot-swaps catalog arrays, lookup maps, tiers, missions & manifest in-place
 * so every screen in the app immediately reflects an OTA update without restarting.
 */
export function applyCatalogOverride(bundle: CatalogOverrideBundle) {
  if (Array.isArray(bundle.idols) && bundle.idols.length > 0) replaceArray(IDOLS, bundle.idols);
  if (Array.isArray(bundle.pIdols) && bundle.pIdols.length > 0) replaceArray(P_IDOLS, bundle.pIdols);
  if (Array.isArray(bundle.supportCards) && bundle.supportCards.length > 0) replaceArray(SUPPORT_CARDS, bundle.supportCards);
  if (Array.isArray(bundle.skillCards) && bundle.skillCards.length > 0) replaceArray(SKILL_CARDS, bundle.skillCards);
  if (Array.isArray(bundle.pItems) && bundle.pItems.length > 0) replaceArray(P_ITEMS, bundle.pItems);
  if (Array.isArray(bundle.pDrinks) && bundle.pDrinks.length > 0) replaceArray(P_DRINKS, bundle.pDrinks);
  if (Array.isArray(bundle.customizations) && bundle.customizations.length > 0) replaceArray(CUSTOMIZATIONS, bundle.customizations);
  if (Array.isArray(bundle.events) && bundle.events.length > 0) replaceArray(EVENTS, bundle.events);
  if (Array.isArray(bundle.banners) && bundle.banners.length > 0) replaceArray(BANNERS, bundle.banners);
  if (Array.isArray(bundle.stages) && bundle.stages.length > 0) replaceArray(STAGES, bundle.stages);
  if (Array.isArray(bundle.idolRoadStages) && bundle.idolRoadStages.length > 0) replaceArray(IDOL_ROAD_STAGES, bundle.idolRoadStages);

  if (bundle.tiers && bundle.tiers.pIdolTierById && bundle.tiers.supportTierById) {
    Object.assign(TIERS, bundle.tiers);
  }
  if (bundle.missions && Array.isArray(bundle.missions.daily)) {
    Object.assign(MISSIONS, bundle.missions);
  }
  if (bundle.manifest && bundle.manifest.syncedAt) {
    Object.assign(CATALOG_MANIFEST, bundle.manifest);
  }
  rebuildIndexes();
}

export function resetCatalogToBundled() {
  applyCatalogOverride({
    idols: idolsRaw as Idol[],
    pIdols: pIdolsRaw as PIdol[],
    supportCards: supportCardsRaw as SupportCard[],
    skillCards: skillCardsRaw as SkillCard[],
    pItems: pItemsRaw as PItem[],
    pDrinks: pDrinksRaw as PDrink[],
    customizations: customizationsRaw as CardCustomization[],
    events: eventsRaw as GameEvent[],
    banners: bannersRaw as GachaBanner[],
    stages: stagesRaw as Stage[],
    idolRoadStages: idolRoadRaw as IdolRoadStage[],
    tiers: tiersRaw as TierDatabase,
    missions: missionsRaw as MissionsData,
    manifest: manifestRaw as typeof CATALOG_MANIFEST,
  });
}

export function findPlusSkill(base: SkillCard): SkillCard | undefined {
  return (
    SKILL_CARDS.find((s) => s.upgraded && s.nameJp === `${base.nameJp}+` && s.plan === base.plan) ||
    SKILL_CARDS.find((s) => s.id === base.id + 1 && s.upgraded)
  );
}
