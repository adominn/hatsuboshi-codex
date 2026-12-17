// Hatsuboshi Codex — Interactive 390dp Native Phone Prototype Controller
(() => {
  const DB = window.GAKUMAS_DB;

  const state = {
    theme: 'light',          // Default: Hatsuboshi Academy Light (Gakumas official bright feel)
    lang: 'both',            // 'en' | 'ruby' | 'both'
    tab: 'home',             // 'home' | 'idols' | 'supports' | 'skills' | 'events'
    routeStack: [],          // [{ name: 'pIdol'|'support'|'skill'|'event'|'banner'|'compare'|'choices', id }]
    sheet: null,             // null | 'idolFilter' | 'supportFilter' | 'comparePickA' | 'comparePickB' | 'deckPinner'

    // Search & Filters
    homeQuery: '',
    idolQuery: '',
    idolView: 'grid',        // 'grid' | 'list'
    idolPlan: 'All',
    idolRarity: 'All',
    idolAvail: 'All',
    idolFilterId: 'All',

    supQuery: '',
    supView: 'grid',
    supType: 'All',
    supPlan: 'All',
    supAvail: 'All',
    supLb: 2,

    pIdolSkillPlus: false,
    pIdolItemLb2: false,

    skillKind: 'skill',      // 'skill' | 'item'
    skillQuery: '',
    skillKeyword: 'all',
    skillPlus: false,

    eventsTab: 'events',     // 'events' | 'banners'
    eventStatus: 'current',  // 'current' | 'upcoming' | 'ended'
    bannerType: 'All',

    // Tools state
    cmpA: 'sup-asari-tea',
    cmpB: 'sup-rooftop-dance',
    cmpLbA: 0,
    cmpLbB: 4,
    choiceQuery: '',
    choiceOnlyDeck: true,
    pinnedDeck: ['p-saki-cm', 'sup-asari-tea', 'sup-rooftop-dance'],
    favorites: ['p-saki-cm', 'sup-asari-tea'],
  };

  // URL params for deep-linking & automated screenshot inspection
  const q = new URLSearchParams(location.search);
  if (['light', 'dark'].includes(q.get('theme'))) state.theme = q.get('theme');
  if (['en', 'ruby', 'both'].includes(q.get('lang'))) state.lang = q.get('lang');
  if (['home', 'idols', 'supports', 'skills', 'events'].includes(q.get('tab'))) state.tab = q.get('tab');
  if (q.get('screen')) {
    const [name, id] = q.get('screen').split(':');
    state.routeStack = [{ name, id: id || null }];
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const rubyHtml = (segs) => segs.map(([b, r]) => r ? `<ruby>${esc(b)}<rt>${esc(r)}</rt></ruby>` : esc(b)).join('');
  const labelText = (en, segs, compact = false) => {
    if (state.lang === 'en') return esc(en);
    if (state.lang === 'ruby') return `<span class="ruby-text jp">${rubyHtml(segs)}</span>`;
    return compact ? esc(en) : `<span>${esc(en)}</span><span class="ruby-sub ruby-text jp">${rubyHtml(segs)}</span>`;
  };
  const planClass = (p) => p.toLowerCase();
  const attrClass = (t) => ({ Vocal: 'vo', Dance: 'da', Visual: 'vi', Assist: 'as' }[t] || 'muted');
  const attrColor = (t) => ({ Vocal: 'var(--vo)', Dance: 'var(--da)', Visual: 'var(--vi)', Assist: 'var(--as)' }[t] || 'var(--brand)');

  const STAR_SVG = `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4L12 2z"/></svg>`;
  const BACK_SVG = `<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.5 5L7.5 10l5 5"/></svg>`;
  const CHEV_SVG = `<svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg>`;
  const GRID_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="2" y="2" width="5" height="5" rx="1"/><rect x="9" y="2" width="5" height="5" rx="1"/><rect x="2" y="9" width="5" height="5" rx="1"/><rect x="9" y="9" width="5" height="5" rx="1"/></svg>`;
  const LIST_SVG = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 4h10M3 8h10M3 12h10"/></svg>`;
  const HEART_SVG = `<svg viewBox="0 0 20 20" fill="currentColor"><path d="M10 17.2l-1.2-1.1C4.5 12.2 2 9.9 2 6.9 2 4.6 3.8 2.8 6.1 2.8c1.3 0 2.6.6 3.4 1.6h1c.8-1 2.1-1.6 3.4-1.6C16.2 2.8 18 4.6 18 6.9c0 3-2.5 5.3-6.8 9.2L10 17.2z"/></svg>`;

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

  function switchTab(tab) {
    state.tab = tab;
    state.routeStack = [];
    state.sheet = null;
    render();
    document.getElementById('phone-scroll').scrollTop = 0;
  }

  // ---------- 1. HOME (EXPLORE HUB) ----------
  function renderHome() {
    const qStr = state.homeQuery.trim().toLowerCase();
    const liveItems = [
      ...DB.events.filter((e) => e.status === 'current').map((e) => ({ kind: 'event', id: e.id, title: e.nameEn, ruby: e.ruby, sub: e.type, badge: e.badge, accent: e.accent })),
      ...DB.banners.filter((b) => b.status === 'current').map((b) => ({ kind: 'banner', id: b.id, title: b.nameEn, ruby: b.ruby, sub: b.rate, badge: b.badge, accent: b.accent })),
    ];
    const newestP = DB.pIdols.filter((p) => p.isNew);
    const newestS = DB.supportCards.filter((s) => s.isNew).slice(0, 2);

    // Global instant search results if typing
    let searchHtml = '';
    if (qStr) {
      const mP = DB.pIdols.filter((p) => p.titleEn.toLowerCase().includes(qStr) || DB.idolById[p.idolId].en.toLowerCase().includes(qStr) || p.plan.toLowerCase().includes(qStr));
      const mS = DB.supportCards.filter((s) => s.nameEn.toLowerCase().includes(qStr) || s.type.toLowerCase().includes(qStr));
      const mK = DB.skillsAndItems.filter((k) => k.nameEn.toLowerCase().includes(qStr) || k.keywords.some((kw) => kw.includes(qStr)) || k.base.toLowerCase().includes(qStr));
      const mE = DB.events.filter((e) => e.nameEn.toLowerCase().includes(qStr) || e.type.toLowerCase().includes(qStr));
      const total = mP.length + mS.length + mK.length + mE.length;

      searchHtml = `
        <div class="p-card-tight">
          <div style="padding:10px 13px;border-bottom:1px solid var(--border-hairline);font-size:12px;font-weight:700;color:var(--text-muted)">
            ${total} results for "${esc(state.homeQuery)}"
          </div>
          ${mP.slice(0, 3).map((p) => {
            const idol = DB.idolById[p.idolId];
            return `<button class="row-item" type="button" data-push="pIdol:${p.id}"><span class="idol-avatar" style="background:${idol.color}22;color:${idol.color}">${idol.ch}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:13px">${esc(p.titleEn)}</strong><span class="app-screen-sub">${esc(idol.en)} · ${p.plan}</span></span><span class="tag ssr">P-Idol</span></button>`;
          }).join('')}
          ${mS.slice(0, 3).map((s) => `<button class="row-item" type="button" data-push="support:${s.id}"><span class="idol-avatar" style="background:var(--${attrClass(s.type)}-tint);color:var(--${attrClass(s.type)}-ink)">${s.attrCode}</span><span style="flex:1;min-width:0"><strong style="display:block;font-size:13px">${esc(s.nameEn)}</strong><span class="app-screen-sub">${s.type} · ${s.plan}</span></span><span class="tag ${attrClass(s.type)}">Support</span></button>`).join('')}
          ${mK.slice(0, 3).map((k) => `<button class="row-item" type="button" data-push="skill:${k.id}"><span style="flex:1;min-width:0"><strong style="display:block;font-size:13px">${esc(k.nameEn)}</strong><span class="app-screen-sub">${k.plan} · ${k.keywordNames.join(', ')}</span></span><span class="tag muted">${k.kind === 'skill' ? 'Skill' : 'P-Item'}</span></button>`).join('')}
          ${mE.slice(0, 2).map((e) => `<button class="row-item" type="button" data-push="event:${e.id}"><span style="flex:1;min-width:0"><strong style="display:block;font-size:13px">${esc(e.nameEn)}</strong><span class="app-screen-sub">${e.type} · ${e.badge}</span></span><span class="tag brand">Event</span></button>`).join('')}
          ${!total ? `<div style="padding:16px;text-align:center;color:var(--text-muted);font-size:12.5px">No matches. Try "Saki", "kouchou", "Tea", or "Contest".</div>` : ''}
        </div>
      `;
    }

    return `
      <div class="app-top">
        <div class="app-brand-row">
          <span class="hatsuboshi-badge">${STAR_SVG}</span>
          <div>
            <div class="app-screen-title">Hatsuboshi Codex</div>
            <div class="app-screen-sub">Gakuen Idolmaster Guide</div>
          </div>
        </div>
        <button class="p-chip" type="button" data-cycle-lang>${state.lang === 'en' ? 'EN' : state.lang === 'ruby' ? 'JP+Ruby' : 'EN / JP'}</button>
      </div>

      <input class="p-search" type="search" placeholder="Search idols, supports, skills, events..." value="${esc(state.homeQuery)}" data-input="homeQuery" aria-label="Global search">

      ${searchHtml || `
        <div class="p-sec-head">
          <span class="p-sec-title">Live Now</span>
          <button class="p-link" type="button" data-tab="events">All Events &amp; Banners</button>
        </div>
        <div class="live-rail">
          ${liveItems.map((it) => `
            <button class="live-card" type="button" data-push="${it.kind}:${it.id}">
              <div class="live-card-art" style="background:linear-gradient(135deg, ${it.accent}24, ${it.accent}0c);border-bottom:2px solid ${it.accent}">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span class="tag" style="background:${it.accent};color:#fff">${esc(it.sub)}</span>
                  <span class="tag warn">${esc(it.badge)}</span>
                </div>
                <strong style="font-size:13px;line-height:1.25">${esc(it.title)}</strong>
              </div>
              <div class="live-card-body">
                <div class="ruby-text jp" style="font-size:11.5px;color:var(--text-secondary)">${state.lang === 'en' ? 'Tap for stages, rewards &amp; cards' : rubyHtml(it.ruby)}</div>
              </div>
            </button>
          `).join('')}
        </div>

        <div class="p-sec-head">
          <span class="p-sec-title">Explore Database</span>
        </div>
        <div class="explore-grid">
          <button class="explore-tile" type="button" data-tab="idols">
            <div class="explore-tile-top"><span>P-Idols</span><span class="tag brand num">${DB.pIdols.length}</span></div>
            <span class="explore-tile-sub">Stats, skills &amp; unique items</span>
          </button>
          <button class="explore-tile" type="button" data-tab="supports">
            <div class="explore-tile-top"><span>Support Cards</span><span class="tag vo num">${DB.supportCards.length}</span></div>
            <span class="explore-tile-sub">LB0–LB4 scaling &amp; passives</span>
          </button>
          <button class="explore-tile" type="button" data-tab="skills">
            <div class="explore-tile-top"><span>Skills &amp; Items</span><span class="tag da num">${DB.skillsAndItems.length}</span></div>
            <span class="explore-tile-sub">Base / + effects &amp; keywords</span>
          </button>
          <button class="explore-tile" type="button" data-open-banners>
            <div class="explore-tile-top"><span>Banner History</span><span class="tag vi num">${DB.banners.length}</span></div>
            <span class="explore-tile-sub">Rates, spark &amp; rerun dates</span>
          </button>
          <button class="explore-tile" type="button" data-push="compare">
            <div class="explore-tile-top"><span>Card Compare</span><span class="tag as">Tool</span></div>
            <span class="explore-tile-sub">Side-by-side LB scaling</span>
          </button>
          <button class="explore-tile" type="button" data-push="choices">
            <div class="explore-tile-top"><span>Event Helper</span><span class="tag sense">Tool</span></div>
            <span class="explore-tile-sub">Produce &amp; support choices</span>
          </button>
        </div>

        <div class="p-sec-head">
          <span class="p-sec-title">Recently Added</span>
          <button class="p-link" type="button" data-tab="idols">Browse all</button>
        </div>
        <div class="p-card-tight">
          ${newestP.map((p) => {
            const idol = DB.idolById[p.idolId];
            return `
              <button class="row-item" type="button" data-push="pIdol:${p.id}">
                <span class="idol-avatar" style="background:${idol.color}22;color:${idol.color}">${idol.ch}</span>
                <span style="flex:1;min-width:0">
                  <strong style="display:block;font-size:13px">${esc(p.titleEn)}</strong>
                  <span class="app-screen-sub">${labelText(idol.en, idol.ruby, true)} · ${p.plan}</span>
                </span>
                <span class="tag ${p.availability === 'Fes' ? 'brand' : 'ssr'}">${p.availability}</span>
              </button>
            `;
          }).join('')}
          ${newestS.map((s) => `
            <button class="row-item" type="button" data-push="support:${s.id}">
              <span class="idol-avatar" style="background:var(--${attrClass(s.type)}-tint);color:var(--${attrClass(s.type)}-ink)">${s.attrCode}</span>
              <span style="flex:1;min-width:0">
                <strong style="display:block;font-size:13px">${esc(s.nameEn)}</strong>
                <span class="app-screen-sub">${s.type} · ${s.plan} Support</span>
              </span>
              <span class="tag ${attrClass(s.type)}">${s.rarity}</span>
            </button>
          `).join('')}
        </div>
      `}
    `;
  }

  // ---------- 2. P-IDOLS EXPLORER ----------
  function renderIdols() {
    const qStr = state.idolQuery.trim().toLowerCase();
    const filtered = DB.pIdols.filter((p) => {
      const idol = DB.idolById[p.idolId];
      if (state.idolPlan !== 'All' && p.plan !== state.idolPlan) return false;
      if (state.idolRarity !== 'All' && p.rarity !== state.idolRarity) return false;
      if (state.idolAvail !== 'All' && p.availability !== state.idolAvail) return false;
      if (state.idolFilterId !== 'All' && p.idolId !== state.idolFilterId) return false;
      if (qStr && !(p.titleEn.toLowerCase().includes(qStr) || idol.en.toLowerCase().includes(qStr))) return false;
      return true;
    });
    const activeCount = [state.idolPlan, state.idolRarity, state.idolAvail, state.idolFilterId].filter((v) => v !== 'All').length;

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">P-Idols</div>
          <div class="app-screen-sub num">${filtered.length} of ${DB.pIdols.length} cards</div>
        </div>
        <button class="p-icon-btn" type="button" data-toggle-idol-view aria-label="Toggle grid or list view">
          ${state.idolView === 'grid' ? LIST_SVG : GRID_SVG}
        </button>
      </div>

      <div class="search-row">
        <input class="p-search" type="search" placeholder="Search P-Idol or character..." value="${esc(state.idolQuery)}" data-input="idolQuery">
        <button class="p-filter-btn ${activeCount ? 'has-active' : ''}" type="button" data-open-sheet="idolFilter">Filter${activeCount ? ` (${activeCount})` : ''} ▾</button>
      </div>

      <div class="chip-scroll">
        ${['All', 'Sense', 'Logic', 'Anomaly'].map((pl) => `<button class="p-chip ${state.idolPlan === pl ? 'active' : ''}" type="button" data-set="idolPlan:${pl}">${pl}</button>`).join('')}
        ${['Fes', 'Limited', 'Permanent'].map((av) => `<button class="p-chip ${state.idolAvail === av ? 'active' : ''}" type="button" data-set="idolAvail:${state.idolAvail === av ? 'All' : av}">${av}</button>`).join('')}
      </div>

      ${!filtered.length ? `<div class="p-card" style="text-align:center;color:var(--text-muted)">No P-Idols match. <button class="p-link" type="button" data-reset-idol-filters>Reset filters</button></div>` : state.idolView === 'grid' ? `
        <div class="card-grid-2">
          ${filtered.map((p) => {
            const idol = DB.idolById[p.idolId];
            return `
              <button class="gacha-card" type="button" data-push="pIdol:${p.id}">
                <div class="card-art-slot" style="background:linear-gradient(145deg, ${idol.color}28, ${idol.color}0a);border-bottom:2px solid ${idol.color}">
                  <span class="card-art-crest" style="color:${idol.color}">${idol.ch}</span>
                  <div class="card-art-top">
                    <span class="tag ${p.rarity === 'SSR' ? 'ssr' : 'sr'}">${p.rarity}</span>
                    <span class="tag ${planClass(p.plan)}">${p.plan}</span>
                  </div>
                  <div class="card-art-id">
                    <span class="idol-avatar" style="width:28px;height:28px;font-size:13px;background:${idol.color};color:#fff">${idol.ch}</span>
                    <span class="tag ${attrClass(p.specialty)}">${p.specialty}</span>
                  </div>
                </div>
                <div class="card-tile-body">
                  <div class="card-tile-title">${esc(p.titleEn)}</div>
                  <div class="card-tile-sub">${labelText(idol.en, idol.ruby)}</div>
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
                <span class="idol-avatar" style="background:${idol.color}22;color:${idol.color}">${idol.ch}</span>
                <span style="flex:1;min-width:0">
                  <strong style="display:block;font-size:13px">${esc(p.titleEn)}</strong>
                  <span class="app-screen-sub">${labelText(idol.en, idol.ruby, true)} · ${p.specialty}</span>
                </span>
                <span style="display:flex;flex-direction:column;align-items:flex-end;gap:3px">
                  <span class="tag ${planClass(p.plan)}">${p.plan}</span>
                  <span style="font-size:11px;color:var(--text-muted)">${p.availability}</span>
                </span>
              </button>
            `;
          }).join('')}
        </div>
      `}
    `;
  }

  // ---------- 3. SUPPORT CARDS EXPLORER ----------
  function renderSupports() {
    const qStr = state.supQuery.trim().toLowerCase();
    const filtered = DB.supportCards.filter((s) => {
      if (state.supType !== 'All' && s.type !== state.supType) return false;
      if (state.supPlan !== 'All' && s.plan !== state.supPlan) return false;
      if (state.supAvail !== 'All' && s.availability !== state.supAvail) return false;
      if (qStr && !s.nameEn.toLowerCase().includes(qStr)) return false;
      return true;
    });
    const activeCount = [state.supPlan, state.supAvail].filter((v) => v !== 'All').length;

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">Support Cards</div>
          <div class="app-screen-sub num">${filtered.length} cards · Tap for LB0–LB4</div>
        </div>
        <button class="p-chip active" type="button" data-push="compare">Compare</button>
      </div>

      <div class="search-row">
        <input class="p-search" type="search" placeholder="Search support card..." value="${esc(state.supQuery)}" data-input="supQuery">
        <button class="p-filter-btn ${activeCount ? 'has-active' : ''}" type="button" data-open-sheet="supportFilter">Filter${activeCount ? ` (${activeCount})` : ''} ▾</button>
      </div>

      <div class="chip-scroll">
        ${['All', 'Vocal', 'Dance', 'Visual', 'Assist'].map((tp) => `<button class="p-chip ${state.supType === tp ? 'active' : ''}" type="button" data-set="supType:${tp}">${tp}</button>`).join('')}
      </div>

      <div class="card-grid-2">
        ${filtered.map((s) => {
          const ac = attrClass(s.type);
          return `
            <button class="gacha-card" type="button" data-push="support:${s.id}">
              <div class="card-art-slot" style="background:var(--${ac}-tint);border-bottom:2px solid var(--${ac})">
                <span class="card-art-crest" style="color:var(--${ac})">${s.attrCode}</span>
                <div class="card-art-top">
                  <span class="tag ${s.rarity === 'SSR' ? 'ssr' : 'sr'}">${s.rarity}</span>
                  <span class="tag ${ac}">${s.type}</span>
                </div>
                <div class="card-art-id">
                  <span class="tag ${s.plan === 'Free' ? 'muted' : planClass(s.plan)}">${s.plan}</span>
                  <span style="font-size:11px;font-weight:700;color:var(--${ac}-ink)" class="num">+${s.scaling.spLessonRate[4]}% SP</span>
                </div>
              </div>
              <div class="card-tile-body">
                <div class="card-tile-title">${esc(s.nameEn)}</div>
                <div class="card-tile-sub">${labelText(s.availability, s.ruby)}</div>
              </div>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  // ---------- 4. SKILLS & P-ITEMS EXPLORER ----------
  function renderSkills() {
    const qStr = state.skillQuery.trim().toLowerCase();
    const keywords = [
      { id: 'all', en: 'All', ruby: [['全', 'すべ'], ['て', null]] },
      { id: 'kouchou', en: 'Good Cond.', ruby: [['好調', 'こうちょう']] },
      { id: 'shuchu', en: 'Conc.', ruby: [['集中', 'しゅうちゅう']] },
      { id: 'kouinshou', en: 'Good Impr.', ruby: [['好印象', 'こういんしょう']] },
      { id: 'yaruki', en: 'Motiv.', ruby: [['やる気', 'やるき']] },
      { id: 'zenryoku', en: 'Full Power', ruby: [['全力', 'ぜんりょく']] },
      { id: 'onzon', en: 'Preserv.', ruby: [['温存', 'おんぞん']] },
    ];
    const list = DB.skillsAndItems.filter((x) => {
      if (x.kind !== state.skillKind) return false;
      if (state.skillKeyword !== 'all' && !x.keywords.includes(state.skillKeyword)) return false;
      if (qStr && !(x.nameEn.toLowerCase().includes(qStr) || x.base.toLowerCase().includes(qStr) || x.keywords.some((k) => k.includes(qStr)))) return false;
      return true;
    });

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">Skills &amp; Items</div>
          <div class="app-screen-sub num">${list.length} entries</div>
        </div>
        <button class="p-chip ${state.skillPlus ? 'active' : ''}" type="button" data-toggle-skill-plus>${state.skillPlus ? '+ Upgraded' : 'Base Effect'}</button>
      </div>

      <div class="p-seg">
        <button class="${state.skillKind === 'skill' ? 'active' : ''}" type="button" data-set="skillKind:skill">Skill Cards</button>
        <button class="${state.skillKind === 'item' ? 'active' : ''}" type="button" data-set="skillKind:item">P-Items</button>
      </div>

      <input class="p-search" type="search" placeholder="Search EN, JP, or romaji (kouchou, zenryoku)..." value="${esc(state.skillQuery)}" data-input="skillQuery">

      <div class="chip-scroll">
        ${keywords.map((kw) => `
          <button class="p-chip ${state.skillKeyword === kw.id ? 'active' : ''}" type="button" data-set="skillKeyword:${kw.id}">
            ${state.lang === 'ruby' ? rubyHtml(kw.ruby) : state.lang === 'en' ? esc(kw.en) : `${esc(kw.en)} · ${rubyHtml(kw.ruby)}`}
          </button>
        `).join('')}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px">
        ${list.map((sk) => `
          <button class="p-card" style="text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:6px" type="button" data-push="skill:${sk.id}">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div>
                <strong style="font-size:13.5px">${esc(sk.nameEn)}${state.skillPlus ? ' +' : ''}</strong>
                ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(sk.ruby)}</span>` : ''}
              </div>
              <div style="display:flex;gap:4px">
                <span class="tag ${planClass(sk.plan)}">${sk.plan}</span>
                ${sk.cost ? `<span class="tag muted num">Cost ${sk.cost}</span>` : ''}
              </div>
            </div>
            <p style="font-size:12.5px;color:var(--text-secondary);line-height:1.45">${esc(state.skillPlus ? sk.plus : sk.base)}</p>
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;color:var(--brand-ink);font-weight:600">
              <span>Granted by ${sk.grantedBy.length} card${sk.grantedBy.length > 1 ? 's' : ''}</span>
              ${CHEV_SVG}
            </div>
          </button>
        `).join('')}
      </div>
    `;
  }

  // ---------- 5. EVENTS (CURRENT / UPCOMING / ENDED) & BANNER HISTORY ----------
  function renderEvents() {
    const counts = {
      current: DB.events.filter((e) => e.status === 'current').length,
      upcoming: DB.events.filter((e) => e.status === 'upcoming').length,
      ended: DB.events.filter((e) => e.status === 'ended').length,
    };
    const evs = DB.events.filter((e) => e.status === state.eventStatus);
    const bns = DB.banners.filter((b) => state.bannerType === 'All' || b.type === state.bannerType);

    return `
      <div class="app-top">
        <div>
          <div class="app-screen-title">${state.eventsTab === 'events' ? 'Events' : 'Banner History'}</div>
          <div class="app-screen-sub">Times shown in your local timezone</div>
        </div>
      </div>

      <div class="p-seg">
        <button class="${state.eventsTab === 'events' ? 'active' : ''}" type="button" data-set="eventsTab:events">Events (${DB.events.length})</button>
        <button class="${state.eventsTab === 'banners' ? 'active' : ''}" type="button" data-set="eventsTab:banners">Banners (${DB.banners.length})</button>
      </div>

      ${state.eventsTab === 'events' ? `
        <div class="chip-scroll">
          <button class="p-chip ${state.eventStatus === 'current' ? 'active' : ''}" type="button" data-set="eventStatus:current">Current (${counts.current})</button>
          <button class="p-chip ${state.eventStatus === 'upcoming' ? 'active' : ''}" type="button" data-set="eventStatus:upcoming">Upcoming (${counts.upcoming})</button>
          <button class="p-chip ${state.eventStatus === 'ended' ? 'active' : ''}" type="button" data-set="eventStatus:ended">Ended (${counts.ended})</button>
        </div>

        <div style="display:flex;flex-direction:column;gap:10px">
          ${evs.map((ev) => `
            <button class="gacha-card" type="button" data-push="event:${ev.id}">
              <div class="live-card-art" style="height:auto;background:linear-gradient(135deg, ${ev.accent}22, ${ev.accent}08);border-bottom:2px solid ${ev.accent};gap:6px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span class="tag" style="background:${ev.accent};color:#fff">${esc(ev.type)}</span>
                  <span class="tag ${ev.urgent ? 'warn' : ev.status === 'upcoming' ? 'pos' : 'muted'}">${esc(ev.badge)}</span>
                </div>
                <div>
                  <strong style="font-size:14px">${esc(ev.nameEn)}</strong>
                  ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(ev.ruby)}</span>` : ''}
                </div>
              </div>
              <div class="card-tile-body" style="padding:10px 12px;gap:5px">
                <div class="num" style="font-size:11.5px;color:var(--text-muted)">${ev.startDate} → ${ev.endDate} (JST)</div>
                <div style="font-size:12.5px;color:var(--text-secondary)">${esc(ev.rewards)}</div>
              </div>
            </button>
          `).join('')}
        </div>
      ` : `
        <div class="chip-scroll">
          ${['All', 'Fes', 'Limited', 'Platina', 'Birthday'].map((bt) => `<button class="p-chip ${state.bannerType === bt ? 'active' : ''}" type="button" data-set="bannerType:${bt}">${bt}</button>`).join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:10px">
          ${bns.map((b) => `
            <button class="gacha-card" type="button" data-push="banner:${b.id}">
              <div class="live-card-art" style="height:auto;background:linear-gradient(135deg, ${b.accent}24, ${b.accent}08);border-bottom:2px solid ${b.accent};gap:6px">
                <div style="display:flex;justify-content:space-between;align-items:center">
                  <span class="tag" style="background:${b.accent};color:#fff">${esc(b.type)} · ${esc(b.rate)}</span>
                  <span class="tag ${b.status === 'current' ? 'warn' : b.status === 'upcoming' ? 'pos' : 'muted'}">${esc(b.badge)}</span>
                </div>
                <div>
                  <strong style="font-size:14px">${esc(b.nameEn)}</strong>
                  ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(b.ruby)}</span>` : ''}
                </div>
              </div>
              <div class="card-tile-body" style="padding:10px 12px;gap:6px">
                <div class="num" style="font-size:11.5px;color:var(--text-muted)">${b.startDate} → ${b.endDate} · Spark ${b.spark} pts</div>
                <div style="display:flex;gap:5px;flex-wrap:wrap">
                  ${b.featured.map((f) => {
                    const label = f.type === 'pIdol' ? DB.pIdols.find((x) => x.id === f.id)?.titleEn : DB.supportCards.find((x) => x.id === f.id)?.nameEn;
                    return `<span class="tag muted">${esc(label || '')}</span>`;
                  }).join('')}
                </div>
              </div>
            </button>
          `).join('')}
        </div>
      `}
    `;
  }

  // ---------- DETAIL SCREENS (PUSHED ON STACK) ----------
  function renderPIdolDetail(id) {
    const p = DB.pIdols.find((x) => x.id === id) || DB.pIdols[0];
    const idol = DB.idolById[p.idolId];
    const skill = DB.skillsAndItems.find((s) => s.id === p.uniqueSkillId);
    const item = DB.skillsAndItems.find((s) => s.id === p.uniqueItemId);
    const bns = DB.banners.filter((b) => p.bannerIds.includes(b.id));
    const choices = DB.eventChoices.filter((c) => c.sourceId === p.id);
    const fav = state.favorites.includes(p.id);
    const pinned = state.pinnedDeck.includes(p.id);

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <button class="p-icon-btn ${fav ? 'active' : ''}" type="button" data-fav="${p.id}" aria-label="Bookmark">${HEART_SVG}</button>
      </div>

      <div class="detail-hero">
        <div class="detail-hero-art" style="background:linear-gradient(145deg, ${idol.color}2e, ${idol.color}0a);border-bottom:2.5px solid ${idol.color}">
          <span class="card-art-crest" style="color:${idol.color};font-size:74px">${idol.ch}</span>
          <div style="display:flex;gap:5px;flex-wrap:wrap;position:relative;z-index:1;margin-bottom:10px">
            <span class="tag ${p.rarity === 'SSR' ? 'ssr' : 'sr'}">${p.rarity}</span>
            <span class="tag ${planClass(p.plan)}">${p.plan}</span>
            <span class="tag ${attrClass(p.specialty)}">${p.specialty}</span>
            <span class="tag brand">${p.availability}</span>
          </div>
          <div style="display:flex;align-items:center;gap:10px;position:relative;z-index:1">
            <span class="idol-avatar" style="width:44px;height:44px;font-size:18px;background:${idol.color};color:#fff">${idol.ch}</span>
            <div>
              <h2 style="font-size:17px;font-weight:800;line-height:1.2">${esc(p.titleEn)}</h2>
              <div style="font-size:12.5px;color:var(--text-secondary)">${labelText(idol.en + ' · ' + idol.unit, idol.ruby)}</div>
            </div>
          </div>
        </div>
        <div class="detail-hero-body">
          <div class="stat-matrix">
            <div class="stat-box"><div class="stat-box-label" style="color:var(--vo)">Vocal</div><div class="stat-box-val num">${p.stats.vo}</div><div class="stat-box-bonus num">${p.bonuses.vo}</div></div>
            <div class="stat-box"><div class="stat-box-label" style="color:var(--da)">Dance</div><div class="stat-box-val num">${p.stats.da}</div><div class="stat-box-bonus num">${p.bonuses.da}</div></div>
            <div class="stat-box"><div class="stat-box-label" style="color:var(--vi)">Visual</div><div class="stat-box-val num">${p.stats.vi}</div><div class="stat-box-bonus num">${p.bonuses.vi}</div></div>
            <div class="stat-box"><div class="stat-box-label" style="color:var(--text-muted)">Stamina</div><div class="stat-box-val num">${p.stats.stam}</div><div class="stat-box-bonus">Base</div></div>
          </div>
          <div class="action-pair">
            <button class="p-btn ${pinned ? 'active' : ''}" type="button" data-pin="${p.id}">${pinned ? 'Pinned to Helper' : '+ Event Helper'}</button>
            <button class="p-btn primary" type="button" data-push="choices">View Choices</button>
          </div>
        </div>
      </div>

      <div class="p-card" style="display:flex;flex-direction:column;gap:10px">
        <div class="p-sec-head">
          <span class="p-sec-title">Unique Skill Card</span>
          <div class="p-seg" style="width:146px">
            <button class="${!state.pIdolSkillPlus ? 'active' : ''}" type="button" data-bool="pIdolSkillPlus:0">Base</button>
            <button class="${state.pIdolSkillPlus ? 'active' : ''}" type="button" data-bool="pIdolSkillPlus:1">+ Plus</button>
          </div>
        </div>
        <button class="effect-box" style="border:0;text-align:left;cursor:pointer" type="button" data-push="skill:${skill.id}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <strong style="font-size:13.5px">${esc(skill.nameEn)}${state.pIdolSkillPlus ? ' +' : ''}</strong>
            <span class="tag muted num">Cost ${skill.cost}</span>
          </div>
          ${state.lang !== 'en' ? `<span class="ruby-text jp" style="font-size:11.5px;color:var(--text-muted)">${rubyHtml(skill.ruby)}</span>` : ''}
          <p style="font-size:12.5px;color:var(--text-secondary)">${esc(state.pIdolSkillPlus ? skill.plus : skill.base)}</p>
        </button>

        <div class="p-sec-head" style="margin-top:4px">
          <span class="p-sec-title">Unique P-Item</span>
          <div class="p-seg" style="width:136px">
            <button class="${!state.pIdolItemLb2 ? 'active' : ''}" type="button" data-bool="pIdolItemLb2:0">LB0</button>
            <button class="${state.pIdolItemLb2 ? 'active' : ''}" type="button" data-bool="pIdolItemLb2:1">LB2+</button>
          </div>
        </div>
        <button class="effect-box" style="border:0;text-align:left;cursor:pointer" type="button" data-push="skill:${item.id}">
          <strong style="font-size:13.5px">${esc(item.nameEn)}${state.pIdolItemLb2 ? ' +' : ''}</strong>
          ${state.lang !== 'en' ? `<span class="ruby-text jp" style="font-size:11.5px;color:var(--text-muted)">${rubyHtml(item.ruby)}</span>` : ''}
          <p style="font-size:12.5px;color:var(--text-secondary)">${esc(state.pIdolItemLb2 ? item.plus : item.base)}</p>
        </button>
      </div>

      ${choices.length ? `
        <div class="p-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="p-sec-head"><span class="p-sec-title">Produce Event Choices</span><button class="p-link" type="button" data-push="choices">All Choices</button></div>
          ${choices.map((c) => `
            <div style="font-size:12.5px;font-weight:700">${esc(c.titleEn)}</div>
            ${c.choices.map((opt) => `<div class="choice-box"><div style="font-size:12.5px;font-weight:600">${labelText(opt.en, opt.ruby)}</div><div class="choice-out">${esc(opt.out)}</div></div>`).join('')}
          `).join('')}
        </div>
      ` : ''}

      <div class="p-card-tight">
        <div style="padding:11px 13px;border-bottom:1px solid var(--border-hairline)" class="p-sec-head">
          <span class="p-sec-title">Banner History (${bns.length})</span>
          <span class="app-screen-sub num">Debut ${p.releaseDate}</span>
        </div>
        ${bns.map((b) => `
          <button class="row-item" type="button" data-push="banner:${b.id}">
            <span style="flex:1;min-width:0">
              <strong style="display:block;font-size:13px">${esc(b.nameEn)}</strong>
              <span class="app-screen-sub num">${b.startDate} → ${b.endDate} · ${b.rate}</span>
            </span>
            <span class="tag ${b.status === 'current' ? 'warn' : 'muted'}">${esc(b.badge)}</span>
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderSupportDetail(id) {
    const s = DB.supportCards.find((x) => x.id === id) || DB.supportCards[0];
    const ac = attrClass(s.type);
    const lb = state.supLb;
    const skill = DB.skillsAndItems.find((x) => x.id === s.grantedSkillId);
    const choices = DB.eventChoices.filter((c) => s.eventChoiceIds.includes(c.id));
    const pinned = state.pinnedDeck.includes(s.id);

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <button class="p-chip active" type="button" data-compare-with="${s.id}">Compare Card</button>
      </div>

      <div class="detail-hero">
        <div class="detail-hero-art" style="background:var(--${ac}-tint);border-bottom:2.5px solid var(--${ac})">
          <span class="card-art-crest" style="color:var(--${ac});font-size:74px">${s.attrCode}</span>
          <div style="display:flex;gap:5px;position:relative;z-index:1;margin-bottom:8px">
            <span class="tag ${s.rarity === 'SSR' ? 'ssr' : 'sr'}">${s.rarity}</span>
            <span class="tag ${ac}">${s.type}</span>
            <span class="tag ${s.plan === 'Free' ? 'muted' : planClass(s.plan)}">${s.plan}</span>
            <span class="tag brand">${s.availability}</span>
          </div>
          <h2 style="font-size:17px;font-weight:800;position:relative;z-index:1">${esc(s.nameEn)}</h2>
          ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp" style="position:relative;z-index:1">${rubyHtml(s.ruby)}</span>` : ''}
        </div>
        <div class="detail-hero-body">
          <div class="p-sec-head">
            <span class="p-sec-title">Limit Break Level</span>
            <span class="tag brand num">LB${lb} · Lv.${s.lbLevels[lb]}</span>
          </div>
          <div class="lb-row">
            ${[0, 1, 2, 3, 4].map((idx) => `
              <button class="lb-pill num ${lb === idx ? 'active' : ''}" type="button" data-set-lb="${idx}">
                <span>LB${idx}</span><small>Lv.${s.lbLevels[idx]}</small>
              </button>
            `).join('')}
          </div>
          <div class="stat-matrix">
            <div class="stat-box"><div class="stat-box-label" style="color:var(--${ac})">Initial</div><div class="stat-box-val num">+${s.scaling.initialStat[lb]}</div></div>
            <div class="stat-box"><div class="stat-box-label">SP Rate</div><div class="stat-box-val num">+${s.scaling.spLessonRate[lb]}%</div></div>
            <div class="stat-box"><div class="stat-box-label">Bonus</div><div class="stat-box-val num">+${s.scaling.lessonBonus[lb].toFixed(1)}%</div></div>
            <div class="stat-box"><div class="stat-box-label">Heal</div><div class="stat-box-val num">+${s.scaling.eventHeal[lb]}</div></div>
          </div>
          <div class="action-pair">
            <button class="p-btn ${pinned ? 'active' : ''}" type="button" data-pin="${s.id}">${pinned ? 'Pinned to Helper' : '+ Event Helper'}</button>
            <button class="p-btn primary" type="button" data-compare-with="${s.id}">Compare LB</button>
          </div>
        </div>
      </div>

      <div class="p-card">
        <div class="p-sec-head" style="margin-bottom:8px"><span class="p-sec-title">Support Abilities at LB${lb}</span></div>
        <table class="cmp-table">
          <thead><tr><th>Ability</th><th class="n">Req.</th><th class="n">Value</th></tr></thead>
          <tbody>
            ${s.passives.map((ps) => {
              const locked = lb < ps.reqLb;
              return `<tr style="${locked ? 'color:var(--text-muted)' : ''}"><td>${esc(ps.label)}</td><td class="n num">LB${ps.reqLb}</td><td class="n num ${!locked && ps.reqLb === lb && lb > 0 ? 'cmp-win' : ''}">${esc(ps.vals[lb])}</td></tr>`;
            }).join('')}
          </tbody>
        </table>
      </div>

      <button class="p-card" style="text-align:left;cursor:pointer;display:flex;flex-direction:column;gap:6px" type="button" data-push="skill:${skill.id}">
        <div class="p-sec-head"><span class="p-sec-title">Granted Skill Card</span>${CHEV_SVG}</div>
        <strong style="font-size:13.5px">${esc(skill.nameEn)}</strong>
        <p style="font-size:12.5px;color:var(--text-secondary)">${esc(skill.base)}</p>
      </button>

      ${choices.length ? `
        <div class="p-card" style="display:flex;flex-direction:column;gap:8px">
          <div class="p-sec-head"><span class="p-sec-title">Support Event Choices</span></div>
          ${choices.map((c) => `
            <div style="font-size:12.5px;font-weight:700">${esc(c.titleEn)}</div>
            ${c.choices.map((opt) => `<div class="choice-box"><div style="font-size:12.5px;font-weight:600">${labelText(opt.en, opt.ruby)}</div><div class="choice-out">${esc(opt.out)}</div></div>`).join('')}
          `).join('')}
        </div>
      ` : ''}
    `;
  }

  function renderSkillDetail(id) {
    const sk = DB.skillsAndItems.find((x) => x.id === id) || DB.skillsAndItems[0];
    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <span class="tag ${planClass(sk.plan)}">${sk.plan} · ${sk.category}</span>
      </div>
      <div class="p-card" style="display:flex;flex-direction:column;gap:10px">
        <div>
          <h2 style="font-size:18px;font-weight:800">${esc(sk.nameEn)}</h2>
          ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(sk.ruby)}</span>` : ''}
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:8px">
            <span class="tag ${sk.rarity === 'SSR' ? 'ssr' : 'sr'}">${sk.rarity}</span>
            ${sk.cost ? `<span class="tag muted num">Stamina Cost ${sk.cost}</span>` : ''}
            ${sk.keywordNames.map((k) => `<span class="tag brand">${esc(k)}</span>`).join('')}
          </div>
        </div>
        <div class="effect-box">
          <div style="font-size:11.5px;font-weight:700;color:var(--text-muted)">BASE EFFECT</div>
          <p style="font-size:13px">${esc(sk.base)}</p>
        </div>
        <div class="effect-box" style="border:1px solid var(--brand);background:var(--brand-tint)">
          <div style="font-size:11.5px;font-weight:700;color:var(--brand-ink)">${sk.kind === 'skill' ? '+ UPGRADED EFFECT' : 'LB2+ UPGRADED EFFECT'}</div>
          <p style="font-size:13px">${esc(sk.plus)}</p>
        </div>
      </div>

      <div class="p-card-tight">
        <div style="padding:11px 13px;border-bottom:1px solid var(--border-hairline)"><span class="p-sec-title">Granted By (${sk.grantedBy.length})</span></div>
        ${sk.grantedBy.map((g) => `
          <button class="row-item" type="button" data-push="${g.type}:${g.id}">
            <span style="flex:1;font-weight:600;font-size:13px">${esc(g.label)}</span>
            <span class="tag muted">${g.type === 'pIdol' ? 'P-Idol' : 'Support'}</span>
            ${CHEV_SVG}
          </button>
        `).join('')}
      </div>
    `;
  }

  function renderEventDetail(id) {
    const ev = DB.events.find((x) => x.id === id) || DB.events[0];
    const relBanner = DB.banners.find((b) => b.id === ev.relatedBannerId);
    const welfare = DB.supportCards.find((s) => s.id === ev.welfareSupportId);
    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <span class="tag ${ev.urgent ? 'warn' : ev.status === 'upcoming' ? 'pos' : 'muted'}">${esc(ev.badge)}</span>
      </div>
      <div class="detail-hero">
        <div class="detail-hero-art" style="background:linear-gradient(135deg, ${ev.accent}28, ${ev.accent}0a);border-bottom:2.5px solid ${ev.accent}">
          <span class="tag" style="background:${ev.accent};color:#fff;margin-bottom:8px">${esc(ev.type)}</span>
          <h2 style="font-size:17px;font-weight:800">${esc(ev.nameEn)}</h2>
          ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(ev.ruby)}</span>` : ''}
          <div class="num" style="font-size:12px;color:var(--text-secondary);margin-top:6px">${ev.startDate} → ${ev.endDate} (JST)</div>
        </div>
        <div class="detail-hero-body">
          <p style="font-size:13px;color:var(--text-secondary)">${esc(ev.summary)}</p>
          <div class="effect-box">
            <div style="font-size:11.5px;font-weight:700;color:var(--brand-ink)">KEY REWARDS</div>
            <div style="font-size:13px;font-weight:600">${esc(ev.rewards)}</div>
          </div>
          <div>
            <div class="p-sec-title" style="margin-bottom:6px">Event Checklist &amp; Stages</div>
            <ul style="margin:0;padding-left:18px;font-size:12.5px;color:var(--text-secondary);display:flex;flex-direction:column;gap:4px">
              ${ev.stages.map((st) => `<li>${esc(st)}</li>`).join('')}
            </ul>
          </div>
        </div>
      </div>

      ${welfare ? `
        <button class="p-card" style="text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px" type="button" data-push="support:${welfare.id}">
          <div><div style="font-size:11px;font-weight:700;color:var(--as-ink)">EVENT WELFARE SUPPORT CARD</div><strong style="font-size:13.5px">${esc(welfare.nameEn)} (${welfare.rarity} ${welfare.type})</strong></div>
          ${CHEV_SVG}
        </button>
      ` : ''}

      ${relBanner ? `
        <button class="p-card" style="text-align:left;cursor:pointer;display:flex;align-items:center;justify-content:space-between;gap:10px" type="button" data-push="banner:${relBanner.id}">
          <div><div style="font-size:11px;font-weight:700;color:var(--brand-ink)">RELATED BANNER</div><strong style="font-size:13.5px">${esc(relBanner.nameEn)} (${relBanner.rate})</strong></div>
          ${CHEV_SVG}
        </button>
      ` : ''}
    `;
  }

  function renderBannerDetail(id) {
    const b = DB.banners.find((x) => x.id === id) || DB.banners[0];
    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <span class="tag ${b.status === 'current' ? 'warn' : b.status === 'upcoming' ? 'pos' : 'muted'}">${esc(b.badge)}</span>
      </div>
      <div class="detail-hero">
        <div class="detail-hero-art" style="background:linear-gradient(135deg, ${b.accent}28, ${b.accent}0a);border-bottom:2.5px solid ${b.accent}">
          <span class="tag" style="background:${b.accent};color:#fff;margin-bottom:8px">${esc(b.type)} · ${esc(b.rate)}</span>
          <h2 style="font-size:17px;font-weight:800">${esc(b.nameEn)}</h2>
          ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(b.ruby)}</span>` : ''}
          <div class="num" style="font-size:12px;color:var(--text-secondary);margin-top:6px">${b.startDate} → ${b.endDate} · Spark ${b.spark} Exchange Pts</div>
        </div>
        <div class="detail-hero-body">
          <p style="font-size:13px;color:var(--text-secondary)">${esc(b.notes)}</p>
        </div>
      </div>

      <div class="p-card-tight">
        <div style="padding:11px 13px;border-bottom:1px solid var(--border-hairline)"><span class="p-sec-title">Featured Pickup Cards</span></div>
        ${b.featured.map((f) => {
          if (f.type === 'pIdol') {
            const p = DB.pIdols.find((x) => x.id === f.id);
            const idol = DB.idolById[p.idolId];
            return `<button class="row-item" type="button" data-push="pIdol:${p.id}"><span class="idol-avatar" style="background:${idol.color}22;color:${idol.color}">${idol.ch}</span><span style="flex:1"><strong style="display:block;font-size:13px">${esc(p.titleEn)}</strong><span class="app-screen-sub">${esc(idol.en)} · ${p.plan} P-Idol</span></span><span class="tag ssr">0.75%</span>${CHEV_SVG}</button>`;
          }
          const s = DB.supportCards.find((x) => x.id === f.id);
          return `<button class="row-item" type="button" data-push="support:${s.id}"><span class="idol-avatar" style="background:var(--${attrClass(s.type)}-tint);color:var(--${attrClass(s.type)}-ink)">${s.attrCode}</span><span style="flex:1"><strong style="display:block;font-size:13px">${esc(s.nameEn)}</strong><span class="app-screen-sub">${s.type} · ${s.plan} Support</span></span><span class="tag ${attrClass(s.type)}">1.0%</span>${CHEV_SVG}</button>`;
        }).join('')}
      </div>
    `;
  }

  function renderCompareScreen() {
    const a = DB.supportCards.find((x) => x.id === state.cmpA) || DB.supportCards[0];
    const b = DB.supportCards.find((x) => x.id === state.cmpB) || DB.supportCards[1];
    const rows = [
      { label: 'Level Cap', va: `Lv.${a.lbLevels[state.cmpLbA]}`, vb: `Lv.${b.lbLevels[state.cmpLbB]}`, na: a.lbLevels[state.cmpLbA], nb: b.lbLevels[state.cmpLbB] },
      { label: 'Initial Stat', va: `+${a.scaling.initialStat[state.cmpLbA]}`, vb: `+${b.scaling.initialStat[state.cmpLbB]}`, na: a.scaling.initialStat[state.cmpLbA], nb: b.scaling.initialStat[state.cmpLbB] },
      { label: 'SP Lesson Rate', va: `+${a.scaling.spLessonRate[state.cmpLbA]}%`, vb: `+${b.scaling.spLessonRate[state.cmpLbB]}%`, na: a.scaling.spLessonRate[state.cmpLbA], nb: b.scaling.spLessonRate[state.cmpLbB] },
      { label: 'Lesson Bonus', va: `+${a.scaling.lessonBonus[state.cmpLbA].toFixed(1)}%`, vb: `+${b.scaling.lessonBonus[state.cmpLbB].toFixed(1)}%`, na: a.scaling.lessonBonus[state.cmpLbA], nb: b.scaling.lessonBonus[state.cmpLbB] },
      { label: 'Event Heal', va: `+${a.scaling.eventHeal[state.cmpLbA]}`, vb: `+${b.scaling.eventHeal[state.cmpLbB]}`, na: a.scaling.eventHeal[state.cmpLbA], nb: b.scaling.eventHeal[state.cmpLbB] },
    ];

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <div style="display:flex;gap:5px">
          <button class="p-chip" type="button" data-sync-cmp="0">Both LB0</button>
          <button class="p-chip" type="button" data-sync-cmp="4">Both LB4</button>
        </div>
      </div>

      <div class="app-screen-title">Card Compare</div>

      <div class="card-grid-2">
        <div class="p-card" style="padding:10px;display:flex;flex-direction:column;gap:7px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="tag ${attrClass(a.type)}">${a.type}</span>
            <button class="p-link" type="button" data-open-sheet="comparePickA">Swap ▾</button>
          </div>
          <strong style="font-size:12.5px;line-height:1.25">${esc(a.nameEn)}</strong>
          <div style="display:flex;gap:4px">
            ${[0, 2, 4].map((l) => `<button class="p-chip ${state.cmpLbA === l ? 'active' : ''}" style="height:24px;padding:0 7px;font-size:11px" type="button" data-set="cmpLbA:${l}">LB${l}</button>`).join('')}
          </div>
        </div>
        <div class="p-card" style="padding:10px;display:flex;flex-direction:column;gap:7px">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <span class="tag ${attrClass(b.type)}">${b.type}</span>
            <button class="p-link" type="button" data-open-sheet="comparePickB">Swap ▾</button>
          </div>
          <strong style="font-size:12.5px;line-height:1.25">${esc(b.nameEn)}</strong>
          <div style="display:flex;gap:4px">
            ${[0, 2, 4].map((l) => `<button class="p-chip ${state.cmpLbB === l ? 'active' : ''}" style="height:24px;padding:0 7px;font-size:11px" type="button" data-set="cmpLbB:${l}">LB${l}</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="p-card">
        <table class="cmp-table">
          <thead><tr><th>Stat</th><th class="n">Card A (LB${state.cmpLbA})</th><th class="n">Card B (LB${state.cmpLbB})</th></tr></thead>
          <tbody>
            ${rows.map((r) => `
              <tr>
                <td>${esc(r.label)}</td>
                <td class="n num ${r.na > r.nb ? 'cmp-win' : ''}">${r.va}</td>
                <td class="n num ${r.nb > r.na ? 'cmp-win' : ''}">${r.vb}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderChoicesScreen() {
    const qStr = state.choiceQuery.trim().toLowerCase();
    const list = DB.eventChoices.filter((c) => {
      if (state.choiceOnlyDeck && !state.pinnedDeck.includes(c.sourceId)) return false;
      if (qStr && !(c.titleEn.toLowerCase().includes(qStr) || c.sourceName.toLowerCase().includes(qStr))) return false;
      return true;
    });

    return `
      <div class="back-bar">
        <button class="back-btn" type="button" data-pop>${BACK_SVG}<span>Back</span></button>
        <button class="p-chip active" type="button" data-open-sheet="deckPinner">Edit Deck (${state.pinnedDeck.length})</button>
      </div>

      <div>
        <div class="app-screen-title">Event Choice Helper</div>
        <div class="app-screen-sub">Pin your current Produce deck to see only relevant choices</div>
      </div>

      <input class="p-search" type="search" placeholder="Search event title or card..." value="${esc(state.choiceQuery)}" data-input="choiceQuery">

      <div class="chip-scroll">
        <button class="p-chip ${state.choiceOnlyDeck ? 'active' : ''}" type="button" data-bool="choiceOnlyDeck:1">Active Deck (${state.pinnedDeck.length})</button>
        <button class="p-chip ${!state.choiceOnlyDeck ? 'active' : ''}" type="button" data-bool="choiceOnlyDeck:0">All Events (${DB.eventChoices.length})</button>
      </div>

      <div style="display:flex;flex-direction:column;gap:10px">
        ${list.length ? list.map((c) => `
          <div class="p-card" style="display:flex;flex-direction:column;gap:8px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px">
              <div>
                <strong style="font-size:13.5px">${esc(c.titleEn)}</strong>
                ${state.lang !== 'en' ? `<span class="ruby-sub ruby-text jp">${rubyHtml(c.ruby)}</span>` : ''}
                <div class="app-screen-sub">${esc(c.sourceName)}</div>
              </div>
              <span class="tag ${c.sourceType === 'pIdol' ? 'brand' : 'da'}">${c.sourceType === 'pIdol' ? 'P-Idol' : 'Support'}</span>
            </div>
            ${c.choices.map((opt, idx) => `
              <div class="choice-box">
                <div style="font-size:12.5px;font-weight:700">Choice ${idx + 1}: ${labelText(opt.en, opt.ruby)}</div>
                <div class="choice-out">${esc(opt.out)}</div>
              </div>
            `).join('')}
          </div>
        `).join('') : `<div class="p-card" style="text-align:center;color:var(--text-muted)">No matching events. Tap "All Events" or edit your Active Deck.</div>`}
      </div>
    `;
  }

  // ---------- IN-PHONE MODAL SHEETS ----------
  function renderSheet() {
    const el = document.getElementById('phone-sheet');
    if (!state.sheet) { el.classList.remove('open'); el.innerHTML = ''; return; }
    el.classList.add('open');

    if (state.sheet === 'idolFilter') {
      el.innerHTML = `
        <div class="sheet-body">
          <div class="sheet-handle"></div>
          <div class="p-sec-head"><span class="p-sec-title">Filter P-Idols</span><button class="p-link" type="button" data-reset-idol-filters>Reset all</button></div>
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text-muted)">Idol</div>
            <div class="chip-scroll">
              <button class="p-chip ${state.idolFilterId === 'All' ? 'active' : ''}" type="button" data-set="idolFilterId:All">All</button>
              ${DB.idols.map((id) => `<button class="p-chip ${state.idolFilterId === id.id ? 'active' : ''}" type="button" data-set="idolFilterId:${id.id}">${esc(id.en.split(' ')[0])}</button>`).join('')}
            </div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text-muted)">Produce Plan</div>
            <div class="chip-scroll">${['All', 'Sense', 'Logic', 'Anomaly'].map((pl) => `<button class="p-chip ${state.idolPlan === pl ? 'active' : ''}" type="button" data-set="idolPlan:${pl}">${pl}</button>`).join('')}</div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text-muted)">Rarity &amp; Availability</div>
            <div class="chip-scroll">
              ${['All', 'SSR', 'SR'].map((r) => `<button class="p-chip ${state.idolRarity === r ? 'active' : ''}" type="button" data-set="idolRarity:${r}">${r}</button>`).join('')}
              ${['Fes', 'Limited', 'Permanent'].map((a) => `<button class="p-chip ${state.idolAvail === a ? 'active' : ''}" type="button" data-set="idolAvail:${state.idolAvail === a ? 'All' : a}">${a}</button>`).join('')}
            </div>
          </div>
          <button class="p-btn primary" type="button" data-close-sheet>Apply Filters</button>
        </div>
      `;
    } else if (state.sheet === 'supportFilter') {
      el.innerHTML = `
        <div class="sheet-body">
          <div class="sheet-handle"></div>
          <div class="p-sec-head"><span class="p-sec-title">Filter Support Cards</span><button class="p-link" type="button" data-reset-sup-filters>Reset</button></div>
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text-muted)">Plan</div>
            <div class="chip-scroll">${['All', 'Sense', 'Logic', 'Anomaly', 'Free'].map((pl) => `<button class="p-chip ${state.supPlan === pl ? 'active' : ''}" type="button" data-set="supPlan:${pl}">${pl}</button>`).join('')}</div>
          </div>
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;color:var(--text-muted)">Availability</div>
            <div class="chip-scroll">${['All', 'Permanent', 'Limited', 'Fes', 'Event'].map((a) => `<button class="p-chip ${state.supAvail === a ? 'active' : ''}" type="button" data-set="supAvail:${a}">${a}</button>`).join('')}</div>
          </div>
          <button class="p-btn primary" type="button" data-close-sheet>Done</button>
        </div>
      `;
    } else if (state.sheet === 'comparePickA' || state.sheet === 'comparePickB') {
      const targetKey = state.sheet === 'comparePickA' ? 'cmpA' : 'cmpB';
      el.innerHTML = `
        <div class="sheet-body">
          <div class="sheet-handle"></div>
          <div class="p-sec-head"><span class="p-sec-title">Select Support Card (${targetKey === 'cmpA' ? 'Slot A' : 'Slot B'})</span><button class="p-link" type="button" data-close-sheet>Close</button></div>
          <div class="p-card-tight">
            ${DB.supportCards.map((s) => `
              <button class="row-item" type="button" data-pick-cmp="${targetKey}:${s.id}">
                <span class="idol-avatar" style="background:var(--${attrClass(s.type)}-tint);color:var(--${attrClass(s.type)}-ink)">${s.attrCode}</span>
                <span style="flex:1"><strong style="display:block;font-size:13px">${esc(s.nameEn)}</strong><span class="app-screen-sub">${s.type} · ${s.plan} · ${s.availability}</span></span>
                ${state[targetKey] === s.id ? '<span class="tag brand">Selected</span>' : ''}
              </button>
            `).join('')}
          </div>
        </div>
      `;
    } else if (state.sheet === 'deckPinner') {
      el.innerHTML = `
        <div class="sheet-body">
          <div class="sheet-handle"></div>
          <div class="p-sec-head"><span class="p-sec-title">Pin Active Produce Deck</span><button class="p-link" type="button" data-close-sheet>Done</button></div>
          <div class="p-card-tight">
            ${DB.pIdols.slice(0, 3).map((p) => {
              const on = state.pinnedDeck.includes(p.id);
              return `<button class="row-item" type="button" data-pin="${p.id}"><span style="flex:1;font-weight:600;font-size:13px">${esc(DB.idolById[p.idolId].en)} · ${esc(p.titleEn)}</span><span class="tag ${on ? 'brand' : 'muted'}">${on ? 'Pinned' : 'Pin'}</span></button>`;
            }).join('')}
            ${DB.supportCards.slice(0, 4).map((s) => {
              const on = state.pinnedDeck.includes(s.id);
              return `<button class="row-item" type="button" data-pin="${s.id}"><span style="flex:1;font-weight:600;font-size:13px">${esc(s.nameEn)}</span><span class="tag ${on ? 'brand' : 'muted'}">${on ? 'Pinned' : 'Pin'}</span></button>`;
            }).join('')}
          </div>
        </div>
      `;
    }
  }

  function render() {
    document.documentElement.dataset.theme = state.theme === 'dark' ? 'dark' : 'light';
    const topRoute = state.routeStack[state.routeStack.length - 1];
    const screenEl = document.getElementById('phone-scroll');

    if (topRoute) {
      if (topRoute.name === 'pIdol') screenEl.innerHTML = renderPIdolDetail(topRoute.id);
      else if (topRoute.name === 'support') screenEl.innerHTML = renderSupportDetail(topRoute.id);
      else if (topRoute.name === 'skill') screenEl.innerHTML = renderSkillDetail(topRoute.id);
      else if (topRoute.name === 'event') screenEl.innerHTML = renderEventDetail(topRoute.id);
      else if (topRoute.name === 'banner') screenEl.innerHTML = renderBannerDetail(topRoute.id);
      else if (topRoute.name === 'compare') screenEl.innerHTML = renderCompareScreen();
      else if (topRoute.name === 'choices') screenEl.innerHTML = renderChoicesScreen();
    } else {
      if (state.tab === 'home') screenEl.innerHTML = renderHome();
      else if (state.tab === 'idols') screenEl.innerHTML = renderIdols();
      else if (state.tab === 'supports') screenEl.innerHTML = renderSupports();
      else if (state.tab === 'skills') screenEl.innerHTML = renderSkills();
      else if (state.tab === 'events') screenEl.innerHTML = renderEvents();
    }

    // Sync bottom nav + outer showcase topbar highlights
    document.querySelectorAll('.pnav-btn').forEach((b) => b.classList.toggle('active', b.dataset.tab === state.tab));
    document.querySelectorAll('[data-jump-shortcut]').forEach((b) => {
      const k = b.dataset.jumpShortcut;
      const isActive = topRoute ? topRoute.name === k : state.tab === k;
      b.classList.toggle('active', isActive);
    });
    const tBtn = document.getElementById('doc-theme-btn');
    if (tBtn) tBtn.textContent = state.theme === 'light' ? 'Theme: Hatsuboshi Light' : 'Theme: Stage Dark';
    const lBtn = document.getElementById('doc-lang-btn');
    if (lBtn) lBtn.textContent = state.lang === 'both' ? 'Text: EN + JP/Ruby' : state.lang === 'ruby' ? 'Text: JP + Ruby' : 'Text: EN Only';

    renderSheet();
  }

  // ---------- Event Delegation ----------
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) { switchTab(tabBtn.dataset.tab); return; }

    const sc = e.target.closest('[data-jump-shortcut]');
    if (sc) {
      const k = sc.dataset.jumpShortcut;
      if (['home', 'idols', 'supports', 'skills', 'events'].includes(k)) switchTab(k);
      else if (k === 'banners') { state.tab = 'events'; state.eventsTab = 'banners'; state.routeStack = []; render(); }
      else { state.routeStack = [{ name: k, id: null }]; render(); }
      return;
    }

    if (e.target.closest('[data-open-banners]')) { state.tab = 'events'; state.eventsTab = 'banners'; state.routeStack = []; render(); return; }

    const pushEl = e.target.closest('[data-push]');
    if (pushEl) {
      const [name, id] = pushEl.dataset.push.split(':');
      pushRoute(name, id || null); return;
    }

    if (e.target.closest('[data-pop]')) { popRoute(); return; }

    const cmpWith = e.target.closest('[data-compare-with]');
    if (cmpWith) {
      state.cmpA = cmpWith.dataset.compareWith;
      if (state.cmpB === state.cmpA) state.cmpB = DB.supportCards.find((x) => x.id !== state.cmpA).id;
      pushRoute('compare'); return;
    }

    const setEl = e.target.closest('[data-set]');
    if (setEl) {
      const [k, v] = setEl.dataset.set.split(':');
      state[k] = /^\d+$/.test(v) ? Number(v) : v;
      render(); return;
    }

    const boolEl = e.target.closest('[data-bool]');
    if (boolEl) {
      const [k, v] = boolEl.dataset.bool.split(':');
      state[k] = v === '1';
      render(); return;
    }

    if (e.target.closest('[data-toggle-idol-view]')) { state.idolView = state.idolView === 'grid' ? 'list' : 'grid'; render(); return; }
    if (e.target.closest('[data-toggle-skill-plus]')) { state.skillPlus = !state.skillPlus; render(); return; }

    const lbEl = e.target.closest('[data-set-lb]');
    if (lbEl) { state.supLb = Number(lbEl.dataset.setLb); render(); return; }

    const syncCmp = e.target.closest('[data-sync-cmp]');
    if (syncCmp) { state.cmpLbA = Number(syncCmp.dataset.syncCmp); state.cmpLbB = Number(syncCmp.dataset.syncCmp); render(); return; }

    const sheetOpen = e.target.closest('[data-open-sheet]');
    if (sheetOpen) { state.sheet = sheetOpen.dataset.openSheet; renderSheet(); return; }

    if (e.target.closest('[data-close-sheet]') || e.target.id === 'phone-sheet') { state.sheet = null; renderSheet(); return; }

    const pickCmp = e.target.closest('[data-pick-cmp]');
    if (pickCmp) {
      const [k, id] = pickCmp.dataset.pickCmp.split(':');
      state[k] = id; state.sheet = null; render(); return;
    }

    const pinEl = e.target.closest('[data-pin]');
    if (pinEl) {
      const id = pinEl.dataset.pin;
      state.pinnedDeck = state.pinnedDeck.includes(id) ? state.pinnedDeck.filter((x) => x !== id) : [...state.pinnedDeck, id];
      render(); return;
    }

    const favEl = e.target.closest('[data-fav]');
    if (favEl) {
      const id = favEl.dataset.fav;
      state.favorites = state.favorites.includes(id) ? state.favorites.filter((x) => x !== id) : [...state.favorites, id];
      render(); return;
    }

    if (e.target.closest('[data-reset-idol-filters]')) {
      state.idolPlan = 'All'; state.idolRarity = 'All'; state.idolAvail = 'All'; state.idolFilterId = 'All'; state.idolQuery = '';
      render(); return;
    }
    if (e.target.closest('[data-reset-sup-filters]')) {
      state.supPlan = 'All'; state.supAvail = 'All'; state.supType = 'All'; state.supQuery = '';
      render(); return;
    }

    if (e.target.closest('#doc-theme-btn')) { state.theme = state.theme === 'light' ? 'dark' : 'light'; render(); return; }
    if (e.target.closest('#doc-lang-btn') || e.target.closest('[data-cycle-lang]')) {
      const order = ['both', 'ruby', 'en'];
      state.lang = order[(order.indexOf(state.lang) + 1) % order.length];
      render();
    }
  });

  document.addEventListener('input', (e) => {
    const k = e.target.dataset.input;
    if (k) {
      state[k] = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const input = document.querySelector(`[data-input="${k}"]`);
      if (input) { input.focus(); input.setSelectionRange(pos, pos); }
    }
  });

  render();
})();
