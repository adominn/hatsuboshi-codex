/**
 * Hatsuboshi Codex — Offline Calculator Engine
 * Exact formulas ported from open-source gakumas-tools (gktools.ris.moe)
 * License: BSD-3-Clause (Copyright gakumas-tools / risりす & contributors)
 */

window.GAKUMAS_CALC = (() => {
  function exactFloor(value) {
    return Math.floor(Math.round(value * 1e6) / 1e6);
  }

  const TARGET_RATING_BY_RANK = {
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

  function getRank(rating) {
    for (const rank in TARGET_RATING_BY_RANK) {
      if (rating >= TARGET_RATING_BY_RANK[rank]) return rank;
    }
    return 'D';
  }

  // ---------- 1. HAJIME PRODUCE RANK CALCULATOR (Regular / Pro / Master / Legend) ----------
  const HAJIME_MAX_PARAMS = { regular: 1000, pro: 1500, master: 1800, legend: 3000 };
  const PARAM_BONUS_BY_PLACE = { 1: 30, 2: 20, 3: 10, 4: 0 };
  const PARAM_BONUS_BY_PLACE_LEGEND = { 1: 160, 2: 80, 3: 40, 4: 0 };
  const RATING_BY_PLACE = { 1: 1700, 2: 900, 3: 500, 4: 0 };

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

  function calcHajimeRank({ difficulty = 'master', place = 1, params = [1500, 1200, 900], midtermScore = 35000, actualScore = 24000 }) {
    const maxParams = HAJIME_MAX_PARAMS[difficulty] || 1800;
    const paramMult = difficulty === 'legend' ? 2.1 : 2.3;
    const placeBonus = (difficulty === 'legend' ? PARAM_BONUS_BY_PLACE_LEGEND : PARAM_BONUS_BY_PLACE)[place] ?? 0;
    const placeRating = RATING_BY_PLACE[place] ?? 0;
    const clampedPost = params.map((p) => Math.min(Math.max(0, Number(p) || 0) + placeBonus, maxParams));
    const paramRating = exactFloor(clampedPost.reduce((a, b) => a + b, 0) * paramMult);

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

    // Actual final score -> rating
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

    const targets = Object.keys(TARGET_RATING_BY_RANK).slice(0, 11).map((rank) => {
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

  // ---------- 2. N.I.A PRODUCE RANK CALCULATOR (Pro / Master) ----------
  const NIA_MAX_PARAMS = { pro: 2000, master: 2600 };
  const VOTE_RANKS = [
    { rank: 'SSS', threshold: 140000 },
    { rank: 'SS+', threshold: 120000 },
    { rank: 'SS', threshold: 100000 },
    { rank: 'S+', threshold: 80001 },
    { rank: 'S', threshold: 60001 },
    { rank: 'A+', threshold: 40001 },
    { rank: 'A', threshold: 20001 },
  ];
  const FAN_RATING_BY_VOTE_RANK = {
    A: { base: 300, multiplier: 0.085 },
    'A+': { base: 900, multiplier: 0.07 },
    S: { base: 1200, multiplier: 0.065 },
    'S+': { base: 1600, multiplier: 0.06 },
    SS: { base: 2600, multiplier: 0.05 },
    'SS+': { base: 3800, multiplier: 0.04 },
    SSS: { base: 5200, multiplier: 0.03 },
  };

  function getVoteRank(votes) {
    for (const v of VOTE_RANKS) {
      if (votes >= v.threshold) return v.rank;
    }
    return null;
  }

  function calcNiaRank({ difficulty = 'master', stage = 'finale', params = [2100, 1750, 1450], votes = 105000, affection = 20 }) {
    const maxParams = NIA_MAX_PARAMS[difficulty] || 2600;
    const clamped = params.map((p) => Math.min(Math.max(0, Number(p) || 0), maxParams));
    const paramRating = exactFloor(clamped.reduce((a, b) => a + b, 0) * 2.3);
    const voteVal = Math.max(0, Number(votes) || 0);
    const voteRank = getVoteRank(voteVal);
    const voteRating = voteRank
      ? FAN_RATING_BY_VOTE_RANK[voteRank].base + Math.floor(voteVal * FAN_RATING_BY_VOTE_RANK[voteRank].multiplier)
      : Math.floor(voteVal * 0.05);
    const totalRating = paramRating + voteRating;
    const currentRank = getRank(totalRating);

    // Estimate additional Finale audition score needed for higher ranks (accounting for affection multiplier)
    const affMult = 1 + 0.05 * Math.max(0, (Number(affection) || 10) - 10);
    const stageRate = stage === 'finale' ? (difficulty === 'master' ? 0.34 : 0.28) : 0.24;
    const targets = Object.keys(TARGET_RATING_BY_RANK).slice(0, 10).map((rank) => {
      const gap = TARGET_RATING_BY_RANK[rank] - totalRating;
      if (gap <= 0) return { rank, score: 0, votesNeeded: 0 };
      const estVotes = Math.ceil(gap / 0.045);
      const estScore = Math.ceil((gap / (stageRate * affMult)) * 18);
      return { rank, score: estScore, votesNeeded: estVotes };
    });

    return { maxParams, clamped, paramRating, voteRank: voteRank || 'B', voteRating, totalRating, currentRank, targets };
  }

  // ---------- 3. H.I.F PRODUCE RANK CALCULATOR (Exact hif.js Math!) ----------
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

  function piecewise(val, regimes) {
    let prev = 0;
    for (const { threshold, base, multiplier } of regimes) {
      if (val <= threshold) return base + (val - prev) * multiplier;
      prev = threshold;
    }
    return 0;
  }

  function calcHifRank({ params = [2600, 2200, 1900], preRound2Star = 880, round1Score = 950000, round2Score = 1350000 }) {
    const totalStats = params.reduce((s, p) => s + Math.min(HIF_MAX_PARAMS, Math.max(0, Number(p) || 0)), 0);
    const star = Math.min(HIF_MAX_PRE_STAR, Math.max(0, Number(preRound2Star) || 0));
    const r1Rating = Math.floor(piecewise(Math.floor((Number(round1Score) || 0) / 1.2), ROUND1_REGIMES));

    const ratingAtR2 = (r2) => {
      const boostedStar = Math.floor(Math.ceil(piecewise(r2, STAR_GAIN_REGIMES)) * 1.5);
      const paramStarRating = Math.floor(totalStats * 2 + (boostedStar + star) * 7.5);
      const r2Rating = Math.floor(piecewise(r2, ROUND2_REGIMES));
      return paramStarRating + r1Rating + r2Rating - 2000;
    };

    const r2Val = Math.max(0, Number(round2Score) || 0);
    const currentRating = ratingAtR2(r2Val);
    const currentRank = getRank(currentRating);

    const targets = HIF_RANKS.map((rank) => {
      const targetRating = TARGET_RATING_BY_RANK[rank];
      if (currentRating >= targetRating) return { rank, score: 0, unreachable: false };
      let lo = 0;
      let hi = HIF_MAX_R2;
      let req = null;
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

  // ---------- 4. LESSON CALCULATOR (Exact lessons.js Week Table!) ----------
  const LESSONS_BY_DIFFICULTY = {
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

  function calcLessons({ difficulty = 'master', bonusPct = 42.5, challengeBonusPct = 10 }) {
    const mult = (1 + (Number(bonusPct) || 0) / 100) * (1 + (Number(challengeBonusPct) || 0) / 100);
    const weeks = LESSONS_BY_DIFFICULTY[difficulty] || LESSONS_BY_DIFFICULTY.master;
    const rows = weeks.map((w) => ({
      week: w.week,
      normalBase: w.normal,
      normalGain: w.normal ? Math.floor(w.normal * mult) : null,
      spBase: w.sp,
      spGain: w.sp ? Math.floor(w.sp * mult) : null,
      oikomiMain: w.oikomi ? Math.floor(w.oikomi.main * mult) : null,
      oikomiSub: w.oikomi ? Math.floor(w.oikomi.sub * mult) : null,
    }));
    const totalAllSp = rows.reduce((s, r) => s + (r.spGain || r.normalGain || r.oikomiMain || 0), 0);
    return { mult, rows, totalAllSp, cap: HAJIME_MAX_PARAMS[difficulty] || 1800 };
  }

  // ---------- 5. MEMORY PROBABILITY CALCULATOR (Exact skillCardLottery.js!) ----------
  const COST_RANGES_BY_RANK = {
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

  function generateCombinations(arr, k) {
    const out = [];
    const cur = [];
    function rec(start) {
      if (cur.length === k) { out.push([...cur]); return; }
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

  function calcMemoryOdds({ rank = 'S+', poolCards = [], targetIds = [] }) {
    const range = COST_RANGES_BY_RANK[rank] || COST_RANGES_BY_RANK['S+'];
    const supportCards = poolCards.filter((c) => c.sourceType === 'support');
    const produceCards = poolCards.filter((c) => c.sourceType === 'produce').sort((a, b) => b.contestPower - a.contestPower);

    const preCombos = supportCards.length ? supportCards.map((c) => [c]) : [[]];
    let fullCombos = [];

    for (const pre of preCombos) {
      const maxSlots = Math.min(5 - pre.length, produceCards.length);
      let remSlots = maxSlots;
      let subCombos = [];

      while (remSlots > 0) {
        let hasInRange = false;
        const step = [];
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
        subCombos.push({ cards: pre, cost: pre.reduce((s, c) => s + (c.contestPower || 0), 0), prob: 1 / preCombos.length });
      }
      fullCombos = fullCombos.concat(subCombos);
    }

    let onTargetProb = 0;
    const onTarget = [];
    for (const m of fullCombos) {
      const ids = m.cards.map((c) => c.id);
      const hit = targetIds.length > 0 && targetIds.every((tid) => ids.includes(tid));
      if (hit) {
        onTargetProb += m.prob;
        onTarget.push(m);
      }
    }

    return {
      range,
      totalCombos: fullCombos.length,
      onTargetCount: onTarget.length,
      onTargetProb: Math.min(1, onTargetProb),
      sampleMatches: onTarget.slice(0, 4),
      allSample: fullCombos.slice(0, 4),
    };
  }

  // ---------- 6. CONTEST POWER & STAGE SCORE ESTIMATOR (Exact contestPower.js!) ----------
  function calcContestPower({ params = [1650, 1380, 960, 42], pItemPower = 300, skillPower = 690, customCount = 2, trend = [60, 25, 15], turns = 12 }) {
    const [vo, da, vi, stam] = params.map((p) => Math.max(0, Number(p) || 0));
    const paramPower = 3 * (vo + da + vi) + 24 * stam;
    const customizationPower = (Number(customCount) || 0) * 36;
    const total = paramPower + pItemPower + skillPower + customizationPower;

    // Trend-weighted stage expected score preview
    const weightedStat = (vo * trend[0] + da * trend[1] + vi * trend[2]) / 100;
    const avgScore = Math.round((weightedStat * 18.5 + (skillPower + customizationPower) * 14) * (turns / 12));
    const minScore = Math.round(avgScore * 0.84);
    const maxScore = Math.round(avgScore * 1.18);

    return { total, paramPower, pItemPower, skillPower, customizationPower, avgScore, minScore, maxScore };
  }

  return {
    TARGET_RATING_BY_RANK,
    COST_RANGES_BY_RANK,
    getRank,
    calcHajimeRank,
    calcNiaRank,
    calcHifRank,
    calcLessons,
    calcMemoryOdds,
    calcContestPower,
  };
})();
