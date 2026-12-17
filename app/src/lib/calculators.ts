/**
 * Hatsuboshi Codex — Offline Calculator Engine
 * Exact formulas ported from open-source gakumas-tools (gktools.ris.moe)
 * License: BSD-3-Clause (Copyright gakumas-tools / risりす & contributors)
 */

export function exactFloor(value: number): number {
  return Math.floor(Math.round(value * 1e6) / 1e6);
}

export const TARGET_RATING_BY_RANK: Record<string, number> = {
  S5: 35000,
  'S4+': 30000,
  S4: 26000,
  'SSS+': 23000,
  SSS: 20000,
  'SS+': 18000,
  SS: 16000,
  'S+': 14500,
  S: 13000,
  'A+': 11500,
  A: 10000,
  'B+': 8000,
  B: 6000,
  'C+': 4500,
  C: 3000,
};

export function getRank(rating: number): string {
  for (const rank of Object.keys(TARGET_RATING_BY_RANK)) {
    if (rating >= TARGET_RATING_BY_RANK[rank]) return rank;
  }
  return 'D';
}

// ---------- 1. HAJIME PRODUCE RANK (Regular / Pro / Master / Legend) ----------
export type HajimeDifficulty = 'regular' | 'pro' | 'master' | 'legend';

export const HAJIME_MAX_PARAMS: Record<HajimeDifficulty, number> = {
  regular: 1000,
  pro: 1500,
  master: 1800,
  legend: 3000,
};

const PARAM_BONUS_BY_PLACE: Record<number, number> = { 1: 30, 2: 20, 3: 10, 4: 0 };
const PARAM_BONUS_BY_PLACE_LEGEND: Record<number, number> = { 1: 160, 2: 80, 3: 40, 4: 0 };
const RATING_BY_PLACE: Record<number, number> = { 1: 1700, 2: 900, 3: 500, 4: 0 };

const REVERSE_RATING_REGIMES = [
  { threshold: 3650, base: 40000, multiplier: 0.01 },
  { threshold: 3450, base: 30000, multiplier: 0.02 },
  { threshold: 3050, base: 20000, multiplier: 0.04 },
  { threshold: 2250, base: 10000, multiplier: 0.08 },
  { threshold: 1500, base: 5000, multiplier: 0.15 },
  { threshold: 0, base: 0, multiplier: 0.3 },
];

const REVERSE_RATING_REGIMES_LEGEND_MIDTERM = [
  { base: 200000, multiplier: 0 },
  { base: 60000, multiplier: 0.001 },
  { base: 50000, multiplier: 0.002 },
  { base: 40000, multiplier: 0.003 },
  { base: 30000, multiplier: 0.008 },
  { base: 20000, multiplier: 0.05 },
  { base: 10000, multiplier: 0.08 },
  { base: 0, multiplier: 0.11 },
];

const REVERSE_RATING_REGIMES_LEGEND_FINAL = [
  { threshold: 8700, base: 2000000, multiplier: 0 },
  { threshold: 7300, base: 600000, multiplier: 0.001 },
  { threshold: 6500, base: 500000, multiplier: 0.008 },
  { threshold: 4500, base: 300000, multiplier: 0.01 },
  { threshold: 0, base: 0, multiplier: 0.015 },
];

export interface RankTargetRow {
  rank: string;
  score: number | null;
  unreachable: boolean;
}

