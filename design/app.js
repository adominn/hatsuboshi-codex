// Hatsuboshi Desk — Interactive Design Prototype Controller
(() => {
  const D = window.GAKUMAS_DATA;

  // Mutable prototype state cloned from canonical reconciled dataset
  const state = {
    view: 'overview',          // 'overview' | 'planner' | 'pulls' | 'roster'
    theme: 'dark',             // 'dark' (Sumi) | 'light' (Washi)
    lang: 'both',              // 'en' | 'ruby' | 'both'
    targetBannerId: D.targetBanners[0].id,
    pullFilter: 'all',         // 'all' | 'platina' | 'fes'
    rosterFilter: 'all',       // 'all' | 'trueEnd' | 'nia' | 'topRank'
    wallet: { ...D.wallet },
    presets: JSON.parse(JSON.stringify(D.incomePresets)),
    daily: D.checklistDaily.map((x) => ({ ...x })),
    weekly: D.checklistWeekly.map((x) => ({ ...x })),
    banners: D.pullBanners.map((x) => ({ ...x })),
    idols: D.idols.map((x) => ({ ...x })),
    menuOpen: false,
  };

  // Read URL params so every screen & theme can be inspected directly (?view=planner&theme=light&lang=ruby)
  const params = new URLSearchParams(location.search);
  if (['overview', 'planner', 'pulls', 'roster'].includes(params.get('view'))) state.view = params.get('view');
  if (['dark', 'light'].includes(params.get('theme'))) state.theme = params.get('theme');
  if (['en', 'ruby', 'both'].includes(params.get('lang'))) state.lang = params.get('lang');

  // ---------- Helpers ----------
  const nf = (n) => new Intl.NumberFormat('en-US').format(n);
  const pct = (v, d = 1) => `${(v * 100).toFixed(d)}%`;
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function renderRuby(segments) {
    return segments.map(([base, reading]) => {
      if (!reading) return esc(base);
      return `<ruby>${esc(base)}<rt>${esc(reading)}</rt></ruby>`;
    }).join('');
  }

  function formatCheckLabel(en, ruby) {
    if (state.lang === 'en') return `<span class="check-title">${esc(en)}</span>`;
    if (state.lang === 'ruby') return `<span class="check-title ruby-row">${renderRuby(ruby)}</span>`;
    return `<span class="check-title">${esc(en)}</span><span class="bilingual-sub ruby-row">${renderRuby(ruby)}</span>`;
  }

  function formatName(en, ruby, inline = false) {
    if (state.lang === 'en') return esc(en);
    if (state.lang === 'ruby') return `<span class="ruby-row">${renderRuby(ruby)}</span>`;
    if (inline) return `${esc(en)} <span class="panel-meta">(${renderRuby(ruby)})</span>`;
    return `<span>${esc(en)}</span><span class="bilingual-sub ruby-row">${renderRuby(ruby)}</span>`;
  }

  function formatCountdown(hoursLeft) {
    const d = Math.floor(hoursLeft / 24);
    const h = hoursLeft % 24;
    return d > 0 ? `${d}d ${h}h` : `${h}h 15m`;
  }

  function formatLocalFromJst(iso) {
    const dt = new Date(iso);
    return dt.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hour12: false });
  }

  function getTargetBanner() {
    return D.targetBanners.find((b) => b.id === state.targetBannerId) || D.targetBanners[0];
  }

  // Computes JST reset countdown anchored to deterministic prototype clock (16:45 JST -> 05:00 JST next morning = 12h 15m)
  function getResetInfo() {
    return {
      dailyCountdown: '12h 15m',
      dailyLocal: 'Tomorrow 04:00 local · 05:00 JST',
      weeklyCountdown: '4d 12h',
      weeklyLocal: 'Mon 05:00 JST',
    };
  }

  function idolTint(hex) {
    return state.theme === 'dark'
      ? `background: color-mix(in srgb, ${hex} 20%, var(--surface)); color: color-mix(in srgb, ${hex} 75%, #ffffff);`
      : `background: color-mix(in srgb, ${hex} 14%, var(--surface)); color: color-mix(in srgb, ${hex} 72%, #111111);`;
  }

  const CHEVRON_SVG = `<svg viewBox="0 0 12 12" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4.5 2.5L8 6l-3.5 3.5"/></svg>`;
  const STAR_SVG = `<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1.5l1.8 4.4 4.7.4-3.6 3.1 1.1 4.6L8 11.5 4 14l1.1-4.6L1.5 6.3l4.7-.4L8 1.5z"/></svg>`;

  // ---------- Renderers ----------
  function renderOverview(root) {
    const target = getTargetBanner();
    const proj = D.computeSparkProjection(state.wallet, state.presets, target);
    const stats = D.computePullStats(state.banners);
    const resets = getResetInfo();
    const dailyDone = state.daily.filter((t) => t.done).length;
    const weeklyDone = state.weekly.filter((t) => t.done).length;

    const findingHtml = proj.sparkReady
      ? `<strong>${proj.projectedTotalPulls} of 200 pulls</strong> projected for ${esc(target.nameEn)} (+${proj.pullsDelta} pull buffer). Contest Season 42 closes in <strong>18h</strong>.`
      : `<strong>${proj.projectedTotalPulls} of 200 pulls</strong> projected for ${esc(target.nameEn)}: <strong>${Math.abs(proj.pullsDelta)} pulls short</strong> on F2P, or spark-ready with Daily 60 Paid singles.`;

    const recent3 = state.banners.slice(0, 3);
    const habitDays = D.habit7Days.map((h) => h.today ? { ...h, done: dailyDone, total: state.daily.length } : h);

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>Producer Desk</h1>
          <p class="finding">${findingHtml}</p>
        </div>
        <div class="title-actions">
          <button class="btn" type="button" data-nav="planner">Open Planner</button>
          <button class="btn primary" type="button" data-open-log>Log 10-Pull</button>
        </div>
      </div>

      <div class="overview-grid">
        <div class="main-stack">
          <div class="kpis" aria-label="Account summary metrics">
            <div class="kpi">
              <div class="kpi-label">Ready right now</div>
              <div class="kpi-value num">${proj.currentPulls}<small>pulls</small></div>
              <div class="kpi-sub num">${nf(state.wallet.freeJewels)} Free · ${state.wallet.singleTickets + state.wallet.tenPullTickets * 10} tickets</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Spark readiness</div>
              <div class="kpi-value num">${proj.projectedTotalPulls}<small>/ 200</small></div>
              <div class="kpi-sub">${proj.sparkReady
                ? `<span class="pos">+${proj.pullsDelta} surplus</span> by Jan 17`
                : `<span class="neg">${proj.pullsDelta} pulls</span> · ${nf(Math.abs(proj.jewelDelta))} J`}</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Next daily reset</div>
              <div class="kpi-value num">${resets.dailyCountdown}</div>
              <div class="kpi-sub">05:00 JST · Mon ${resets.weeklyCountdown}</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Observed SSR rate</div>
              <div class="kpi-value num">${pct(stats.observedRate, 2)}</div>
              <div class="kpi-sub"><span class="${stats.rateDiffPp >= 0 ? 'pos' : 'neg'}">${stats.rateDiffPp >= 0 ? '+' : '−'}${Math.abs(stats.rateDiffPp).toFixed(2)}pp</span> vs ${pct(stats.expectedRate, 2)} · ${stats.totalPulls}</div>
            </div>
          </div>

          <section class="panel" aria-labelledby="h-runway">
            <div class="panel-head">
              <div>
                <h2 id="h-runway">200-Pull Spark Runway · ${esc(target.nameEn)}</h2>
                ${state.lang !== 'en' ? `<div class="bilingual-sub ruby-row">${renderRuby(target.ruby)}</div>` : ''}
              </div>
              <div class="chart-controls" style="margin-bottom:0">
                <label class="toggle-inline">
                  <input class="switch" type="checkbox" data-toggle-preset="daily60Paid" ${state.presets.daily60Paid.enabled ? 'checked' : ''}>
                  <span>Daily 60 Paid (${Math.floor(state.wallet.paidJewels / 60)})</span>
                </label>
                <label class="toggle-inline">
                  <input class="switch" type="checkbox" data-toggle-preset="premiumPass" ${state.presets.premiumPass.enabled ? 'checked' : ''}>
                  <span>Premium Pass</span>
                </label>
              </div>
            </div>
            <div id="overview-runway-chart" class="chart-wrap"></div>
            <div class="spark-track-wrap">
              <div class="spark-track-meta num">
                <span>Now ${proj.currentPulls} pulls (${Math.round((proj.currentPulls / 200) * 100)}%)</span>
                <span>Projected ${proj.projectedTotalPulls} / 200 pulls · Featured SSR odds ${proj.sparkReady ? '100% (Spark)' : pct(proj.pFeatured1, 1)}</span>
              </div>
              <div class="spark-track" role="img" aria-label="Spark progress ${proj.projectedTotalPulls} of 200 pulls">
                <span class="spark-fill-current" style="width:${Math.min(100, (proj.currentPulls / 200) * 100)}%"></span>
                <span class="spark-fill-projected" style="left:${Math.min(100, (proj.currentPulls / 200) * 100)}%;width:${Math.max(0, Math.min(100, (proj.projectedTotalPulls / 200) * 100) - Math.min(100, (proj.currentPulls / 200) * 100))}%"></span>
              </div>
            </div>
          </section>

          <section class="panel" aria-labelledby="h-events">
            <div class="panel-head">
              <h2 id="h-events">Active banners &amp; JST schedule</h2>
              <span class="panel-meta">Converted to local time · 05:00 JST reset</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Schedule item</th>
                    <th class="col-hide-sm">Category</th>
                    <th class="col-hide-sm">Reward / pity</th>
                    <th class="n">Time left</th>
                  </tr>
                </thead>
                <tbody>
                  ${D.activeEvents.map((ev) => `
                    <tr>
                      <td>
                        <div class="row-title">${formatName(ev.nameEn, ev.ruby)}</div>
                        <div class="row-sub">Ends ${formatLocalFromJst(ev.endJst)} local</div>
                      </td>
                      <td class="col-hide-sm"><span class="pill ${ev.urgent ? 'warn' : ''}">${esc(ev.kind)}</span></td>
                      <td class="col-hide-sm panel-meta">${esc(ev.note)}</td>
                      <td class="n num">
                        <span class="${ev.urgent ? 'pill warn' : ''}">${formatCountdown(ev.hoursLeft)}</span>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <aside class="rail-stack" aria-label="Daily checklist and recent pulls">
          <div>
            <div class="rail-heading">
              <span>Producer Checklist</span>
              <span class="panel-meta num">${dailyDone}/${state.daily.length} daily · ${weeklyDone}/${state.weekly.length} weekly</span>
            </div>
            <div class="panel">
              <div class="rows" aria-label="Daily tasks">
                ${state.daily.map((item) => `
                  <label class="check-item ${item.done ? 'done' : ''}">
                    <input class="check-box" type="checkbox" data-check-daily="${item.id}" ${item.done ? 'checked' : ''}>
                    <span class="check-label">${formatCheckLabel(item.labelEn, item.ruby)}</span>
                    <span class="check-reward num">${esc(item.reward)}</span>
                  </label>
                `).join('')}
              </div>
              <div class="panel-meta" style="margin:12px 0 4px">Weekly · resets Mon 05:00 JST</div>
              <div class="rows" aria-label="Weekly tasks">
                ${state.weekly.map((item) => `
                  <label class="check-item ${item.done ? 'done' : ''}">
                    <input class="check-box" type="checkbox" data-check-weekly="${item.id}" ${item.done ? 'checked' : ''}>
                    <span class="check-label">${formatCheckLabel(item.labelEn, item.ruby)}</span>
                    <span class="check-reward num">${esc(item.reward)}</span>
                  </label>
                `).join('')}
              </div>
              <div class="habit-strip" aria-label="7-day completion history">
                ${habitDays.map((h) => `
                  <div class="habit-day">
                    <div class="habit-bar ${h.today ? 'today' : ''}"><span style="width:${(h.done / h.total) * 100}%"></span></div>
                    <span class="habit-label">${h.label}</span>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>

          <div>
            <div class="rail-heading">
              <span>Recent Banners</span>
              <button class="card-link" type="button" data-nav="pulls">View all ${state.banners.length}${CHEVRON_SVG}</button>
            </div>
            <div class="panel">
              <div class="rows">
                ${recent3.map((b) => {
                  const ssr = b.pIdolSsr + b.supportSsr;
                  return `
                    <div class="list-row">
                      <div class="row-main">
                        <div class="row-title">${formatName(b.nameEn, b.ruby, state.lang === 'ruby')}</div>
                        <div class="row-sub num">${b.pulls} / 200 pts · ${b.type === 'fes' ? 'Fes 7.5%' : 'Platina 5%'}</div>
                      </div>
                      <div class="row-right num">
                        <div class="row-title">${ssr} SSR</div>
                        <div class="row-sub">${b.sparked ? 'Sparked' : `${b.pIdolSsr}P · ${b.supportSsr}S`}</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>
        </aside>
      </div>
    `;

    // Draw the signature 200-Pull Spark Runway chart via Charts.line
    const chartEl = document.getElementById('overview-runway-chart');
    if (chartEl && window.Charts) {
      const labels = [...D.historyLabels, ...proj.forecastLabels];
      const seriesVals = [...D.historyPulls.slice(0, 4), proj.currentPulls, ...proj.forecastPulls];
      window.Charts.line(chartEl, {
        labels,
        series: [{ name: 'Total pulls', values: seriesVals }],
        format: (v) => `${Math.round(v)} pulls`,
        tickFormat: (v) => `${v}`,
        height: 215,
        today: 4,
        todayLabel: 'Today Dec 16',
        endLabel: true,
        min: 0,
        reference: { value: 200, label: 'Spark 200 (50,000 Jewels)', at: 'left' },
        annotations: [{ at: 6, label: 'New Year Contest (+1,000)', short: 'Contest' }],
      });
    }
  }

  function renderPlanner(root) {
    const target = getTargetBanner();
    const proj = D.computeSparkProjection(state.wallet, state.presets, target);

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>Spark Savings Planner</h1>
          <p class="finding">Target <strong>${esc(target.nameEn)}</strong> (${target.daysRemaining} days left, ${target.type === 'fes' ? '7.5% Fes SSR' : '5.0% Platina SSR'}). Adjust wallet and income presets below.</p>
        </div>
        <div class="title-actions">
          <select class="input" style="width:auto;height:36px" aria-label="Target banner" data-target-banner>
            ${D.targetBanners.map((b) => `<option value="${b.id}" ${b.id === state.targetBannerId ? 'selected' : ''}>${esc(b.nameEn)} (${b.daysRemaining}d)</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="planner-grid">
        <div class="main-stack">
          <section class="panel" aria-labelledby="h-wallet">
            <div class="panel-head">
              <h2 id="h-wallet">Current wallet</h2>
              <span class="panel-meta num">${proj.currentPulls} pulls ready</span>
            </div>
            <div class="field-grid">
              <div class="field">
                <label for="in-free">Free Jewels</label>
                <input id="in-free" class="input num" type="number" min="0" step="250" value="${state.wallet.freeJewels}" data-wallet="freeJewels">
              </div>
              <div class="field">
                <label for="in-paid">Paid Jewels</label>
                <input id="in-paid" class="input num" type="number" min="0" step="60" value="${state.wallet.paidJewels}" data-wallet="paidJewels">
              </div>
              <div class="field">
                <label for="in-single">Single Tickets</label>
                <input id="in-single" class="input num" type="number" min="0" step="1" value="${state.wallet.singleTickets}" data-wallet="singleTickets">
              </div>
              <div class="field">
                <label for="in-ten">10-Pull Tickets</label>
                <input id="in-ten" class="input num" type="number" min="0" step="1" value="${state.wallet.tenPullTickets}" data-wallet="tenPullTickets">
              </div>
              <div class="field full">
                <label for="in-pity">Existing banner Exchange Points (0–199)</label>
                <input id="in-pity" class="input num" type="number" min="0" max="199" step="1" value="${state.wallet.existingBannerPity}" data-wallet="existingBannerPity">
              </div>
            </div>
          </section>

          <section class="panel" aria-labelledby="h-income">
            <div class="panel-head">
              <h2 id="h-income">Income &amp; pull strategy</h2>
              <span class="panel-meta num">+${nf(proj.projectedAddedJewels)} Jewels</span>
            </div>
            <div class="preset-row">
              <div class="preset-info">
                <div class="preset-name">${state.lang === 'ruby' ? `<span class="ruby-row">${renderRuby(state.presets.dailyMissions.labelJp)}</span>` : esc(state.presets.dailyMissions.labelEn)}</div>
                <div class="preset-detail num">50/day × ${target.daysRemaining}d = +${nf(proj.breakdown.dailyIncome)} Jewels</div>
              </div>
              <input class="switch" type="checkbox" data-toggle-preset="dailyMissions" ${state.presets.dailyMissions.enabled ? 'checked' : ''} aria-label="Daily missions">
            </div>
            <div class="preset-row">
              <div class="preset-info">
                <div class="preset-name">${state.lang === 'ruby' ? `<span class="ruby-row">${renderRuby(state.presets.weeklyMissions.labelJp)}</span>` : esc(state.presets.weeklyMissions.labelEn)}</div>
                <div class="preset-detail num">200/wk × ${target.mondaysRemaining} Mondays = +${nf(proj.breakdown.weeklyIncome)} Jewels</div>
              </div>
              <input class="switch" type="checkbox" data-toggle-preset="weeklyMissions" ${state.presets.weeklyMissions.enabled ? 'checked' : ''} aria-label="Weekly missions">
            </div>
            <div class="preset-row">
              <div class="preset-info">
                <div class="preset-name">${state.lang === 'ruby' ? `<span class="ruby-row">${renderRuby(state.presets.contestGrade.labelJp)}</span>` : esc(state.presets.contestGrade.labelEn)}</div>
                <div class="preset-detail num">Grade ${state.presets.contestGrade.grade} · +${nf(proj.breakdown.contestIncome)} Jewels</div>
              </div>
              <select class="input num" style="width:98px;height:32px" data-contest-grade aria-label="Contest grade">
                ${[4, 5, 6, 7].map((g) => `<option value="${g}" ${state.presets.contestGrade.grade === g ? 'selected' : ''}>Grade ${g}</option>`).join('')}
              </select>
            </div>
            <div class="preset-row">
              <div class="preset-info">
                <div class="preset-name">${state.lang === 'ruby' ? `<span class="ruby-row">${renderRuby(state.presets.events.labelJp)}</span>` : esc(state.presets.events.labelEn)}</div>
                <div class="preset-detail num">Story &amp; campaign estimate · +${nf(proj.breakdown.eventIncome)} Jewels</div>
              </div>
              <input class="switch" type="checkbox" data-toggle-preset="events" ${state.presets.events.enabled ? 'checked' : ''} aria-label="Events">
            </div>
            <div class="preset-row">
              <div class="preset-info">
                <div class="preset-name">${state.lang === 'ruby' ? `<span class="ruby-row">${renderRuby(state.presets.daily60Paid.labelJp)}</span>` : esc(state.presets.daily60Paid.labelEn)}</div>
                <div class="preset-detail num">${nf(state.wallet.paidJewels)} Paid Jewels → ${Math.min(target.daysRemaining, Math.floor(state.wallet.paidJewels / 60))} daily pulls</div>
              </div>
              <input class="switch" type="checkbox" data-toggle-preset="daily60Paid" ${state.presets.daily60Paid.enabled ? 'checked' : ''} aria-label="Daily 60 Paid singles">
            </div>
            <div class="preset-row">
              <div class="preset-info">
                <div class="preset-name">${state.lang === 'ruby' ? `<span class="ruby-row">${renderRuby(state.presets.premiumPass.labelJp)}</span>` : esc(state.presets.premiumPass.labelEn)}</div>
                <div class="preset-detail num">+5,000 Free Jewels + 10-Pull Ticket</div>
              </div>
              <input class="switch" type="checkbox" data-toggle-preset="premiumPass" ${state.presets.premiumPass.enabled ? 'checked' : ''} aria-label="Premium Mission Pass">
            </div>
          </section>
        </div>

        <div class="main-stack">
          <div class="kpis">
            <div class="kpi">
              <div class="kpi-label">Projected total pulls</div>
              <div class="kpi-value lead num">${proj.projectedTotalPulls}<small>/ 200</small></div>
              <div class="kpi-sub">${proj.sparkReady
                ? `<span class="pos">Spark secured (+${proj.pullsDelta} pulls)</span>`
                : `<span class="neg">Short by ${Math.abs(proj.pullsDelta)} pulls (${nf(Math.abs(proj.jewelDelta))} Jewels)</span>`}</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Featured P-Idol odds</div>
              <div class="kpi-value num">${proj.sparkReady ? '100.0%' : pct(proj.pFeatured1, 1)}</div>
              <div class="kpi-sub">${proj.sparkReady ? `Spark guarantee · ${pct(proj.pFeatured1, 1)} RNG before 200` : `At ${(target.featuredPIdolRate * 100).toFixed(2)}% rate-up`}</div>
            </div>
            <div class="kpi">
              <div class="kpi-label">Expected total SSRs</div>
              <div class="kpi-value num">${proj.expectedTotalSsr.toFixed(1)}</div>
              <div class="kpi-sub">${(target.ssrRate * 100).toFixed(1)}% combined banner rate</div>
            </div>
          </div>

          <section class="panel" aria-labelledby="h-planner-chart">
            <div class="panel-head">
              <h2 id="h-planner-chart">Savings trajectory to ${esc(target.nameEn)}</h2>
              <span class="panel-meta num">Ends ${formatLocalFromJst(target.endJst)} local</span>
            </div>
            <div id="planner-runway-chart" class="chart-wrap"></div>
          </section>

          <section class="panel" aria-labelledby="h-odds">
            <div class="panel-head">
              <h2 id="h-odds">Exact binomial pull probabilities (${proj.projectedTotalPulls} pulls)</h2>
              <span class="panel-meta">No carryover pity in Gakumas</span>
            </div>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Target outcome</th>
                    <th class="n col-hide-sm">Rate per pull</th>
                    <th class="n">RNG chance</th>
                    <th class="n">With 200 Spark</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Featured P-Idol SSR (≥ 1 copy)</td>
                    <td class="n num col-hide-sm panel-meta">${(target.featuredPIdolRate * 100).toFixed(2)}%</td>
                    <td class="n num">${pct(proj.pFeatured1, 1)}</td>
                    <td class="n num">${proj.sparkReady ? '<span class="pill pos">100.0%</span>' : '–'}</td>
                  </tr>
                  <tr>
                    <td>Featured P-Idol SSR (≥ 2 copies, Bloom 1)</td>
                    <td class="n num col-hide-sm panel-meta">${(target.featuredPIdolRate * 100).toFixed(2)}%</td>
                    <td class="n num">${pct(proj.pFeatured2, 1)}</td>
                    <td class="n num">${proj.sparkReady ? pct(proj.pFeatured1, 1) : '–'}</td>
                  </tr>
                  <tr>
                    <td>Featured P-Idol SSR (≥ 3 copies, Bloom 2)</td>
                    <td class="n num col-hide-sm panel-meta">${(target.featuredPIdolRate * 100).toFixed(2)}%</td>
                    <td class="n num">${pct(proj.pFeatured3, 1)}</td>
                    <td class="n num">${proj.sparkReady ? pct(proj.pFeatured2, 1) : '–'}</td>
                  </tr>
                  <tr>
                    <td>Featured Support Card SSR (≥ 1 copy)</td>
                    <td class="n num col-hide-sm panel-meta">${(target.featuredSupportRate * 100).toFixed(2)}%</td>
                    <td class="n num">${pct(proj.pSupport1, 1)}</td>
                    <td class="n num">${proj.sparkReady ? '<span class="pill pos">100.0%</span>' : '–'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    `;

    const chartEl = document.getElementById('planner-runway-chart');
    if (chartEl && window.Charts) {
      const labels = [...D.historyLabels, ...proj.forecastLabels];
      const seriesVals = [...D.historyPulls.slice(0, 4), proj.currentPulls, ...proj.forecastPulls];
      window.Charts.line(chartEl, {
        labels,
        series: [{ name: 'Projected pulls', values: seriesVals }],
        format: (v) => `${Math.round(v)} pulls`,
        tickFormat: (v) => `${v}`,
        height: 210,
        today: 4,
        todayLabel: 'Today',
        endLabel: true,
        min: 0,
        reference: { value: 200, label: 'Spark 200', at: 'left' },
      });
    }
  }

  function renderPulls(root) {
    const filtered = state.pullFilter === 'all'
      ? state.banners
      : state.banners.filter((b) => b.type === state.pullFilter);
    const stats = D.computePullStats(filtered);
    const chrono = [...filtered].reverse();

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>Pull History &amp; Luck</h1>
          <p class="finding">Tracking <strong>${stats.totalPulls} RNG pulls</strong> (${nf(stats.jewelsEquivalent)} Jewel equivalent) · Spark redemptions are excluded from RNG rate math.</p>
        </div>
        <div class="title-actions">
          <button class="btn" type="button" data-export-csv>Export CSV</button>
          <button class="btn primary" type="button" data-open-log>Log 10-Pull</button>
        </div>
      </div>

      <div class="filter-row">
        <div class="filter-group">
          <div class="segmented" role="group" aria-label="Filter banners by type">
            <button type="button" data-pull-filter="all" aria-pressed="${state.pullFilter === 'all'}">All banners (${state.banners.length})</button>
            <button type="button" data-pull-filter="platina" aria-pressed="${state.pullFilter === 'platina'}">Platina 5%</button>
            <button type="button" data-pull-filter="fes" aria-pressed="${state.pullFilter === 'fes'}">Fes 7.5%</button>
          </div>
        </div>
        <span class="panel-meta num">P-Idol SSR: ${stats.totalPIdolSsr} · Support SSR: ${stats.totalSupportSsr} · Sparks: ${stats.sparks}</span>
      </div>

      <div class="kpis" style="margin-bottom:var(--gap)">
        <div class="kpi">
          <div class="kpi-label">Logged RNG pulls</div>
          <div class="kpi-value num">${nf(stats.totalPulls)}</div>
          <div class="kpi-sub num">${nf(stats.jewelsEquivalent)} Jewels equivalent</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Observed vs weighted expected</div>
          <div class="kpi-value num">${pct(stats.observedRate, 2)}</div>
          <div class="kpi-sub"><span class="${stats.rateDiffPp >= 0 ? 'pos' : 'neg'}">${stats.rateDiffPp >= 0 ? '+' : '−'}${Math.abs(stats.rateDiffPp).toFixed(2)}pp</span> vs ${pct(stats.expectedRate, 2)} (${stats.totalSsr} vs ${stats.weightedExpectedSsr.toFixed(1)} SSRs)</div>
        </div>
        <div class="kpi">
          <div class="kpi-label">Binomial luck rank</div>
          <div class="kpi-value num">${stats.topPercentile != null ? `Top ${stats.topPercentile}%` : '–'}</div>
          <div class="kpi-sub">${stats.sparks} spark exchange${stats.sparks === 1 ? '' : 's'} redeemed</div>
        </div>
      </div>

      <div class="chart-pair">
        <section class="panel" aria-labelledby="h-pulls-bar">
          <div class="panel-head">
            <h2 id="h-pulls-bar">Pulls per banner</h2>
            <span class="panel-meta">Chronological</span>
          </div>
          <div id="pulls-bar-chart" class="chart-wrap"></div>
        </section>
        <section class="panel" aria-labelledby="h-pulls-cum">
          <div class="panel-head">
            <h2 id="h-pulls-cum">Cumulative SSRs vs expected</h2>
            <div id="pulls-cum-legend"></div>
          </div>
          <div id="pulls-cum-chart" class="chart-wrap"></div>
        </section>
      </div>

      <section class="panel" aria-labelledby="h-banner-ledger">
        <div class="panel-head">
          <h2 id="h-banner-ledger">Banner ledger</h2>
          <span class="panel-meta num">${filtered.length} banners</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Banner</th>
                <th class="col-hide-sm">Date</th>
                <th class="n">Pulls / pity</th>
                <th class="n">P-Idol SSR</th>
                <th class="n">Support SSR</th>
                <th class="n col-hide-sm">SSR rate</th>
                <th class="n">Status</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((b) => {
                const ssr = b.pIdolSsr + b.supportSsr;
                const rate = b.pulls > 0 ? ssr / b.pulls : 0;
                return `
                  <tr>
                    <td>
                      <div class="row-title">${formatName(b.nameEn, b.ruby)}</div>
                      <div class="row-sub">${b.type === 'fes' ? 'Fes 7.5% SSR' : 'Platina 5.0% SSR'} · ${b.sr} SR · ${b.r} R</div>
                    </td>
                    <td class="col-hide-sm num panel-meta">${b.date}</td>
                    <td class="n num">${b.pulls} <span class="panel-meta">/ 200</span></td>
                    <td class="n num">${b.pIdolSsr}</td>
                    <td class="n num">${b.supportSsr}</td>
                    <td class="n num col-hide-sm">${pct(rate, 1)}</td>
                    <td class="n">${b.sparked ? '<span class="pill pos">Sparked</span>' : b.active ? '<span class="pill warn">Active</span>' : '<span class="pill">Ended</span>'}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;

    const barEl = document.getElementById('pulls-bar-chart');
    const cumEl = document.getElementById('pulls-cum-chart');
    if (barEl && cumEl && window.Charts && chrono.length) {
      const labels = chrono.map((b) => b.shortLabel);
      const pullsVals = chrono.map((b) => b.pulls);
      const activeIdx = chrono.findIndex((b) => b.active);
      window.Charts.bars(barEl, {
        labels,
        values: pullsVals,
        highlight: activeIdx >= 0 ? activeIdx : chrono.length - 1,
        format: (v) => `${v} pulls`,
        height: 195,
        reference: { value: 200, label: 'Spark 200' },
      });

      let runObs = 0;
      let runExp = 0;
      const obsSeries = [];
      const expSeries = [];
      for (const b of chrono) {
        runObs += b.pIdolSsr + b.supportSsr;
        runExp += b.pulls * b.expectedRate;
        obsSeries.push(runObs);
        expSeries.push(+runExp.toFixed(2));
      }
      window.Charts.line(cumEl, {
        labels,
        series: [
          { name: 'Observed SSR', values: obsSeries },
          { name: 'Expected', values: expSeries, dash: true },
        ],
        format: (v) => `${Number(v).toFixed(1)} SSR`,
        tickFormat: (v) => `${v}`,
        height: 195,
        min: 0,
        legend: '#pulls-cum-legend',
      });
    }
  }

  function renderRoster(root) {
    const totalOwned = state.idols.reduce((a, x) => a + x.ownedVariants, 0);
    const totalVariants = state.idols.reduce((a, x) => a + x.totalVariants, 0);
    const trueEndCount = state.idols.filter((x) => x.hajimeTrueEnd).length;
    const niaCount = state.idols.filter((x) => x.niaCleared).length;
    const topRankCount = state.idols.filter((x) => ['SSS', 'SSS+', 'SS+'].includes(x.bestRank)).length;
    const oshi = state.idols.find((x) => x.oshi) || state.idols[0];

    const filtered = state.idols.filter((idol) => {
      if (state.rosterFilter === 'trueEnd') return idol.hajimeTrueEnd;
      if (state.rosterFilter === 'nia') return idol.niaCleared;
      if (state.rosterFilter === 'topRank') return ['SSS', 'SSS+', 'SS+'].includes(idol.bestRank);
      return true;
    });

    root.innerHTML = `
      <div class="title-row">
        <div>
          <h1>Hatsuboshi Idol Roster</h1>
          <p class="finding"><strong>${totalOwned} of ${totalVariants} P-Idols owned (${((totalOwned / totalVariants) * 100).toFixed(1)}%)</strong> · Oshi: <strong>${esc(oshi.nameEn)}</strong> (Affinity ${oshi.affinity}/${oshi.maxAffinity}) · ${state.idols.length - niaCount} idols still need N.I.A clear.</p>
        </div>
        <div class="title-actions">
          <a class="btn" href="https://gktools.ris.moe/" target="_blank" rel="noopener">Open gktools.ris.moe</a>
        </div>
      </div>

      <div class="count-cards" role="group" aria-label="Filter idols by milestone">
        <button class="count-card" type="button" data-roster-filter="all" aria-pressed="${state.rosterFilter === 'all'}">
          <div class="count-card-label">All Hatsuboshi idols</div>
          <div class="count-card-value num">${state.idols.length}</div>
        </button>
        <button class="count-card" type="button" data-roster-filter="trueEnd" aria-pressed="${state.rosterFilter === 'trueEnd'}">
          <div class="count-card-label">Hajime True End cleared</div>
          <div class="count-card-value num">${trueEndCount}</div>
        </button>
        <button class="count-card" type="button" data-roster-filter="nia" aria-pressed="${state.rosterFilter === 'nia'}">
          <div class="count-card-label">N.I.A Finale cleared</div>
          <div class="count-card-value num">${niaCount}</div>
        </button>
        <button class="count-card" type="button" data-roster-filter="topRank" aria-pressed="${state.rosterFilter === 'topRank'}">
          <div class="count-card-label">SS+ / SSS Produce Rank</div>
          <div class="count-card-value num">${topRankCount}</div>
        </button>
      </div>

      <section class="panel" aria-labelledby="h-roster-table">
        <div class="panel-head">
          <h2 id="h-roster-table">Playable idols (${filtered.length})</h2>
          <span class="panel-meta">Click Affinity steppers, True End boxes, or Oshi star to update live</span>
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Idol</th>
                <th class="col-hide-sm">Plan &amp; unit</th>
                <th class="n">Affinity</th>
                <th class="n">P-Idols</th>
                <th class="n col-hide-sm">特訓 / 開花</th>
                <th class="n col-hide-sm">Hajime</th>
                <th class="n col-hide-sm">N.I.A</th>
                <th class="n">Best rank</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((idol) => `
                <tr>
                  <td>
                    <div class="idol-identity">
                      <button class="oshi-btn" type="button" data-oshi="${idol.id}" aria-pressed="${idol.oshi}" aria-label="Set ${esc(idol.nameEn)} as Oshi" title="Set as Oshi">${STAR_SVG}</button>
                      <span class="idol-badge" style="${idolTint(idol.color)}" aria-hidden="true">${esc(idol.initial)}</span>
                      <div class="row-main">
                        <div class="row-title">${formatName(idol.nameEn, idol.ruby)}</div>
                        <div class="row-sub col-show-sm-meta">${esc(idol.unit)} · ${esc(idol.plan)}</div>
                      </div>
                    </div>
                  </td>
                  <td class="col-hide-sm">
                    <div>${esc(idol.plan)}</div>
                    <div class="row-sub">${esc(idol.unit)}</div>
                  </td>
                  <td class="n num">
                    <div class="stepper">
                      <button class="step-btn" type="button" data-aff-dec="${idol.id}" aria-label="Decrease ${esc(idol.nameEn)} affinity">−</button>
                      <span style="min-width:40px;text-align:center">${idol.affinity}<span class="panel-meta">/${idol.maxAffinity}</span></span>
                      <button class="step-btn" type="button" data-aff-inc="${idol.id}" aria-label="Increase ${esc(idol.nameEn)} affinity">+</button>
                    </div>
                  </td>
                  <td class="n num">${idol.ownedVariants}<span class="panel-meta"> / ${idol.totalVariants}</span></td>
                  <td class="n num col-hide-sm">
                    <span>Lv.${idol.maxTraining}</span>
                    <span class="panel-meta"> · LB${idol.maxBloom}${idol.maxBloom >= 4 ? ' Alt' : ''}</span>
                  </td>
                  <td class="n col-hide-sm">
                    <input class="check-box" style="margin-left:auto" type="checkbox" data-hajime="${idol.id}" ${idol.hajimeTrueEnd ? 'checked' : ''} aria-label="${esc(idol.nameEn)} Hajime True End">
                  </td>
                  <td class="n col-hide-sm">
                    <input class="check-box" style="margin-left:auto" type="checkbox" data-nia="${idol.id}" ${idol.niaCleared ? 'checked' : ''} aria-label="${esc(idol.nameEn)} N.I.A Clear">
                  </td>
                  <td class="n num">
                    <span class="pill ${idol.bestRank === 'SSS' ? 'pos' : ''}">${esc(idol.bestRank)}</span>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </section>
    `;
  }

  function render() {
    document.documentElement.dataset.theme = state.theme;
    document.querySelectorAll('[data-nav]').forEach((btn) => {
      if (btn.closest('.top-nav') || btn.closest('.mobile-sheet')) {
        btn.setAttribute('aria-current', btn.dataset.nav === state.view ? 'page' : 'false');
      }
    });
    document.querySelectorAll('[data-lang]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.lang === state.lang));
    });
    const themeLabel = document.getElementById('theme-toggle-label');
    if (themeLabel) themeLabel.textContent = state.theme === 'dark' ? 'Washi Light' : 'Sumi Dark';
    const langCycle = document.getElementById('lang-cycle');
    if (langCycle) langCycle.textContent = state.lang === 'en' ? 'EN' : state.lang === 'ruby' ? 'JP+Ruby' : 'Both';

    const root = document.getElementById('app-root');
    if (!root) return;
    if (state.view === 'overview') renderOverview(root);
    else if (state.view === 'planner') renderPlanner(root);
    else if (state.view === 'pulls') renderPulls(root);
    else if (state.view === 'roster') renderRoster(root);

    // Sync mobile menu visibility
    const sheet = document.getElementById('mobile-sheet');
    if (sheet) sheet.classList.toggle('open', state.menuOpen);
  }

  // ---------- Event Delegation ----------
  document.addEventListener('click', (e) => {
    const navBtn = e.target.closest('[data-nav]');
    if (navBtn) {
      state.view = navBtn.dataset.nav;
      state.menuOpen = false;
      render();
      window.scrollTo({ top: 0 });
      return;
    }

    const langBtn = e.target.closest('[data-lang]');
    if (langBtn) {
      state.lang = langBtn.dataset.lang;
      render();
      return;
    }

    if (e.target.closest('#lang-cycle')) {
      const order = ['both', 'ruby', 'en'];
      state.lang = order[(order.indexOf(state.lang) + 1) % order.length];
      render();
      return;
    }

    if (e.target.closest('#theme-toggle')) {
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      render();
      return;
    }

    if (e.target.closest('#menu-toggle')) {
      state.menuOpen = !state.menuOpen;
      render();
      return;
    }

    const pullFilterBtn = e.target.closest('[data-pull-filter]');
    if (pullFilterBtn) {
      state.pullFilter = pullFilterBtn.dataset.pullFilter;
      render();
      return;
    }

    const rosterFilterBtn = e.target.closest('[data-roster-filter]');
    if (rosterFilterBtn) {
      state.rosterFilter = rosterFilterBtn.dataset.rosterFilter;
      render();
      return;
    }

    const oshiBtn = e.target.closest('[data-oshi]');
    if (oshiBtn) {
      const id = oshiBtn.dataset.oshi;
      state.idols.forEach((x) => { x.oshi = x.id === id; });
      render();
      return;
    }

    const incBtn = e.target.closest('[data-aff-inc]');
    if (incBtn) {
      const idol = state.idols.find((x) => x.id === incBtn.dataset.affInc);
      if (idol && idol.affinity < idol.maxAffinity) { idol.affinity += 1; render(); }
      return;
    }

    const decBtn = e.target.closest('[data-aff-dec]');
    if (decBtn) {
      const idol = state.idols.find((x) => x.id === decBtn.dataset.affDec);
      if (idol && idol.affinity > 0) { idol.affinity -= 1; render(); }
      return;
    }

    if (e.target.closest('[data-open-log]')) {
      document.getElementById('log-modal').classList.add('open');
      return;
    }

    if (e.target.closest('[data-close-log]') || e.target.id === 'log-modal') {
      document.getElementById('log-modal').classList.remove('open');
      return;
    }

    if (e.target.closest('[data-export-csv]')) {
      const header = 'Date,Banner,Type,Pulls,P-Idol SSR,Support SSR,SR,R,Sparked';
      const lines = state.banners.map((b) => `${b.date},"${b.nameEn}",${b.type},${b.pulls},${b.pIdolSsr},${b.supportSsr},${b.sr},${b.r},${b.sparked}`);
      const blob = new Blob([[header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'hatsuboshi-pulls.csv'; a.click();
      URL.revokeObjectURL(url);
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.dataset.checkDaily) {
      const item = state.daily.find((x) => x.id === el.dataset.checkDaily);
      if (item) { item.done = el.checked; render(); }
      return;
    }
    if (el.dataset.checkWeekly) {
      const item = state.weekly.find((x) => x.id === el.dataset.checkWeekly);
      if (item) { item.done = el.checked; render(); }
      return;
    }
    if (el.dataset.togglePreset) {
      state.presets[el.dataset.togglePreset].enabled = el.checked;
      render();
      return;
    }
    if (el.dataset.targetBanner !== undefined) {
      state.targetBannerId = el.value;
      render();
      return;
    }
    if (el.dataset.contestGrade !== undefined) {
      state.presets.contestGrade.grade = Number(el.value);
      render();
      return;
    }
    if (el.dataset.hajime) {
      const idol = state.idols.find((x) => x.id === el.dataset.hajime);
      if (idol) { idol.hajimeTrueEnd = el.checked; render(); }
      return;
    }
    if (el.dataset.nia) {
      const idol = state.idols.find((x) => x.id === el.dataset.nia);
      if (idol) { idol.niaCleared = el.checked; render(); }
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.dataset.wallet) {
      state.wallet[el.dataset.wallet] = Math.max(0, parseInt(el.value || '0', 10) || 0);
      render();
    }
  });

  // Quick 10-Pull Modal submission
  document.getElementById('log-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const bannerId = fd.get('bannerId');
    const pulls = Math.max(1, parseInt(fd.get('pulls') || '10', 10));
    const pSsr = Math.max(0, parseInt(fd.get('pIdolSsr') || '0', 10));
    const sSsr = Math.max(0, parseInt(fd.get('supportSsr') || '0', 10));
    const sr = Math.max(0, parseInt(fd.get('sr') || '1', 10));
    const r = Math.max(0, pulls - pSsr - sSsr - sr);
    const b = state.banners.find((x) => x.id === bannerId) || state.banners[0];
    b.pulls += pulls;
    b.pIdolSsr += pSsr;
    b.supportSsr += sSsr;
    b.sr += sr;
    b.r += r;
    document.getElementById('log-modal').classList.remove('open');
    render();
  });

  // Sticky topbar hairline appears only on scroll
  window.addEventListener('scroll', () => {
    document.getElementById('topbar')?.classList.toggle('scrolled', window.scrollY > 4);
  }, { passive: true });

  render();
})();
