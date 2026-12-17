import { describe, expect, it } from 'vitest';
import {
  BANNERS,
  CONTEST_SEASONS,
  CUSTOMIZATIONS,
  EVENTS,
  IDOLS,
  P_DRINKS,
  P_IDOLS,
  P_ITEMS,
  SKILL_CARDS,
  SUPPORT_CARDS,
} from '../catalog';

describe('Complete Bilingual Gakumas MasterDB Catalog', () => {
  it('contains complete real synced game entities with English & Japanese coverage', () => {
    expect(IDOLS.length).toBeGreaterThanOrEqual(13);
    expect(P_IDOLS.length).toBeGreaterThan(160);
    expect(SUPPORT_CARDS.length).toBeGreaterThan(200);
    expect(SKILL_CARDS.length).toBeGreaterThan(800);
    expect(P_ITEMS.length).toBeGreaterThan(500);
    expect(P_DRINKS.length).toBeGreaterThanOrEqual(35);
    expect(CUSTOMIZATIONS.length).toBeGreaterThan(100);
    expect(EVENTS.length).toBeGreaterThanOrEqual(30);
    expect(BANNERS.length).toBeGreaterThan(50);
    expect(CONTEST_SEASONS.length).toBeGreaterThan(10);
  });

  it('links P-Idols to real stats, EN titles, HD paths, and signature cards', () => {
    const withSignature = P_IDOLS.filter((p) => p.uniqueSkillBaseId !== null);
    expect(withSignature.length).toBeGreaterThan(100);
    expect(P_IDOLS[0].titleEn.length).toBeGreaterThan(0);
    expect(P_IDOLS[0].stats?.vo).toBeGreaterThan(0);
    expect(P_IDOLS[0].hdBasePath.endsWith('.webp')).toBe(true);
  });
});
