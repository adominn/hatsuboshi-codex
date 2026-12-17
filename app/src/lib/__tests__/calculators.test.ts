import { describe, expect, it } from 'vitest';
import {
  calcContestPower,
  calcHajimeRank,
  calcHifRank,
  calcLessons,
  calcMemoryOdds,
  calcNiaRank,
  exactFloor,
} from '../calculators';

describe('gakumas-tools exact offline calculator math', () => {
  it('handles floating point exactFloor accurately (5400 * 2.3 = 12420)', () => {
    expect(exactFloor(5400 * 2.3)).toBe(12420);
  });

  it('computes Hajime Master Produce Rank accurately', () => {
    const res = calcHajimeRank({
      difficulty: 'master',
      place: 1,
      params: [1520, 1240, 960],
      actualScore: 26500,
    });
    expect(res.actualRating).toBe(13773);
    expect(res.actualRank).toBe('S');
    expect(res.maxParams).toBe(1800);
  });

  it('computes Hajime Legend Produce Rank including Midterm regimes', () => {
    const res = calcHajimeRank({
      difficulty: 'legend',
      place: 1,
      params: [2400, 2100, 1800],
      midtermScore: 38000,
      actualScore: 420000,
    });
    expect(res.midtermRating).toBe(2464);
    expect(res.actualRating).toBe(24102);
    expect(res.actualRank).toBe('SSS+');
  });

  it('computes H.I.F Produce Rank and exact binary-searched Round 2 requirement', () => {
    const res = calcHifRank({
      params: [2680, 2240, 1920],
      preRound2Star: 890,
      round1Score: 980000,
      round2Score: 1420000,
    });
    expect(res.currentRating).toBe(29751);
    expect(res.currentRank).toBe('S4');
    const s4Plus = res.targets.find((t) => t.rank === 'S4+');
    expect(s4Plus?.score).toBe(1451125);
  });

  it('computes N.I.A Master rating from params + fan votes', () => {
    const res = calcNiaRank({
      difficulty: 'master',
      params: [2150, 1780, 1420],
      votes: 108000,
      affection: 20,
    });
    expect(res.voteRank).toBe('SS');
    expect(res.voteRating).toBe(8000);
    expect(res.totalRating).toBe(20305);
    expect(res.currentRank).toBe('SSS');
  });

  it('computes Lesson week-by-week gains and multipliers', () => {
    const res = calcLessons({ difficulty: 'master', bonusPct: 40, challengeBonusPct: 10 });
    expect(res.rows.length).toBe(6);
    expect(res.rows[0].spGain).toBe(Math.floor(90 * 1.4 * 1.1));
  });

  it('computes exact Memory Skill Card Lottery probability within rank cost window', () => {
    const pool = [
      { id: 1, name: 'A', sourceType: 'produce', contestPower: 210 },
      { id: 2, name: 'B', sourceType: 'produce', contestPower: 180 },
      { id: 3, name: 'C', sourceType: 'produce', contestPower: 171 },
      { id: 4, name: 'D', sourceType: 'produce', contestPower: 180 },
      { id: 5, name: 'E', sourceType: 'produce', contestPower: 120 },
      { id: 6, name: 'S', sourceType: 'support', contestPower: 135 },
    ];
    const res = calcMemoryOdds({ rank: 'S+', poolCards: pool, targetIds: [2, 3] });
    expect(res.range).toEqual({ min: 546, max: 741 });
    expect(res.totalCombos).toBe(10);
    expect(res.onTargetCount).toBe(3);
    expect(res.onTargetProb).toBeCloseTo(0.3, 5);
  });

  it('computes exact Contest Power formula (3*params + 24*stam + items + skills + 36*custom)', () => {
    const res = calcContestPower({
      params: [1650, 1380, 960, 42],
      pItemPower: 300,
      skillPower: 690,
      customCount: 2,
      trend: [60, 25, 15],
      turns: 12,
    });
    expect(res.paramPower).toBe(3 * (1650 + 1380 + 960) + 24 * 42);
    expect(res.customizationPower).toBe(72);
    expect(res.total).toBe(res.paramPower + 300 + 690 + 72);
  });
});
