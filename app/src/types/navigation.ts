import { PlanType } from './gakumas';

export type MainTab = 'home' | 'dex' | 'guide' | 'calc' | 'events' | 'settings';
export type DexSubTab = 'box' | 'pidols' | 'supports' | 'skills' | 'items' | 'drinks' | 'challenge';
export type GuideSubTab = 'run' | 'learn' | 'missions' | 'walkthrough' | 'tiers' | 'builds' | 'tips';
export type CalcSubTab = 'rank' | 'lesson' | 'memory' | 'contest';
export type EventsSubTab = 'events' | 'banners' | 'contest' | 'road';
export type ToolsSubTab = 'compare' | 'choices' | 'memories' | 'glossary';

export type DetailRoute =
  | { name: 'pIdol'; id: number }
  | { name: 'support'; id: string }
  | { name: 'skill'; id: number }
  | { name: 'event'; id: string }
  | { name: 'banner'; id: string }
  | { name: 'settings' };

export interface NavigationActions {
  switchTab: (tab: MainTab, sub?: string) => void;
  push: (route: DetailRoute) => void;
  pop: () => void;
  openContestSim: (slotIdx: number) => void;
  openCompareWith: (supportId: string) => void;
  openBuildForPIdol: (pIdolId: number) => void;
  openRunForContest: (plan: PlanType, criteria: [number, number, number], label: string) => void;
}
