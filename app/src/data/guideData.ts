import {
  BASE_SKILL_CARDS,
  getPIdolTier,
  getSupportTier,
  P_DRINKS,
  SUPPORT_CARDS,
  TIERS,
  TierRank,
} from './catalog';
import { AttrType, PDrink, PIdol, PlanType, SkillCard, SupportCard } from '../types/gakumas';

export interface WalkthroughScreenshot {
  path: string;
  caption: string;
  aspect: 'portrait' | 'landscape' | 'square';
}

export interface WalkthroughStep {
  id: string;
  stepNum: string;
  phase: 'run' | 'endgame';
  title: string;
  flowLine: string;
  summary: string;
  decisions: Array<{ ifText: string; thenText: string }>;
  nextHint: string;
  screenshots: WalkthroughScreenshot[];
}

export const WALKTHROUGH_STEPS: WalkthroughStep[] = [
  {
    id: 'run-01-idol',
    stepNum: 'STEP 1',
    phase: 'run',
    title: 'Pick Your P-Idol & Check Stat Graph',
    flowLine: 'Idol Select → Tap 育成情報 (Bottom-Left) → Note Main & Secondary Stat',
    summary:
      'Before building any deck, check your idol’s Plan (Sense / Logic / Anomaly), Specialty effect, and the Recommended Stat Graph popup. Your top two bars decide which lessons and Support Cards to bring.',
    decisions: [
      {
        ifText: 'One stat bar is much taller (e.g. Sumika Dance)',
        thenText: 'Funnel 4 Support Cards into that Main Stat + 1 Secondary + 1 Assist.',
      },
      {
        ifText: 'Two bars are close (e.g. Hiro Vo/Da)',
        thenText: 'Split 3 Main Stat + 2 Secondary Stat + 1 Assist (Asari).',
      },
      {
        ifText: 'Unsure of starting cards',
        thenText: 'Tap 編成詳細 (bottom-right) to preview your initial deck before starting.',
      },
    ],
    nextHint: 'Next: Build your 6-card Support Deck matching those top two stats.',
    screenshots: [
      { path: 'guide/step03_support_deck.webp', caption: '1. Idol Select — Check Plan, Multipliers & 育成情報', aspect: 'portrait' },
      { path: 'guide/step02_stat_graph.webp', caption: 'Exam Stat Graph — Main (Tallest) & Secondary Stat', aspect: 'landscape' },
    ],
  },
  {
    id: 'run-02-deck',
    stepNum: 'STEP 2',
    phase: 'run',
    title: 'Assemble Your 6-Card Support Deck',
    flowLine: '3–4 Main Stat + 1–2 Secondary + 1 Assist (Asari) + Borrow Highest LB Friend',
    summary:
      'Prioritize SP Lesson Rate Up and Stat Multiplier passives over flat starting stats. Keep Asari (Assist) in your deck for effortless stamina recovery and universal SP boosts until late-game min-maxing.',
    decisions: [
      {
        ifText: 'You are early/mid-game or run out of stamina',
        thenText: 'Slot Asari (or borrow her) — her SP heals + room utility carry entire runs.',
      },
      {
        ifText: 'Choosing which card to borrow (レンタル)',
        thenText: 'Always rent the highest Limit Break (LB4 / Lv.60) SS-tier card matching your Main Stat.',
      },
      {
        ifText: 'Leveling your own Supports',
        thenText: 'Level cards evenly in 5-level increments to unlock key SP Lesson passives first.',
      },
    ],
    nextHint: 'Next: Equip 4 Memories matching your idol’s Plan & Archetype.',
    screenshots: [
      { path: 'guide/step04_memories_pick.webp', caption: '2. Support Setup — 5 Own + 1 Rental Slot', aspect: 'portrait' },
    ],
  },
  {
    id: 'run-03-memories',
    stepNum: 'STEP 3',
    phase: 'run',
    title: 'Equip 4 Memories (Own + Daily Rentals)',
    flowLine: 'Pick Same-Plan Skill Cards → Prioritize Stat % Passives → Rent Strong Memories',
    summary:
      'Memories pass down both Lesson Stat % passives and inherited Skill Cards (at run start or after Midterm). You can rent up to 3 Memories per day from followed players to jump-start strong decks.',
    decisions: [
      {
        ifText: 'Memory shows a red Plan mismatch warning',
        thenText: 'Swap it — off-plan Skill Cards cannot be inherited during the run.',
      },
      {
        ifText: 'Choosing between flat stats vs. Skill Card + SP %',
        thenText: 'Pick upgraded (+) core Skill Cards + Main Stat SP Recovery / % passives.',
      },
      {
        ifText: 'Unlocked Pro difficulty',
        thenText: 'Move straight to Pro over Normal — much higher stat caps and better Memory drops.',
      },
    ],
    nextHint: 'Next: Start the run and follow the Weeks 1–6 Pre-Midterm loop.',
    screenshots: [
      { path: 'guide/step04b_memories_select.webp', caption: '3. Memory Selection — Match Plan & Core Cards', aspect: 'portrait' },
    ],
  },
  {
    id: 'run-04-premid',
    stepNum: 'STEP 4',
    phase: 'run',
    title: 'Pre-Midterm Flow (Weeks 1–6)',
    flowLine: 'W1 Lesson → W2 Study → W3 Gift/Consult → W4 SP Lesson → W5 Date/Consult → W6 Catch-Up',
    summary:
      'Your top goal every week is hitting SP Lessons on your Main or Secondary stat and clearing them at Perfect to refund stamina automatically.',
    decisions: [
      {
        ifText: 'Week 2 Study — Secondary stat lags behind',
        thenText: 'Take Secondary Stat Study unless Main Stat shows a huge bonus roll.',
      },
      {
        ifText: 'Week 3 — P-Points under 100',
        thenText: 'Pick Gift (free card + drink + P-Points). If 100+ P-Points, visit Consult instead.',
      },
      {
        ifText: 'Week 4 — SP Lesson spawns on Secondary stat',
        thenText: 'Take the Secondary SP Lesson! Any SP Lesson beats a normal Main Lesson.',
      },
      {
        ifText: 'Week 5 — Stamina is 10 or lower',
        thenText: 'Go to Date (highest P-Point choice) to recover before Catch-Up. Else visit Consult.',
      },
      {
        ifText: 'Week 6 Catch-Up Lesson is tough to Perfect',
        thenText: 'Use a Produce Drink here to guarantee Perfect — Catch-Up gives more stats than Midterm.',
      },
    ],
    nextHint: 'Next: Keep Stamina healthy, stock Drinks, and hit Trainer Event milestones.',
    screenshots: [
      { path: 'guide/step05_pre_midterm.webp', caption: 'Weeks 1–6 Pre-Midterm Schedule → Midterm (W7)', aspect: 'portrait' },
    ],
  },
  {
    id: 'run-05-resources',
    stepNum: 'STEP 5',
    phase: 'run',
    title: 'Stamina, Drinks & Trainer Milestones',
    flowLine: 'SP Lesson Heals > Date > Rest · Hit 200 / 450 / 900–1000 Stat Checkpoints',
    summary:
      'Avoid normal Rest unless running a dedicated Rest Meta deck — Date and SP Lesson recovery passives keep your stamina full without wasting a turn. Always trigger your idol’s 3 Trainer Events for a free Drink and free Card Upgrade.',
    decisions: [
      {
        ifText: 'Stamina is low before a Lesson',
        thenText: 'Use Date (highest P-Point option) or a Recovery Drink — avoid plain Rest.',
      },
      {
        ifText: 'Holding 3 Drinks before a Gift or Trainer Event',
        thenText: 'Pop a common Drink during a Lesson so the incoming Drink isn’t wasted.',
      },
      {
        ifText: 'Stat milestones (200–300 / 450 / 900–1000)',
        thenText: 'Hit all 3 every run: free P-Points → free Drink → free Card Upgrade + True End credit.',
      },
    ],
    nextHint: 'Next: Clear Week 7 Midterm Exam in 1st place.',
    screenshots: [
      { path: 'guide/step06_stamina_sp.webp', caption: 'SP Lesson Recovery Passives Refunding Stamina', aspect: 'portrait' },
      { path: 'guide/step07_drinks_shop.webp', caption: 'Save Rainbow Drinks (Max 3 Slots) for Exams', aspect: 'portrait' },
      { path: 'guide/step08_trainer_event.webp', caption: 'Trainer Events — 450 Free Drink, 1000 Free Upgrade', aspect: 'landscape' },
    ],
  },
  {
    id: 'run-06-midterm',
    stepNum: 'STEP 6',
    phase: 'run',
    title: 'Clear Week 7 Midterm Exam',
    flowLine: 'Read Top-Left Turn Circle → Buff on Off-Stat Turns → Burst on Main-Stat Turns',
    summary:
      'You get +25 Stamina automatically right before Midterm. Target 1,000+ points for 1st place. Check the top-left stat ring (Pink = Vo, Blue = Da, Yellow = Vi) and open your Deck Reserve (bottom-right) to time your strongest appeals.',
    decisions: [
      {
        ifText: 'Current turn is your Weakest stat color',
        thenText: 'Play Buffs, Shields, or Stance-switch cards — save burst appeals for Main Stat turns.',
      },
      {
        ifText: 'Playing Sense vs. Logic vs. Anomaly',
        thenText: 'Sense: deal steady Good Condition damage early. Logic: stack Impression/Motivation first, cash out late. Anomaly: enter Preservation → swap to Strength/Full Power on main turns.',
      },
      {
        ifText: 'Cleared Midterm (Pro) — picking 1 of 3 P-Items',
        thenText: 'Pick the Plan-specific Extra Card Use P-Item unless your deck triggers SP Lessons every turn.',
      },
    ],
    nextHint: 'Next: Push stats toward cap during Weeks 8–15 Pre-Finals.',
    screenshots: [
      { path: 'guide/step09_midterm_deck.webp', caption: 'Check Hand (手札) vs Remaining Deck (山札) Mid-Exam', aspect: 'portrait' },
    ],
  },
  {
    id: 'run-07-prefinals',
    stepNum: 'STEP 7',
    phase: 'run',
    title: 'Pre-Finals Push (Weeks 8–15)',
    flowLine: 'W8 Date/Gift → W9 Study → W10 Lesson → W11 Study/Consult → W12–13 Double Lesson → W14 Final Prep → W15 Catch-Up',
    summary:
      'This is where high-rank runs are made. Watch your Main Stat cap (1,500 Pro / 1,800 Master / 2,800 Legend) so you don’t waste points over-capping before Week 15 Catch-Up Lesson.',
    decisions: [
      {
        ifText: 'Week 8–9 — Low Stamina after Midterm',
        thenText: 'Take Date on Week 8, then Study on Week 9 for free stats.',
      },
      {
        ifText: 'Week 12–13 — Main Stat is near cap',
        thenText: 'Pivot to Secondary Stat Lessons — save the last ~150 points for W15 Catch-Up.',
      },
      {
        ifText: 'Week 14 — Last non-lesson turn before Finals',
        thenText: 'If Stamina is low → Date. If Stamina is healthy → Consult to spend ALL remaining P-Points on Exam Drinks, Upgrades, or removing weak base cards.',
      },
    ],
    nextHint: 'Next: Go all-out in Week 16 Final Exam and lock in your Rank.',
    screenshots: [
      { path: 'guide/step10_pre_finals.webp', caption: 'Weeks 10–15 Pre-Finals Push → Final Exam (W16)', aspect: 'portrait' },
    ],
  },
  {
    id: 'run-08-finals',
    stepNum: 'STEP 8',
    phase: 'run',
    title: 'Final Exam Burst & Unit Ranking',
    flowLine: 'Burn All 3 Drinks → Spend Every Stamina Point → Aim Highest Score → Rank Calculated',
    summary:
      'There is no limit on how many Produce Drinks you can use in a single turn! Target 7,000+ points (Pro) and push as high as possible — your Final Exam score directly multiplies into your final Unit Rank.',
    decisions: [
      {
        ifText: 'Holding Concentration / Motivation / Impression Drinks',
        thenText: 'Pop permanent stack Drinks on Turn 1 so they scale every turn afterward.',
      },
      {
        ifText: 'Holding Extra Card Use or Hand Reset Drinks',
        thenText: 'Save them for your biggest Main Stat burst turns near the end of the exam.',
      },
      {
        ifText: 'Bad RNG on final turn costs you 1st place',
        thenText: 'Use a Retry Ticket (1 free daily + up to 3 per run) — Finals is the best place to spend it.',
      },
    ],
    nextHint: 'Run finished! Next: Unlock True End, build Contest teams, and push Master/Legend.',
    screenshots: [
      { path: 'guide/step11_final_exam.webp', caption: 'Final Exam UI — Turn Ring, Rivals, Hand & 3 Drinks', aspect: 'portrait' },
      { path: 'guide/step12_unit_rank.webp', caption: 'Final Rank Formula — Placement + Score Brackets + Stats×2.3', aspect: 'square' },
    ],
  },
  {
    id: 'end-01-trueend',
    stepNum: 'TRUE END',
    phase: 'endgame',
    title: 'Unlocking Every Idol’s True End',
    flowLine: 'Affection Lv.9 + 1,000 Key Stat + Idol Mission → Win Finals 1st → Permanent Stat Bonus',
    summary:
      'Once unlocked, an idol’s True End permanently grants bonus stats on every future Produce run for ALL versions of that girl (even R/SR/new SSR cards!).',
    decisions: [
      {
        ifText: 'Need Affection Lv.9 + 1,000 stat',
        thenText: 'Clear the 3rd Trainer Event (900–1000 stat) and win Final Exam in 1st place.',
      },
      {
        ifText: 'Stuck on "15 SP Lessons" or "15 Consult Purchases"',
        thenText: 'Any SP room counts (even off-stat), and buying the cheapest Consult items counts toward 15.',
      },
      {
        ifText: 'Stuck on "250 Skill Cards Used"',
        thenText: 'Stack Extra Card Use cards/items and take Lessons over non-lesson rooms.',
      },
    ],
    nextHint: 'Check each girl’s exact True End mission in Tips & Tools → True End Tracker.',
    screenshots: [
      { path: 'guide/step13_true_end.webp', caption: 'True End Clear — Permanent Achievement Bonus Unlocked', aspect: 'portrait' },
    ],
  },
  {
    id: 'end-02-contest',
    stepNum: 'CONTEST',
    phase: 'endgame',
    title: 'Contest Mode Team Setup & PvP Tips',
    flowLine: 'Check Season Trend & Items → Pair 2 Same-Idol Memories → Avoid Duplicate Rainbows → Win 2/3 Slots',
    summary:
      'Contest uses 3 team slots (Free / Sense / Logic / Anomaly depending on season). Each idol combines 1 Main Memory (stats, P-Item, first half of deck) + 1 Sub Memory (second half of deck + stat boost).',
    decisions: [
      {
        ifText: 'Pairing Main + Sub Memories',
        thenText: 'Must be the same character & same Plan — avoid overlapping unique/Rainbow cards or the duplicate is dropped!',
      },
      {
        ifText: 'Picking among the 3 opponents (5 tries/day)',
        thenText: 'Long-press opponent teams to inspect their deck & P-Items; aim to win at least 2 of 3 lanes.',
      },
      {
        ifText: 'Spending Contest Coins',
        thenText: 'Prioritize the Contest Shop SSR Support Card and Rainbow Notebooks for Special Training.',
      },
    ],
    nextHint: 'Use the Calc → Contest tab to simulate seasonal lane scores.',
    screenshots: [
      { path: 'guide/step14_contest_menu.webp', caption: 'Contest Menu — Pick Opponents & Check Stage Trend', aspect: 'portrait' },
      { path: 'guide/step15_contest_slots.webp', caption: 'Slot Positions & Seasonal Contest P-Items', aspect: 'portrait' },
    ],
  },
  {
    id: 'end-03-restmeta',
    stepNum: 'REST META',
    phase: 'endgame',
    title: 'Rest Meta High-Stat Loop',
    flowLine: '2–3 Rest Stat Supports + 3–4 SP Rate Supports → Click Rest on Every Non-Lesson Turn',
    summary:
      'Rest Meta trades random Gift/Date turns for guaranteed stats on Rest while keeping your Skill Card deck ultra-thin for consistent Exam draws.',
    decisions: [
      {
        ifText: 'Standard Rest Meta route',
        thenText: 'Lesson → Study → Rest → SP Lesson → Rest → Midterm → Rest → Study → SP → Study → SP → SP → Rest/Consult → Finals.',
      },
      {
        ifText: 'Stamina is at 100% on a Rest turn',
        thenText: 'Warning: you CANNOT click Rest at full Stamina! Manage heals so you stay at least −1 Stamina before Rest turns.',
      },
      {
        ifText: 'Deck needs a key burst card or Drink before Finals',
        thenText: 'Swap the final Rest (Week 14) for Consult to fix your deck.',
      },
    ],
    nextHint: 'Filter Support Dex by "Rest Meta" to see every Rest-stat Support Card.',
    screenshots: [
      { path: 'guide/step16_rest_meta.webp', caption: 'Rest Meta Support Core (2–3 Rest + 3–4 SP Rate Up)', aspect: 'landscape' },
    ],
  },
  {
    id: 'end-04-masterlegend',
    stepNum: 'MASTER & LEGEND',
    phase: 'endgame',
    title: 'Master Mode (1800 Cap) & Hajime Legend (2800 Cap)',
    flowLine: 'Equip 3 Challenge Items → Customize Cards → Pick 1 Plan-Specific LR Card',
    summary:
      'Master Mode raises caps to 1,800 with 3 Challenge Item slots (unlocked by 1st place & S-Rank per idol). Hajime Legend raises caps to 2,800, turns every Lesson into a multi-stat lesson, and adds 1 exclusive Legend Rarity (LR) card per deck.',
    decisions: [
      {
        ifText: 'Playing Sense in Hajime Legend',
        thenText: 'Pick Flawless (consistent all-rounder), Masterpiece (Concentration burst), or Ruler of the Stage (Good Condition burst).',
      },
      {
        ifText: 'Playing Logic in Hajime Legend',
        thenText: 'Pick Ultimate Smile / I’m the Strongest! (Impression) or Strongest Performer / Excellent♪ (Motivation).',
      },
      {
        ifText: 'Playing Anomaly in Hajime Legend',
        thenText: 'Pick Supernova / Top Quality (Stance Switch) or Expert / Grand Finale (Full Power).',
      },
    ],
    nextHint: 'Check Dex → Skills (Legend LR filter) or Best Builds below for each idol’s exact LR pick.',
    screenshots: [
      { path: 'guide/step17_master_mode.webp', caption: 'Master Mode — Unlock & Equip Up to 3 Challenge Items', aspect: 'landscape' },
    ],
  },
];

