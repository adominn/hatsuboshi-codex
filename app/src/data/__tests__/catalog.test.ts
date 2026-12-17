import { describe, expect, it } from 'vitest';
import {
  BANNERS,
  CONTEST_SEASONS,
  CUSTOMIZATIONS,
  EVENTS,
  IDOL_ROAD_STAGES,
  IDOLS,
  MISSIONS,
  P_DRINKS,
  P_IDOLS,
  P_ITEMS,
  SKILL_CARDS,
  STAGES,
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
    expect(P_IDOLS.every((p) => p.recommendedEffect !== 'fullPower')).toBe(true);
  });

  it('has human-readable Contest & Idol Road stage descriptions with zero raw DSL', () => {
    expect(STAGES.length).toBeGreaterThan(150);
    for (const s of STAGES) {
      expect(s.descriptionEn).not.toMatch(/at:|if:|target:|\{/);
    }
    const roadIdolIds = new Set(IDOL_ROAD_STAGES.map((r) => r.idolId));
    expect(roadIdolIds.size).toBe(14);
    expect(IDOL_ROAD_STAGES.length).toBeGreaterThanOrEqual(140);
    for (const r of IDOL_ROAD_STAGES) {
      expect(r.descriptionEn).not.toMatch(/at:|if:|target:|\{/);
      expect(r.totalTurns).toBeGreaterThan(0);
    }
  });

  it('enriches every Story Event with real chapters, missions, and guide tips', () => {
    for (const ev of EVENTS) {
      expect((ev.chapters || []).length).toBeGreaterThan(0);
      expect((ev.missions || []).length).toBeGreaterThan(0);
      expect((ev.guideTips || []).length).toBeGreaterThan(0);
      for (const m of ev.missions || []) {
        expect(m.titleEn).not.toContain('{threshold}');
      }
    }
  });

  it('includes real Daily and Weekly missions with resolved thresholds & milestones', () => {
    expect(MISSIONS.daily.length).toBeGreaterThanOrEqual(7);
    expect(MISSIONS.weekly.length).toBeGreaterThanOrEqual(7);
    expect(MISSIONS.dailyMilestones.length).toBeGreaterThan(0);
    expect(MISSIONS.weeklyMilestones.length).toBeGreaterThan(0);
    for (const m of [...MISSIONS.daily, ...MISSIONS.weekly]) {
      expect(m.titleEn).not.toContain('{threshold}');
      expect(m.points).toBeGreaterThan(0);
    }
  });
});
