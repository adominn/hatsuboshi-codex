import { Platform } from 'react-native';
import { EffectTag, LangMode, PlanType } from '../types/gakumas';

/**
 * Bundled official Gakuen Idolmaster graphical assets (static require() -> zero latency, works offline):
 * - Official Plan emblem logos (Sense, Logic, Anomaly, Free)
 * - Official Plan Effect / Archetype silhouette icons (Good Condition, Concentration, Good Impression, Motivation, Preservation, Strength, Full Power, Shield, Extra Play)
 * - Official Stat & Resource pictograms (Vocal mic, Dance shoe, Visual globe, Stamina heart, P-Point, SP)
 * - Official Metallic/Rainbow Produce Rank emblems (SSSS down to C)
 * - All 15 official Idol face icons (1..15)
 */

export const PLAN_LOGOS: Record<PlanType, number> = {
  Sense: require('../../assets/gakumas/plans/sense.png'),
  Logic: require('../../assets/gakumas/plans/logic.png'),
  Anomaly: require('../../assets/gakumas/plans/anomaly.png'),
  Free: require('../../assets/gakumas/plans/free.png'),
};

export const EFFECT_ICONS: Record<EffectTag, number> = {
  'Good Condition': require('../../assets/gakumas/icons/eff_good_condition.png'),
  Concentration: require('../../assets/gakumas/icons/eff_concentration.png'),
  'Good Impression': require('../../assets/gakumas/icons/eff_impression.png'),
  Motivation: require('../../assets/gakumas/icons/eff_motivation.png'),
  Preservation: require('../../assets/gakumas/icons/eff_preservation.png'),
  Strength: require('../../assets/gakumas/icons/eff_strength.png'),
  'Full Power': require('../../assets/gakumas/icons/eff_full_power.png'),
  Shield: require('../../assets/gakumas/icons/eff_shield.png'),
  'Extra Play': require('../../assets/gakumas/icons/eff_extra_play.png'),
};

export const EFFECT_META: Record<
  EffectTag,
  { color: string; tint: string; ink: string; plan: PlanType | 'Common'; short: string }
> = {
  'Good Condition': { color: '#F26D3D', tint: '#FFF1EA', ink: '#C44518', plan: 'Sense', short: 'Good Cond.' },
  Concentration: { color: '#E8445A', tint: '#FFEFF2', ink: '#BD253C', plan: 'Sense', short: 'Conc.' },
  'Good Impression': { color: '#2F8FE8', tint: '#EDF6FF', ink: '#1767B5', plan: 'Logic', short: 'Impression' },
  Motivation: { color: '#2567DB', tint: '#EEF3FF', ink: '#1B4CB0', plan: 'Logic', short: 'Motivation' },
  Preservation: { color: '#18A682', tint: '#E9FAF5', ink: '#0E7B5F', plan: 'Anomaly', short: 'Preserv.' },
  Strength: { color: '#E04B3B', tint: '#FFF0EE', ink: '#B52D1E', plan: 'Anomaly', short: 'Strength' },
  'Full Power': { color: '#8C4FE6', tint: '#F5EEFF', ink: '#6B2DC4', plan: 'Anomaly', short: 'Full Power' },
  Shield: { color: '#1CA6D6', tint: '#EAF8FD', ink: '#11799E', plan: 'Common', short: 'Shield' },
  'Extra Play': { color: '#D9821E', tint: '#FFF6E8', ink: '#A85F0C', plan: 'Common', short: '+1 Play' },
};

export const PLAN_EFFECT_OPTIONS: Record<'All' | PlanType, EffectTag[]> = {
  Sense: ['Good Condition', 'Concentration'],
  Logic: ['Good Impression', 'Motivation'],
  Anomaly: ['Preservation', 'Strength', 'Full Power'],
  Free: ['Good Condition', 'Concentration', 'Good Impression', 'Motivation', 'Preservation', 'Strength', 'Full Power'],
  All: ['Good Condition', 'Concentration', 'Good Impression', 'Motivation', 'Preservation', 'Strength', 'Full Power'],
};

export function normalizeEffectTag(raw?: string | null): EffectTag | null {
  if (!raw) return null;
  const s = raw.toLowerCase();
  if (s.includes('good cond') || s.includes('good shape') || s.includes('excellent') || s.includes('great cond')) {
    return 'Good Condition';
  }
  if (s.includes('conc') || s.includes('focus')) return 'Concentration';
  if (s.includes('impress')) return 'Good Impression';
  if (s.includes('motiv')) return 'Motivation';
  if (s.includes('preserv') || s.includes('relax') || s.includes('leisure')) return 'Preservation';
  if (s.includes('strength') || s.includes('confid') || s.includes('stance')) return 'Strength';
  if (s.includes('full power')) return 'Full Power';
  if (s.includes('shield') || s.includes('genki')) return 'Shield';
  if (s.includes('extra') || s.includes('+1 play')) return 'Extra Play';
  return null;
}

export const STAT_ICONS = {
  Vocal: require('../../assets/gakumas/icons/stat_vocal.png'),
  Dance: require('../../assets/gakumas/icons/stat_dance.png'),
  Visual: require('../../assets/gakumas/icons/stat_visual.png'),
};

export const RES_ICONS = {
  stamina: require('../../assets/gakumas/icons/res_stamina.png'),
  ppoint: require('../../assets/gakumas/icons/res_ppoint.png'),
  sp: require('../../assets/gakumas/icons/res_sp.png'),
  param: require('../../assets/gakumas/icons/eff_param.png'),
};

