// Hatsuboshi Codex: Interactive Native Mobile GameTora Controller
(() => {
  const D = window.CODEX_DATA;

  const state = {
    tab: 'idols',              // 'idols' | 'supports' | 'skills' | 'events' | 'tools'
    theme: 'dark',             // 'dark' (Sumi) | 'light' (Washi)
    lang: 'both',              // 'en' | 'ruby' | 'both'
    mobileDetailOpen: false,

    // Idols filter & detail state
    idolQuery: '',
    idolPlan: 'All',
    idolAvail: 'All',
    selectedPIdolId: D.pIdols[0].id,
    pIdolSkillPlus: false,
    pIdolItemLb2: false,

    // Supports filter & detail state
    supQuery: '',
    supType: 'All',
    selectedSupportId: D.supportCards[0].id,
    supportLb: 2, // 0..4

    // Skills & Items state
    skillKind: 'skill',        // 'skill' | 'item'
    skillQuery: '',
    skillKeyword: 'all',
    skillPlusAll: false,

    // Events & Banners state
    eventsMode: 'events',      // 'events' | 'banners'
    eventStatus: 'current',    // 'current' | 'upcoming' | 'ended'
    bannerType: 'All',

    // Tools state (Compare & Event Choice Helper)
    toolMode: 'compare',       // 'compare' | 'choices'
    compareIds: ['sup-asari-tea', 'sup-rooftop-dance', 'sup-library-vi'],
    compareLbs: { 'sup-asari-tea': 0, 'sup-rooftop-dance': 4, 'sup-library-vi': 2 },
    choiceQuery: '',
    choiceOnlyDeck: true,
    activeDeckIds: ['p-saki-cm', 'sup-asari-tea', 'sup-rooftop-dance'],
  };

  const params = new URLSearchParams(location.search);
  if (['idols', 'supports', 'skills', 'events', 'tools'].includes(params.get('tab'))) state.tab = params.get('tab');
  if (['dark', 'light'].includes(params.get('theme'))) state.theme = params.get('theme');
  if (['en', 'ruby', 'both'].includes(params.get('lang'))) state.lang = params.get('lang');
  if (['events', 'banners'].includes(params.get('mode'))) state.eventsMode = params.get('mode');
  if (['current', 'upcoming', 'ended'].includes(params.get('status'))) state.eventStatus = params.get('status');
  if (['compare', 'choices'].includes(params.get('tool'))) state.toolMode = params.get('tool');
  if (params.get('detail') === '1') state.mobileDetailOpen = true;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderRuby(segments) {
    return segments.map(([base, reading]) => reading ? `<ruby>${esc(base)}<rt>${esc(reading)}</rt></ruby>` : esc(base)).join('');
  }

  function formatName(en, ruby, inline = false) {
    if (state.lang === 'en') return esc(en);
    if (state.lang === 'ruby') return `<span class="ruby-row">${renderRuby(ruby)}</span>`;
    if (inline) return `${esc(en)}`;
    return `<span>${esc(en)}</span><span class="bilingual-sub ruby-row">${renderRuby(ruby)}</span>`;
  }

  function tintStyle(hex) {
    return state.theme === 'dark'
      ? `background: color-mix(in srgb, ${hex} 22%, var(--surface)); color: color-mix(in srgb, ${hex} 78%, #ffffff);`
      : `background: color-mix(in srgb, ${hex} 14%, var(--surface)); color: color-mix(in srgb, ${hex} 72%, #111111);`;
  }

  const CHEV = `<svg width="14" height="14" viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg>`;

  // ---------- TAB 1: P-IDOLS ENCYCLOPEDIA ----------
  function renderIdols(root) {
    const q = state.idolQuery.trim().toLowerCase();
    const list = D.pIdols.filter((p) => {
      if (state.idolPlan !== 'All' && p.plan !== state.idolPlan) return false;
      if (state.idolAvail !== 'All' && p.availability !== state.idolAvail) return false;
      if (q && !(p.idolEn.toLowerCase().includes(q) || p.titleEn.toLowerCase().includes(q) || p.plan.toLowerCase().includes(q))) return false;
      return true;
    });
    const sel = list.find((p) => p.id === state.selectedPIdolId) || list[0] || D.pIdols[0];
    const uniqueSkill = D.skillCards.find((s) => s.id === sel.uniqueSkillId);
    const appearances = D.banners.filter((b) => sel.bannerIds.includes(b.id));

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>P-Idols Encyclopedia</h1>
          <p class="sub">${D.pIdols.length} cataloged P-Idols synced offline from gakumas-data. Tap any card for skills, items, and reruns.</p>
        </div>
        <span class="pill">Offline SQLite · v2026.12.17</span>
      </div>

      <div class="split-view ${state.mobileDetailOpen ? 'mobile-detail' : ''}">
        <div class="split-master stack">
          <div class="panel stack" style="gap:10px">
            <input class="search-input" type="search" placeholder="Search idol or P-Idol name..." value="${esc(state.idolQuery)}" data-input="idolQuery" aria-label="Search P-Idols">
            <div class="chip-bar" role="group" aria-label="Filter by plan">
              ${['All', 'Sense', 'Logic', 'Anomaly'].map((pl) => `<button class="chip" type="button" data-set="idolPlan:${pl}" aria-pressed="${state.idolPlan === pl}">${pl}</button>`).join('')}
            </div>
            <div class="chip-bar" role="group" aria-label="Filter by availability">
              ${['All', 'Permanent', 'Limited', 'Fes'].map((av) => `<button class="chip" type="button" data-set="idolAvail:${av}" aria-pressed="${state.idolAvail === av}">${av}</button>`).join('')}
            </div>
          </div>

          <div class="catalog-list" role="listbox" aria-label="P-Idols list">
            ${list.length ? list.map((p) => `
              <button class="entity-item" type="button" role="option" aria-selected="${p.id === sel.id}" data-pick-pidol="${p.id}">
                <span class="monogram" style="${tintStyle(p.color)}" aria-hidden="true">${esc(p.initial)}</span>
                <span class="entity-main">
                  <span class="entity-title">${esc(p.titleEn)}</span>
                  <span class="entity-sub">${formatName(p.idolEn, p.idolRuby, state.lang === 'en')}</span>
                </span>
                <span class="entity-right">
                  <span class="pill ${p.availability === 'Fes' ? 'warn' : p.availability === 'Limited' ? 'pos' : ''}">${esc(p.availability)}</span>
                  <span class="panel-meta">${esc(p.plan)}</span>
                </span>
              </button>
            `).join('') : `<div class="panel panel-meta">No P-Idols match current filters.</div>`}
          </div>
        </div>

        <div class="split-detail stack">
          <button class="btn compact mobile-back" type="button" data-back-master>Back to P-Idols</button>
          <section class="panel" aria-labelledby="pidol-h">
            <div class="detail-top">
              <div class="detail-id">
                <span class="monogram" style="${tintStyle(sel.color)};width:46px;height:46px;font-size:16px" aria-hidden="true">${esc(sel.initial)}</span>
                <div>
                  <h2 id="pidol-h">${esc(sel.titleEn)}</h2>
                  <div class="entity-sub">${formatName(sel.idolEn, sel.idolRuby)} · ${esc(sel.plan)} · ${esc(sel.specialty)}</div>
                </div>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap">
                <span class="pill ${sel.availability === 'Fes' ? 'warn' : ''}">${esc(sel.rarity)} · ${esc(sel.availability)}</span>
                <button class="btn compact" type="button" data-pin-deck="${sel.id}">${state.activeDeckIds.includes(sel.id) ? 'Pinned to Helper' : 'Pin to Helper'}</button>
              </div>
            </div>

            <div class="stat-grid">
              <div class="stat-cell">
                <div class="stat-label">Vocal</div>
                <div class="stat-val num">${sel.stats.vo}</div>
                <div class="stat-bonus num">${sel.bonuses.vo}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-label">Dance</div>
                <div class="stat-val num">${sel.stats.da}</div>
                <div class="stat-bonus num">${sel.bonuses.da}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-label">Visual</div>
                <div class="stat-val num">${sel.stats.vi}</div>
                <div class="stat-bonus num">${sel.bonuses.vi}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-label">Stamina</div>
                <div class="stat-val num">${sel.stats.stam}</div>
                <div class="stat-bonus">Base</div>
              </div>
            </div>

            <div class="stack" style="gap:12px">
              <div class="sub-panel">
                <div class="sub-panel-head">
                  <div>
                    <div class="sub-panel-title">Unique Skill: ${formatName(uniqueSkill.nameEn, uniqueSkill.ruby, state.lang === 'en')}</div>
                    <div class="panel-meta">${esc(uniqueSkill.category)} · Cost ${uniqueSkill.cost} · ${uniqueSkill.keywordLabels.join(', ')}</div>
                  </div>
                  <div class="segmented" role="group" aria-label="Skill upgrade state">
                    <button type="button" data-bool="pIdolSkillPlus:0" aria-pressed="${!state.pIdolSkillPlus}">Base</button>
                    <button type="button" data-bool="pIdolSkillPlus:1" aria-pressed="${state.pIdolSkillPlus}">+ Upgrade</button>
                  </div>
                </div>
                <p class="effect-text">${esc(state.pIdolSkillPlus ? uniqueSkill.plusEffect : uniqueSkill.baseEffect)}</p>
              </div>

              <div class="sub-panel">
                <div class="sub-panel-head">
                  <div>
                    <div class="sub-panel-title">Unique P-Item: ${formatName(sel.uniqueItem.nameEn, sel.uniqueItem.ruby, state.lang === 'en')}</div>
                    <div class="panel-meta">Talent Bloom upgrade at LB2 (Alt outfit at LB4)</div>
                  </div>
                  <div class="segmented" role="group" aria-label="P-Item LB state">
                    <button type="button" data-bool="pIdolItemLb2:0" aria-pressed="${!state.pIdolItemLb2}">LB0</button>
                    <button type="button" data-bool="pIdolItemLb2:1" aria-pressed="${state.pIdolItemLb2}">LB2+</button>
                  </div>
                </div>
                <p class="effect-text">${esc(state.pIdolItemLb2 ? sel.uniqueItem.lb2 : sel.uniqueItem.lb0)}</p>
              </div>
            </div>

            <div style="margin-top:16px">
              <div class="panel-head" style="margin-bottom:6px">
                <h2>Banner appearances (${appearances.length})</h2>
                <span class="panel-meta num">Released ${sel.releaseDate}</span>
              </div>
              <div>
                ${appearances.map((b) => `
                  <button class="link-row" type="button" data-jump-banner="${b.id}">
                    <span>
                      <span class="row-link-title">${esc(b.nameEn)}</span>
                      <span class="panel-meta num" style="display:block">${b.startDate} to ${b.endDate} · ${esc(b.rateLabel)}</span>
                    </span>
                    <span style="display:inline-flex;align-items:center;gap:8px">
                      <span class="pill ${b.status === 'current' ? 'warn' : ''}">${b.status === 'current' ? 'Active' : `${b.daysAgo}d ago`}</span>
                      ${CHEV}
                    </span>
                  </button>
                `).join('')}
              </div>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // ---------- TAB 2: SUPPORT CARDS ENCYCLOPEDIA (WITH LB0-LB4 SLIDER) ----------
  function renderSupports(root) {
    const q = state.supQuery.trim().toLowerCase();
    const list = D.supportCards.filter((s) => {
      if (state.supType !== 'All' && s.type !== state.supType) return false;
      if (q && !(s.nameEn.toLowerCase().includes(q) || s.type.toLowerCase().includes(q) || s.plan.toLowerCase().includes(q))) return false;
      return true;
    });
    const sel = list.find((s) => s.id === state.selectedSupportId) || list[0] || D.supportCards[0];
    const lb = state.supportLb;
    const granted = D.skillCards.find((sk) => sk.id === sel.grantedSkillId);

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>Support Cards</h1>
          <p class="sub">Inspect Limit Break scaling from LB0 (Lv.40) to LB4 (Lv.60), granted skills, and support events.</p>
        </div>
        <button class="btn compact" type="button" data-jump-compare>Compare Supports</button>
      </div>

      <div class="split-view ${state.mobileDetailOpen ? 'mobile-detail' : ''}">
        <div class="split-master stack">
          <div class="panel stack" style="gap:10px">
            <input class="search-input" type="search" placeholder="Search support card..." value="${esc(state.supQuery)}" data-input="supQuery" aria-label="Search Support Cards">
            <div class="chip-bar" role="group" aria-label="Filter by support type">
              ${['All', 'Vocal', 'Dance', 'Visual', 'Assist'].map((tp) => `<button class="chip" type="button" data-set="supType:${tp}" aria-pressed="${state.supType === tp}">${tp}</button>`).join('')}
            </div>
          </div>

          <div class="catalog-list" role="listbox" aria-label="Support cards list">
            ${list.map((s) => `
              <button class="entity-item" type="button" role="option" aria-selected="${s.id === sel.id}" data-pick-support="${s.id}">
                <span class="monogram" style="${tintStyle(s.color)}" aria-hidden="true">${esc(s.shortTag)}</span>
                <span class="entity-main">
                  <span class="entity-title">${esc(s.nameEn)}</span>
                  <span class="entity-sub">${formatName(s.type + ' · ' + s.plan, s.ruby, state.lang === 'en')}</span>
                </span>
                <span class="entity-right">
                  <span class="pill ${s.availability === 'Limited' ? 'warn' : ''}">${esc(s.availability)}</span>
                  <span class="panel-meta num">LB4 +${s.scaling.spLessonRate[4]}% SP</span>
                </span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="split-detail stack">
          <button class="btn compact mobile-back" type="button" data-back-master>Back to Supports</button>
          <section class="panel" aria-labelledby="sup-h">
            <div class="detail-top">
              <div class="detail-id">
                <span class="monogram" style="${tintStyle(sel.color)};width:46px;height:46px" aria-hidden="true">${esc(sel.shortTag)}</span>
                <div>
                  <h2 id="sup-h">${formatName(sel.nameEn, sel.ruby)}</h2>
                  <div class="entity-sub">${esc(sel.rarity)} · ${esc(sel.type)} · ${esc(sel.plan)} · ${esc(sel.availability)}</div>
                </div>
              </div>
              <button class="btn compact" type="button" data-pin-deck="${sel.id}">${state.activeDeckIds.includes(sel.id) ? 'Pinned to Helper' : 'Pin to Helper'}</button>
            </div>

            <div class="panel-head" style="margin-bottom:8px">
              <h2>Limit Break Scaling (Lv.${sel.lbLevels[lb]})</h2>
              <span class="panel-meta num">LB${lb} selected</span>
            </div>
            <div class="lb-strip" role="group" aria-label="Select Limit Break level">
              ${[0, 1, 2, 3, 4].map((idx) => `
                <button class="lb-btn num" type="button" data-set-lb="${idx}" aria-pressed="${lb === idx}"><span>LB${idx}</span><small>Lv.${sel.lbLevels[idx]}</small></button>
              `).join('')}
            </div>

            <div class="stat-grid">
              <div class="stat-cell">
                <div class="stat-label">Initial ${esc(sel.type)}</div>
                <div class="stat-val num">+${sel.scaling.initialStat[lb]}</div>
              </div>
              <div class="stat-cell">
                <div class="stat-label">SP Lesson Rate</div>
                <div class="stat-val num">+${sel.scaling.spLessonRate[lb]}%</div>
              </div>
              <div class="stat-cell">
                <div class="stat-label">Lesson Bonus</div>
                <div class="stat-val num">+${sel.scaling.lessonBonus[lb].toFixed(1)}%</div>
              </div>
              <div class="stat-cell">
                <div class="stat-label">Event Heal</div>
                <div class="stat-val num">+${sel.scaling.eventHeal[lb]}</div>
              </div>
            </div>

            <div class="table-wrap" style="margin-bottom:16px">
              <table>
                <thead>
                  <tr>
                    <th>Support ability</th>
                    <th class="n">Req. LB</th>
                    <th class="n">Value at LB${lb}</th>
                  </tr>
                </thead>
                <tbody>
                  ${sel.passives.map((p) => {
                    const unlocked = lb >= p.unlockLb;
                    return `
                      <tr class="${unlocked ? '' : 'locked-row'}">
                        <td>${esc(p.label)}</td>
                        <td class="n num">LB${p.unlockLb}</td>
                        <td class="n num ${unlocked && p.unlockLb === lb && lb > 0 ? 'best-val' : ''}">${esc(p.values[lb])}</td>
                      </tr>
                    `;
                  }).join('')}
                </tbody>
              </table>
            </div>

            <div class="sub-panel">
              <div class="sub-panel-head">
                <div class="sub-panel-title">Granted Skill Card: ${esc(granted.nameEn)}</div>
                <button class="btn compact" type="button" data-jump-skill="${granted.id}">Inspect Skill</button>
              </div>
              <p class="effect-text">${esc(granted.baseEffect)}</p>
            </div>

            <div style="margin-top:12px">
              <button class="link-row" type="button" data-jump-choices>
                <span class="row-link-title">View Support Event Choices in Event Helper</span>
                ${CHEV}
              </button>
            </div>
          </section>
        </div>
      </div>
    `;
  }

  // ---------- TAB 3: SKILL CARDS & P-ITEMS INDEX ----------
  function renderSkills(root) {
    const q = state.skillQuery.trim().toLowerCase();
    const keywords = [
      { id: 'all', en: 'All', ruby: [['全', 'すべ'], ['て', null]] },
      { id: 'kouchou', en: 'Good Cond.', ruby: [['好調', 'こうちょう']] },
      { id: 'shuchu', en: 'Conc.', ruby: [['集中', 'しゅうちゅう']] },
      { id: 'kouinshou', en: 'Good Impr.', ruby: [['好印象', 'こういんしょう']] },
      { id: 'yaruki', en: 'Motiv.', ruby: [['やる気', 'やるき']] },
      { id: 'zenryoku', en: 'Full Power', ruby: [['全力', 'ぜんりょく']] },
      { id: 'onzon', en: 'Preserv.', ruby: [['温存', 'おんぞん']] },
    ];
    const filtered = D.skillCards.filter((sk) => {
      if (sk.kind !== state.skillKind) return false;
      if (state.skillKeyword !== 'all' && !sk.keywords.includes(state.skillKeyword)) return false;
      if (q && !(sk.nameEn.toLowerCase().includes(q) || sk.baseEffect.toLowerCase().includes(q) || sk.keywords.some((k) => k.includes(q)))) return false;
      return true;
    });

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>Skill Cards &amp; P-Items</h1>
          <p class="sub">Search by English, Japanese, or Romaji keyword (try kouchou, yaruki, zenryoku).</p>
        </div>
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">
          <div class="segmented" role="group" aria-label="Skill cards or P-Items">
            <button type="button" data-set="skillKind:skill" aria-pressed="${state.skillKind === 'skill'}">Skill Cards</button>
            <button type="button" data-set="skillKind:item" aria-pressed="${state.skillKind === 'item'}">P-Items</button>
          </div>
          <div class="segmented" role="group" aria-label="Base or upgraded effect">
            <button type="button" data-bool="skillPlusAll:0" aria-pressed="${!state.skillPlusAll}">Base</button>
            <button type="button" data-bool="skillPlusAll:1" aria-pressed="${state.skillPlusAll}">+ Upgraded</button>
          </div>
        </div>
      </div>

      <div class="panel stack" style="gap:10px;margin-bottom:var(--gap)">
        <input class="search-input" type="search" placeholder="Search card name, effect, or romaji (kouchou, shuchu, zenryoku)..." value="${esc(state.skillQuery)}" data-input="skillQuery" aria-label="Search skills and items">
        <div class="chip-bar" role="group" aria-label="Filter by keyword">
          ${keywords.map((kw) => `
            <button class="chip" type="button" data-set="skillKeyword:${kw.id}" aria-pressed="${state.skillKeyword === kw.id}">
              ${state.lang === 'en' ? esc(kw.en) : state.lang === 'ruby' ? renderRuby(kw.ruby) : `${esc(kw.en)} (${renderRuby(kw.ruby)})`}
            </button>
          `).join('')}
        </div>
      </div>

      <div class="cards-2">
        ${filtered.length ? filtered.map((sk) => `
          <article class="panel stack" style="gap:10px">
            <div class="panel-head" style="margin-bottom:0">
              <div>
                <h2>${formatName(sk.nameEn, sk.ruby)}${state.skillPlusAll ? ' +' : ''}</h2>
                <div class="panel-meta">${esc(sk.plan)} · ${esc(sk.category)}${sk.cost ? ` · Cost ${sk.cost}` : ''}</div>
              </div>
              <span class="pill ${sk.rarity === 'SSR' ? 'warn' : ''}">${esc(sk.rarity)}</span>
            </div>
            <p class="effect-text">${esc(state.skillPlusAll ? sk.plusEffect : sk.baseEffect)}</p>
            <div class="banner-featured" style="margin-top:2px">
              ${sk.grantedBy.map((g) => `
                <button class="featured-link" type="button" data-jump-entity="${g.type}:${g.id}">Granted by: ${esc(g.label)}</button>
              `).join('')}
            </div>
          </article>
        `).join('') : `<div class="panel panel-meta">No entries match your filter.</div>`}
      </div>
    `;
  }

  // ---------- TAB 4: EVENTS TIMELINE (CURRENT/UPCOMING/ENDED) & BANNER HISTORY ----------
  function renderEvents(root) {
    const evCounts = {
      current: D.events.filter((e) => e.status === 'current').length,
      upcoming: D.events.filter((e) => e.status === 'upcoming').length,
      ended: D.events.filter((e) => e.status === 'ended').length,
    };
    const shownEvents = D.events.filter((e) => e.status === state.eventStatus);
    const shownBanners = D.banners.filter((b) => state.bannerType === 'All' || b.type === state.bannerType);

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>${state.eventsMode === 'events' ? 'Events Timeline' : 'Banner History & Reruns'}</h1>
          <p class="sub">${state.eventsMode === 'events'
            ? 'Current, known upcoming, and ended Gakumas events converted from JST to local time.'
            : 'Complete chronological gacha archive with SSR rates, Spark pools, and days since last rerun.'}</p>
        </div>
        <div class="segmented" role="group" aria-label="Events or Banner History">
          <button type="button" data-set="eventsMode:events" aria-pressed="${state.eventsMode === 'events'}">Events (${D.events.length})</button>
          <button type="button" data-set="eventsMode:banners" aria-pressed="${state.eventsMode === 'banners'}">Banner History (${D.banners.length})</button>
        </div>
      </div>

      ${state.eventsMode === 'events' ? `
        <div class="chip-bar" style="margin-bottom:var(--gap)" role="group" aria-label="Filter events by status">
          <button class="chip" type="button" data-set="eventStatus:current" aria-pressed="${state.eventStatus === 'current'}">Current (${evCounts.current})</button>
          <button class="chip" type="button" data-set="eventStatus:upcoming" aria-pressed="${state.eventStatus === 'upcoming'}">Known Upcoming (${evCounts.upcoming})</button>
          <button class="chip" type="button" data-set="eventStatus:ended" aria-pressed="${state.eventStatus === 'ended'}">Ended (${evCounts.ended})</button>
        </div>

        <div class="cards-2">
          ${shownEvents.map((ev) => `
            <article class="panel stack" style="gap:10px">
              <div class="panel-head" style="margin-bottom:0">
                <div>
                  <h2>${formatName(ev.nameEn, ev.ruby)}</h2>
                  <div class="panel-meta num">${ev.startDate} to ${ev.endDate} (JST)</div>
                </div>
                <span class="pill ${ev.urgent ? 'warn' : ev.status === 'upcoming' ? 'pos' : ''}">${esc(ev.countdown)}</span>
              </div>
              <div style="display:flex;gap:8px;align-items:center">
                <span class="pill">${esc(ev.type)}</span>
                <span class="panel-meta">${esc(ev.rewards)}</span>
              </div>
              ${ev.welfareSupportId ? `
                <div>
                  <button class="featured-link" type="button" data-jump-entity="support:${ev.welfareSupportId}">Welfare Card: Hatsuboshi Coaching Plan (SSR Assist)</button>
                </div>
              ` : ''}
            </article>
          `).join('')}
        </div>
      ` : `
        <div class="chip-bar" style="margin-bottom:var(--gap)" role="group" aria-label="Filter banners by type">
          ${['All', 'Platina', 'Limited', 'Fes', 'Birthday'].map((bt) => `<button class="chip" type="button" data-set="bannerType:${bt}" aria-pressed="${state.bannerType === bt}">${bt}</button>`).join('')}
        </div>

        <div class="stack">
          ${shownBanners.map((b) => `
            <article class="panel">
              <div class="panel-head" style="margin-bottom:6px">
                <div>
                  <h2>${formatName(b.nameEn, b.ruby)}</h2>
                  <div class="panel-meta num">${b.startDate} to ${b.endDate} · ${esc(b.rateLabel)} · Spark ${b.sparkPts} pts</div>
                </div>
                <span class="pill ${b.status === 'current' ? 'warn' : b.type === 'Fes' ? 'pos' : ''}">${b.status === 'current' ? 'Active now' : `Last ran ${b.daysAgo}d ago`}</span>
              </div>
              <div class="banner-featured">
                ${b.featured.map((f) => `
                  <button class="featured-link" type="button" data-jump-entity="${f.type}:${f.id}">${f.type === 'pIdol' ? 'P-Idol' : 'Support'}: ${esc(f.label)}</button>
                `).join('')}
              </div>
            </article>
          `).join('')}
        </div>
      `}
    `;
  }

  // ---------- TAB 5: TOOLS (SIDE-BY-SIDE COMPARE + EVENT CHOICE HELPER) ----------
  function renderTools(root) {
    const cards = state.compareIds.map((id) => D.supportCards.find((s) => s.id === id)).filter(Boolean);
    const metrics = [
      { key: 'initialStat', label: 'Initial Stat Bonus', fmt: (v) => `+${v}` },
      { key: 'spLessonRate', label: 'SP Lesson Appearance', fmt: (v) => `+${v}%` },
      { key: 'lessonBonus', label: 'Lesson Bonus', fmt: (v) => `+${v.toFixed(1)}%` },
      { key: 'eventHeal', label: 'Event Stamina Heal', fmt: (v) => `+${v}` },
    ];

    const cq = state.choiceQuery.trim().toLowerCase();
    const filteredChoices = D.eventChoices.filter((c) => {
      if (state.choiceOnlyDeck && !state.activeDeckIds.includes(c.sourceId)) return false;
      if (cq && !(c.titleEn.toLowerCase().includes(cq) || c.sourceName.toLowerCase().includes(cq))) return false;
      return true;
    });

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>${state.toolMode === 'compare' ? 'Side-by-Side Card Compare' : 'Produce Event Choice Helper'}</h1>
          <p class="sub">${state.toolMode === 'compare'
            ? 'Compare Support Cards side-by-side with independent LB0 to LB4 scaling. Highest values highlight automatically.'
            : 'Look up Produce and Support Event outcomes in seconds, or filter to your pinned Active Produce Deck.'}</p>
        </div>
        <div class="segmented" role="group" aria-label="Select tool">
          <button type="button" data-set="toolMode:compare" aria-pressed="${state.toolMode === 'compare'}">Card Compare</button>
          <button type="button" data-set="toolMode:choices" aria-pressed="${state.toolMode === 'choices'}">Event Helper</button>
        </div>
      </div>

      ${state.toolMode === 'compare' ? `
        <section class="panel">
          <div class="panel-head">
            <h2>Comparing ${cards.length} Support Cards (Independent LB)</h2>
            <div style="display:flex;gap:6px">
              <button class="btn compact" type="button" data-sync-lb="0">All LB0</button>
              <button class="btn compact" type="button" data-sync-lb="4">All LB4</button>
            </div>
          </div>
          <div class="table-wrap">
            <table class="compare-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  ${cards.map((c) => {
                    const lb = state.compareLbs[c.id] ?? 0;
                    return `
                      <th class="n">
                        <div style="color:var(--text);font-weight:600">${esc(c.nameEn)}</div>
                        <div style="margin-top:6px;display:inline-flex;gap:4px">
                          ${[0, 2, 4].map((lvl) => `<button class="chip" style="height:24px;padding:0 8px" type="button" data-cmp-lb="${c.id}:${lvl}" aria-pressed="${lb === lvl}">LB${lvl}</button>`).join('')}
                        </div>
                      </th>
                    `;
                  }).join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Type / Plan</td>
                  ${cards.map((c) => `<td class="n">${esc(c.type)} · ${esc(c.plan)}</td>`).join('')}
                </tr>
                <tr>
                  <td>Level cap</td>
                  ${cards.map((c) => `<td class="n num">Lv.${c.lbLevels[state.compareLbs[c.id] ?? 0]}</td>`).join('')}
                </tr>
                ${metrics.map((m) => {
                  const vals = cards.map((c) => c.scaling[m.key][state.compareLbs[c.id] ?? 0]);
                  const max = Math.max(...vals);
                  return `
                    <tr>
                      <td>${esc(m.label)}</td>
                      ${cards.map((c, idx) => `<td class="n num ${vals[idx] === max ? 'best-val' : ''}">${m.fmt(vals[idx])}</td>`).join('')}
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>
      ` : `
        <div class="panel stack" style="gap:12px;margin-bottom:var(--gap)">
          <div class="panel-head" style="margin-bottom:0">
            <h2>Active Produce Deck (${state.activeDeckIds.length} pinned)</h2>
            <div style="display:flex;gap:8px;align-items:center">
              <button class="chip" type="button" data-bool="choiceOnlyDeck:${state.choiceOnlyDeck ? 0 : 1}" aria-pressed="${state.choiceOnlyDeck}">Only pinned deck</button>
              <button class="btn compact" type="button" data-clear-deck>Clear</button>
            </div>
          </div>
          <input class="search-input" type="search" placeholder="Search event title or support card..." value="${esc(state.choiceQuery)}" data-input="choiceQuery" aria-label="Search event choices">
        </div>

        <div class="stack">
          ${filteredChoices.length ? filteredChoices.map((ch) => `
            <article class="panel stack" style="gap:10px">
              <div class="panel-head" style="margin-bottom:0">
                <div>
                  <h2>${formatName(ch.titleEn, ch.ruby)}</h2>
                  <div class="panel-meta">${esc(ch.sourceName)}</div>
                </div>
                <span class="pill">${ch.sourceType === 'pIdol' ? 'P-Idol Event' : 'Support Event'}</span>
              </div>
              <div class="choice-list">
                ${ch.choices.map((opt) => `
                  <div class="choice-option">
                    <div>${formatName(opt.labelEn, opt.ruby)}</div>
                    <div class="choice-outcome outcome-${opt.tone}">${esc(opt.outcome)}</div>
                  </div>
                `).join('')}
              </div>
            </article>
          `).join('') : `<div class="panel panel-meta">No events match. Uncheck "Only pinned deck" to browse all events.</div>`}
        </div>
      `}
    `;
  }

  function render() {
    document.documentElement.dataset.theme = state.theme;
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.setAttribute('aria-current', btn.dataset.tab === state.tab ? 'page' : 'false');
    });
    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === state.lang));
    });
    const themeLabel = document.getElementById('theme-toggle-label');
    if (themeLabel) themeLabel.textContent = state.theme === 'dark' ? 'Washi Light' : 'Sumi Dark';
    const langCycle = document.getElementById('lang-cycle');
    if (langCycle) langCycle.textContent = state.lang === 'en' ? 'EN' : state.lang === 'ruby' ? 'JP+Ruby' : 'Both';

    const root = document.getElementById('codex-root');
    if (!root) return;
    if (state.tab === 'idols') renderIdols(root);
    else if (state.tab === 'supports') renderSupports(root);
    else if (state.tab === 'skills') renderSkills(root);
    else if (state.tab === 'events') renderEvents(root);
    else if (state.tab === 'tools') renderTools(root);
  }

  // ---------- Event Delegation ----------
  document.addEventListener('click', (e) => {
    const tabBtn = e.target.closest('[data-tab]');
    if (tabBtn) {
      state.tab = tabBtn.dataset.tab;
      state.mobileDetailOpen = false;
      render();
      window.scrollTo({ top: 0 });
      return;
    }
    const langBtn = e.target.closest('[data-lang]');
    if (langBtn) { state.lang = langBtn.dataset.lang; render(); return; }
    if (e.target.closest('#lang-cycle')) {
      const order = ['both', 'ruby', 'en'];
      state.lang = order[(order.indexOf(state.lang) + 1) % order.length];
      render(); return;
    }
    if (e.target.closest('#theme-toggle')) { state.theme = state.theme === 'dark' ? 'light' : 'dark'; render(); return; }

    const pickP = e.target.closest('[data-pick-pidol]');
    if (pickP) { state.selectedPIdolId = pickP.dataset.pickPidol; state.mobileDetailOpen = true; render(); return; }

    const pickS = e.target.closest('[data-pick-support]');
    if (pickS) { state.selectedSupportId = pickS.dataset.pickSupport; state.mobileDetailOpen = true; render(); return; }

    if (e.target.closest('[data-back-master]')) { state.mobileDetailOpen = false; render(); return; }

    const setEl = e.target.closest('[data-set]');
    if (setEl) {
      const [k, v] = setEl.dataset.set.split(':');
      state[k] = v;
      render(); return;
    }
    const boolEl = e.target.closest('[data-bool]');
    if (boolEl) {
      const [k, v] = boolEl.dataset.bool.split(':');
      state[k] = v === '1';
      render(); return;
    }
    const lbEl = e.target.closest('[data-set-lb]');
    if (lbEl) { state.supportLb = Number(lbEl.dataset.setLb); render(); return; }

    const cmpLb = e.target.closest('[data-cmp-lb]');
    if (cmpLb) {
      const [id, lvl] = cmpLb.dataset.cmpLb.split(':');
      state.compareLbs[id] = Number(lvl);
      render(); return;
    }
    const syncLb = e.target.closest('[data-sync-lb]');
    if (syncLb) {
      const lvl = Number(syncLb.dataset.syncLb);
      state.compareIds.forEach((id) => { state.compareLbs[id] = lvl; });
      render(); return;
    }
    const pinEl = e.target.closest('[data-pin-deck]');
    if (pinEl) {
      const id = pinEl.dataset.pinDeck;
      if (state.activeDeckIds.includes(id)) state.activeDeckIds = state.activeDeckIds.filter((x) => x !== id);
      else state.activeDeckIds.push(id);
      render(); return;
    }
    if (e.target.closest('[data-clear-deck]')) { state.activeDeckIds = []; state.choiceOnlyDeck = false; render(); return; }

    const jumpBanner = e.target.closest('[data-jump-banner]');
    if (jumpBanner) { state.tab = 'events'; state.eventsMode = 'banners'; render(); window.scrollTo({ top: 0 }); return; }

    const jumpSkill = e.target.closest('[data-jump-skill]');
    if (jumpSkill) { state.tab = 'skills'; state.skillKind = 'skill'; state.skillKeyword = 'all'; render(); window.scrollTo({ top: 0 }); return; }

    if (e.target.closest('[data-jump-compare]')) { state.tab = 'tools'; state.toolMode = 'compare'; render(); window.scrollTo({ top: 0 }); return; }
    if (e.target.closest('[data-jump-choices]')) { state.tab = 'tools'; state.toolMode = 'choices'; state.choiceOnlyDeck = false; render(); window.scrollTo({ top: 0 }); return; }

    const jumpEnt = e.target.closest('[data-jump-entity]');
    if (jumpEnt) {
      const [type, id] = jumpEnt.dataset.jumpEntity.split(':');
      if (type === 'pIdol') { state.tab = 'idols'; state.selectedPIdolId = id; state.mobileDetailOpen = true; }
      else { state.tab = 'supports'; state.selectedSupportId = id; state.mobileDetailOpen = true; }
      render(); window.scrollTo({ top: 0 });
    }
  });

  document.addEventListener('input', (e) => {
    const key = e.target.dataset.input;
    if (key) {
      state[key] = e.target.value;
      const pos = e.target.selectionStart;
      render();
      const el = document.querySelector(`[data-input="${key}"]`);
      if (el) { el.focus(); el.setSelectionRange(pos, pos); }
    }
  });

  render();
})();