export interface IdolBuildRecommendation {
  pIdol: PIdol;
  tier: TierRank | null;
  mainStat: AttrType;
  secondStat: AttrType;
  skipStat: AttrType;
  statPlanText: string;
  deckSlotSplit: string;
  recommendedSupports: Array<{ card: SupportCard; role: string; tier: TierRank | null }>;
  mustPickSkills: SkillCard[];
  recommendedLrCards: SkillCard[];
  recommendedDrinks: PDrink[];
  memoryPriorities: string[];
  examRotation: string[];
}

const ARCHETYPE_LR_IDS: Record<string, number[]> = {
  'sense:concentration': [720, 722, 830, 875],
  'sense:good': [785, 722, 786, 835],
  'logic:impression': [725, 781, 831, 853],
  'logic:motivation': [726, 724, 782, 854],
  'anomaly:fullpower': [727, 787, 829, 838],
  'anomaly:switch': [721, 788, 728, 935],
};

function getArchetypeKey(plan: PlanType, effect: string): string {
  const ef = (effect || '').toLowerCase();
  if (plan === 'Sense') {
    return ef.includes('conc') || ef.includes('focus') ? 'sense:concentration' : 'sense:good';
  }
  if (plan === 'Logic') {
    return ef.includes('impress') ? 'logic:impression' : 'logic:motivation';
  }
  if (plan === 'Anomaly') {
    return ef.includes('preserv') || ef.includes('confid') || ef.includes('strength')
      ? 'anomaly:switch'
      : 'anomaly:fullpower';
  }
  return 'sense:good';
}

