import { describe, expect, it } from 'vitest';
import { BANNERS, BASE_SKILL_CARDS, EVENTS, P_DRINKS, P_IDOLS, P_ITEMS, SUPPORT_CARDS } from '../../data/catalog';
import {
  pIdolTotalStats,
  sortBanners,
  sortEvents,
  sortPDrinks,
  sortPIdols,
  sortPItems,
  sortSkillCards,
  sortSupportCards,
} from '../sorting';

describe('Dex & Archive Sorting', () => {
  it('sorts P-Idols by release date newest/oldest and by rarity SSR->R vs R->SSR', () => {
    const newest = sortPIdols(P_IDOLS, 'releaseDate', 'desc', 'en');
    const oldest = sortPIdols(P_IDOLS, 'releaseDate', 'asc', 'en');
    expect((newest[0].releaseDate || '') >= (newest[newest.length - 1].releaseDate || '')).toBe(true);
    expect((oldest[0].releaseDate || '') <= (oldest[oldest.length - 1].releaseDate || '')).toBe(true);

    const highRar = sortPIdols(P_IDOLS, 'rarity', 'desc', 'en');
    const lowRar = sortPIdols(P_IDOLS, 'rarity', 'asc', 'en');
    expect(highRar[0].rarity).toBe('SSR');
    expect(highRar[highRar.length - 1].rarity).toBe('R');
    expect(lowRar[0].rarity).toBe('R');
    expect(lowRar[lowRar.length - 1].rarity).toBe('SSR');
  });

  it('sorts P-Idols by Total Stats, Vocal, Character, and Name', () => {
    const byTotal = sortPIdols(P_IDOLS, 'totalStats', 'desc', 'en');
    expect(pIdolTotalStats(byTotal[0])).toBeGreaterThanOrEqual(pIdolTotalStats(byTotal[1]));
    expect(pIdolTotalStats(byTotal[0])).toBeGreaterThan(pIdolTotalStats(byTotal[byTotal.length - 1]));

    const byVo = sortPIdols(P_IDOLS, 'vo', 'desc', 'en');
    expect(byVo[0].stats?.vo ?? 0).toBeGreaterThanOrEqual(byVo[1].stats?.vo ?? 0);

    const byChar = sortPIdols(P_IDOLS, 'character', 'asc', 'en');
    expect(byChar[0].idolId).toBeLessThanOrEqual(byChar[byChar.length - 1].idolId);

    const byName = sortPIdols(P_IDOLS, 'name', 'asc', 'en');
    expect(byName[0].titleEn.localeCompare(byName[byName.length - 1].titleEn, undefined, { sensitivity: 'base' })).toBeLessThanOrEqual(0);
  });

  it('sorts Support Cards by releaseDate, rarity, and stat type', () => {
    const byDateAsc = sortSupportCards(SUPPORT_CARDS, 'releaseDate', 'asc', 'en');
    expect((byDateAsc[0].releaseDate || '') <= (byDateAsc[byDateAsc.length - 1].releaseDate || '')).toBe(true);

    const byRarAsc = sortSupportCards(SUPPORT_CARDS, 'rarity', 'asc', 'en');
    expect(byRarAsc[0].rarity).toBe('R');
    expect(byRarAsc[byRarAsc.length - 1].rarity).toBe('SSR');

    const byType = sortSupportCards(SUPPORT_CARDS, 'type', 'asc', 'en');
    expect(byType[0].type).toBe('Vocal');
    expect(byType[byType.length - 1].type).toBe('Assist');
  });

  it('sorts Skills, P-Items, and P-Drinks by rarity, contestPower, and unlockPlv', () => {
    const skPower = sortSkillCards(BASE_SKILL_CARDS, 'contestPower', 'desc', 'en');
    expect(skPower[0].contestPower).toBeGreaterThanOrEqual(skPower[skPower.length - 1].contestPower);

    const skPlv = sortSkillCards(BASE_SKILL_CARDS, 'unlockPlv', 'desc', 'en');
    expect(skPlv[0].unlockPlv).toBeGreaterThanOrEqual(skPlv[skPlv.length - 1].unlockPlv);

    const itPower = sortPItems(P_ITEMS, 'contestPower', 'desc', 'en');
    expect(itPower[0].contestPower).toBeGreaterThanOrEqual(itPower[itPower.length - 1].contestPower);

    const drPlv = sortPDrinks(P_DRINKS, 'unlockPlv', 'desc', 'en');
    expect(drPlv[0].unlockPlv).toBeGreaterThanOrEqual(drPlv[drPlv.length - 1].unlockPlv);
  });

  it('sorts Past Events and Past Banners cleanly', () => {
    const evNewest = sortEvents(EVENTS, 'releaseOrder', 'desc', 'en');
    const evOldest = sortEvents(EVENTS, 'releaseOrder', 'asc', 'en');
    expect(evNewest[0].id).toBe(EVENTS[0].id);
    expect(evOldest[0].id).toBe(EVENTS[EVENTS.length - 1].id);

    const bnPool = sortBanners(BANNERS, 'pool', 'desc', 'en');
    expect(bnPool[0].type).toBe('Fes');
    expect(bnPool[bnPool.length - 1].type).toBe('Platina');
  });
});
