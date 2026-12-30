export type PlanType = 'Sense' | 'Logic' | 'Anomaly' | 'Free';
export type RarityType = 'LR' | 'SSR' | 'SR' | 'R' | 'N';
export type AttrType = 'Vocal' | 'Dance' | 'Visual' | 'Assist';
export type CardCategory = 'Active' | 'Mental' | 'Trouble';
export type EffectTag =
  | 'Good Condition'
  | 'Concentration'
  | 'Good Impression'
  | 'Motivation'
  | 'Preservation'
  | 'Strength'
  | 'Full Power'
  | 'Shield'
  | 'Extra Play';
export type LangMode = 'en' | 'ruby' | 'both';
export type ThemeMode = 'light' | 'dark';
export type OshiId =
  | 'hatsuboshi'
  | 'saki'
  | 'temari'
  | 'kotone'
  | 'mao'
  | 'lilja'
  | 'china'
  | 'sumika'
  | 'hiro'
  | 'rinami'
  | 'ume'
  | 'sena'
  | 'misuzu'
  | 'tsubame'
  | 'kanae';
export type TimezoneMode = 'local' | 'jst';
export type DefaultArtMode = 'base' | 'awakened';
export type DefaultScenarioMode = 'hajime' | 'nia' | 'hif';
export type DefaultHajimeDiff = 'regular' | 'pro' | 'master' | 'legend';

export type RubySegment = [string, string | null];

export interface Idol {
  id: number;
  code?: string;
  slug: string;
  nameJp: string;
  en: string;
  ruby: RubySegment[];
  color: string;
  unit: string;
  trueEnd: {
    stat: string;
    affection: string;
    mission: string;
  };
  niaOrder: [number, number, number];
  niaBalance: 'flat' | 'skew';
  iconUrl: string;
}

export interface PIdolStats {
  vo: number;
  da: number;
  vi: number;
  stamina: number;
  voGrowth: number;
  daGrowth: number;
  viGrowth: number;
}

export interface PIdol {
  id: number;
  masterId?: string;
  idolId: number;
  title: string;
  titleEn: string;
  titleJp: string;
  rarity: RarityType;
  plan: PlanType;
  isLimited?: boolean;
  releaseDate?: string;
  recommendedEffect: string;
  stats?: PIdolStats;
  uniqueSkillBaseId: number | null;
  uniqueSkillPlusId: number | null;
  uniqueItemBaseId: number | null;
  uniqueItemPlusId: number | null;
  isPreview?: boolean;
  hasPortrait?: boolean;
  assetId?: string;
  hdBaseAsset?: string;
  hdAwakenedAsset?: string;
  portraitUrl: string;
  hdBasePath: string;
  hdAwakenedPath: string;
}

export interface SkillCard {
  id: number;
  name: string;
  nameEn: string;
  nameJp: string;
  rarity: RarityType;
  category: CardCategory;
  plan: PlanType;
  unlockPlv: number;
  upgraded: boolean;
  unique: boolean;
  sourceType: string;
  pIdolId: number | null;
  forceInitialHand: boolean;
  limit: number | null;
  contestPower: number;
  availableCustomizations: number[];
  description: string;
  descriptionEn: string;
  descriptionJp: string;
  effectTags?: EffectTag[];
  staminaCost?: number;
  isTrueStamina?: boolean;
  paramPower?: string;
  isPreview?: boolean;
  hasDetailImage?: boolean;
  hdAsset?: string;
  hdIconPath?: string;
  iconUrl: string;
  detailUrl: string;
}

export interface PItem {
  id: number;
  name: string;
  nameEn: string;
  nameJp: string;
  rarity: RarityType;
  upgraded: boolean;
  plan: PlanType;
  mode: string;
  sourceType: string;
  pIdolId: number | null;
  welfare: boolean;
  contestPower: number;
  description: string;
  descriptionEn: string;
  descriptionJp: string;
  effectTags?: EffectTag[];
  isPreview?: boolean;
  hasIconImage?: boolean;
  hasDetailImage?: boolean;
  hdAsset?: string;
  hdIconPath?: string;
  iconUrl: string;
  detailUrl: string;
}

export interface PDrink {
  id: number;
  masterId?: string;
  name: string;
  nameEn: string;
  nameJp: string;
  rarity: RarityType;
  plan: PlanType;
  unlockPlv: number;
  description: string;
  descriptionEn: string;
  descriptionJp: string;
  effectTags?: EffectTag[];
  hdAsset?: string;
  iconUrl: string;
  detailUrl: string;
}

export interface CardCustomization {
  id: number;
  alias: string;
  name: string;
  nameEn?: string;
  nameJp?: string;
  type: string;
  price: number;
  max: number;
  forceInitialHand: boolean;
  description: string;
  descriptionEn?: string;
  descriptionJp?: string;
}

export interface Stage {
  id: number;
  name: string;
  type: string;
  season: number | null;
  stage: number | null;
  plan: PlanType;
  criteria: [number, number, number];
  totalTurns: number;
  turnCounts: number[];
  description: string;
  descriptionEn?: string;
  descriptionJp?: string;
}