const SUPPORT_RANK_SCORE = new Map<string, number>();
(['SS', 'S', 'A'] as TierRank[]).forEach((tier, ti) => {
  const base = (3 - ti) * 1000;
  (TIERS.supports.hif[tier] || []).forEach((id, idx) => {
    SUPPORT_RANK_SCORE.set(id, Math.max(SUPPORT_RANK_SCORE.get(id) || 0, base + (200 - idx)));
  });
  (TIERS.supports.legend[tier] || []).forEach((id, idx) => {
    SUPPORT_RANK_SCORE.set(id, Math.max(SUPPORT_RANK_SCORE.get(id) || 0, base + (180 - idx)));
  });
});

function pickBestSupports(
  stat: AttrType,
  plan: PlanType,
  count: number,
  exclude: Set<string>,
): SupportCard[] {
  const pool = SUPPORT_CARDS.filter(
    (s) => !exclude.has(s.id) && s.type === stat && (s.plan === 'Free' || s.plan === plan),
  );
  pool.sort((a, b) => {
    const sa =
      (SUPPORT_RANK_SCORE.get(a.id) || 0) +
      (a.plan === plan ? 260 : 0) +
      (a.metaTags.includes('SP Rate') ? 140 : 0) +
      (a.rarity === 'SSR' ? 120 : a.rarity === 'SR' ? 40 : 0);
    const sb =
      (SUPPORT_RANK_SCORE.get(b.id) || 0) +
      (b.plan === plan ? 260 : 0) +
      (b.metaTags.includes('SP Rate') ? 140 : 0) +
      (b.rarity === 'SSR' ? 120 : b.rarity === 'SR' ? 40 : 0);
    return sb - sa;
  });
  const picked = pool.slice(0, count);
  picked.forEach((c) => exclude.add(c.id));
  return picked;
}

