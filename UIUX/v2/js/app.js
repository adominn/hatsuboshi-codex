// Hatsuboshi Codex — UI/UX v2 Complete 390dp Interactive Phone Controller
(() => {
  const DB = window.GAKUMAS_DB;
  const CALC = window.GAKUMAS_CALC;

  const state = {
    // Settings (Player-facing inside Settings page!)
    theme: 'light',            // 'light' | 'dark'
    oshi: 'hatsuboshi',        // 'hatsuboshi' | 'saki' | 'temari' | 'kotone' | 'hiro' | 'tsubame' | 'sena'
    lang: 'both',              // 'en' | 'ruby' | 'both'
    furigana: true,
    romajiSearch: true,
    timezone: 'local',         // 'local' | 'jst'
    plv: 38,                   // Producer Level (auto-highlights unlocked/locked skill cards!)
    defaultScenario: 'hajime', // 'hajime' | 'nia' | 'hif'
    cacheCleared: false,
    syncMsg: 'Up to date · Catalog v2026.12.17',

    // Navigation
    tab: 'home',               // 'home' | 'dex' | 'calc' | 'events' | 'tools'
    routeStack: [],            // [{ name: 'pIdol'|'support'|'skill'|'event'|'banner'|'settings', id }]
    sheet: null,               // null | 'idolFilter' | 'supportFilter' | 'comparePickA' | 'comparePickB' | 'deckPinner'

    // Home
    homeQuery: '',

    // Dex sub-tab & filters
    dexSub: 'pidols',          // 'pidols' | 'supports' | 'skills' | 'items' | 'drinks' | 'challenge'
    idolQuery: '',
    idolView: 'grid',
    idolPlan: 'All',
    idolRarity: 'All',
    idolAvail: 'All',
    idolFilterId: 'All',
    pIdolStLv: 3,              // Special Training Lv.0-6
    pIdolBloomLb: 2,           // Talent Bloom LB0-4
    trueEndChecks: { 'saki:0': true, 'saki:1': true, 'saki:2': false },

    supQuery: '',
    supType: 'All',
    supPlan: 'All',
    supMeta: 'All',
    supLb: 2,

    skillQuery: '',
    skillCat: 'All',           // 'All' | 'Active' | 'Mental' | 'LR'
    skillKeyword: 'all',
    skillMode: 'base',         // 'base' | 'plus' | 'custom'
    selectedCustoms: {},       // { [skillId]: ['c1', ...] }

    drinkPlan: 'All',
    challengeVariant: { 'ch-gripper': 'original', 'ch-heels': 'red', 'ch-ball': 'purple' },

    // Calc sub-tab & calculator inputs
    calcSub: 'rank',           // 'rank' | 'lesson' | 'memory' | 'contest'
    rankScenario: 'hajime',    // 'hajime' | 'nia' | 'hif'
    hajimeDiff: 'master',      // 'regular' | 'pro' | 'master' | 'legend'
    hajimePlace: 1,
    hajimeVo: 1520,
    hajimeDa: 1240,
    hajimeVi: 960,
    hajimeMidterm: 38000,
    hajimeActual: 26500,

    niaDiff: 'master',
    niaStage: 'finale',
    niaVo: 2150,
    niaDa: 1780,
    niaVi: 1420,
    niaVotes: 108000,
    niaAffection: 20,

    hifVo: 2680,
    hifDa: 2240,
    hifVi: 1920,
    hifPreStar: 890,
    hifR1: 980000,
    hifR2: 1420000,

    lessonDiff: 'master',
    lessonBonus: 42.5,
    lessonChallenge: 10,

    memRank: 'S+',
    memPoolIds: ['sk-national-idol', 'sk-charming-eye', 'sk-presence', 'sk-lr-kingly', 'sk-rainbow-dream', 'sk-sup-encore'],
    memTargetIds: ['sk-national-idol', 'sk-charming-eye'],

    contestSlotIdx: 0,         // Index into Season 42 slots
    simVo: 1650,
    simDa: 1380,
    simVi: 960,
    simStam: 42,
    simCustoms: 2,

    // Events sub-tab
    eventsSub: 'events',       // 'events' | 'banners' | 'contest' | 'road'
    eventStatus: 'current',
    bannerType: 'All',
    roadIdol: 'saki',

    // Tools sub-tab
    toolsSub: 'compare',       // 'compare' | 'choices' | 'memories' | 'glossary'
    cmpA: 'sup-asari-tea',
    cmpB: 'sup-rest-naps',
    cmpLbA: 0,
    cmpLbB: 4,
    choiceQuery: '',
    choiceOnlyDeck: true,
    pinnedDeck: ['p-saki-cm', 'sup-asari-tea', 'sup-rooftop-dance'],
    glossaryQuery: '',
    favorites: ['p-saki-cm', 'sup-asari-tea'],
  };

  // URL Deep-Linking for review & automated screenshot capture
  const q = new URLSearchParams(location.search);
  if (['light', 'dark'].includes(q.get('theme'))) state.theme = q.get('theme');
  if (DB.oshiThemes.some((o) => o.id === q.get('oshi'))) state.oshi = q.get('oshi');
  if (['en', 'ruby', 'both'].includes(q.get('lang'))) state.lang = q.get('lang');
  if (['home', 'dex', 'calc', 'events', 'tools'].includes(q.get('tab'))) state.tab = q.get('tab');
  if (q.get('sub')) {
    const s = q.get('sub');
    if (state.tab === 'dex') state.dexSub = s;
    if (state.tab === 'calc') state.calcSub = s;
    if (state.tab === 'events') state.eventsSub = s;
    if (state.tab === 'tools') state.toolsSub = s;
  }
  if (q.get('scenario')) state.rankScenario = q.get('scenario');
  if (q.get('diff')) state.hajimeDiff = q.get('diff');
  if (q.get('screen')) {
    const [name, id] = q.get('screen').split(':');
    state.routeStack = [{ name, id: id || null }];
  }

  // Helpers
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n).toLocaleString('en-US');
  const rubyHtml = (segs) => segs.map(([b, r]) => (r ? `<ruby>${esc(b)}<rt>${esc(r)}</rt></ruby>` : esc(b))).join('');
  const labelText = (en, segs, compact = false) => {
    if (state.lang === 'en') return esc(en);
    if (state.lang === 'ruby') return `<span class="ruby-text jp">${rubyHtml(segs)}</span>`;
    return compact ? esc(en) : `<span>${esc(en)}</span><span class="ruby-sub ruby-text jp">${rubyHtml(segs)}</span>`;
  };
  const planClass = (p) => (p || 'muted').toLowerCase();
  const attrClass = (t) => ({ Vocal: 'vo', Dance: 'da', Visual: 'vi', Assist: 'as' }[t] || 'muted');
  const rarityClass = (r) => ({ LR: 'lr', SSR: 'ssr', SR: 'sr', R: 'r' }[r] || 'muted');
  const rankTierClass = (r) => {
    if (r.startsWith('S5') || r.startsWith('S4')) return 'tier-s5';
    if (r.startsWith('SSS')) return 'tier-sss';
    if (r.startsWith('SS')) return 'tier-ss';
    if (r.startsWith('S')) return 'tier-s';
    return 'tier-a';
  };

  const STAR_SVG = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/></svg>`;
  const BACK_SVG = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 5L7.5 10l5 5"/></svg>`;
  const GEAR_SVG = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.08a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.08a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`;
  const GRID_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>`;
  const LIST_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 4h10M3 8h10M3 12h10"/></svg>`;
  const HEART_SVG = `<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 17.2l-1.2-1.1C4.5 12.2 2 9.9 2 6.9 2 4.6 3.8 2.8 6.1 2.8c1.3 0 2.6.6 3.4 1.6h1c.8-1 2.1-1.6 3.4-1.6C16.2 2.8 18 4.6 18 6.9c0 3-2.5 5.3-6.8 9.2L10 17.2z"/></svg>`;

  const ATTR_SVGS = {
    Vocal: `<svg class="attr-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="5.5" y="1.8" width="5" height="7.4" rx="2.5"/><path d="M3.2 7.5a4.8 4.8 0 0 0 9.6 0M8 12.3v2.2M5.5 14.5h5"/></svg>`,
    Dance: `<svg class="attr-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 11.5h11l-1-3-3.5-.8-2-3.2L4 7.5l-1.5 4z"/><path d="M9.5 4.2l2.5-1.5M10.5 6l3-.8"/></svg>`,
    Visual: `<svg class="attr-svg" viewBox="0 0 16 16" fill="currentColor"><path d="M8 1.2l1.6 4.8L14.5 8l-4.9 2L8 14.8 6.4 10 1.5 8l4.9-2L8 1.2z"/></svg>`,
    Assist: `<svg class="attr-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="8" cy="8" r="5.5"/><path d="M8 5.2v5.6M5.2 8h5.6"/></svg>`,
  };

  function planLogoHtml(plan, iconOnly = false) {
    const key = ({ Sense: 'sense', Logic: 'logic', Anomaly: 'anomaly', Free: 'free' })[plan] || 'free';
    if (iconOnly) {
      return `<span class="plan-badge icon-only" title="${esc(plan)}"><img class="plan-logo" src="assets/plans/${key}.png" alt="${esc(plan)}"></span>`;
    }
    return `<span class="plan-badge" title="${esc(plan)}"><img class="plan-logo" src="assets/plans/${key}.png" alt=""><span>${esc(plan)}</span></span>`;
  }

  function rarityBadgeHtml(rarity, lg = false) {
    if (rarity === 'LR') {
      return `<span class="tag lr" style="${lg ? 'height:22px;padding:0 9px;font-size:11.5px' : ''}">LR</span>`;
    }
    if (['SSR', 'SR', 'R'].includes(rarity)) {
      return `<img class="${lg ? 'rarity-img-lg' : 'rarity-img'}" src="assets/rarities/${rarity}.png" alt="${rarity}">`;
    }
    return `<span class="tag muted">${esc(rarity)}</span>`;
  }

  const RANK_PNG_SET = new Set(['S5', 'S4+', 'S4', 'SSS+', 'SSS', 'SS+', 'SS', 'S+', 'S', 'A+', 'A', 'B+', 'B']);
  function rankEmblemHtml(rank, size = 'sm') {
    if (RANK_PNG_SET.has(rank)) {
      const cls = size === 'lg' ? 'rank-emblem-lg' : size === 'md' ? 'rank-emblem-md' : 'rank-emblem-sm';
      return `<img class="${cls}" src="assets/ranks/${encodeURIComponent(rank)}.png" alt="Rank ${esc(rank)}">`;
    }
    return `<span class="rank-pill ${rankTierClass(rank)}">${esc(rank)}</span>`;
  }

  function attrBadgeHtml(type) {
    return `<span class="tag ${attrClass(type)} attr-tag">${ATTR_SVGS[type] || ''}${esc(type)}</span>`;
  }

  function idolFaceHtml(idolId, size = 36) {
    const idl = DB.idolById[idolId];
    return `<img class="idol-face-img" style="width:${size}px;height:${size}px;border-color:${idl ? idl.color : 'var(--border-hairline)'}" src="assets/idols/${idolId}.png" alt="${idl ? esc(idl.en) : ''}">`;
  }

  function entityThumbHtml(folder, id, rarity = '', lg = false, extra = '') {
    const rCls = rarity === 'SSR' ? 'is-ssr' : rarity === 'LR' ? 'is-lr' : rarity === 'SR' ? 'is-sr' : '';
    return `<img class="${lg ? 'entity-thumb-lg' : 'entity-thumb'} ${rCls} ${extra}" src="assets/${folder}/${id}.png" alt="">`;
  }

  function pushRoute(name, id = null) {
    state.routeStack.push({ name, id });
    state.sheet = null;
    render();
    document.getElementById('phone-scroll').scrollTop = 0;
  }

  function popRoute() {
    state.routeStack.pop();
    state.sheet = null;
    render();
    document.getElementById('phone-scroll').scrollTop = 0;
  }

  function switchTab(tab, sub = null) {
    state.tab = tab;
    if (sub) {
      if (tab === 'dex') state.dexSub = sub;
      if (tab === 'calc') state.calcSub = sub;
      if (tab === 'events') state.eventsSub = sub;
      if (tab === 'tools') state.toolsSub = sub;
    }
    state.routeStack = [];
    state.sheet = null;
    render();
    document.getElementById('phone-scroll').scrollTop = 0;
  }

  function settingsBtnHtml() {
    return `<button class="p-icon-btn" type="button" data-push="settings" aria-label="Settings">${GEAR_SVG}</button>`;
  }

  // ==================== 1. HOME HUB ====================
  function renderHome() {
    const qStr = state.homeQuery.trim().toLowerCase();
    const liveItems = [
      ...DB.events.filter((e) => e.status === 'current').map((e) => ({ kind: 'event', id: e.id, title: e.nameEn, ruby: e.ruby, sub: e.type, badge: e.badge, accent: e.accent })),
      ...DB.banners.filter((b) => b.status === 'current').map((b) => ({ kind: 'banner', id: b.id, title: b.nameEn, ruby: b.ruby, sub: b.rate, badge: b.badge, accent: b.accent })),
    ];
    const tzLabel = state.timezone === 'jst' ? 'JST · Reset 05:00' : 'Local · Reset 04:00';

    let searchHtml = '';
    if (qStr) {
      const mP = DB.pIdols.filter((p) => p.titleEn.toLowerCase().includes(qStr) || DB.idolById[p.idolId].en.toLowerCase().includes(qStr) || p.plan.toLowerCase().includes(qStr));
      const mS = DB.supportCards.filter((s) => s.nameEn.toLowerCase().includes(qStr) || s.metaTags.some((t) => t.toLowerCase().includes(qStr)));
      const mK = DB.skillCards.filter((k) => k.nameEn.toLowerCase().includes(qStr) || k.keywords.some((kw) => kw.includes(qStr)) || k.base.toLowerCase().includes(qStr));
      const mD = DB.pDrinks.filter((d) => d.nameEn.toLowerCase().includes(qStr) || d.effect.toLowerCase().includes(qStr));
      const mG = DB.glossary.filter((g) => g.title.toLowerCase().includes(qStr) || g.body.toLowerCase().includes(qStr));
      const total = mP.length + mS.length + mK.length + mD.length + mG.length;
      searchHtml = `
        <div class="p-card-tight">
          <div style="padding:9px 12px;border-bottom:1px solid var(--border-hairline);font-size:11.5px;font-weight:700;color:var(--text-muted)">
            ${total} matches for "${esc(state.homeQuery)}"
          </div>
          ${mP.slice(0, 3).map((p) => {
            const idol = DB.idolById[p.idolId];
            return `<button class="row-item" type="button" data-push="pIdol:${p.id}"><span class="idol-avatar" style="background:${idol.color}22;color:${idol.color}">${idol.ch}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:12.5px">${esc(p.titleEn)}</strong><span class="app-screen-sub">${esc(idol.en)} · ${p.plan}</span></span><span class="tag ssr">P-Idol</span></button>`;
          }).join('')}
          ${mS.slice(0, 2).map((s) => `<button class="row-item" type="button" data-push="support:${s.id}"><span class="idol-avatar" style="background:var(--${attrClass(s.type)}-tint);color:var(--${attrClass(s.type)}-ink)">${s.attrCode}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:12.5px">${esc(s.nameEn)}</strong><span class="app-screen-sub">${s.metaTags.join(' · ')}</span></span><span class="tag ${attrClass(s.type)}">Support</span></button>`).join('')}
          ${mK.slice(0, 3).map((k) => `<button class="row-item" type="button" data-push="skill:${k.id}"><span style="flex:1;min-width:0"><strong style="display:block;font-size:12.5px">${esc(k.nameEn)}</strong><span class="app-screen-sub">${k.plan} · ${k.category} · Cost ${k.contestPower}</span></span><span class="tag ${rarityClass(k.rarity)}">${k.rarity}</span></button>`).join('')}
          ${mD.slice(0, 2).map((d) => `<button class="row-item" type="button" data-jump-sub="dex:drinks"><span style="flex:1;min-width:0"><strong style="display:block;font-size:12.5px">${esc(d.nameEn)}</strong><span class="app-screen-sub">${d.effect}</span></span><span class="tag as">Drink</span></button>`).join('')}
          ${mG.slice(0, 2).map((g) => `<button class="row-item" type="button" data-jump-sub="tools:glossary"><span style="flex:1;min-width:0"><strong style="display:block;font-size:12.5px">${esc(g.title)}</strong><span class="app-screen-sub">${g.cat} Guide</span></span><span class="tag brand">Guide</span></button>`).join('')}
          ${!total ? `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:12px">Try "Legend", "Rest", "Oolong", "Tsubame", or "Anomaly".</div>` : ''}
        </div>
      `;
    }

    return `
      <div class="app-top">
        <div class="app-brand-row">
          <span class="hatsuboshi-badge">${STAR_SVG}</span>
          <div>
            <div class="app-screen-title">Hatsuboshi Codex</div>
            <div class="app-screen-sub num">PLv.${state.plv} · ${tzLabel}</div>
          </div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <button class="p-chip" type="button" data-cycle-lang>${state.lang === 'en' ? 'EN' : state.lang === 'ruby' ? 'JP' : 'EN/JP'}</button>
          ${settingsBtnHtml()}
        </div>
      </div>

      <input class="p-search" type="search" placeholder="Search idols, LR cards, drinks, Rest Meta..." value="${esc(state.homeQuery)}" data-input="homeQuery" aria-label="Global search">

      ${searchHtml || `
        <div class="p-sec-head">
          <span class="p-sec-title">Live Now</span>
          <button class="p-link" type="button" data-tab="events">Events &amp; Contest</button>
        </div>
        <div class="live-rail">
          ${liveItems.map((it) => `
            <button class="live-card" type="button" data-push="${it.kind}:${it.id}">
              <div class="live-card-art" style="background:linear-gradient(135deg, ${it.accent}24, ${it.accent}0c);border-bottom:2px solid ${it.accent}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span class="tag" style="background:${it.accent};color:#fff">${esc(it.sub)}</span>
                  <span class="tag warn">${esc(it.badge)}</span>
                </div>
                <strong style="font-size:12.5px;line-height:1.25">${esc(it.title)}</strong>
              </div>
              <div class="live-card-body">
                <div class="ruby-text jp" style="font-size:11px;color:var(--text-secondary)">${state.lang === 'en' ? 'Tap for stages, trends &amp; cards' : rubyHtml(it.ruby)}</div>
              </div>
            </button>
          `).join('')}
        </div>

        <div class="p-sec-head">
          <span class="p-sec-title">Quick Launch</span>
        </div>
        <div class="explore-grid">
          <button class="explore-tile" type="button" data-jump-sub="calc:rank">
            <div class="explore-tile-top"><span>Rank Calculator</span><span class="tag brand">gktools</span></div>
            <span class="explore-tile-sub">Hajime, Legend, N.I.A &amp; H.I.F</span>
          </button>
          <button class="explore-tile" type="button" data-jump-sub="calc:memory">
            <div class="explore-tile-top"><span>Memory Odds</span><span class="tag lr">Lottery</span></div>
            <span class="explore-tile-sub">Exact skill card roll % &amp; cost</span>
          </button>
          <button class="explore-tile" type="button" data-jump-sub="dex:pidols">
            <div class="explore-tile-top"><span>Full Dex</span><span class="tag ssr">6 Tabs</span></div>
            <span class="explore-tile-sub">Idols, Supports, LR, Drinks, Challenge</span>
          </button>
          <button class="explore-tile" type="button" data-jump-sub="events:contest">
            <div class="explore-tile-top"><span>Contest &amp; Road</span><span class="tag vo">S42</span></div>
            <span class="explore-tile-sub">3-slot trends, items &amp; stages</span>
          </button>
          <button class="explore-tile" type="button" data-jump-sub="tools:choices">
            <div class="explore-tile-top"><span>Event Helper</span><span class="tag as">Deck Pin</span></div>
            <span class="explore-tile-sub">Produce &amp; support outcomes</span>
          </button>
          <button class="explore-tile" type="button" data-jump-sub="tools:glossary">
            <div class="explore-tile-top"><span>PlayRun Guide</span><span class="tag anomaly">Meta</span></div>
            <span class="explore-tile-sub">Stances, Rest Meta &amp; True End</span>
          </button>
        </div>

        <div class="p-sec-head">
          <span class="p-sec-title">Featured &amp; Legend Highlights</span>
          <button class="p-link" type="button" data-jump-sub="dex:skills">All Skills</button>
        </div>
        <div class="p-card-tight">
          <button class="row-item" type="button" data-push="pIdol:p-tsubame-pride">
            ${idolFaceHtml('tsubame', 40)}
            <span style="flex:1;min-width:0">
              <strong style="display:block;font-size:12.5px">Campus Mode!! Tsubame</strong>
              <span class="app-screen-sub">Special Training Lv0–6 &amp; True End</span>
            </span>
            <span style="display:flex;align-items:center;gap:5px">${planLogoHtml('Anomaly', true)}${rarityBadgeHtml('SSR')}</span>
          </button>
          <button class="row-item" type="button" data-push="skill:sk-lr-topquality">
            ${entityThumbHtml('skills', 'sk-lr-topquality', 'LR', false)}
            <span style="flex:1;min-width:0">
              <strong style="display:block;font-size:12.5px">Top Quality (Legend Exclusive)</strong>
              <span class="app-screen-sub">Customizations &amp; Enthusiasm</span>
            </span>
            <span style="display:flex;align-items:center;gap:5px">${planLogoHtml('Anomaly', true)}${rarityBadgeHtml('LR')}</span>
          </button>
          <button class="row-item" type="button" data-push="support:sup-rest-naps">
            ${entityThumbHtml('drinks', 'dr-oolong', 'SSR', false)}
            <span style="flex:1;min-width:0">
              <strong style="display:block;font-size:12.5px">Afternoon Dormitory Nap</strong>
              <span class="app-screen-sub">Rest Meta · Visual +38 on Rest (LB4)</span>
            </span>
            <span style="display:flex;align-items:center;gap:5px">${attrBadgeHtml('Visual')}</span>
          </button>
        </div>
      `}
    `;
  }

  // ==================== 2. FULL DEX TAB ====================
  function renderDex() {
    const subs = [
      { id: 'pidols', label: 'P-Idols' },
      { id: 'supports', label: 'Supports' },
      { id: 'skills', label: 'Skills' },
      { id: 'items', label: 'P-Items' },
      { id: 'drinks', label: 'P-Drinks' },
      { id: 'challenge', label: 'Challenge' },
    ];

    let body = '';
    if (state.dexSub === 'pidols') body = renderDexPIdols();
    else if (state.dexSub === 'supports') body = renderDexSupports();
    else if (state.dexSub === 'skills') body = renderDexSkills();
    else if (state.dexSub === 'items') body = renderDexPItems();
    else if (state.dexSub === 'drinks') body = renderDexDrinks();
    else body = renderDexChallenge();

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">Hatsuboshi Dex</div>
          <div class="app-screen-sub">Complete Gakumas Encyclopedia</div>
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          ${state.dexSub === 'pidols' ? `<button class="p-icon-btn" type="button" data-toggle-idol-view aria-label="Toggle layout">${state.idolView === 'grid' ? LIST_SVG : GRID_SVG}</button>` : ''}
          ${settingsBtnHtml()}
        </div>
      </div>

      <div class="chip-scroll">
        ${subs.map((s) => `<button class="p-chip ${state.dexSub === s.id ? 'active' : ''}" type="button" data-set="dexSub:${s.id}">${s.label}</button>`).join('')}
      </div>

      ${body}
    `;
  }

  function renderDexPIdols() {
    const qStr = state.idolQuery.trim().toLowerCase();
    const filtered = DB.pIdols.filter((p) => {
      const idol = DB.idolById[p.idolId];
      if (state.idolPlan !== 'All' && p.plan !== state.idolPlan) return false;
      if (state.idolAvail !== 'All' && p.availability !== state.idolAvail) return false;
      if (state.idolFilterId !== 'All' && p.idolId !== state.idolFilterId) return false;
      if (qStr && !(p.titleEn.toLowerCase().includes(qStr) || idol.en.toLowerCase().includes(qStr) || p.archetype.toLowerCase().includes(qStr))) return false;
      return true;
    });
    const activeCount = [state.idolPlan, state.idolAvail, state.idolFilterId].filter((v) => v !== 'All').length;

    return `
      <div class="search-row">
        <input class="p-search" type="search" placeholder="Search P-Idol, character, archetype..." value="${esc(state.idolQuery)}" data-input="idolQuery">
        <button class="p-filter-btn ${activeCount ? 'has-active' : ''}" type="button" data-open-sheet="idolFilter">Filter${activeCount ? ` (${activeCount})` : ''} ▾</button>
      </div>
      <div class="chip-scroll">
        <button class="p-chip ${state.idolPlan === 'All' ? 'active' : ''}" type="button" data-set="idolPlan:All">All</button>
        ${['Sense', 'Logic', 'Anomaly'].map((pl) => `<button class="p-chip ${state.idolPlan === pl ? 'active' : ''}" type="button" data-set="idolPlan:${pl}"><img class="plan-logo" src="assets/plans/${pl.toLowerCase()}.png" alt="">${pl}</button>`).join('')}
        ${['Fes', 'Limited', 'Permanent'].map((av) => `<button class="p-chip ${state.idolAvail === av ? 'active' : ''}" type="button" data-set="idolAvail:${state.idolAvail === av ? 'All' : av}">${av}</button>`).join('')}
      </div>
      ${state.idolView === 'grid' ? `
        <div class="card-grid-2">
          ${filtered.map((p) => {
            const idol = DB.idolById[p.idolId];
            return `
              <button class="gacha-card ${p.rarity === 'SSR' ? 'is-ssr' : ''}" type="button" data-push="pIdol:${p.id}">
                <div class="pidol-card-stage" style="background:linear-gradient(145deg, ${idol.color}2a, ${idol.color}0a);border-bottom:2.5px solid ${idol.color}">
                  <img class="pidol-portrait-img" src="assets/pidols/${p.id}.png" alt="${esc(p.titleEn)}">
                  <div class="card-art-top" style="z-index:2">
                    ${rarityBadgeHtml(p.rarity)}
                    ${planLogoHtml(p.plan, true)}
                  </div>
                  <div class="card-art-id" style="z-index:2;padding-bottom:7px">
                    ${attrBadgeHtml(p.specialty)}
                  </div>
                </div>
                <div class="card-tile-body">
                  <div class="card-tile-title">${esc(p.titleEn)}</div>
                  <div class="card-tile-sub">${labelText(idol.en, idol.ruby, true)} · ${esc(p.archetype)}</div>
                </div>
              </button>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="p-card-tight">
          ${filtered.map((p) => {
            const idol = DB.idolById[p.idolId];
            return `
              <button class="row-item" type="button" data-push="pIdol:${p.id}">
                ${idolFaceHtml(p.idolId, 40)}
                <span style="flex:1;min-width:0">
                  <strong style="display:block;font-size:12.5px">${esc(p.titleEn)}</strong>
                  <span class="app-screen-sub">${esc(idol.en)} · ${esc(p.archetype)}</span>
                </span>
                <span style="display:flex;align-items:center;gap:5px">${planLogoHtml(p.plan, true)}${rarityBadgeHtml(p.rarity)}</span>
              </button>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  function renderDexSupports() {
    const qStr = state.supQuery.trim().toLowerCase();
    const filtered = DB.supportCards.filter((s) => {
      if (state.supType !== 'All' && s.type !== state.supType) return false;
      if (state.supMeta !== 'All' && !s.metaTags.includes(state.supMeta)) return false;
      if (qStr && !s.nameEn.toLowerCase().includes(qStr)) return false;
      return true;
    });
    return `
      <div class="search-row">
        <input class="p-search" type="search" placeholder="Search support card..." value="${esc(state.supQuery)}" data-input="supQuery">
        <button class="p-filter-btn" type="button" data-jump-sub="tools:compare">Compare</button>
      </div>
      <div class="chip-scroll">
        ${['All', 'Vocal', 'Dance', 'Visual', 'Assist'].map((tp) => `<button class="p-chip ${state.supType === tp ? 'active' : ''}" type="button" data-set="supType:${tp}">${tp}</button>`).join('')}
      </div>
      <div class="chip-scroll">
        ${['All', 'Rest Meta', 'SP Rate', 'P-Point / Shop', 'Card Deletion'].map((mt) => `<button class="p-chip ${state.supMeta === mt ? 'active' : ''}" type="button" data-set="supMeta:${mt}">${mt}</button>`).join('')}
      </div>
      <div class="card-grid-2">
        ${filtered.map((s) => {
          const ac = attrClass(s.type);
          return `
            <button class="gacha-card ${s.rarity === 'SSR' ? 'is-ssr' : ''}" type="button" data-push="support:${s.id}">
              <div class="card-art-slot" style="background:var(--${ac}-tint);border-bottom:2.5px solid var(--${ac})">
                <span class="card-art-crest" style="color:var(--${ac})">${s.attrCode}</span>
                <div class="card-art-top">
                  ${rarityBadgeHtml(s.rarity)}
                  ${planLogoHtml(s.plan, true)}
                </div>
                <div class="card-art-id">
                  ${attrBadgeHtml(s.type)}
                  <span style="font-size:10.5px;font-weight:700;color:var(--${ac}-ink)" class="num">+${s.scaling.spLessonRate[4]}% SP</span>
                </div>
              </div>
              <div class="card-tile-body">
                <div class="card-tile-title">${esc(s.nameEn)}</div>
                <div class="card-tile-sub">${s.metaTags.join(' · ')}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderDexSkills() {
    const qStr = state.skillQuery.trim().toLowerCase();
    const list = DB.skillCards.filter((x) => {
      if (state.skillCat === 'LR' && x.rarity !== 'LR') return false;
      if (['Active', 'Mental'].includes(state.skillCat) && x.category !== state.skillCat) return false;
      if (state.skillKeyword !== 'all' && !x.keywords.includes(state.skillKeyword)) return false;
      if (qStr && !(x.nameEn.toLowerCase().includes(qStr) || x.base.toLowerCase().includes(qStr) || x.keywords.some((k) => k.includes(qStr)))) return false;
      return true;
    });
    const keywords = [
      { id: 'all', en: 'All' },
      { id: 'kouchou', en: 'Good Cond.' },
      { id: 'zekkouchou', en: 'Great Cond.' },
      { id: 'shuchu', en: 'Conc.' },
      { id: 'kouinshou', en: 'Impression' },
      { id: 'yaruki', en: 'Motivation' },
      { id: 'onzon', en: 'Preserv.' },
      { id: 'zenryoku', en: 'Full Power' },
      { id: 'netsui', en: 'Enthusiasm' },
    ];

    return `
      <div class="p-seg">
        ${['All', 'Active', 'Mental', 'LR'].map((c) => `<button type="button" class="${state.skillCat === c ? 'active' : ''}" data-set="skillCat:${c}">${c === 'LR' ? 'Legend LR' : c}</button>`).join('')}
      </div>
      <input class="p-search" type="search" placeholder="Search card, effect, or Romaji (e.g. zekkouchou)..." value="${esc(state.skillQuery)}" data-input="skillQuery">
      <div class="chip-scroll">
        ${keywords.map((kw) => `<button class="p-chip ${state.skillKeyword === kw.id ? 'active' : ''}" type="button" data-set="skillKeyword:${kw.id}">${kw.en}</button>`).join('')}
      </div>
      <div class="p-card-tight">
        ${list.map((k) => {
          const locked = k.plv > state.plv;
          return `
            <button class="row-item" type="button" data-push="skill:${k.id}">
              ${entityThumbHtml('skills', k.id, k.rarity, false)}
              <span style="flex:1;min-width:0">
                <span style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-bottom:3px">
                  ${rarityBadgeHtml(k.rarity)}
                  ${planLogoHtml(k.plan, true)}
                  <span class="tag muted">${k.category}</span>
                  ${k.plv > 1 ? `<span class="tag ${locked ? 'neg' : 'pos'} num">PLv.${k.plv}${locked ? ' Locked' : ''}</span>` : ''}
                  ${k.contestPower ? `<span class="tag muted num">Cost ${k.contestPower}</span>` : ''}
                </span>
                <strong style="display:block;font-size:13px">${labelText(k.nameEn, k.ruby, true)}</strong>
                <span class="app-screen-sub" style="display:block;margin-top:2px">${esc(k.base)}</span>
              </span>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderDexPItems() {
    return `
      <div class="p-card-tight">
        ${DB.pItems.map((it) => `
          <div class="row-item" style="cursor:default;flex-direction:column;align-items:stretch;gap:7px">
            <div style="display:flex;align-items:center;gap:10px">
              ${entityThumbHtml('items', it.id, it.rarity, false)}
              <div style="flex:1;min-width:0">
                <strong style="display:block;font-size:13px">${labelText(it.nameEn, it.ruby, true)}</strong>
                <div style="display:flex;align-items:center;gap:5px;margin-top:3px">
                  ${rarityBadgeHtml(it.rarity)}
                  ${planLogoHtml(it.plan, true)}
                  <span class="tag muted num">Power ${it.contestPower}</span>
                </div>
              </div>
            </div>
            <div class="effect-box">
              <div style="font-size:12px"><strong>LB0:</strong> ${esc(it.base)}</div>
              <div style="font-size:12px;color:var(--brand-ink)"><strong>LB2+:</strong> ${esc(it.plus)}</div>
            </div>
            <div style="display:flex;justify-content:flex-end">
              <button class="p-link" type="button" data-push="pIdol:${it.grantedBy[0].id}">Granted by ${esc(it.grantedBy[0].label)} →</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderDexDrinks() {
    const filtered = DB.pDrinks.filter((d) => state.drinkPlan === 'All' || d.plan === state.drinkPlan);
    return `
      <div class="chip-scroll">
        <button class="p-chip ${state.drinkPlan === 'All' ? 'active' : ''}" type="button" data-set="drinkPlan:All">All</button>
        ${['Free', 'Sense', 'Logic', 'Anomaly'].map((pl) => `<button class="p-chip ${state.drinkPlan === pl ? 'active' : ''}" type="button" data-set="drinkPlan:${pl}"><img class="plan-logo" src="assets/plans/${pl.toLowerCase()}.png" alt="">${pl}</button>`).join('')}
      </div>
      <div class="p-card-tight">
        ${filtered.map((d) => `
          <div class="row-item" style="cursor:default;flex-direction:column;align-items:stretch;gap:7px">
            <div style="display:flex;align-items:center;gap:10px">
              ${entityThumbHtml('drinks', d.id, d.rarity, false)}
              <div style="flex:1;min-width:0">
                <strong style="display:block;font-size:13px">${labelText(d.nameEn, d.ruby, true)}</strong>
                <span class="app-screen-sub">Best timing: ${esc(d.timing)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:5px">
                ${rarityBadgeHtml(d.rarity)}
                ${planLogoHtml(d.plan, true)}
              </div>
            </div>
            <div class="effect-box" style="font-size:12px">${esc(d.effect)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function renderDexChallenge() {
    return `
      <div class="p-card" style="background:var(--brand-tint);border-color:var(--brand)">
        <strong style="font-size:12.5px;color:var(--brand-ink)">Master &amp; Legend Mode Challenge P-Items (3 Slots)</strong>
        <p style="font-size:11.5px;color:var(--text-secondary);margin-top:3px">Equip 1 item per slot to push stat caps (1800 / 3000) and score multipliers in exchange for run handicaps. Toggle Original / Red / Purple variants below.</p>
      </div>
      ${DB.challengeItems.map((ch) => {
        const curV = state.challengeVariant[ch.id] || 'original';
        const info = ch.variants[curV];
        return `
          <div class="p-card" style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
              <div style="display:flex;align-items:center;gap:9px;min-width:0">
                ${entityThumbHtml('items', ch.id, '', false, curV === 'red' ? 'ch-red' : curV === 'purple' ? 'ch-purple' : '')}
                <div>
                  <span class="tag muted">Slot ${ch.slot}</span>
                  <strong style="display:block;margin-top:2px;font-size:13.5px">${labelText(ch.nameEn, ch.ruby, true)}</strong>
                </div>
              </div>
              <span class="tag ${curV === 'red' ? 'ch-red' : curV === 'purple' ? 'ch-purple' : 'ch-orig'}">${curV.toUpperCase()}</span>
            </div>
            <div class="p-seg">
              ${['original', 'red', 'purple'].map((v) => `<button type="button" class="${curV === v ? 'active' : ''}" data-set-ch="${ch.id}:${v}">${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}
            </div>
            <div class="effect-box">
              <div style="font-size:12px;color:var(--pos)"><strong>Bonus:</strong> ${esc(info.reward)}</div>
              <div style="font-size:12px;color:var(--neg)"><strong>Handicap:</strong> ${esc(info.handicap)}</div>
            </div>
          </div>
        `;
      }).join('')}
    `;
  }

  // ==================== 3. CALC TAB (EXACT gktools.ris.moe MATH!) ====================
  function renderCalc() {
    const subs = [
      { id: 'rank', label: 'Produce Rank' },
      { id: 'lesson', label: 'Lesson' },
      { id: 'memory', label: 'Memory Odds' },
      { id: 'contest', label: 'Contest Sim' },
    ];
    let body = '';
    if (state.calcSub === 'rank') body = renderCalcRank();
    else if (state.calcSub === 'lesson') body = renderCalcLesson();
    else if (state.calcSub === 'memory') body = renderCalcMemory();
    else body = renderCalcContest();

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">Calculators</div>
          <div class="app-screen-sub">Powered by gakumas-tools (Offline)</div>
        </div>
        ${settingsBtnHtml()}
      </div>

      <div class="p-seg">
        ${subs.map((s) => `<button type="button" class="${state.calcSub === s.id ? 'active' : ''}" data-set="calcSub:${s.id}">${s.label}</button>`).join('')}
      </div>

      ${body}
    `;
  }

  function renderCalcRank() {
    const scenSwitch = `
      <div class="p-seg">
        ${[
          { id: 'hajime', label: 'Hajime' },
          { id: 'nia', label: 'N.I.A' },
          { id: 'hif', label: 'H.I.F' },
        ].map((sc) => `<button type="button" class="${state.rankScenario === sc.id ? 'active' : ''}" data-set="rankScenario:${sc.id}">${sc.label}</button>`).join('')}
      </div>
    `;

    if (state.rankScenario === 'hajime') {
      const res = CALC.calcHajimeRank({
        difficulty: state.hajimeDiff,
        place: state.hajimePlace,
        params: [state.hajimeVo, state.hajimeDa, state.hajimeVi],
        midtermScore: state.hajimeMidterm,
        actualScore: state.hajimeActual,
      });
      return `
        ${scenSwitch}
        <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
          <div class="p-seg">
            ${['regular', 'pro', 'master', 'legend'].map((d) => `<button type="button" class="${state.hajimeDiff === d ? 'active' : ''}" data-set="hajimeDiff:${d}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}
          </div>
          <div class="calc-stat-grid">
            <div class="calc-field"><label style="color:var(--vo-ink)">Vocal <span class="num">/${res.maxParams}</span></label><input class="calc-input vo" type="number" value="${state.hajimeVo}" data-num="hajimeVo"></div>
            <div class="calc-field"><label style="color:var(--da-ink)">Dance <span class="num">/${res.maxParams}</span></label><input class="calc-input da" type="number" value="${state.hajimeDa}" data-num="hajimeDa"></div>
            <div class="calc-field"><label style="color:var(--vi-ink)">Visual <span class="num">/${res.maxParams}</span></label><input class="calc-input vi" type="number" value="${state.hajimeVi}" data-num="hajimeVi"></div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
            <div class="calc-field">
              <label>Final Placement</label>
              <select class="calc-select" data-num-select="hajimePlace">
                <option value="1" ${state.hajimePlace === 1 ? 'selected' : ''}>1st (+${state.hajimeDiff === 'legend' ? 160 : 30} stats)</option>
                <option value="2" ${state.hajimePlace === 2 ? 'selected' : ''}>2nd (+${state.hajimeDiff === 'legend' ? 80 : 20} stats)</option>
                <option value="3" ${state.hajimePlace === 3 ? 'selected' : ''}>3rd (+${state.hajimeDiff === 'legend' ? 40 : 10} stats)</option>
                <option value="4" ${state.hajimePlace === 4 ? 'selected' : ''}>4th (+0)</option>
              </select>
            </div>
            <div class="calc-field">
              <label>Actual Final Score</label>
              <input class="calc-input" type="number" value="${state.hajimeActual}" data-num="hajimeActual">
            </div>
          </div>
          ${state.hajimeDiff === 'legend' ? `
            <div class="calc-field">
              <label>Legend Midterm Score <span class="num" style="color:var(--brand-ink)">+${fmt(res.midtermRating)} rating</span></label>
              <input class="calc-input" type="number" value="${state.hajimeMidterm}" data-num="hajimeMidterm">
            </div>
          ` : ''}
        </div>

        <div class="rank-hero">
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--brand-ink)">PROJECTED PRODUCE RANK</div>
            <div class="num" style="font-size:18px;font-weight:800;margin-top:2px">${fmt(res.actualRating)} pts</div>
            <div class="num" style="font-size:11px;color:var(--text-secondary)">Pre-Final Rating: ${fmt(res.ratingExExam)} · Cap ${fmt(res.maxParams)}</div>
          </div>
          ${rankEmblemHtml(res.actualRank, 'lg')}
        </div>

        <div class="p-card">
          <div class="p-sec-head" style="margin-bottom:6px">
            <span class="p-sec-title">Required Final Exam Score</span>
            <span class="app-screen-sub num">Place #${state.hajimePlace}</span>
          </div>
          <table class="rank-table">
            <thead><tr><th>Rank</th><th class="n">Rating Req.</th><th class="n">Final Exam Score</th></tr></thead>
            <tbody>
              ${res.targets.filter((t) => !t.unreachable).slice(0, 8).map((t) => `
                <tr>
                  <td>${rankEmblemHtml(t.rank, 'sm')}</td>
                  <td class="n">${fmt(CALC.TARGET_RATING_BY_RANK[t.rank])}</td>
                  <td class="n" style="font-weight:700;color:${t.score === 0 ? 'var(--pos)' : 'var(--text-primary)'}">${t.score === 0 ? 'Reached ✓' : fmt(t.score)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    if (state.rankScenario === 'nia') {
      const res = CALC.calcNiaRank({
        difficulty: state.niaDiff,
        stage: state.niaStage,
        params: [state.niaVo, state.niaDa, state.niaVi],
        votes: state.niaVotes,
        affection: state.niaAffection,
      });
      return `
        ${scenSwitch}
        <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
          <div class="p-seg">
            ${['pro', 'master'].map((d) => `<button type="button" class="${state.niaDiff === d ? 'active' : ''}" data-set="niaDiff:${d}">N.I.A ${d[0].toUpperCase() + d.slice(1)} (${d === 'pro' ? '2000' : '2600'})</button>`).join('')}
          </div>
          <div class="calc-stat-grid">
            <div class="calc-field"><label style="color:var(--vo-ink)">Vocal</label><input class="calc-input vo" type="number" value="${state.niaVo}" data-num="niaVo"></div>
            <div class="calc-field"><label style="color:var(--da-ink)">Dance</label><input class="calc-input da" type="number" value="${state.niaDa}" data-num="niaDa"></div>
            <div class="calc-field"><label style="color:var(--vi-ink)">Visual</label><input class="calc-input vi" type="number" value="${state.niaVi}" data-num="niaVi"></div>
          </div>
          <div style="display:grid;grid-template-columns:1.2fr 0.8fr;gap:8px">
            <div class="calc-field"><label>Total Fan Votes</label><input class="calc-input" type="number" value="${state.niaVotes}" data-num="niaVotes"></div>
            <div class="calc-field"><label>Affection Lv.</label><input class="calc-input" type="number" value="${state.niaAffection}" data-num="niaAffection"></div>
          </div>
        </div>

        <div class="rank-hero">
          <div>
            <div style="font-size:11px;font-weight:700;color:var(--brand-ink)">N.I.A RATING · VOTE RANK ${res.voteRank}</div>
            <div class="num" style="font-size:18px;font-weight:800;margin-top:2px">${fmt(res.totalRating)} pts</div>
            <div class="num" style="font-size:11px;color:var(--text-secondary)">Params ${fmt(res.paramRating)} + Votes ${fmt(res.voteRating)}</div>
          </div>
          ${rankEmblemHtml(res.currentRank, 'lg')}
        </div>

        <div class="p-card">
          <div class="p-sec-head" style="margin-bottom:6px"><span class="p-sec-title">Finale Rank Thresholds</span><span class="app-screen-sub">Cap ${fmt(res.maxParams)}</span></div>
          <table class="rank-table">
            <thead><tr><th>Rank</th><th class="n">Rating Req.</th><th class="n">Est. Finale Score</th></tr></thead>
            <tbody>
              ${res.targets.slice(0, 7).map((t) => `
                <tr>
                  <td>${rankEmblemHtml(t.rank, 'sm')}</td>
                  <td class="n">${fmt(CALC.TARGET_RATING_BY_RANK[t.rank])}</td>
                  <td class="n" style="font-weight:700;color:${t.score === 0 ? 'var(--pos)' : 'var(--text-primary)'}">${t.score === 0 ? 'Reached ✓' : fmt(t.score)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    // H.I.F
    const res = CALC.calcHifRank({
      params: [state.hifVo, state.hifDa, state.hifVi],
      preRound2Star: state.hifPreStar,
      round1Score: state.hifR1,
      round2Score: state.hifR2,
    });
    return `
      ${scenSwitch}
      <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
        <div class="calc-stat-grid">
          <div class="calc-field"><label style="color:var(--vo-ink)">Vocal</label><input class="calc-input vo" type="number" value="${state.hifVo}" data-num="hifVo"></div>
          <div class="calc-field"><label style="color:var(--da-ink)">Dance</label><input class="calc-input da" type="number" value="${state.hifDa}" data-num="hifDa"></div>
          <div class="calc-field"><label style="color:var(--vi-ink)">Visual</label><input class="calc-input vi" type="number" value="${state.hifVi}" data-num="hifVi"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:7px">
          <div class="calc-field"><label>Pre-R2 ★</label><input class="calc-input" type="number" value="${state.hifPreStar}" data-num="hifPreStar"></div>
          <div class="calc-field"><label>Round 1</label><input class="calc-input" type="number" value="${state.hifR1}" data-num="hifR1"></div>
          <div class="calc-field"><label>Round 2</label><input class="calc-input" type="number" value="${state.hifR2}" data-num="hifR2"></div>
        </div>
      </div>

      <div class="rank-hero">
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--brand-ink)">H.I.F PROJECTED RANK</div>
          <div class="num" style="font-size:18px;font-weight:800;margin-top:2px">${fmt(res.currentRating)} pts</div>
          <div class="num" style="font-size:11px;color:var(--text-secondary)">Total Stats ${fmt(res.totalStats)} · R1 Rating +${fmt(res.r1Rating)}</div>
        </div>
        ${rankEmblemHtml(res.currentRank, 'lg')}
      </div>

      <div class="p-card">
        <div class="p-sec-head" style="margin-bottom:6px"><span class="p-sec-title">Required Round 2 Score</span><span class="app-screen-sub">Exact Binary Search</span></div>
        <table class="rank-table">
          <thead><tr><th>Rank</th><th class="n">Rating</th><th class="n">Round 2 Needed</th></tr></thead>
          <tbody>
            ${res.targets.filter((t) => !t.unreachable).slice(0, 8).map((t) => `
              <tr>
                <td>${rankEmblemHtml(t.rank, 'sm')}</td>
                <td class="n">${fmt(CALC.TARGET_RATING_BY_RANK[t.rank])}</td>
                <td class="n" style="font-weight:700;color:${t.score === 0 ? 'var(--pos)' : 'var(--text-primary)'}">${t.score === 0 ? 'Reached ✓' : fmt(t.score)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCalcLesson() {
    const res = CALC.calcLessons({
      difficulty: state.lessonDiff,
      bonusPct: state.lessonBonus,
      challengeBonusPct: state.lessonChallenge,
    });
    return `
      <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
        <div class="p-seg">
          ${['regular', 'pro', 'master'].map((d) => `<button type="button" class="${state.lessonDiff === d ? 'active' : ''}" data-set="lessonDiff:${d}">${d[0].toUpperCase() + d.slice(1)}</button>`).join('')}
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div class="calc-field"><label>Total Lesson Bonus %</label><input class="calc-input" type="number" step="0.5" value="${state.lessonBonus}" data-num="lessonBonus"></div>
          <div class="calc-field"><label>Challenge Item %</label><input class="calc-input" type="number" step="1" value="${state.lessonChallenge}" data-num="lessonChallenge"></div>
        </div>
        <div style="display:flex;justify-content:space-between;font-size:12px;color:var(--text-secondary)">
          <span>Total Multiplier: <strong class="num" style="color:var(--brand-ink)">x${res.mult.toFixed(3)}</strong></span>
          <span>All-SP Sum: <strong class="num" style="color:var(--pos)">+${fmt(res.totalAllSp)}</strong> / ${fmt(res.cap)}</span>
        </div>
      </div>

      <div class="p-card">
        <div class="p-sec-head" style="margin-bottom:6px"><span class="p-sec-title">Week-by-Week Parameter Gains</span></div>
        <table class="rank-table">
          <thead><tr><th>Week</th><th class="n">Normal</th><th class="n">SP Lesson</th><th class="n">Catch-Up (Main/Sub)</th></tr></thead>
          <tbody>
            ${res.rows.map((r) => `
              <tr>
                <td class="num" style="font-weight:700">W${r.week}</td>
                <td class="n">${r.normalGain ? `+${r.normalGain}` : '—'}</td>
                <td class="n" style="color:var(--brand-ink);font-weight:700">${r.spGain ? `+${r.spGain}` : '—'}</td>
                <td class="n">${r.oikomiMain ? `+${r.oikomiMain} / +${r.oikomiSub}` : '—'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCalcMemory() {
    const eligible = DB.skillCards.filter((c) => c.sourceType === 'produce' || c.sourceType === 'support');
    const poolCards = eligible.filter((c) => state.memPoolIds.includes(c.id));
    const res = CALC.calcMemoryOdds({
      rank: state.memRank,
      poolCards,
      targetIds: state.memTargetIds.filter((id) => state.memPoolIds.includes(id)),
    });
    const pct = (res.onTargetProb * 100).toFixed(1);

    return `
      <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
        <div style="display:flex;justify-content:space-between;align-items:center">
          <span class="p-sec-title">Target Produce Rank</span>
          <span class="tag brand num">Cost Window: ${res.range.min}–${res.range.max}</span>
        </div>
        <div class="chip-scroll">
          ${Object.keys(CALC.COST_RANGES_BY_RANK).slice(0, 7).map((rk) => `<button class="p-chip ${state.memRank === rk ? 'active' : ''}" type="button" data-set="memRank:${rk}">${rk}</button>`).join('')}
        </div>
      </div>

      <div class="rank-hero" style="flex-direction:column;align-items:stretch;gap:7px">
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <span style="font-size:11.5px;font-weight:700;color:var(--brand-ink)">ON-TARGET MEMORY ODDS</span>
          <span class="num" style="font-size:22px;font-weight:800;color:var(--brand-ink)">${pct}%</span>
        </div>
        <div class="prob-bar-track"><div class="prob-bar-fill" style="width:${pct}%"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:11px;color:var(--text-secondary)" class="num">
          <span>${res.onTargetCount} of ${res.totalCombos} valid memory rolls hit targets</span>
          <span>${poolCards.length} cards in pool</span>
        </div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:8px">
        <div class="p-sec-head">
          <span class="p-sec-title">Produce Deck Pool</span>
          <span class="app-screen-sub">Tap card to toggle · ★ = Target</span>
        </div>
        ${eligible.map((c) => {
          const inPool = state.memPoolIds.includes(c.id);
          const isTarget = inPool && state.memTargetIds.includes(c.id);
          return `
            <div style="display:flex;align-items:center;gap:6px">
              <button class="check-row ${inPool ? 'checked' : ''}" type="button" data-toggle-mem-pool="${c.id}" style="flex:1;padding:6px 8px">
                <span class="check-box">${inPool ? '✓' : ''}</span>
                <img class="entity-thumb ${c.rarity === 'SSR' ? 'is-ssr' : c.rarity === 'LR' ? 'is-lr' : ''}" style="width:34px;height:34px;border-radius:8px" src="assets/skills/${c.id}.png" alt="">
                <span style="flex:1;min-width:0">
                  <strong style="font-size:12px;display:block">${esc(c.nameEn)}</strong>
                  <span style="font-size:10.5px;color:var(--text-muted)">${c.sourceType === 'support' ? 'Support' : 'Produce'} · Cost ${c.contestPower}</span>
                </span>
              </button>
              <button class="p-icon-btn ${isTarget ? 'active' : ''}" type="button" data-toggle-mem-target="${c.id}" ${!inPool ? 'disabled style="opacity:0.35"' : ''} aria-label="Mark target">★</button>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderCalcContest() {
    const season = DB.contestSeasons[0];
    const slot = season.slots[state.contestSlotIdx] || season.slots[0];
    const res = CALC.calcContestPower({
      params: [state.simVo, state.simDa, state.simVi, state.simStam],
      pItemPower: 300,
      skillPower: 690,
      customCount: state.simCustoms,
      trend: slot.trend,
      turns: slot.turns,
    });

    return `
      <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
        <div class="p-sec-head">
          <span class="p-sec-title">Contest Season ${season.season} Stage</span>
          <span class="tag brand num">${slot.turns} Turns</span>
        </div>
        <div class="p-seg">
          ${season.slots.map((sl, i) => `<button type="button" class="${state.contestSlotIdx === i ? 'active' : ''}" data-num-set="contestSlotIdx:${i}">Slot ${sl.idx} (${sl.plan})</button>`).join('')}
        </div>
        <div class="trend-bar">
          <div style="width:${slot.trend[0]}%;background:var(--vo)"></div>
          <div style="width:${slot.trend[1]}%;background:var(--da)"></div>
          <div style="width:${slot.trend[2]}%;background:var(--vi)"></div>
        </div>
        <div style="font-size:11px;color:var(--text-secondary)">${esc(slot.trendLabel)} · ${esc(slot.contestItem)}</div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
        <div class="calc-stat-grid">
          <div class="calc-field"><label style="color:var(--vo-ink)">Vocal</label><input class="calc-input vo" type="number" value="${state.simVo}" data-num="simVo"></div>
          <div class="calc-field"><label style="color:var(--da-ink)">Dance</label><input class="calc-input da" type="number" value="${state.simDa}" data-num="simDa"></div>
          <div class="calc-field"><label style="color:var(--vi-ink)">Visual</label><input class="calc-input vi" type="number" value="${state.simVi}" data-num="simVi"></div>
        </div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          <div class="calc-field"><label>Stamina (x24 Power)</label><input class="calc-input" type="number" value="${state.simStam}" data-num="simStam"></div>
          <div class="calc-field"><label>Customizations (x36)</label><input class="calc-input" type="number" min="0" max="10" value="${state.simCustoms}" data-num="simCustoms"></div>
        </div>
      </div>

      <div class="rank-hero">
        <div>
          <div style="font-size:11px;font-weight:700;color:var(--brand-ink)">EXACT CONTEST POWER</div>
          <div class="num" style="font-size:20px;font-weight:800;margin-top:2px">${fmt(res.total)}</div>
          <div class="num" style="font-size:11px;color:var(--text-secondary)">Params ${fmt(res.paramPower)} + Cards ${fmt(res.skillPower)} + Custom ${fmt(res.customizationPower)}</div>
        </div>
        ${planLogoHtml(slot.plan)}
      </div>

      <div class="p-card">
        <div class="p-sec-head" style="margin-bottom:7px"><span class="p-sec-title">Projected Stage Score</span><span class="app-screen-sub">Trend-weighted</span></div>
        <div class="stat-matrix" style="grid-template-columns:repeat(3,1fr)">
          <div class="stat-box"><div class="stat-box-label" style="color:var(--text-muted)">Min</div><div class="stat-box-val num">${fmt(res.minScore)}</div></div>
          <div class="stat-box"><div class="stat-box-label" style="color:var(--brand-ink)">Expected Avg</div><div class="stat-box-val num" style="color:var(--brand-ink)">${fmt(res.avgScore)}</div></div>
          <div class="stat-box"><div class="stat-box-label" style="color:var(--pos)">Highroll</div><div class="stat-box-val num">${fmt(res.maxScore)}</div></div>
        </div>
      </div>
    `;
  }

  // ==================== 4. EVENTS, BANNERS, CONTEST & IDOL ROAD ====================
  function renderEvents() {
    const subs = [
      { id: 'events', label: 'Events' },
      { id: 'banners', label: 'Banners' },
      { id: 'contest', label: 'Contest' },
      { id: 'road', label: 'Idol Road' },
    ];
    let body = '';

    if (state.eventsSub === 'events') {
      const list = DB.events.filter((e) => e.status === state.eventStatus);
      body = `
        <div class="chip-scroll">
          ${['current', 'upcoming', 'ended'].map((st) => `<button class="p-chip ${state.eventStatus === st ? 'active' : ''}" type="button" data-set="eventStatus:${st}">${st[0].toUpperCase() + st.slice(1)}</button>`).join('')}
        </div>
        <div class="p-card-tight">
          ${list.map((ev) => `
            <button class="row-item" type="button" data-push="event:${ev.id}">
              <span style="width:4px;height:40px;border-radius:99px;background:${ev.accent};flex-shrink:0"></span>
              <span style="flex:1;min-width:0">
                <span style="display:flex;gap:5px;margin-bottom:3px"><span class="tag muted">${ev.type}</span><span class="tag ${ev.urgent ? 'warn' : 'brand'}">${ev.badge}</span></span>
                <strong style="display:block;font-size:13px">${labelText(ev.nameEn, ev.ruby, true)}</strong>
                <span class="app-screen-sub num">${ev.startDate} – ${ev.endDate} (${state.timezone.toUpperCase()})</span>
              </span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (state.eventsSub === 'banners') {
      const list = DB.banners.filter((b) => state.bannerType === 'All' || b.type === state.bannerType);
      body = `
        <div class="chip-scroll">
          ${['All', 'Fes', 'Limited', 'Platina', 'Birthday'].map((bt) => `<button class="p-chip ${state.bannerType === bt ? 'active' : ''}" type="button" data-set="bannerType:${bt}">${bt}</button>`).join('')}
        </div>
        <div class="p-card-tight">
          ${list.map((b) => `
            <button class="row-item" type="button" data-push="banner:${b.id}">
              <span style="width:4px;height:40px;border-radius:99px;background:${b.accent};flex-shrink:0"></span>
              <span style="flex:1;min-width:0">
                <span style="display:flex;gap:5px;margin-bottom:3px"><span class="tag ${b.type === 'Fes' ? 'brand' : 'ssr'}">${b.type}</span><span class="tag muted">${b.rate}</span><span class="tag ${b.status === 'current' ? 'pos' : 'muted'}">${b.badge}</span></span>
                <strong style="display:block;font-size:13px">${labelText(b.nameEn, b.ruby, true)}</strong>
                <span class="app-screen-sub num">${b.startDate} – ${b.endDate} · Spark ${b.spark}</span>
              </span>
            </button>
          `).join('')}
        </div>
      `;
    } else if (state.eventsSub === 'contest') {
      const cs = DB.contestSeasons[0];
      body = `
        <div class="p-card" style="display:flex;flex-direction:column;gap:5px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-size:14px">Contest Season ${cs.season}</strong>
            <span class="tag warn">${cs.status}</span>
          </div>
          <div class="app-screen-sub num">${cs.dates}</div>
          <div style="font-size:11.5px;color:var(--text-secondary)">${esc(cs.gradeNote)}</div>
        </div>
        ${cs.slots.map((sl, idx) => `
          <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <div style="display:flex;gap:6px;align-items:center">
                <strong style="font-size:13px">Slot ${sl.idx}</strong>
                ${planLogoHtml(sl.plan)}
                <span class="tag muted num">${sl.turns}T</span>
              </div>
              <button class="p-link" type="button" data-sim-slot="${idx}">Simulate →</button>
            </div>
            <div class="trend-bar">
              <div style="width:${sl.trend[0]}%;background:var(--vo)"></div>
              <div style="width:${sl.trend[1]}%;background:var(--da)"></div>
              <div style="width:${sl.trend[2]}%;background:var(--vi)"></div>
            </div>
            <div style="font-size:11.5px;color:var(--text-secondary)">${esc(sl.trendLabel)}</div>
            <div class="effect-box" style="font-size:11.5px">${esc(sl.contestItem)}</div>
          </div>
        `).join('')}
        <div class="p-card">
          <div class="p-sec-title" style="margin-bottom:5px">Contest Shop Priority</div>
          <div style="font-size:12px;color:var(--text-secondary)">${cs.shopPriority.map((x) => `• ${esc(x)}`).join('<br>')}</div>
        </div>
      `;
    } else {
      const road = DB.idolRoad.find((r) => r.idolId === state.roadIdol) || DB.idolRoad[0];
      const idol = DB.idolById[road.idolId];
      body = `
        <div class="chip-scroll">
          ${DB.idolRoad.map((r) => {
            const idl = DB.idolById[r.idolId];
            return `<button class="p-chip ${state.roadIdol === r.idolId ? 'active' : ''}" type="button" data-set="roadIdol:${r.idolId}">${idl.en.split(' ')[0]}</button>`;
          }).join('')}
        </div>
        <div class="p-card" style="border-left:4px solid ${idol.color};display:flex;align-items:center;gap:10px">
          ${idolFaceHtml(idol.id, 42)}
          <div>
            <strong style="font-size:13.5px">${labelText(idol.en, idol.ruby, true)} — Idol Road</strong>
            <div class="app-screen-sub">Clear solo stages for Jewels, Pieces &amp; Titles</div>
          </div>
        </div>
        ${road.stages.map((st) => `
          <div class="p-card" style="display:flex;flex-direction:column;gap:6px">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <strong style="font-size:13px">${st.stage} · ${st.trend}</strong>
              <span class="tag brand num">Target ${st.target}</span>
            </div>
            <div style="display:flex;gap:5px"><span class="tag muted">${st.plan}</span><span class="tag muted num">${st.turns} Turns</span></div>
            <div class="effect-box" style="font-size:11.5px">
              <div><strong>Stage Effect:</strong> ${esc(st.gimmick)}</div>
              <div style="color:var(--pos)"><strong>Clear Reward:</strong> ${esc(st.reward)}</div>
            </div>
          </div>
        `).join('')}
      `;
    }

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">Events &amp; Modes</div>
          <div class="app-screen-sub">Schedules, Banners, Contest &amp; Idol Road</div>
        </div>
        ${settingsBtnHtml()}
      </div>
      <div class="p-seg">
        ${subs.map((s) => `<button type="button" class="${state.eventsSub === s.id ? 'active' : ''}" data-set="eventsSub:${s.id}">${s.label}</button>`).join('')}
      </div>
      ${body}
    `;
  }

  // ==================== 5. TOOLS TAB (COMPARE, CHOICES, MEMORIES, GLOSSARY) ====================
  function renderTools() {
    const subs = [
      { id: 'compare', label: 'Compare' },
      { id: 'choices', label: 'Choices' },
      { id: 'memories', label: 'Memories' },
      { id: 'glossary', label: 'Glossary' },
    ];
    let body = '';

    if (state.toolsSub === 'compare') {
      const a = DB.supportCards.find((x) => x.id === state.cmpA) || DB.supportCards[0];
      const b = DB.supportCards.find((x) => x.id === state.cmpB) || DB.supportCards[1];
      const rows = [
        ['Level', `Lv.${a.lbLevels[state.cmpLbA]}`, `Lv.${b.lbLevels[state.cmpLbB]}`, a.lbLevels[state.cmpLbA], b.lbLevels[state.cmpLbB]],
        ['Initial Stat', `+${a.scaling.initialStat[state.cmpLbA]}`, `+${b.scaling.initialStat[state.cmpLbB]}`, a.scaling.initialStat[state.cmpLbA], b.scaling.initialStat[state.cmpLbB]],
        ['SP Rate', `+${a.scaling.spLessonRate[state.cmpLbA]}%`, `+${b.scaling.spLessonRate[state.cmpLbB]}%`, a.scaling.spLessonRate[state.cmpLbA], b.scaling.spLessonRate[state.cmpLbB]],
        ['Lesson Bonus', `+${a.scaling.lessonBonus[state.cmpLbA]}%`, `+${b.scaling.lessonBonus[state.cmpLbB]}%`, a.scaling.lessonBonus[state.cmpLbA], b.scaling.lessonBonus[state.cmpLbB]],
        ['Event Heal', `+${a.scaling.eventHeal[state.cmpLbA]}`, `+${b.scaling.eventHeal[state.cmpLbB]}`, a.scaling.eventHeal[state.cmpLbA], b.scaling.eventHeal[state.cmpLbB]],
      ];
      body = `
        <div class="action-pair">
          <button class="p-card" type="button" data-open-sheet="comparePickA" style="text-align:left;cursor:pointer;padding:10px">
            <span class="tag ${attrClass(a.type)}">Card A · LB${state.cmpLbA}</span>
            <strong style="display:block;font-size:12px;margin-top:4px">${esc(a.nameEn)}</strong>
            <span class="app-screen-sub">Tap to swap ▾</span>
          </button>
          <button class="p-card" type="button" data-open-sheet="comparePickB" style="text-align:left;cursor:pointer;padding:10px">
            <span class="tag ${attrClass(b.type)}">Card B · LB${state.cmpLbB}</span>
            <strong style="display:block;font-size:12px;margin-top:4px">${esc(b.nameEn)}</strong>
            <span class="app-screen-sub">Tap to swap ▾</span>
          </button>
        </div>
        <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
          <div style="font-size:11px;font-weight:700;color:var(--text-muted)">CARD A LIMIT BREAK</div>
          <div class="lb-row">${[0, 1, 2, 3, 4].map((lb) => `<button class="lb-pill ${state.cmpLbA === lb ? 'active' : ''}" type="button" data-num-set="cmpLbA:${lb}">LB${lb}</button>`).join('')}</div>
          <div style="font-size:11px;font-weight:700;color:var(--text-muted);margin-top:3px">CARD B LIMIT BREAK</div>
          <div class="lb-row">${[0, 1, 2, 3, 4].map((lb) => `<button class="lb-pill ${state.cmpLbB === lb ? 'active' : ''}" type="button" data-num-set="cmpLbB:${lb}">LB${lb}</button>`).join('')}</div>
        </div>
        <div class="p-card">
          <table class="cmp-table">
            <thead><tr><th>Stat</th><th class="n">Card A</th><th class="n">Card B</th></tr></thead>
            <tbody>
              ${rows.map(([lbl, va, vb, na, nb]) => `<tr><td>${lbl}</td><td class="n num ${na > nb ? 'cmp-win' : ''}">${va}</td><td class="n num ${nb > na ? 'cmp-win' : ''}">${vb}</td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      `;
    } else if (state.toolsSub === 'choices') {
      const qStr = state.choiceQuery.trim().toLowerCase();
      const filtered = DB.eventChoices.filter((ev) => {
        if (state.choiceOnlyDeck && !state.pinnedDeck.includes(ev.sourceId)) return false;
        if (qStr && !(ev.titleEn.toLowerCase().includes(qStr) || ev.sourceName.toLowerCase().includes(qStr))) return false;
        return true;
      });
      body = `
        <div class="search-row">
          <input class="p-search" type="search" placeholder="Search Produce or Support event..." value="${esc(state.choiceQuery)}" data-input="choiceQuery">
          <button class="p-filter-btn has-active" type="button" data-open-sheet="deckPinner">Deck (${state.pinnedDeck.length})</button>
        </div>
        <div class="p-seg">
          <button type="button" class="${state.choiceOnlyDeck ? 'active' : ''}" data-bool-set="choiceOnlyDeck:1">Active Deck Only</button>
          <button type="button" class="${!state.choiceOnlyDeck ? 'active' : ''}" data-bool-set="choiceOnlyDeck:0">All Events (${DB.eventChoices.length})</button>
        </div>
        ${filtered.map((ev) => `
          <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
            <div>
              <span class="tag ${ev.sourceType === 'pIdol' ? 'brand' : 'da'}">${esc(ev.sourceName)}</span>
              <strong style="display:block;font-size:13.5px;margin-top:4px">${labelText(ev.titleEn, ev.ruby)}</strong>
            </div>
            ${ev.choices.map((ch, i) => `
              <div class="choice-box">
                <div style="font-size:12px;font-weight:600">Choice ${i + 1}: ${labelText(ch.en, ch.ruby, true)}</div>
                <div class="choice-out">${esc(ch.out)}</div>
              </div>
            `).join('')}
          </div>
        `).join('')}
      `;
    } else if (state.toolsSub === 'memories') {
      body = `
        <div class="p-sec-head"><span class="p-sec-title">Saved Memories (Contest &amp; Inheritance)</span><button class="p-link" type="button" data-jump-sub="calc:memory">Roll Odds →</button></div>
        ${DB.savedMemories.map((m) => {
          const p = DB.pIdols.find((x) => x.id === m.pIdolId);
          const idol = DB.idolById[p.idolId];
          return `
            <div class="p-card" style="display:flex;flex-direction:column;gap:8px;border-left:4px solid ${idol.color}">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <div style="display:flex;align-items:center;gap:9px">
                  ${idolFaceHtml(idol.id, 38)}
                  <div>
                    <strong style="font-size:13px">${esc(m.label)}</strong>
                    <div class="app-screen-sub">${m.inheritance} · Cost ${m.cost} · ${m.customCount} Custom</div>
                  </div>
                </div>
                ${rankEmblemHtml(m.rank, 'md')}
              </div>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                <span class="tag vo num">Vo ${m.params[0]}</span>
                <span class="tag da num">Da ${m.params[1]}</span>
                <span class="tag vi num">Vi ${m.params[2]}</span>
                <span class="tag muted num">Stam ${m.params[3]}</span>
              </div>
              <div style="font-size:11.5px;color:var(--text-secondary)">${m.passives.join(' · ')}</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap">
                ${m.cardIds.map((cid) => {
                  const c = DB.skillCards.find((x) => x.id === cid);
                  return c ? `<button class="p-chip" type="button" data-push="skill:${c.id}">${esc(c.nameEn)}</button>` : '';
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}

        <div class="p-sec-head" style="margin-top:4px"><span class="p-sec-title">True End Quick Tracker</span></div>
        <div class="p-card-tight">
          ${DB.idols.slice(0, 5).map((idl) => `
            <button class="row-item" type="button" data-push="pIdol:${(DB.pIdols.find((p) => p.idolId === idl.id) || DB.pIdols[0]).id}">
              ${idolFaceHtml(idl.id, 36)}
              <span style="flex:1;min-width:0">
                <strong style="display:block;font-size:12.5px">${esc(idl.en)}</strong>
                <span class="app-screen-sub">${esc(idl.trueEnd.stat)} · ${esc(idl.trueEnd.mission)}</span>
              </span>
              <span class="tag muted">Lv.9</span>
            </button>
          `).join('')}
        </div>
      `;
    } else {
      const qStr = state.glossaryQuery.trim().toLowerCase();
      const gList = DB.glossary.filter((g) => !qStr || g.title.toLowerCase().includes(qStr) || g.body.toLowerCase().includes(qStr));
      body = `
        <input class="p-search" type="search" placeholder="Search Anomaly, Rest Meta, Legend, True End..." value="${esc(state.glossaryQuery)}" data-input="glossaryQuery">
        <div class="p-sec-head"><span class="p-sec-title">Produce Scenarios &amp; Stat Caps</span></div>
        <div class="p-card-tight">
          ${DB.scenarios.map((sc) => `
            <div class="row-item" style="cursor:default;flex-direction:column;align-items:stretch;gap:3px">
              <div style="display:flex;justify-content:space-between;align-items:center">
                <strong style="font-size:12.5px">${esc(sc.name)}</strong>
                <span class="tag brand num">Cap ${sc.cap}</span>
              </div>
              <div style="font-size:11.5px;color:var(--text-secondary)">${esc(sc.highlights)}</div>
            </div>
          `).join('')}
        </div>
        <div class="p-sec-head"><span class="p-sec-title">PlayRun Mechanics Glossary</span></div>
        ${gList.map((g) => `
          <div class="p-card" style="display:flex;flex-direction:column;gap:5px">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px">
              <strong style="font-size:13px">${labelText(g.title, g.ruby, true)}</strong>
              <span class="tag muted">${g.cat}</span>
            </div>
            <div style="font-size:12px;color:var(--text-secondary);line-height:1.5">${esc(g.body)}</div>
          </div>
        `).join('')}
      `;
    }

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">Producer Tools</div>
          <div class="app-screen-sub">Compare, Choices, Memories &amp; PlayRun Guide</div>
        </div>
        ${settingsBtnHtml()}
      </div>
      <div class="p-seg">
        ${subs.map((s) => `<button type="button" class="${state.toolsSub === s.id ? 'active' : ''}" data-set="toolsSub:${s.id}">${s.label}</button>`).join('')}
      </div>
      ${body}
    `;
  }

  // ==================== 6. DETAIL & SETTINGS SCREENS ====================
  function renderPIdolDetail(id) {
    const p = DB.pIdols.find((x) => x.id === id) || DB.pIdols[0];
    const idol = DB.idolById[p.idolId];
    const sk = DB.skillCards.find((x) => x.id === p.uniqueSkillId) || DB.skillCards[0];
    const it = DB.pItems.find((x) => x.id === p.uniqueItemId) || DB.pItems[0];
    const st = DB.SPECIAL_TRAINING_STEPS[state.pIdolStLv];
    const bl = DB.TALENT_BLOOM_STEPS[state.pIdolBloomLb];

    const stamBoost = (state.pIdolStLv >= 1 ? 2 : 0) + (state.pIdolStLv >= 5 ? 3 : 0);
    const statBoost = state.pIdolStLv >= 4 ? [15, 12, 8] : [0, 0, 0];
    const vo = p.stats.vo + statBoost[0];
    const da = p.stats.da + statBoost[1];
    const vi = p.stats.vi + statBoost[2];
    const stam = p.stats.stam + stamBoost;
    const skillAwakened = state.pIdolStLv >= 3;
    const itemUpgraded = state.pIdolBloomLb >= 2;
    const isPinned = state.pinnedDeck.includes(p.id);

    const teItems = [idol.trueEnd.affection, idol.trueEnd.stat, idol.trueEnd.mission];

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG} Back</button>
        ${planLogoHtml(p.plan)}
      </div>

      <div class="detail-hero ${p.rarity === 'SSR' ? 'gacha-card is-ssr' : ''}" style="cursor:default">
        <div class="detail-hero-art" style="background:linear-gradient(145deg, ${idol.color}2e, ${idol.color}0a);border-bottom:2.5px solid ${idol.color}">
          <span class="card-art-crest" style="color:${idol.color}">${idol.ch}</span>
          <div class="pidol-hero-row">
            <img class="pidol-hero-thumb" src="assets/pidols/${p.id}.png" alt="${esc(p.titleEn)}">
            <div style="flex:1;min-width:0">
              <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:6px">
                ${rarityBadgeHtml(p.rarity, true)}
                ${attrBadgeHtml(p.specialty)}
                ${skillAwakened ? `<span class="tag brand">Awakened ★</span>` : ''}
                ${state.pIdolBloomLb === 4 ? `<span class="tag lr">Alt Costume</span>` : ''}
              </div>
              <h2 style="font-size:16px;font-weight:800;line-height:1.2">${labelText(p.titleEn, p.titleRuby)}</h2>
              <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px">${labelText(idol.en, idol.ruby, true)} · ${esc(p.archetype)}</div>
            </div>
          </div>
        </div>
        <div class="detail-hero-body">
          <div class="stat-matrix">
            <div class="stat-box"><div class="stat-box-label" style="color:var(--vo-ink)">Vocal</div><div class="stat-box-val num">${vo}</div><div class="stat-box-bonus num">+${(p.bonuses.vo + bl.multAdd).toFixed(1)}%</div></div>
            <div class="stat-box"><div class="stat-box-label" style="color:var(--da-ink)">Dance</div><div class="stat-box-val num">${da}</div><div class="stat-box-bonus num">+${(p.bonuses.da + bl.multAdd).toFixed(1)}%</div></div>
            <div class="stat-box"><div class="stat-box-label" style="color:var(--vi-ink)">Visual</div><div class="stat-box-val num">${vi}</div><div class="stat-box-bonus num">+${(p.bonuses.vi + bl.multAdd).toFixed(1)}%</div></div>
            <div class="stat-box"><div class="stat-box-label">Stamina</div><div class="stat-box-val num">${stam}</div><div class="stat-box-bonus num">${state.pIdolStLv >= 6 ? '+12% SP' : state.pIdolStLv >= 2 ? '+6% SP' : 'Base'}</div></div>
          </div>

          <div>
            <div class="p-sec-head" style="margin-bottom:5px">
              <span style="font-size:11.5px;font-weight:700">Special Training (特訓 Lv.0–6)</span>
              <span class="tag brand num">Lv.${state.pIdolStLv}</span>
            </div>
            <div class="st-row">
              ${DB.SPECIAL_TRAINING_STEPS.map((s) => `<button class="lb-pill ${state.pIdolStLv === s.lv ? 'active' : ''}" type="button" data-num-set="pIdolStLv:${s.lv}">${s.lv}</button>`).join('')}
            </div>
            <div class="app-screen-sub" style="margin-top:4px">${esc(st.summary)}</div>
          </div>

          <div>
            <div class="p-sec-head" style="margin-bottom:5px">
              <span style="font-size:11.5px;font-weight:700">Talent Bloom / Uncap (才能開花 LB0–4)</span>
              <span class="tag ssr num">LB${state.pIdolBloomLb}</span>
            </div>
            <div class="lb-row">
              ${DB.TALENT_BLOOM_STEPS.map((b) => `<button class="lb-pill ${state.pIdolBloomLb === b.lb ? 'active' : ''}" type="button" data-num-set="pIdolBloomLb:${b.lb}">LB${b.lb}</button>`).join('')}
            </div>
            <div class="app-screen-sub" style="margin-top:4px">${esc(bl.summary)}</div>
          </div>

          <div class="action-pair">
            <button class="p-btn ${isPinned ? 'active' : ''}" type="button" data-toggle-pin="${p.id}">${isPinned ? 'Pinned in Deck ✓' : '+ Event Helper'}</button>
            <button class="p-btn primary" type="button" data-jump-sub="calc:rank">Open Rank Calc</button>
          </div>
        </div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
        <div class="p-sec-head">
          <span class="p-sec-title">Unique Skill Card ${skillAwakened ? '(+ Lv.3)' : '(Base)'}</span>
          <button class="p-link" type="button" data-push="skill:${sk.id}">Customizations →</button>
        </div>
        <div class="effect-box" style="flex-direction:row;align-items:center;gap:10px">
          ${entityThumbHtml('skills', sk.id, sk.rarity, false)}
          <div style="flex:1;min-width:0">
            <strong style="font-size:12.5px;display:block">${labelText(sk.nameEn, sk.ruby, true)}${skillAwakened ? '+' : ''}</strong>
            <div style="font-size:12px;margin-top:2px">${esc(skillAwakened ? sk.plus : sk.base)}</div>
          </div>
        </div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
        <div class="p-sec-head">
          <span class="p-sec-title">Unique P-Item ${itemUpgraded ? '(LB2+ Upgraded)' : '(LB0)'}</span>
          <span class="tag muted">Power ${it.contestPower}</span>
        </div>
        <div class="effect-box" style="flex-direction:row;align-items:center;gap:10px">
          ${entityThumbHtml('items', it.id, it.rarity, false)}
          <div style="flex:1;min-width:0">
            <strong style="font-size:12.5px;display:block">${labelText(it.nameEn, it.ruby, true)}${itemUpgraded ? '+' : ''}</strong>
            <div style="font-size:12px;margin-top:2px">${esc(itemUpgraded ? it.plus : it.base)}</div>
          </div>
        </div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
        <div class="p-sec-head"><span class="p-sec-title">True End Conditions (${esc(idol.en.split(' ')[0])})</span><span class="tag pos">PlayRun §8</span></div>
        ${teItems.map((txt, idx) => {
          const key = `${idol.id}:${idx}`;
          const done = !!state.trueEndChecks[key];
          return `<button class="check-row ${done ? 'checked' : ''}" type="button" data-toggle-te="${key}"><span class="check-box">${done ? '✓' : ''}</span><span style="font-size:12px;font-weight:600">${esc(txt)}</span></button>`;
        }).join('')}
      </div>
    `;
  }

  function renderSupportDetail(id) {
    const s = DB.supportCards.find((x) => x.id === id) || DB.supportCards[0];
    const ac = attrClass(s.type);
    const lb = state.supLb;
    const sk = DB.skillCards.find((x) => x.id === s.grantedSkillId);
    const isPinned = state.pinnedDeck.includes(s.id);

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG} Back</button>
        <div style="display:flex;gap:5px;align-items:center">
          ${planLogoHtml(s.plan)}
          ${attrBadgeHtml(s.type)}
        </div>
      </div>
      <div class="detail-hero ${s.rarity === 'SSR' ? 'gacha-card is-ssr' : ''}" style="cursor:default">
        <div class="detail-hero-art" style="background:var(--${ac}-tint);border-bottom:2.5px solid var(--${ac})">
          <span class="card-art-crest" style="color:var(--${ac})">${s.attrCode}</span>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:7px;position:relative;z-index:1">
            ${rarityBadgeHtml(s.rarity, true)}
            ${s.metaTags.map((t) => `<span class="tag brand">${t}</span>`).join('')}
          </div>
          <h2 style="font-size:17px;font-weight:800;position:relative;z-index:1">${labelText(s.nameEn, s.ruby)}</h2>
        </div>
        <div class="detail-hero-body">
          <div class="lb-row">
            ${[0, 1, 2, 3, 4].map((x) => `<button class="lb-pill ${lb === x ? 'active' : ''}" type="button" data-num-set="supLb:${x}">LB${x}<small>Lv.${s.lbLevels[x]}</small></button>`).join('')}
          </div>
          <div class="stat-matrix">
            <div class="stat-box"><div class="stat-box-label">Initial</div><div class="stat-box-val num">+${s.scaling.initialStat[lb]}</div></div>
            <div class="stat-box"><div class="stat-box-label">SP Rate</div><div class="stat-box-val num">+${s.scaling.spLessonRate[lb]}%</div></div>
            <div class="stat-box"><div class="stat-box-label">Bonus</div><div class="stat-box-val num">+${s.scaling.lessonBonus[lb]}%</div></div>
            <div class="stat-box"><div class="stat-box-label">Heal</div><div class="stat-box-val num">+${s.scaling.eventHeal[lb]}</div></div>
          </div>
          <div class="action-pair">
            <button class="p-btn primary" type="button" data-compare-with="${s.id}">Compare Card</button>
            <button class="p-btn ${isPinned ? 'active' : ''}" type="button" data-toggle-pin="${s.id}">${isPinned ? 'Pinned ✓' : '+ Event Helper'}</button>
          </div>
        </div>
      </div>

      <div class="p-card">
        <div class="p-sec-title" style="margin-bottom:6px">Support Abilities (at LB${lb})</div>
        <table class="cmp-table">
          <tbody>
            ${s.passives.map((ps) => {
              const unlocked = lb >= ps.reqLb;
              return `<tr><td style="color:${unlocked ? 'var(--text-primary)' : 'var(--text-muted)'}">${esc(ps.label)}</td><td class="n num" style="font-weight:700;color:${unlocked ? 'var(--brand-ink)' : 'var(--text-muted)'}">${ps.vals[lb]}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>

      ${sk ? `
        <div class="p-card">
          <div class="p-sec-head"><span class="p-sec-title">Granted Skill Card</span><button class="p-link" type="button" data-push="skill:${sk.id}">Inspect →</button></div>
          <div style="font-size:12.5px;font-weight:700;margin-top:5px">${esc(sk.nameEn)}</div>
          <div style="font-size:11.5px;color:var(--text-secondary);margin-top:2px">${esc(sk.base)}</div>
        </div>
      ` : ''}
    `;
  }

  function renderSkillDetail(id) {
    const k = DB.skillCards.find((x) => x.id === id) || DB.skillCards[0];
    const picked = state.selectedCustoms[k.id] || [];
    const customCost = picked.length * 36;
    const locked = k.plv > state.plv;

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG} Back</button>
        <div style="display:flex;gap:6px;align-items:center">
          ${rarityBadgeHtml(k.rarity, true)}
          ${planLogoHtml(k.plan)}
        </div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:9px">
        <div style="display:flex;align-items:center;gap:11px">
          ${entityThumbHtml('skills', k.id, k.rarity, true)}
          <div style="flex:1;min-width:0">
            <h2 style="font-size:16.5px;font-weight:800;line-height:1.25">${labelText(k.nameEn, k.ruby)}</h2>
            <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px">
              <span class="tag muted">${k.category}</span>
              <span class="tag muted num">Stam ${k.cost}</span>
              <span class="tag muted num">Cost ${k.contestPower + customCost}</span>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap">
          ${k.plv > 1 ? `<span class="tag ${locked ? 'neg' : 'pos'} num">PLv.${k.plv}${locked ? ` (Need +${k.plv - state.plv})` : ' Unlocked ✓'}</span>` : ''}
          ${k.tags.map((t) => `<span class="tag ${t.includes('Legend') ? 'lr' : 'brand'}">${t}</span>`).join('')}
        </div>

        <div class="p-seg">
          <button type="button" class="${state.skillMode === 'base' ? 'active' : ''}" data-set="skillMode:base">Base</button>
          <button type="button" class="${state.skillMode === 'plus' ? 'active' : ''}" data-set="skillMode:plus">+ Upgraded</button>
          <button type="button" class="${state.skillMode === 'custom' ? 'active' : ''}" data-set="skillMode:custom">++ Custom (${picked.length}/2)</button>
        </div>

        <div class="effect-box">
          <div style="font-size:12.5px;line-height:1.5">${esc(state.skillMode === 'base' ? k.base : k.plus)}</div>
          ${picked.length ? `<div style="border-top:1px solid var(--border-hairline);padding-top:6px;font-size:11.5px;color:var(--brand-ink)"><strong>Active Customizations (+${customCost} Contest Power):</strong><br>${picked.map((cid) => {
            const cObj = k.customizations.find((x) => x.id === cid);
            return cObj ? `• ${esc(cObj.label)}: ${esc(cObj.effect)}` : '';
          }).join('<br>')}</div>` : ''}
        </div>
      </div>

      ${k.customizations.length ? `
        <div class="p-card" style="display:flex;flex-direction:column;gap:7px">
          <div class="p-sec-head">
            <span class="p-sec-title">N.I.A / Legend Customizations</span>
            <span class="app-screen-sub num">${picked.length}/2 (+36 ea)</span>
          </div>
          ${k.customizations.map((cm) => {
            const on = picked.includes(cm.id);
            return `<button class="check-row ${on ? 'checked' : ''}" type="button" data-toggle-custom="${k.id}:${cm.id}"><span class="check-box">${on ? '✓' : ''}</span><span><strong style="font-size:12px;display:block">${esc(cm.label)}</strong><span style="font-size:11px;color:var(--text-secondary)">${esc(cm.effect)}</span></span></button>`;
          }).join('')}
        </div>
      ` : ''}

      <div class="p-card">
        <div class="p-sec-title" style="margin-bottom:6px">How to Obtain</div>
        ${k.grantedBy.map((g) => (g.type === 'pIdol' || g.type === 'support'
          ? `<button class="row-item" style="padding:8px 0" type="button" data-push="${g.type}:${g.id}"><span style="flex:1;font-size:12.5px;font-weight:600">${esc(g.label)}</span><span class="tag brand">Open →</span></button>`
          : `<div style="font-size:12px;color:var(--text-secondary);padding:4px 0">• ${esc(g.label)}</div>`)).join('')}
      </div>
    `;
  }

  function renderEventDetail(id) {
    const ev = DB.events.find((x) => x.id === id) || DB.events[0];
    return `
      <div class="back-bar"><button class="back-btn" type="button" data-pop>${BACK_SVG} Back</button><span class="tag brand">${ev.badge}</span></div>
      <div class="p-card" style="border-top:4px solid ${ev.accent};display:flex;flex-direction:column;gap:8px">
        <h2 style="font-size:17px;font-weight:800">${labelText(ev.nameEn, ev.ruby)}</h2>
        <div class="app-screen-sub num">${ev.startDate} – ${ev.endDate} (${state.timezone.toUpperCase()})</div>
        <p style="font-size:12.5px;color:var(--text-secondary)">${esc(ev.summary)}</p>
        <div class="effect-box"><strong style="font-size:12px">Key Rewards</strong><span style="font-size:12px;color:var(--pos)">${esc(ev.rewards)}</span></div>
        <div style="font-size:12px;color:var(--text-secondary)">${ev.stages.map((st) => `• ${esc(st)}`).join('<br>')}</div>
        ${ev.type === 'Contest' ? `<button class="p-btn primary" type="button" data-jump-sub="events:contest">Open 3-Slot Contest Breakdown →</button>` : ''}
        ${ev.welfareSupportId ? `<button class="p-btn" type="button" data-push="support:${ev.welfareSupportId}">Inspect Welfare Support Card →</button>` : ''}
      </div>
    `;
  }

  function renderBannerDetail(id) {
    const b = DB.banners.find((x) => x.id === id) || DB.banners[0];
    return `
      <div class="back-bar"><button class="back-btn" type="button" data-pop>${BACK_SVG} Back</button><span class="tag ${b.type === 'Fes' ? 'brand' : 'ssr'}">${b.type}</span></div>
      <div class="p-card" style="border-top:4px solid ${b.accent};display:flex;flex-direction:column;gap:8px">
        <h2 style="font-size:17px;font-weight:800">${labelText(b.nameEn, b.ruby)}</h2>
        <div style="display:flex;gap:6px"><span class="tag brand">${b.rate}</span><span class="tag muted num">Spark ${b.spark} pts</span><span class="tag muted">${b.badge}</span></div>
        <p style="font-size:12.5px;color:var(--text-secondary)">${esc(b.notes)}</p>
      </div>
      <div class="p-card-tight">
        <div style="padding:10px 12px;border-bottom:1px solid var(--border-hairline);font-weight:700;font-size:12.5px">Featured Pickup Cards</div>
        ${b.featured.map((f) => {
          const item = f.type === 'pIdol' ? DB.pIdols.find((p) => p.id === f.id) : DB.supportCards.find((s) => s.id === f.id);
          return item ? `<button class="row-item" type="button" data-push="${f.type}:${item.id}"><span style="flex:1;font-weight:600;font-size:12.5px">${esc(item.titleEn || item.nameEn)}</span><span class="tag brand">Inspect →</span></button>` : '';
        }).join('')}
      </div>
    `;
  }

  // ==================== 7. DEDICATED SETTINGS SCREEN ====================
  function renderSettings() {
    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG} Back</button>
        <span class="tag muted">Settings</span>
      </div>

      <div class="app-screen-title">Settings</div>

      <div class="p-card-tight">
        <div style="padding:10px 13px 4px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase">Language &amp; Reading</div>
        <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:7px">
          <div style="font-weight:600;font-size:12.5px">Card Text Display</div>
          <div class="p-seg">
            <button type="button" class="${state.lang === 'en' ? 'active' : ''}" data-set="lang:en">English</button>
            <button type="button" class="${state.lang === 'ruby' ? 'active' : ''}" data-set="lang:ruby">JP + Ruby</button>
            <button type="button" class="${state.lang === 'both' ? 'active' : ''}" data-set="lang:both">EN + JP</button>
          </div>
        </div>
        <div class="setting-row">
          <div><strong style="font-size:12.5px;display:block">Show Furigana Readings</strong><span class="app-screen-sub">Display kana above kanji in cards &amp; choices</span></div>
          <button class="toggle-switch ${state.furigana ? 'on' : ''}" type="button" data-toggle-bool="furigana" aria-label="Toggle Furigana"><span class="toggle-knob"></span></button>
        </div>
        <div class="setting-row">
          <div><strong style="font-size:12.5px;display:block">Romaji Keyword Search</strong><span class="app-screen-sub">Match "kouchou", "zekkouchou", "onzon"</span></div>
          <button class="toggle-switch ${state.romajiSearch ? 'on' : ''}" type="button" data-toggle-bool="romajiSearch" aria-label="Toggle Romaji Search"><span class="toggle-knob"></span></button>
        </div>
      </div>

      <div class="p-card-tight">
        <div style="padding:10px 13px 4px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase">Theme &amp; Oshi Accent</div>
        <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:7px">
          <div style="font-weight:600;font-size:12.5px">Appearance</div>
          <div class="p-seg">
            <button type="button" class="${state.theme === 'light' ? 'active' : ''}" data-set="theme:light">Hatsuboshi Light</button>
            <button type="button" class="${state.theme === 'dark' ? 'active' : ''}" data-set="theme:dark">Stage Dark</button>
          </div>
        </div>
        <div style="padding:8px 13px 4px;font-weight:600;font-size:12.5px">Oshi Idol Accent Color</div>
        <div class="oshi-swatch-grid">
          ${DB.oshiThemes.map((o) => `
            <button class="oshi-btn ${state.oshi === o.id ? 'active' : ''}" type="button" data-set="oshi:${o.id}">
              ${o.id === 'hatsuboshi'
                ? `<span class="hatsuboshi-badge" style="width:30px;height:30px;border-radius:999px;background:#FF6B1A">${STAR_SVG}</span>`
                : `<img class="oshi-face-img" style="border-color:${o.color}" src="assets/idols/${o.id}.png" alt="${o.name}">`}
              <span>${o.name}</span>
            </button>
          `).join('')}
        </div>
      </div>

      <div class="p-card-tight">
        <div style="padding:10px 13px 4px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase">Producer Defaults &amp; Clock</div>
        <div class="setting-row">
          <div><strong style="font-size:12.5px;display:block">Your Producer Level (PLv)</strong><span class="app-screen-sub">Auto-marks locked Skill Cards in Dex</span></div>
          <div style="display:flex;align-items:center;gap:6px">
            <button class="p-icon-btn" type="button" data-step-plv="-5" style="width:28px;height:28px">−5</button>
            <strong class="num" style="min-width:32px;text-align:center">${state.plv}</strong>
            <button class="p-icon-btn" type="button" data-step-plv="5" style="width:28px;height:28px">+5</button>
          </div>
        </div>
        <div class="setting-row" style="flex-direction:column;align-items:stretch;gap:7px">
          <div style="display:flex;justify-content:space-between"><strong style="font-size:12.5px">Event &amp; Daily Reset Clock</strong><span class="app-screen-sub num">Daily Reset 05:00 JST</span></div>
          <div class="p-seg">
            <button type="button" class="${state.timezone === 'local' ? 'active' : ''}" data-set="timezone:local">Device Local</button>
            <button type="button" class="${state.timezone === 'jst' ? 'active' : ''}" data-set="timezone:jst">JST (UTC+9)</button>
          </div>
        </div>
      </div>

      <div class="p-card-tight">
        <div style="padding:10px 13px 4px;font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase">Catalog &amp; Credits</div>
        <div class="setting-row">
          <div><strong style="font-size:12.5px;display:block">Game Data &amp; Image Pack</strong><span class="app-screen-sub">${esc(state.syncMsg)}</span></div>
          <button class="p-chip active" type="button" data-check-update>Check</button>
        </div>
        <div class="setting-row">
          <div><strong style="font-size:12.5px;display:block">Cached Card Art</strong><span class="app-screen-sub num">${state.cacheCleared ? '0.0 MB (Cleared)' : '42.6 MB on device'}</span></div>
          <button class="p-chip" type="button" data-clear-cache>Clear</button>
        </div>
        <div class="setting-row" style="flex-direction:column;align-items:flex-start;gap:3px">
          <strong style="font-size:12px">Open-Source Attribution</strong>
          <span class="app-screen-sub">Calculators &amp; data powered by gakumas-tools (gktools.ris.moe, BSD-3-Clause), gakumasu-diff, NatsumeLS EN Translations, and Rezarhb's PlayRun Guide.</span>
        </div>
      </div>
    `;
  }

  // ==================== MODAL BOTTOM SHEETS ====================
  function renderSheet() {
    const el = document.getElementById('phone-sheet');
    if (!state.sheet) { el.className = 'sheet-backdrop'; el.innerHTML = ''; return; }
    let inner = '';
    if (state.sheet === 'idolFilter') {
      inner = `
        <div class="sheet-handle"></div>
        <div class="p-sec-head"><strong style="font-size:15px">Filter P-Idols</strong><button class="p-link" type="button" data-reset-idol>Reset</button></div>
        <div style="font-size:11.5px;font-weight:700;color:var(--text-muted)">CHARACTER</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap">
          <button class="p-chip ${state.idolFilterId === 'All' ? 'active' : ''}" type="button" data-set="idolFilterId:All">All Idols</button>
          ${DB.idols.map((idl) => `<button class="p-chip ${state.idolFilterId === idl.id ? 'active' : ''}" type="button" data-set="idolFilterId:${idl.id}">${idl.en.split(' ')[0]}</button>`).join('')}
        </div>
        <button class="p-btn primary" type="button" data-close-sheet>Apply Filters</button>
      `;
    } else if (state.sheet === 'comparePickA' || state.sheet === 'comparePickB') {
      const slot = state.sheet === 'comparePickA' ? 'cmpA' : 'cmpB';
      inner = `
        <div class="sheet-handle"></div>
        <strong style="font-size:15px">Pick Support Card</strong>
        <div class="p-card-tight">
          ${DB.supportCards.map((s) => `<button class="row-item" type="button" data-pick-cmp="${slot}:${s.id}"><span class="tag ${attrClass(s.type)}">${s.attrCode}</span><span style="flex:1;font-size:12.5px;font-weight:600">${esc(s.nameEn)}</span><span class="tag muted">${s.metaTags[0]}</span></button>`).join('')}
        </div>
      `;
    } else if (state.sheet === 'deckPinner') {
      inner = `
        <div class="sheet-handle"></div>
        <div class="p-sec-head"><strong style="font-size:15px">Active Produce Deck</strong><button class="p-link" type="button" data-close-sheet>Done</button></div>
        ${[...DB.pIdols.slice(0, 3).map((p) => ({ id: p.id, label: `${DB.idolById[p.idolId].en.split(' ')[0]} · ${p.titleEn}`, tag: 'P-Idol' })), ...DB.supportCards.map((s) => ({ id: s.id, label: s.nameEn, tag: s.type }))].map((x) => {
          const on = state.pinnedDeck.includes(x.id);
          return `<button class="check-row ${on ? 'checked' : ''}" type="button" data-toggle-pin="${x.id}"><span class="check-box">${on ? '✓' : ''}</span><span style="flex:1;font-size:12px;font-weight:600">${esc(x.label)}</span><span class="tag muted">${x.tag}</span></button>`;
        }).join('')}
      `;
    }
    el.className = 'sheet-backdrop open';
    el.innerHTML = `<div class="sheet-body">${inner}</div>`;
  }

  // ==================== MASTER RENDER ====================
  function render() {
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.dataset.oshi = state.oshi;
    document.documentElement.dataset.furigana = state.furigana ? 'on' : 'off';

    const oshiObj = DB.oshiThemes.find((o) => o.id === state.oshi) || DB.oshiThemes[0];
    const asideLabel = document.getElementById('aside-accent-label');
    if (asideLabel) asideLabel.textContent = `${oshiObj.name} (${state.theme})`;
    const clockEl = document.getElementById('status-clock');
    if (clockEl) clockEl.textContent = state.timezone === 'jst' ? '10:41 JST' : '09:41';

    const scroll = document.getElementById('phone-scroll');
    const top = state.routeStack[state.routeStack.length - 1];
    let html = '';
    if (top) {
      if (top.name === 'pIdol') html = renderPIdolDetail(top.id);
      else if (top.name === 'support') html = renderSupportDetail(top.id);
      else if (top.name === 'skill') html = renderSkillDetail(top.id);
      else if (top.name === 'event') html = renderEventDetail(top.id);
      else if (top.name === 'banner') html = renderBannerDetail(top.id);
      else if (top.name === 'settings') html = renderSettings();
    } else {
      if (state.tab === 'home') html = renderHome();
      else if (state.tab === 'dex') html = renderDex();
      else if (state.tab === 'calc') html = renderCalc();
      else if (state.tab === 'events') html = renderEvents();
      else html = renderTools();
    }
    scroll.innerHTML = html;
    renderSheet();
    scroll.querySelectorAll('.chip-scroll .p-chip.active').forEach((ch) => {
      ch.scrollIntoView({ block: 'nearest', inline: 'center' });
    });

    // Update bottom nav active state
    document.querySelectorAll('.pnav-btn').forEach((btn) => {
      btn.classList.toggle('active', !top && btn.dataset.tab === state.tab);
    });
    // Sync outer showcase shortcuts
    document.querySelectorAll('[data-jump]').forEach((btn) => {
      const val = btn.dataset.jump;
      const isCur = (top && top.name === 'settings' && val === 'settings')
        || (!top && val === state.tab)
        || (!top && val === `${state.tab}:${state.dexSub || ''}`)
        || (!top && val === `${state.tab}:${state.calcSub || ''}`)
        || (!top && val === `${state.tab}:${state.eventsSub || ''}`)
        || (!top && val === `${state.tab}:${state.toolsSub || ''}`);
      btn.classList.toggle('active', isCur);
    });
  }

  // ==================== EVENT DELEGATION ====================
  document.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) {
      if (e.target.id === 'phone-sheet') { state.sheet = null; renderSheet(); }
      return;
    }

    if (t.dataset.tab) { switchTab(t.dataset.tab); return; }
    if (t.dataset.jump) {
      const [main, sub] = t.dataset.jump.split(':');
      if (main === 'settings') { state.routeStack = [{ name: 'settings', id: null }]; render(); return; }
      switchTab(main, sub || null);
      return;
    }
    if (t.dataset.jumpSub) {
      const [main, sub] = t.dataset.jumpSub.split(':');
      switchTab(main, sub);
      return;
    }
    if (t.dataset.push) {
      const [name, id] = t.dataset.push.split(':');
      pushRoute(name, id || null);
      return;
    }
    if (t.hasAttribute('data-pop')) { popRoute(); return; }
    if (t.dataset.set) {
      const [k, v] = t.dataset.set.split(':');
      state[k] = v;
      render();
      return;
    }
    if (t.dataset.numSet) {
      const [k, v] = t.dataset.numSet.split(':');
      state[k] = Number(v);
      render();
      return;
    }
    if (t.dataset.boolSet) {
      const [k, v] = t.dataset.boolSet.split(':');
      state[k] = v === '1';
      render();
      return;
    }
    if (t.dataset.toggleBool) {
      state[t.dataset.toggleBool] = !state[t.dataset.toggleBool];
      render();
      return;
    }
    if (t.hasAttribute('data-cycle-lang')) {
      state.lang = state.lang === 'both' ? 'en' : state.lang === 'en' ? 'ruby' : 'both';
      render();
      return;
    }
    if (t.hasAttribute('data-toggle-idol-view')) {
      state.idolView = state.idolView === 'grid' ? 'list' : 'grid';
      render();
      return;
    }
    if (t.dataset.openSheet) { state.sheet = t.dataset.openSheet; renderSheet(); return; }
    if (t.hasAttribute('data-close-sheet')) { state.sheet = null; renderSheet(); return; }
    if (t.hasAttribute('data-reset-idol')) {
      state.idolPlan = 'All'; state.idolAvail = 'All'; state.idolFilterId = 'All'; state.sheet = null; render(); return;
    }
    if (t.dataset.pickCmp) {
      const [slot, id] = t.dataset.pickCmp.split(':');
      state[slot] = id;
      state.sheet = null;
      render();
      return;
    }
    if (t.dataset.compareWith) {
      state.cmpA = t.dataset.compareWith;
      switchTab('tools', 'compare');
      return;
    }
    if (t.dataset.togglePin) {
      const id = t.dataset.togglePin;
      state.pinnedDeck = state.pinnedDeck.includes(id) ? state.pinnedDeck.filter((x) => x !== id) : [...state.pinnedDeck, id];
      render();
      return;
    }
    if (t.dataset.toggleTe) {
      const key = t.dataset.toggleTe;
      state.trueEndChecks[key] = !state.trueEndChecks[key];
      render();
      return;
    }
    if (t.dataset.setCh) {
      const [id, v] = t.dataset.setCh.split(':');
      state.challengeVariant[id] = v;
      render();
      return;
    }
    if (t.dataset.toggleCustom) {
      const [skId, cId] = t.dataset.toggleCustom.split(':');
      const cur = state.selectedCustoms[skId] || [];
      if (cur.includes(cId)) state.selectedCustoms[skId] = cur.filter((x) => x !== cId);
      else if (cur.length < 2) state.selectedCustoms[skId] = [...cur, cId];
      state.skillMode = 'custom';
      render();
      return;
    }
    if (t.dataset.toggleMemPool) {
      const id = t.dataset.toggleMemPool;
      state.memPoolIds = state.memPoolIds.includes(id) ? state.memPoolIds.filter((x) => x !== id) : [...state.memPoolIds, id];
      render();
      return;
    }
    if (t.dataset.toggleMemTarget) {
      const id = t.dataset.toggleMemTarget;
      state.memTargetIds = state.memTargetIds.includes(id) ? state.memTargetIds.filter((x) => x !== id) : [...state.memTargetIds, id];
      render();
      return;
    }
    if (t.dataset.simSlot) {
      state.contestSlotIdx = Number(t.dataset.simSlot);
      switchTab('calc', 'contest');
      return;
    }
    if (t.dataset.stepPlv) {
      state.plv = Math.min(60, Math.max(1, state.plv + Number(t.dataset.stepPlv)));
      render();
      return;
    }
    if (t.hasAttribute('data-check-update')) {
      state.syncMsg = 'Synced just now · GitHub v2026.12.17 ✓';
      render();
      return;
    }
    if (t.hasAttribute('data-clear-cache')) {
      state.cacheCleared = true;
      render();
      return;
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.input) {
      state[el.dataset.input] = el.value;
      const pos = el.selectionStart;
      render();
      const restored = document.querySelector(`[data-input="${el.dataset.input}"]`);
      if (restored) { restored.focus(); restored.setSelectionRange(pos, pos); }
    } else if (el.dataset.num) {
      state[el.dataset.num] = Number(el.value) || 0;
      const key = el.dataset.num;
      render();
      const restored = document.querySelector(`[data-num="${key}"]`);
      if (restored) { restored.focus(); }
    }
  });

  document.addEventListener('change', (e) => {
    if (e.target.dataset.numSelect) {
      state[e.target.dataset.numSelect] = Number(e.target.value);
      render();
    }
  });

  render();
})();
