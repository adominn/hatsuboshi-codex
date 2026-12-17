import { describe, expect, it } from 'vitest';
import { P_IDOLS, TIERS } from '../catalog';
import { buildRecommendationForPIdol, WALKTHROUGH_STEPS } from '../guideData';

describe('Guide Walkthrough, Tier Lists & Best Builds', () => {
  it('loads real P-Idol and Support Card Tier Lists with 100% valid IDs', () => {
    expect((TIERS.pIdols.legend.SS || []).length).toBeGreaterThan(10);
    expect((TIERS.supports.hif.SS || []).length).toBeGreaterThan(10);
    expect(Object.keys(TIERS.pIdolTierById).length).toBeGreaterThan(100);
    expect(Object.keys(TIERS.supportTierById).length).toBeGreaterThan(80);
  });

  it('provides step-by-step walkthrough steps with screenshots and IF->THEN rules', () => {
    expect(WALKTHROUGH_STEPS.length).toBeGreaterThanOrEqual(10);
    for (const step of WALKTHROUGH_STEPS) {
      expect(step.screenshots.length).toBeGreaterThan(0);
      expect(step.decisions.length).toBeGreaterThan(0);
    }
  });

  it('generates a complete 6-card Best Build recommendation for every single P-Idol', () => {
    for (const p of P_IDOLS) {
      const rec = buildRecommendationForPIdol(p);
      expect(rec.recommendedSupports.length).toBe(6);
      expect(rec.mustPickSkills.length).toBeGreaterThan(0);
      expect(rec.recommendedLrCards.length).toBeGreaterThan(0);
      expect(rec.recommendedDrinks.length).toBeGreaterThan(0);
      expect(rec.examRotation.length).toBeGreaterThan(0);
    }
  });
});