export function calcHajimeRank(input: {
  difficulty: HajimeDifficulty;
  place: 1 | 2 | 3 | 4;
  params: [number, number, number];
  midtermScore?: number;
  actualScore?: number;
}) {
  const { difficulty, place, params, midtermScore = 0, actualScore = 0 } = input;
  const maxParams = HAJIME_MAX_PARAMS[difficulty];
  const paramMult = difficulty === 'legend' ? 2.1 : 2.3;
  const placeBonus = (difficulty === 'legend' ? PARAM_BONUS_BY_PLACE_LEGEND : PARAM_BONUS_BY_PLACE)[place] ?? 0;
  const placeRating = RATING_BY_PLACE[place] ?? 0;

  const clampedPost = params.map((p) => Math.min(Math.max(0, Number(p) || 0) + placeBonus, maxParams)) as [number, number, number];
  const paramRating = exactFloor((clampedPost[0] + clampedPost[1] + clampedPost[2]) * paramMult);

  let midtermRating = 0;
  if (difficulty === 'legend') {
    let rem = Math.max(0, Number(midtermScore) || 0);
    for (const { base, multiplier } of REVERSE_RATING_REGIMES_LEGEND_MIDTERM) {
      if (rem > base) {
        midtermRating += (rem - base) * multiplier;
        rem = base;
      }
    }
    midtermRating = Math.floor(midtermRating);
  }

  const ratingExExam = placeRating + paramRating + midtermRating;
  const regimes = difficulty === 'legend' ? REVERSE_RATING_REGIMES_LEGEND_FINAL : REVERSE_RATING_REGIMES;

  let remFinal = Math.max(0, Number(actualScore) || 0);
  let examRating = 0;
  for (const { base, multiplier } of regimes) {
    if (remFinal > base) {
      examRating += (remFinal - base) * multiplier;
      remFinal = base;
    }
  }
  const actualRating = Math.floor(examRating) + ratingExExam;
  const actualRank = getRank(actualRating);

  const targets: RankTargetRow[] = Object.keys(TARGET_RATING_BY_RANK)
    .slice(0, 11)
    .map((rank) => {
      const need = TARGET_RATING_BY_RANK[rank] - ratingExExam;
      if (need <= 0) return { rank, score: 0, unreachable: false };
      for (const { threshold, base, multiplier } of regimes) {
        if (need <= threshold) continue;
        if (multiplier === 0) return { rank, score: null, unreachable: true };
        return { rank, score: Math.ceil(base + (need - threshold) / multiplier), unreachable: false };
      }
      return { rank, score: 0, unreachable: false };
    });

  return { maxParams, clampedPost, placeRating, paramRating, midtermRating, ratingExExam, actualRating, actualRank, targets };
}

// ---------- 2. N.I.A PRODUCE RANK (Pro / Master) ----------
export type NiaDifficulty = 'pro' | 'master';
const NIA_MAX_PARAMS: Record<NiaDifficulty, number> = { pro: 2000, master: 2600 };

const VOTE_RANKS = [
  { rank: 'SSS', threshold: 140000 },
  { rank: 'SS+', threshold: 120000 },
  { rank: 'SS', threshold: 100000 },
  { rank: 'S+', threshold: 80001 },
  { rank: 'S', threshold: 60001 },
  { rank: 'A+', threshold: 40001 },
  { rank: 'A', threshold: 20001 },
];

const FAN_RATING_BY_VOTE_RANK: Record<string, { base: number; multiplier: number }> = {
  A: { base: 300, multiplier: 0.085 },
  'A+': { base: 900, multiplier: 0.07 },
  S: { base: 1200, multiplier: 0.065 },
  'S+': { base: 1600, multiplier: 0.06 },
  SS: { base: 2600, multiplier: 0.05 },
  'SS+': { base: 3800, multiplier: 0.04 },
  SSS: { base: 5200, multiplier: 0.03 },
};

export function getVoteRank(votes: number): string | null {
  for (const v of VOTE_RANKS) {
    if (votes >= v.threshold) return v.rank;
  }
  return null;
}

export function calcNiaRank(input: {
  difficulty: NiaDifficulty;
  params: [number, number, number];
  votes: number;
  affection: number;
}) {
  const maxParams = NIA_MAX_PARAMS[input.difficulty];
  const clamped = input.params.map((p) => Math.min(Math.max(0, Number(p) || 0), maxParams)) as [number, number, number];
  const paramRating = exactFloor((clamped[0] + clamped[1] + clamped[2]) * 2.3);
  const voteVal = Math.max(0, Number(input.votes) || 0);
  const voteRank = getVoteRank(voteVal);
  const voteRating = voteRank
    ? FAN_RATING_BY_VOTE_RANK[voteRank].base + Math.floor(voteVal * FAN_RATING_BY_VOTE_RANK[voteRank].multiplier)
    : Math.floor(voteVal * 0.05);
  const totalRating = paramRating + voteRating;
  const currentRank = getRank(totalRating);

  const affMult = 1 + 0.05 * Math.max(0, (Number(input.affection) || 10) - 10);
  const stageRate = input.difficulty === 'master' ? 0.34 : 0.28;
  const targets = Object.keys(TARGET_RATING_BY_RANK)
    .slice(0, 10)
    .map((rank) => {
      const gap = TARGET_RATING_BY_RANK[rank] - totalRating;
      if (gap <= 0) return { rank, score: 0, unreachable: false };
      return { rank, score: Math.ceil((gap / (stageRate * affMult)) * 18), unreachable: false };
    });

  return { maxParams, clamped, paramRating, voteRank: voteRank || 'B', voteRating, totalRating, currentRank, targets };
}