export function buildRecommendationForPIdol(p: PIdol): IdolBuildRecommendation {
  // 1. Derive Main / Secondary / Skip stats from real growth multipliers & base stats
  const growths: Array<{ attr: AttrType; g: number; base: number }> = [
    { attr: 'Vocal', g: p.stats?.voGrowth ?? 15, base: p.stats?.vo ?? 70 },
    { attr: 'Dance', g: p.stats?.daGrowth ?? 15, base: p.stats?.da ?? 70 },
    { attr: 'Visual', g: p.stats?.viGrowth ?? 15, base: p.stats?.vi ?? 70 },
  ];
  growths.sort((a, b) => b.g - a.g || b.base - a.base);

  const mainStat = growths[0].attr;
  const secondStat = growths[1].attr;
  const skipStat = growths[2].attr;
  const isSkewed = growths[0].g - growths[1].g >= 8;

  const mainCount = isSkewed ? 4 : 3;
  const secondCount = isSkewed ? 1 : 2;
  const statPlanText = `${mainStat} +${growths[0].g}% (Main) → ${secondStat} +${growths[1].g}% (Secondary) · Skip ${skipStat} (+${growths[2].g}%)`;
  const deckSlotSplit = isSkewed
    ? `4 ${mainStat} + 1 ${secondStat} + 1 Assist / Flex`
    : `3 ${mainStat} + 2 ${secondStat} + 1 Assist / Flex`;

  // 2. Pick top-ranked real Support Cards for Main, Secondary, and Assist/Utility
  const used = new Set<string>();
  const mainSupports = pickBestSupports(mainStat, p.plan, mainCount, used).map((card, i) => ({
    card,
    role: i === 0 ? `Core ${mainStat}` : mainStat,
    tier: getSupportTier(card.id),
  }));
  const secondSupports = pickBestSupports(secondStat, p.plan, secondCount, used).map((card) => ({
    card,
    role: `2nd · ${secondStat}`,
    tier: getSupportTier(card.id),
  }));
  const assistSupports = pickBestSupports('Assist', p.plan, 1, used).map((card) => ({
    card,
    role: 'Assist / Heal',
    tier: getSupportTier(card.id),
  }));
  const recommendedSupports = [...mainSupports, ...secondSupports, ...assistSupports];

  // 3. Pick Best LR Cards & Must-Pick Produce Skill Cards matching Plan + Archetype
  const archKey = getArchetypeKey(p.plan, p.recommendedEffect);
  const lrIds = ARCHETYPE_LR_IDS[archKey] || [722, 720];
  const recommendedLrCards = lrIds
    .map((id) => BASE_SKILL_CARDS.find((c) => c.id === id))
    .filter((c): c is SkillCard => Boolean(c));

  const archTokens =
    archKey === 'sense:concentration'
      ? ['focus', 'concentration', 'good shape', 'good condition', 'uses +1']
      : archKey === 'sense:good'
      ? ['good shape', 'excellent shape', 'good condition', 'uses +1']
      : archKey === 'logic:impression'
      ? ['good impression', 'impression', 'uses +1']
      : archKey === 'logic:motivation'
      ? ['motivation', 'energy', 'shield', 'uses +1']
      : archKey === 'anomaly:switch'
      ? ['preservation', 'confidence', 'stance', 'growth', 'uses +1']
      : ['full power', 'enthusiasm', 'stance', 'uses +1'];

  const mustPickSkills = BASE_SKILL_CARDS.filter(
    (c) =>
      !c.unique &&
      c.sourceType === 'produce' &&
      c.rarity !== 'LR' &&
      (c.rarity === 'SSR' || c.rarity === 'SR') &&
      (c.plan === p.plan || c.plan === 'Free'),
  )
    .map((c) => {
      const hay = `${c.nameEn} ${c.descriptionEn}`.toLowerCase();
      let score = c.rarity === 'SSR' ? 100 : 40;
      if (c.plan === p.plan) score += 60;
      if (c.forceInitialHand) score += 25;
      score += Math.min(80, Math.round(c.contestPower / 2));
      for (const tok of archTokens) {
        if (hay.includes(tok)) score += 45;
      }
      return { c, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 6)
    .map((x) => x.c);

  // 4. Pick Best Exam P-Drinks for Plan + Archetype
  const drinkTokens =
    p.plan === 'Sense'
      ? ['uses +1', 'focus', 'good shape', 'excellent', 'extra']
      : p.plan === 'Logic'
      ? ['discard', 'draw', 'impression', 'motivation', 'energy']
      : ['full power', 'stance', 'preservation', 'confidence', 'uses +1'];

  const recommendedDrinks = P_DRINKS.filter((d) => d.plan === p.plan || d.plan === 'Free')
    .map((d) => {
      const hay = `${d.nameEn} ${d.descriptionEn}`.toLowerCase();
      let score = d.rarity === 'SSR' ? 90 : d.rarity === 'SR' ? 45 : 15;
      if (d.plan === p.plan) score += 55;
      for (const tok of drinkTokens) {
        if (hay.includes(tok)) score += 35;
      }
      return { d, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.d);

  // 5. Archetype-specific Memory & Exam Rotation tips
  const memoryPriorities: string[] = [
    `Look for ${mainStat} & ${secondStat} SP Lesson % or Stamina Recovery passives.`,
    p.plan === 'Sense'
      ? 'Inherit upgraded (+) Extra Card Use or Concentration / Good Condition starters.'
      : p.plan === 'Logic'
      ? `Inherit upgraded (+) ${p.recommendedEffect || 'Impression/Motivation'} burst appeals and draw/energy engines.`
      : 'Inherit upgraded (+) Stance-switch (Preservation ↔ Confidence) and Full Power point generators.',
    'Rent high-cost Memories from followed accounts (up to 3/day) to guarantee upgraded core cards early.',
  ];

  const examRotation: string[] =
    archKey === 'sense:concentration'
      ? [
          'Turns 1–3: Stack Concentration immediately and activate Good Condition so every appeal scales.',
          'Mid Turns: Chain Extra Card Use cards on Main Stat turns while keeping Good Condition active.',
          'Final Turns: Pop Extra Card Use / Concentration Drinks and drop Concentration-multiplied burst appeals on Main Stat turns.',
        ]
      : archKey === 'sense:good'
      ? [
          'Turns 1–3: Establish Good Condition / Excellent Shape turns early and start scoring steadily on Main Stat turns.',
          'Mid Turns: Maintain Good Condition uptime and weave Concentration buffs on weaker stat turns.',
          'Final Turns: Trigger Extra Card Use Drinks and fire high-multiplier Good Condition finishers on the closing Main Stat turns.',
        ]
      : archKey === 'logic:impression'
      ? [
          'Turns 1–5: Ignore raw damage — stack Good Impression every single turn (skip Motivation cards to avoid deck dilution).',
          'Mid Turns: Keep stacking Impression + turn-end tick buffs; save Hand-Reset (Smoothie) Drink for the burst window.',
          'Final 3 Turns: Cash out with Impression-scaling appeals on Main Stat turns; reset hand if burst cards miss.',
        ]
      : archKey === 'logic:motivation'
      ? [
          'Turns 1–5: Stack Motivation and Shield rapidly (use Mental cards on off-stat turns so Shield snowballs).',
          'Mid Turns: Build massive Shield reserves before touching Shield-consuming burst appeals.',
          'Final 3 Turns: Fire Shield-% scaling appeals on Main Stat turns; pop Hand-Reset or Motivation Drinks to double-burst.',
        ]
      : archKey === 'anomaly:switch'
      ? [
          'Turn 1: Enter Preservation immediately to cut stamina costs and buffer your Hold Deck.',
          'Mid Turns: Alternate Preservation ↔ Confidence (Strength) every turn to proc Growth stacks on your key cards.',
          'Burst Turns: Land Confidence / Double Strength on Main Stat turns and unleash grown multi-hit appeals.',
        ]
      : [
          'Turns 1–4: Rapidly stack Full Power points (target 10+) while stashing burst cards into your Hold Deck.',
          'Mid Turns: Time your 10th Full Power point so Full Power activates directly onto a Main Stat turn.',
          'Burst Turns: Unload Hold Deck + Full Power scaling finishers on boosted turns with Extra Card Use Drinks.',
        ];

  return {
    pIdol: p,
    tier: getPIdolTier(p.id),
    mainStat,
    secondStat,
    skipStat,
    statPlanText,
    deckSlotSplit,
    recommendedSupports,
    mustPickSkills,
    recommendedLrCards,
    recommendedDrinks,
    memoryPriorities,
    examRotation,
  };
}
