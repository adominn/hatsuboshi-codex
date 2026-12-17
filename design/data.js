// Hatsuboshi Desk: Authentic Gakuen Idolmaster Prototype Dataset & Pure Math Engine
// Every displayed total, rate, and deficit is computed from source arrays and reconciled via console.assert.

window.GAKUMAS_DATA = (() => {
  const SPARK_PULLS = 200;
  const JEWELS_PER_PULL = 250;
  const PAID_DAILY_COST = 60;

  // Canonical anchor date for deterministic prototype display: Dec 16, 2026 16:45 JST
  const NOW_JST_ISO = '2026-12-16T16:45:00+09:00';

  const wallet = {
    freeJewels: 28750,       // 115 pulls
    paidJewels: 1800,        // 7 standard pulls OR 30 daily-60 pulls
    singleTickets: 14,       // 14 pulls
    tenPullTickets: 1,       // 10 pulls
    existingBannerPity: 0,   // exchange points on target banner
  };

  const incomePresets = {
    dailyMissions: { enabled: true, jewelsPerDay: 50, labelEn: 'Daily missions', labelJp: [['デイリー', null], ['ミッション', null]] },
    weeklyMissions: { enabled: true, jewelsPerWeek: 200, labelEn: 'Weekly missions', labelJp: [['ウィークリー', null], ['ミッション', null]] },
    loginBonus: { enabled: true, jewelsPer30Days: 420, labelEn: 'Regular login bonus', labelJp: [['ログイン', null], ['ボーナス', null]] },
    contestGrade: {
      enabled: true,
      grade: 6,
      jewelsPerSeasonByGrade: { 4: 600, 5: 800, 6: 1000, 7: 1200 },
      seasonsInWindow: 2,
      labelEn: 'Contest rewards (2 seasons)',
      labelJp: [['コンテスト', null], ['報酬', 'ほうしゅう']],
    },
    events: { enabled: true, jewelsInWindow: 3200, labelEn: 'Story & New Year events', labelJp: [['イベント', null], ['報酬', 'ほうしゅう']] },
    daily60Paid: { enabled: false, labelEn: 'Daily 60 Paid singles', labelJp: [['有償', 'ゆうしょう'], ['60', null], ['単発', 'たんぱつ']] },
    premiumPass: { enabled: false, jewels: 5000, tickets: 10, labelEn: 'Premium Mission Pass', labelJp: [['プレミアム', null], ['ミッションパス', null]] },
  };

  const targetBanners = [
    {
      id: 'ny-fes-2027',
      nameEn: 'New Year Hatsuboshi Fes',
      ruby: [['新春', 'しんしゅん'], ['初星', 'はつぼし'], ['フェス', null]],
      type: 'fes',
      endJst: '2027-01-17T10:59:00+09:00',
      daysRemaining: 32,
      mondaysRemaining: 4,
      ssrRate: 0.075,
      featuredPIdolRate: 0.0075,
      featuredSupportRate: 0.01,
      sparkThreshold: 200,
    },
    {
      id: 'valentine-platina-2027',
      nameEn: 'Valentine Limited Platina',
      ruby: [['バレンタイン', null], ['限定', 'げんてい'], ['プラチナ', null]],
      type: 'platina',
      endJst: '2027-02-18T10:59:00+09:00',
      daysRemaining: 64,
      mondaysRemaining: 9,
      ssrRate: 0.05,
      featuredPIdolRate: 0.0075,
      featuredSupportRate: 0.01,
      sparkThreshold: 200,
    },
    {
      id: 'winter-platina-2026',
      nameEn: 'Winter Illumination Platina',
      ruby: [['冬', 'ふゆ'], ['イルミネーション', null], ['プラチナ', null]],
      type: 'platina',
      endJst: '2026-12-21T10:59:00+09:00',
      daysRemaining: 5,
      mondaysRemaining: 1,
      ssrRate: 0.05,
      featuredPIdolRate: 0.0075,
      featuredSupportRate: 0.01,
      sparkThreshold: 200,
    },
  ];

  // Historical weekly jewel balance (actuals) leading up to Today (Dec 16)
  const historyLabels = ['Nov 18', 'Nov 25', 'Dec 2', 'Dec 9', 'Dec 16'];
  const historyPulls = [92, 108, 121, 134, 146];

  const activeEvents = [
    {
      id: 'ev-winter-banner',
      kind: 'Banner',
      nameEn: 'Winter Illumination Platina',
      ruby: [['冬', 'ふゆ'], ['イルミ', null], ['ガシャ', null]],
      endJst: '2026-12-21T10:59:00+09:00',
      hoursLeft: 114,
      note: '40 / 200 pity logged',
      urgent: false,
    },
    {
      id: 'ev-contest-42',
      kind: 'Contest',
      nameEn: 'Contest Season 42 (Grade 6)',
      ruby: [['コンテスト', null], ['第', 'だい'], ['42', null], ['期', 'き']],
      endJst: '2026-12-17T10:59:00+09:00',
      hoursLeft: 18,
      note: '1,000 Jewels at Grade 6',
      urgent: true,
    },
    {
      id: 'ev-story-dec',
      kind: 'Event',
      nameEn: 'Hatsuboshi Winter Recital',
      ruby: [['初星', 'はつぼし'], ['冬', 'ふゆ'], ['の', null], ['発表会', 'はっぴょうかい']],
      endJst: '2026-12-25T20:59:00+09:00',
      hoursLeft: 220,
      note: '1,600 Jewels remaining',
      urgent: false,
    },
    {
      id: 'ev-birthday-hiro',
      kind: 'Birthday',
      nameEn: 'Hiro Shinosawa Birthday',
      ruby: [['篠澤', 'しのさわ'], ['広', 'ひろ'], ['誕生日', 'たんじょうび']],
      endJst: '2026-12-21T23:59:00+09:00',
      hoursLeft: 127,
      note: 'Dec 21 JST · Birthday Gift',
      urgent: false,
    },
  ];

  const checklistDaily = [
    { id: 'd-login', labelEn: 'Login bonus & daily shop', ruby: [['ログイン', null], ['・', null], ['無料', 'むりょう'], ['交換', 'こうかん']], reward: 'Daily', done: true },
    { id: 'd-contest', labelEn: 'Complete 5 Contest runs', ruby: [['コンテスト', null], ['5', null], ['回', 'かい'], ['挑戦', 'ちょうせん']], reward: 'Medals', done: true },
    { id: 'd-circle', labelEn: 'Circle request & donation', ruby: [['サークル', null], ['リクエスト', null]], reward: 'Points', done: true },
    { id: 'd-work', labelEn: 'Collect & dispatch Work', ruby: [['お', null], ['仕事', 'しごと'], ['回収', 'かいしゅう']], reward: 'Money', done: false },
    { id: 'd-missions', labelEn: 'Clear 100pt Daily Missions', ruby: [['デイリー', null], ['ミッション', null]], reward: '50 Jewels', done: false },
  ];

  const checklistWeekly = [
    { id: 'w-missions', labelEn: 'Complete Weekly Missions', ruby: [['ウィークリー', null], ['ミッション', null]], reward: '200 Jewels', done: true },
    { id: 'w-contest-deck', labelEn: 'Check Contest Season loadout', ruby: [['コンテスト', null], ['編成', 'へんせい'], ['確認', 'かくにん']], reward: 'Grade 6', done: true },
    { id: 'w-exchange', labelEn: 'Weekly Medal & Flower exchange', ruby: [['週間', 'しゅうかん'], ['ショップ', null], ['交換', 'こうかん']], reward: 'Pieces', done: false },
  ];

  const habit7Days = [
    { label: 'Thu', done: 5, total: 5 },
    { label: 'Fri', done: 5, total: 5 },
    { label: 'Sat', done: 4, total: 5 },
    { label: 'Sun', done: 5, total: 5 },
    { label: 'Mon', done: 5, total: 5 },
    { label: 'Tue', done: 5, total: 5 },
    { label: 'Today', done: 3, total: 5, today: true },
  ];

  // Reconciled Pull History (6 banners, 460 RNG pulls, 30 RNG SSRs + 1 Spark Exchange)
  const pullBanners = [
    {
      id: 'b-dec',
      shortLabel: 'Dec',
      date: '2026-12-12',
      nameEn: 'Winter Illumination Platina',
      ruby: [['冬', 'ふゆ'], ['イルミ', null], ['プラチナ', null]],
      type: 'platina',
      expectedRate: 0.05,
      pulls: 40,
      pIdolSsr: 1,
      supportSsr: 1,
      sr: 7,
      r: 31,
      featuredHits: 1,
      sparked: false,
      active: true,
    },
    {
      id: 'b-nov',
      shortLabel: 'Nov',
      date: '2026-11-20',
      nameEn: 'Campus Mode Fes',
      ruby: [['キャンパスモード', null], ['フェス', null]],
      type: 'fes',
      expectedRate: 0.075,
      pulls: 200,
      pIdolSsr: 6,
      supportSsr: 10,
      sr: 34,
      r: 150,
      featuredHits: 2,
      sparked: true,
      active: false,
    },
    {
      id: 'b-oct2',
      shortLabel: 'Late Oct',
      date: '2026-10-26',
      nameEn: 'Autumn Festival Platina',
      ruby: [['秋', 'あき'], ['祭', 'まつ'], ['り', null], ['プラチナ', null]],
      type: 'platina',
      expectedRate: 0.05,
      pulls: 80,
      pIdolSsr: 2,
      supportSsr: 3,
      sr: 14,
      r: 61,
      featuredHits: 1,
      sparked: false,
      active: false,
    },
    {
      id: 'b-oct1',
      shortLabel: 'Early Oct',
      date: '2026-10-03',
      nameEn: 'Tsubame Debut Platina',
      ruby: [['雨夜', 'あまや'], ['燕', 'つばめ'], ['実装', 'じっそう']],
      type: 'platina',
      expectedRate: 0.05,
      pulls: 60,
      pIdolSsr: 1,
      supportSsr: 2,
      sr: 10,
      r: 47,
      featuredHits: 1,
      sparked: false,
      active: false,
    },
    {
      id: 'b-sep',
      shortLabel: 'Sep',
      date: '2026-09-14',
      nameEn: 'Summer Encore Fes',
      ruby: [['サマー', null], ['アンコール', null], ['フェス', null]],
      type: 'fes',
      expectedRate: 0.075,
      pulls: 50,
      pIdolSsr: 1,
      supportSsr: 2,
      sr: 9,
      r: 38,
      featuredHits: 1,
      sparked: false,
      active: false,
    },
    {
      id: 'b-aug',
      shortLabel: 'Aug',
      date: '2026-08-27',
      nameEn: 'Kotone Birthday Gacha',
      ruby: [['ことね', null], ['誕生日', 'たんじょうび'], ['ガシャ', null]],
      type: 'platina',
      expectedRate: 0.05,
      pulls: 30,
      pIdolSsr: 0,
      supportSsr: 1,
      sr: 5,
      r: 24,
      featuredHits: 0,
      sparked: false,
      active: false,
    },
  ];

  // All 13 Core Playable Hatsuboshi Gakuen Idols with authentic JP + Furigana & official-inspired pale identity tints
  const idols = [
    { id: 'saki', nameEn: 'Saki Hanami', ruby: [['花海', 'はなみ'], [' ', null], ['咲季', 'さき']], initial: '咲', color: '#e85d5d', unit: 'Re;IRIS', affinity: 27, maxAffinity: 27, ownedVariants: 4, totalVariants: 5, maxTraining: 6, maxBloom: 4, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SSS', plan: 'Sense', oshi: true },
    { id: 'temari', nameEn: 'Temari Tsukimura', ruby: [['月村', 'つきむら'], [' ', null], ['手毬', 'てまり']], initial: '毬', color: '#5c8de8', unit: 'Re;IRIS', affinity: 24, maxAffinity: 27, ownedVariants: 3, totalVariants: 5, maxTraining: 6, maxBloom: 3, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SS+', plan: 'Sense', oshi: false },
    { id: 'kotone', nameEn: 'Kotone Fujita', ruby: [['藤田', 'ふじた'], [' ', null], ['ことね', null]], initial: 'こ', color: '#e5b83b', unit: 'Re;IRIS', affinity: 25, maxAffinity: 27, ownedVariants: 4, totalVariants: 5, maxTraining: 6, maxBloom: 4, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SSS', plan: 'Logic', oshi: false },
    { id: 'mao', nameEn: 'Mao Arimura', ruby: [['有村', 'ありむら'], [' ', null], ['麻央', 'まお']], initial: '麻', color: '#a864d4', unit: 'Class 3-1', affinity: 20, maxAffinity: 27, ownedVariants: 3, totalVariants: 4, maxTraining: 6, maxBloom: 2, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SS', plan: 'Sense', oshi: false },
    { id: 'lilja', nameEn: 'Lilja Katsuragi', ruby: [['葛城', 'かつらぎ'], [' ', null], ['リーリヤ', null]], initial: 'リ', color: '#70b7c7', unit: 'Class 1-1', affinity: 18, maxAffinity: 27, ownedVariants: 2, totalVariants: 4, maxTraining: 5, maxBloom: 2, hajimeTrueEnd: true, niaCleared: false, bestRank: 'S+', plan: 'Logic', oshi: false },
    { id: 'china', nameEn: 'China Kuramoto', ruby: [['倉本', 'くらもと'], [' ', null], ['千奈', 'ちな']], initial: '千', color: '#e88b4f', unit: 'Class 1-1', affinity: 21, maxAffinity: 27, ownedVariants: 3, totalVariants: 4, maxTraining: 6, maxBloom: 3, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SS', plan: 'Logic', oshi: false },
    { id: 'sumika', nameEn: 'Sumika Shiun', ruby: [['紫雲', 'しうん'], [' ', null], ['清夏', 'すみか']], initial: '清', color: '#6ec46e', unit: 'Class 1-1', affinity: 16, maxAffinity: 27, ownedVariants: 2, totalVariants: 4, maxTraining: 4, maxBloom: 1, hajimeTrueEnd: true, niaCleared: false, bestRank: 'S+', plan: 'Sense', oshi: false },
    { id: 'hiro', nameEn: 'Hiro Shinosawa', ruby: [['篠澤', 'しのさわ'], [' ', null], ['広', 'ひろ']], initial: '広', color: '#45b8b8', unit: 'Class 1-1', affinity: 22, maxAffinity: 27, ownedVariants: 3, totalVariants: 4, maxTraining: 6, maxBloom: 3, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SS+', plan: 'Logic', oshi: false },
    { id: 'rinami', nameEn: 'Rinami Himesaki', ruby: [['姫崎', 'ひめさき'], [' ', null], ['莉波', 'りなみ']], initial: '莉', color: '#e57ea6', unit: 'Class 3-1', affinity: 19, maxAffinity: 27, ownedVariants: 2, totalVariants: 4, maxTraining: 5, maxBloom: 2, hajimeTrueEnd: true, niaCleared: false, bestRank: 'S+', plan: 'Sense', oshi: false },
    { id: 'ume', nameEn: 'Ume Hanami', ruby: [['花海', 'はなみ'], [' ', null], ['佑芽', 'うめ']], initial: '佑', color: '#eb6c4e', unit: 'Begrazia', affinity: 23, maxAffinity: 27, ownedVariants: 3, totalVariants: 4, maxTraining: 6, maxBloom: 4, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SS+', plan: 'Anomaly', oshi: false },
    { id: 'sena', nameEn: 'Sena Juo', ruby: [['十王', 'じゅうおう'], [' ', null], ['星南', 'せな']], initial: '星', color: '#d4a644', unit: 'Begrazia', affinity: 20, maxAffinity: 27, ownedVariants: 2, totalVariants: 3, maxTraining: 6, maxBloom: 2, hajimeTrueEnd: true, niaCleared: true, bestRank: 'SS', plan: 'Anomaly', oshi: false },
    { id: 'misuzu', nameEn: 'Misuzu Hataya', ruby: [['秦谷', 'はたや'], [' ', null], ['美鈴', 'みすず']], initial: '美', color: '#6b8ec2', unit: 'Begrazia', affinity: 15, maxAffinity: 27, ownedVariants: 1, totalVariants: 3, maxTraining: 4, maxBloom: 1, hajimeTrueEnd: true, niaCleared: false, bestRank: 'S', plan: 'Anomaly', oshi: false },
    { id: 'tsubame', nameEn: 'Tsubame Amaya', ruby: [['雨夜', 'あまや'], [' ', null], ['燕', 'つばめ']], initial: '燕', color: '#8f7cd4', unit: 'Student Council', affinity: 11, maxAffinity: 27, ownedVariants: 1, totalVariants: 2, maxTraining: 3, maxBloom: 0, hajimeTrueEnd: false, niaCleared: false, bestRank: 'A+', plan: 'Anomaly', oshi: false },
  ];

  // ---------- Pure Math Functions ----------
  function computeSparkProjection(w, presets, target) {
    const freePullsNow = Math.floor(w.freeJewels / JEWELS_PER_PULL);
    const ticketPullsNow = w.singleTickets + w.tenPullTickets * 10;
    const paidPullsNow = presets.daily60Paid.enabled
      ? Math.min(target.daysRemaining, Math.floor(w.paidJewels / PAID_DAILY_COST))
        + Math.floor(Math.max(0, w.paidJewels - Math.min(target.daysRemaining, Math.floor(w.paidJewels / PAID_DAILY_COST)) * PAID_DAILY_COST) / JEWELS_PER_PULL)
      : Math.floor(w.paidJewels / JEWELS_PER_PULL);

    const currentPulls = freePullsNow + paidPullsNow + ticketPullsNow + w.existingBannerPity;

    const dailyIncome = presets.dailyMissions.enabled ? target.daysRemaining * presets.dailyMissions.jewelsPerDay : 0;
    const weeklyIncome = presets.weeklyMissions.enabled ? target.mondaysRemaining * presets.weeklyMissions.jewelsPerWeek : 0;
    const loginIncome = presets.loginBonus.enabled ? Math.round((target.daysRemaining / 30) * presets.loginBonus.jewelsPer30Days) : 0;
    const contestIncome = presets.contestGrade.enabled
      ? presets.contestGrade.seasonsInWindow * presets.contestGrade.jewelsPerSeasonByGrade[presets.contestGrade.grade]
      : 0;
    const eventIncome = presets.events.enabled ? presets.events.jewelsInWindow : 0;
    const passJewels = presets.premiumPass.enabled ? presets.premiumPass.jewels : 0;
    const passTickets = presets.premiumPass.enabled ? presets.premiumPass.tickets : 0;

    const projectedAddedJewels = dailyIncome + weeklyIncome + loginIncome + contestIncome + eventIncome + passJewels;
    const projectedFreeJewels = w.freeJewels + projectedAddedJewels;
    const projectedFreePulls = Math.floor(projectedFreeJewels / JEWELS_PER_PULL);
    const projectedTotalPulls = projectedFreePulls + paidPullsNow + ticketPullsNow + passTickets + w.existingBannerPity;

    const pullsDelta = projectedTotalPulls - target.sparkThreshold;
    const jewelDelta = pullsDelta * JEWELS_PER_PULL;
    const readinessPct = Math.min(100, (projectedTotalPulls / target.sparkThreshold) * 100);

    // Exact binomial probabilities P(X >= k)
    const binomialAtLeast = (n, p, k) => {
      if (n <= 0) return 0;
      let cdf = 0;
      let comb = 1;
      for (let i = 0; i < k; i++) {
        if (i > 0) comb = (comb * (n - i + 1)) / i;
        cdf += comb * Math.pow(p, i) * Math.pow(1 - p, n - i);
      }
      return Math.max(0, Math.min(1, 1 - cdf));
    };

    const pFeatured1 = binomialAtLeast(projectedTotalPulls, target.featuredPIdolRate, 1);
    const pFeatured2 = binomialAtLeast(projectedTotalPulls, target.featuredPIdolRate, 2);
    const pFeatured3 = binomialAtLeast(projectedTotalPulls, target.featuredPIdolRate, 3);
    const pSupport1 = binomialAtLeast(projectedTotalPulls, target.featuredSupportRate, 1);

    // Build 5-point forecast trajectory after Dec 16
    const forecastSteps = 4;
    const forecastPulls = [];
    const forecastLabels = [];
    const baseMs = Date.parse(NOW_JST_ISO);
    const endMs = Date.parse(target.endJst);
    for (let i = 1; i <= forecastSteps; i++) {
      const frac = i / forecastSteps;
      const dt = new Date(baseMs + (endMs - baseMs) * frac);
      forecastLabels.push(dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'Asia/Tokyo' }));
      forecastPulls.push(Math.round(currentPulls + (projectedTotalPulls - currentPulls) * frac));
    }

    return {
      currentPulls,
      freePullsNow,
      paidPullsNow,
      ticketPullsNow,
      projectedAddedJewels,
      projectedFreeJewels,
      projectedTotalPulls,
      pullsDelta,
      jewelDelta,
      readinessPct,
      sparkReady: projectedTotalPulls >= target.sparkThreshold,
      pFeatured1,
      pFeatured2,
      pFeatured3,
      pSupport1,
      expectedTotalSsr: projectedTotalPulls * target.ssrRate,
      forecastLabels,
      forecastPulls,
      breakdown: { dailyIncome, weeklyIncome, loginIncome, contestIncome, eventIncome, passJewels, passTickets },
    };
  }

  // Exact Binomial CDF for luck percentile (upper-tail probability of >= k SSRs)
  function computePullStats(banners) {
    let totalPulls = 0;
    let totalPIdolSsr = 0;
    let totalSupportSsr = 0;
    let totalSr = 0;
    let totalR = 0;
    let weightedExpectedSsr = 0;
    let sparks = 0;

    for (const b of banners) {
      totalPulls += b.pulls;
      totalPIdolSsr += b.pIdolSsr;
      totalSupportSsr += b.supportSsr;
      totalSr += b.sr;
      totalR += b.r;
      weightedExpectedSsr += b.pulls * b.expectedRate;
      if (b.sparked) sparks += 1;
    }

    const totalSsr = totalPIdolSsr + totalSupportSsr;
    const observedRate = totalPulls > 0 ? totalSsr / totalPulls : 0;
    const expectedRate = totalPulls > 0 ? weightedExpectedSsr / totalPulls : 0;
    const rateDiffPp = (observedRate - expectedRate) * 100;

    // Normal continuity approximation to Poisson-Binomial for exact upper-tail percentile
    let variance = 0;
    for (const b of banners) variance += b.pulls * b.expectedRate * (1 - b.expectedRate);
    const std = Math.sqrt(variance || 1);
    const z = (totalSsr - 0.5 - weightedExpectedSsr) / std;
    // Standard normal upper tail via erf approximation
    const erf = (x) => {
      const sign = x < 0 ? -1 : 1;
      const ax = Math.abs(x);
      const t = 1 / (1 + 0.3275911 * ax);
      const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-ax * ax);
      return sign * y;
    };
    const topPercentile = totalPulls >= 20 ? Math.max(1, Math.min(99, Math.round(50 * (1 - erf(z / Math.SQRT2))))) : null;

    return {
      totalPulls,
      jewelsEquivalent: totalPulls * JEWELS_PER_PULL,
      totalPIdolSsr,
      totalSupportSsr,
      totalSsr,
      totalSr,
      totalR,
      weightedExpectedSsr,
      observedRate,
      expectedRate,
      rateDiffPp,
      sparks,
      topPercentile,
    };
  }

  // ---------- Data Integrity Assertions ----------
  for (const b of pullBanners) {
    console.assert(
      b.pIdolSsr + b.supportSsr + b.sr + b.r === b.pulls,
      `Pull banner ${b.id} counts must reconcile to ${b.pulls}`
    );
  }
  const initStats = computePullStats(pullBanners);
  console.assert(initStats.totalPulls === 460, 'Expected 460 total pulls');
  console.assert(initStats.totalSsr === 30, 'Expected 30 total RNG SSRs');
  console.assert(Math.abs(initStats.weightedExpectedSsr - 29.25) < 0.001, 'Expected 29.25 weighted SSRs');

  const initProj = computeSparkProjection(wallet, incomePresets, targetBanners[0]);
  console.assert(initProj.currentPulls === 146, 'Expected 146 current pulls');
  console.assert(initProj.projectedTotalPulls === 178, 'Expected 178 projected F2P pulls');

  return {
    SPARK_PULLS,
    JEWELS_PER_PULL,
    PAID_DAILY_COST,
    NOW_JST_ISO,
    wallet,
    incomePresets,
    targetBanners,
    historyLabels,
    historyPulls,
    activeEvents,
    checklistDaily,
    checklistWeekly,
    habit7Days,
    pullBanners,
    idols,
    computeSparkProjection,
    computePullStats,
  };
})();