// ---------- 3. H.I.F PRODUCE RANK (Exact hif.js Binary Search) ----------
const HIF_MAX_PARAMS = 3200;
const HIF_MAX_PRE_STAR = 1110;
const HIF_MAX_R2 = 2400000;
const HIF_RANKS = ['S5', 'S4+', 'S4', 'SSS+', 'SSS', 'SS+', 'SS', 'S+', 'S', 'A+', 'A'];

const ROUND1_REGIMES = [
  { threshold: 300000, base: 0, multiplier: 0 },
  { threshold: 700000, base: 0, multiplier: 0.01 },
  { threshold: 1000000, base: 4000, multiplier: 0.003 },
  { threshold: 1200000, base: 4900, multiplier: 0.002 },
  { threshold: 1400000, base: 5300, multiplier: 0.001 },
  { threshold: Infinity, base: 5500, multiplier: 0 },
];
const ROUND2_REGIMES = [
  { threshold: 600000, base: 0, multiplier: 0 },
  { threshold: 900000, base: 0, multiplier: 0.004 },
  { threshold: 1500000, base: 1200, multiplier: 0.008 },
  { threshold: 2000000, base: 6000, multiplier: 0.002 },
  { threshold: 2400000, base: 7000, multiplier: 0.001 },
  { threshold: Infinity, base: 7400, multiplier: 0 },
];
const STAR_GAIN_REGIMES = [
  { threshold: 400000, base: 0, multiplier: 0.0001875 },
  { threshold: 600000, base: 75, multiplier: 0.000225 },
  { threshold: 1000000, base: 120, multiplier: 0.000075 },
  { threshold: Infinity, base: 150, multiplier: 0 },
];

function piecewise(val: number, regimes: Array<{ threshold: number; base: number; multiplier: number }>): number {
  let prev = 0;
  for (const { threshold, base, multiplier } of regimes) {
    if (val <= threshold) return base + (val - prev) * multiplier;
    prev = threshold;
  }
  return 0;
}

export function calcHifRank(input: {
  params: [number, number, number];
  preRound2Star: number;
  round1Score: number;
  round2Score: number;
}) {
  const totalStats = input.params.reduce((s, p) => s + Math.min(HIF_MAX_PARAMS, Math.max(0, Number(p) || 0)), 0);
  const star = Math.min(HIF_MAX_PRE_STAR, Math.max(0, Number(input.preRound2Star) || 0));
  const r1Rating = Math.floor(piecewise(Math.floor((Number(input.round1Score) || 0) / 1.2), ROUND1_REGIMES));

  const ratingAtR2 = (r2: number) => {
    const boostedStar = Math.floor(Math.ceil(piecewise(r2, STAR_GAIN_REGIMES)) * 1.5);
    const paramStarRating = Math.floor(totalStats * 2 + (boostedStar + star) * 7.5);
    const r2Rating = Math.floor(piecewise(r2, ROUND2_REGIMES));
    return paramStarRating + r1Rating + r2Rating - 2000;
  };

  const r2Val = Math.max(0, Number(input.round2Score) || 0);
  const currentRating = ratingAtR2(r2Val);
  const currentRank = getRank(currentRating);

  const targets: RankTargetRow[] = HIF_RANKS.map((rank) => {
    const targetRating = TARGET_RATING_BY_RANK[rank];
    if (currentRating >= targetRating) return { rank, score: 0, unreachable: false };
    let lo = 0;
    let hi = HIF_MAX_R2;
    let req: number | null = null;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (ratingAtR2(mid) >= targetRating) {
        req = mid;
        hi = mid - 1;
      } else {
        lo = mid + 1;
      }
    }
    return { rank, score: req, unreachable: req === null };
  });

  return { totalStats, r1Rating, currentRating, currentRank, targets };
}