export interface IdolRoadStage {
  stageId: number;
  idolId: number;
  name: string;
  plan?: PlanType;
  criteria: [number, number, number];
  totalTurns: number;
  turnCounts: number[];
  targetScore?: string;
  description: string;
  descriptionEn?: string;
  descriptionJp?: string;
}

export interface SupportCardPassive {
  reqLb: number;
  minLv?: number;
  label: string;
  vals: [string, string, string, string, string];
}

export interface SupportCardEvent {
  number: number;
  unlockLv: number;
  titleEn: string;
  effectEn: string;
}

export interface SupportCard {
  id: string;
  nameEn: string;
  nameJp: string;
  type: AttrType;
  rarity: RarityType;
  plan: PlanType;
  availability: 'Fes' | 'Limited' | 'Permanent' | 'Event';
  isLimited?: boolean;
  isFree?: boolean;
  releaseDate?: string;
  characterIds?: number[];
  metaTags: string[];
  effectTags?: EffectTag[];
  lbLevels: [number, number, number, number, number];
  upgradeDescEn?: string;
  passives: SupportCardPassive[];
  events?: SupportCardEvent[];
  flavorsEn?: string[];
  assetId?: string;
  hdAsset?: string;
  hdPath?: string;
  artworkUrl: string;
}

export interface ChallengeItem {
  id: string;
  slot: 1 | 2 | 3;
  nameEn: string;
  ruby: RubySegment[];
  pItemIconId: number;
  variants: {
    original: { reward: string; handicap: string };
    red: { reward: string; handicap: string };
    purple: { reward: string; handicap: string };
  };
}

export interface GameEventChapter {
  id: string;
  titleEn: string;
  titleJp: string;
  reward?: string;
}

export interface GameEventMission {
  id: string;
  titleEn: string;
  titleJp: string;
  reward?: string;
}

export interface MissionEntry {
  id: string;
  titleEn: string;
  titleJp: string;
  threshold: number;
  points: number;
  reward: string;
}

export interface MissionMilestone {
  points: number;
  reward: string;
}

export interface MissionsData {
  daily: MissionEntry[];
  dailyMilestones: MissionMilestone[];
  weekly: MissionEntry[];
  weeklyMilestones: MissionMilestone[];
}

export interface SavedRunSetup {
  id: string;
  name: string;
  pIdolId: number;
  supportSlots: Array<string | null>;
  /** Optional Limit Break override per slot (0..4, or null = Max/Auto) */
  supportLbs: Array<number | null>;
  memoryTraits: string[];
  updatedAt: number;
}

export interface OwnedPIdolEntry {
  /** Special Training level 0..6 */
  stLv: number;
  /** Talent Bloom / Uncap 0..4 */
  bloomLb: number;
}

export interface OwnedSupportEntry {
  /** Limit Break 0..4 */
  lb: number;
  /** Optional current card level (defaults to lbLevels[lb]) */
  level?: number;
}

export interface UserCollectionState {
  pIdols: Record<string, OwnedPIdolEntry>;
  supports: Record<string, OwnedSupportEntry>;
}

export interface GameEvent {
  id: string;
  status: 'current' | 'upcoming' | 'ended';
  type: string;
  accent: string;
  nameEn: string;
  nameJp: string;
  order: number;
  badge: string;
  bannerAsset?: string;
  hdBannerPath?: string;
  summaryEn: string;
  chapters?: GameEventChapter[];
  featuredIdolIds?: number[];
  guideTips?: string[];
  missions?: GameEventMission[];
}

export interface GachaBanner {
  id: string;
  nameEn: string;
  nameJp: string;
  type: 'Fes' | 'Limited' | 'Platina' | 'Birthday';
  rate: string;
  spark: number;
  status: 'current' | 'upcoming' | 'ended';
  accent: string;
  startDate: string;
  badge: string;
  notesEn: string;
  featuredPIdolIds: number[];
  featuredSupportIds?: string[];
  gashaBannerAsset?: string;
  hdBannerPath?: string;
}

export interface EventChoiceEntry {
  id: string;
  sourceType: 'pIdol' | 'support';
  sourceId: string;
  sourceName: string;
  titleEn: string;
  ruby: RubySegment[];
  choices: Array<{
    en: string;
    ruby: RubySegment[];
    out: string;
  }>;
}

export interface SavedMemory {
  id: string;
  label: string;
  rank: string;
  pIdolId: number;
  inheritance: 'Pre-Midterm' | 'Post-Midterm';
  cost: number;
  params: [number, number, number, number];
  passives: string[];
  skillCardIds: number[];
  customCount: number;
}

export interface LightboxImageItem {
  uri: string;
  label: string;
  subtitle?: string;
  fallbackSource?: number;
}

export interface LightboxPayload {
  title: string;
  images: LightboxImageItem[];
  initialIndex?: number;
}