export const RANK_ICONS: Record<string, number> = {
  SSSS: require('../../assets/gakumas/icons/rank_ssss.png'),
  'SSS+': require('../../assets/gakumas/icons/rank_sssplus.png'),
  SSS: require('../../assets/gakumas/icons/rank_sss.png'),
  'SS+': require('../../assets/gakumas/icons/rank_ssplus.png'),
  SS: require('../../assets/gakumas/icons/rank_ss.png'),
  'S+': require('../../assets/gakumas/icons/rank_splus.png'),
  S: require('../../assets/gakumas/icons/rank_s.png'),
  'A+': require('../../assets/gakumas/icons/rank_aplus.png'),
  A: require('../../assets/gakumas/icons/rank_a.png'),
  'B+': require('../../assets/gakumas/icons/rank_bplus.png'),
  B: require('../../assets/gakumas/icons/rank_b.png'),
  'C+': require('../../assets/gakumas/icons/rank_cplus.png'),
  C: require('../../assets/gakumas/icons/rank_c.png'),
};

export const FURILENS_LOGO: number = require('../../assets/gakumas/icons/furilens_logo.png');

export const IDOL_ICONS: Record<number, number> = {
  1: require('../../assets/gakumas/idols/1.png'),
  2: require('../../assets/gakumas/idols/2.png'),
  3: require('../../assets/gakumas/idols/3.png'),
  4: require('../../assets/gakumas/idols/4.png'),
  5: require('../../assets/gakumas/idols/5.png'),
  6: require('../../assets/gakumas/idols/6.png'),
  7: require('../../assets/gakumas/idols/7.png'),
  8: require('../../assets/gakumas/idols/8.png'),
  9: require('../../assets/gakumas/idols/9.png'),
  10: require('../../assets/gakumas/idols/10.png'),
  11: require('../../assets/gakumas/idols/11.png'),
  12: require('../../assets/gakumas/idols/12.png'),
  13: require('../../assets/gakumas/idols/13.png'),
  14: require('../../assets/gakumas/idols/14.png'),
  15: require('../../assets/gakumas/idols/15.png'),
};

export function pickLangText(lang: LangMode, en: string, jp: string): string {
  if (lang === 'ruby') return jp || en;
  return en || jp;
}

export function pickLangSub(lang: LangMode, en: string, jp: string): string | null {
  if (lang === 'both' && jp && jp !== en) return jp;
  return null;
}

const OTA_REMOTE_BASE = 'https://raw.githubusercontent.com/adominn/hatsuboshi-codex/data-ota/hd';
let otaLocalDirUri = '';
let otaLocalFiles = new Set<string>();
let otaRemoteFiles = new Set<string>();

/** Registers downloaded OTA HD images (local disk) & known remote-only OTA images on `data-ota`. */
export function setOtaImageRegistry(localDirUri: string, localFiles: string[], remoteFiles: string[] = []) {
  otaLocalDirUri = localDirUri.replace(/\/+$/, '');
  otaLocalFiles = new Set(localFiles.map((f) => f.replace(/^\/+/, '')));
  otaRemoteFiles = new Set(remoteFiles.map((f) => f.replace(/^\/+/, '')));
}

export function clearOtaImageRegistry() {
  otaLocalDirUri = '';
  otaLocalFiles = new Set();
  otaRemoteFiles = new Set();
}

export function resolvePackImage(
  hdPackBaseUrl: string,
  packRelativePath: string | undefined,
  fallbackUrl: string,
): string {
  if (packRelativePath) {
    const cleanRel = packRelativePath.replace(/^\/+/, '');
    const base = (hdPackBaseUrl || '').trim().replace(/\/+$/, '');
    if (base) {
      return `${base}/${cleanRel}`;
    }
    if (otaLocalDirUri && otaLocalFiles.has(cleanRel)) {
      return `${otaLocalDirUri}/${cleanRel}`;
    }
    if (otaRemoteFiles.has(cleanRel)) {
      return `${OTA_REMOTE_BASE}/${cleanRel}`;
    }
    if (Platform.OS === 'android') {
      return `file:///android_asset/hd/${cleanRel}`;
    }
  }
  return fallbackUrl;
}

export function resolvePIdolLandscapeBanner(
  hdPackBaseUrl: string,
  hdBasePath: string | undefined,
  fallbackUrl: string,
): string {
  if (hdBasePath && hdBasePath.startsWith('cidol/')) {
    const landRel = `cidol_land/${hdBasePath.slice('cidol/'.length)}`;
    return resolvePackImage(hdPackBaseUrl, landRel, fallbackUrl);
  }
  return resolvePackImage(hdPackBaseUrl, hdBasePath, fallbackUrl);
}

/** Resolves the official composited in-game skill card sprite (frame + param + diamond icons + stamina heart). */
export function resolveSkillCardIcon(
  hdPackBaseUrl: string,
  skill: { hdIconPath?: string; iconUrl: string; hdAsset?: string },
): string {
  if (skill.hdIconPath) {
    return resolvePackImage(hdPackBaseUrl, skill.hdIconPath, skill.iconUrl);
  }
  if (skill.iconUrl) return skill.iconUrl;
  return resolvePackImage(
    hdPackBaseUrl,
    skill.hdAsset ? `skills/${skill.hdAsset}.webp` : undefined,
    skill.iconUrl,
  );
}