// ---------- 4. LESSON CALCULATOR ----------
export type LessonDifficulty = 'regular' | 'pro' | 'master';

const LESSONS_BY_DIFFICULTY: Record<LessonDifficulty, Array<{ week: number; normal: number | null; sp: number | null; oikomi: { main: number; sub: number } | null }>> = {
  regular: [
    { week: 1, normal: 50, sp: null, oikomi: null },
    { week: 3, normal: 50, sp: 80, oikomi: null },
    { week: 5, normal: null, sp: null, oikomi: { main: 150, sub: 75 } },
    { week: 9, normal: 80, sp: 140, oikomi: null },
    { week: 10, normal: 80, sp: 140, oikomi: null },
    { week: 12, normal: null, sp: null, oikomi: { main: 200, sub: 100 } },
  ],
  pro: [
    { week: 1, normal: 60, sp: null, oikomi: null },
    { week: 4, normal: 60, sp: 90, oikomi: null },
    { week: 6, normal: null, sp: null, oikomi: { main: 180, sub: 90 } },
    { week: 10, normal: 110, sp: 170, oikomi: null },
    { week: 12, normal: 120, sp: 200, oikomi: null },
    { week: 13, normal: 150, sp: 220, oikomi: null },
    { week: 15, normal: null, sp: null, oikomi: { main: 310, sub: 145 } },
  ],
  master: [
    { week: 5, normal: 60, sp: 90, oikomi: null },
    { week: 7, normal: null, sp: null, oikomi: { main: 180, sub: 90 } },
    { week: 11, normal: 110, sp: 170, oikomi: null },
    { week: 14, normal: 120, sp: 200, oikomi: null },
    { week: 15, normal: 150, sp: 220, oikomi: null },
    { week: 17, normal: null, sp: null, oikomi: { main: 310, sub: 145 } },
  ],
};

export function calcLessons(input: { difficulty: LessonDifficulty; bonusPct: number; challengeBonusPct: number }) {
  const mult = (1 + (Number(input.bonusPct) || 0) / 100) * (1 + (Number(input.challengeBonusPct) || 0) / 100);
  const weeks = LESSONS_BY_DIFFICULTY[input.difficulty];
  const rows = weeks.map((w) => ({
    week: w.week,
    normalGain: w.normal ? Math.floor(w.normal * mult) : null,
    spGain: w.sp ? Math.floor(w.sp * mult) : null,
    oikomiMain: w.oikomi ? Math.floor(w.oikomi.main * mult) : null,
    oikomiSub: w.oikomi ? Math.floor(w.oikomi.sub * mult) : null,
  }));
  const totalAllSp = rows.reduce((s, r) => s + (r.spGain || r.normalGain || r.oikomiMain || 0), 0);
  return { mult, rows, totalAllSp, cap: HAJIME_MAX_PARAMS[input.difficulty] };
}

// ---------- 5. MEMORY PROBABILITY CALCULATOR (Exact skillCardLottery.js) ----------
export const COST_RANGES_BY_RANK: Record<string, { min: number; max: number }> = {
  'SSS+': { min: 546, max: 858 },
  SSS: { min: 546, max: 858 },
  'SS+': { min: 651, max: 858 },
  SS: { min: 651, max: 804 },
  'S+': { min: 546, max: 741 },
  S: { min: 546, max: 642 },
  'A+': { min: 441, max: 594 },
  A: { min: 441, max: 519 },
  'B+': { min: 306, max: 423 },
  B: { min: 306, max: 363 },
};

export interface LotteryCard {
  id: number;
  name: string;
  sourceType: string;
  contestPower: number;
}

function generateCombinations<T>(arr: T[], k: number): T[][] {
  const out: T[][] = [];
  const cur: T[] = [];
  function rec(start: number) {
    if (cur.length === k) {
      out.push([...cur]);
      return;
    }
    const limit = arr.length - (k - cur.length);
    for (let i = start; i <= limit; i++) {
      cur.push(arr[i]);
      rec(i + 1);
      cur.pop();
    }
  }
  rec(0);
  return out;
}

export function calcMemoryOdds(input: { rank: string; poolCards: LotteryCard[]; targetIds: number[] }) {
  const range = COST_RANGES_BY_RANK[input.rank] || COST_RANGES_BY_RANK['S+'];
  const supportCards = input.poolCards.filter((c) => c.sourceType === 'support');
  const produceCards = input.poolCards
    .filter((c) => c.sourceType === 'produce')
    .sort((a, b) => b.contestPower - a.contestPower);

  const preCombos: LotteryCard[][] = supportCards.length ? supportCards.map((c) => [c]) : [[]];
  let fullCombos: Array<{ cards: LotteryCard[]; cost: number; prob: number }> = [];

  for (const pre of preCombos) {
    const maxSlots = Math.min(5 - pre.length, produceCards.length);
    let remSlots = maxSlots;
    let subCombos: Array<{ cards: LotteryCard[]; cost: number; prob: number }> = [];

    while (remSlots > 0) {
      let hasInRange = false;
      const step: Array<{ cards: LotteryCard[]; cost: number }> = [];
      const combos = generateCombinations(produceCards, remSlots);
      for (const combo of combos) {
        const all = pre.concat(combo);
        const cost = all.reduce((s, c) => s + (c.contestPower || 0), 0);
        if (cost > range.max) continue;
        if (cost >= range.min) hasInRange = true;
        step.push({ cards: all, cost });
      }
      if (hasInRange) {
        const inRangeOnly = step.filter((x) => x.cost >= range.min);
        subCombos = inRangeOnly.map((x) => ({ ...x, prob: 1 / preCombos.length / inRangeOnly.length }));
        break;
      }
      if (step.length && !subCombos.length) {
        subCombos = step.map((x) => ({ ...x, prob: 1 / preCombos.length / step.length }));
      }
      remSlots--;
    }

    if (!subCombos.length) {
      subCombos.push({
        cards: pre,
        cost: pre.reduce((s, c) => s + (c.contestPower || 0), 0),
        prob: 1 / preCombos.length,
      });
    }
    fullCombos = fullCombos.concat(subCombos);
  }

  let onTargetProb = 0;
  let onTargetCount = 0;
  for (const m of fullCombos) {
    const ids = m.cards.map((c) => c.id);
    if (input.targetIds.length > 0 && input.targetIds.every((tid) => ids.includes(tid))) {
      onTargetProb += m.prob;
      onTargetCount++;
    }
  }

  return {
    range,
    totalCombos: fullCombos.length,
    onTargetCount,
    onTargetProb: Math.min(1, onTargetProb),
  };
}

// ---------- 6. CONTEST POWER & STAGE SCORE ESTIMATOR ----------
export function calcContestPower(input: {
  params: [number, number, number, number];
  pItemPower: number;
  skillPower: number;
  customCount: number;
  trend: [number, number, number];
  turns: number;
}) {
  const [vo, da, vi, stam] = input.params.map((p) => Math.max(0, Number(p) || 0));
  const paramPower = 3 * (vo + da + vi) + 24 * stam;
  const customizationPower = Math.max(0, Number(input.customCount) || 0) * 36;
  const total = paramPower + input.pItemPower + input.skillPower + customizationPower;

  const weightedStat = (vo * input.trend[0] + da * input.trend[1] + vi * input.trend[2]) / 100;
  const avgScore = Math.round((weightedStat * 18.5 + (input.skillPower + customizationPower) * 14) * (input.turns / 12));
  return {
    total,
    paramPower,
    pItemPower: input.pItemPower,
    skillPower: input.skillPower,
    customizationPower,
    avgScore,
    minScore: Math.round(avgScore * 0.84),
    maxScore: Math.round(avgScore * 1.18),
  };
}
