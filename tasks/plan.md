# Implementation Plan: Hatsuboshi Codex (Native GameTora for Gakumas)

> **Pivot Summary:** Shifted from a manual browser account tracker to a **cross-platform Native Mobile Encyclopedia & Database App (Android + iOS)** built with **React Native (Expo + TypeScript)** — modeled after **GameTora (`gametora.com/umamusume`)** for *Gakuen Idolmaster* (学園アイドルマスター). Zero account login required; 100% instant offline game reference powered by open-source `gakumas-data` + OTA catalog sync.

## Overview
Build a fast, zero-ad, offline-first **Android & iOS** native reference app unifying all seven core *Gakumas* databases and tools in **EN / JP / JP+Furigana**:
1. **P-Idols Encyclopedia** — filterable grid/list, base stats, lesson bonuses, **Unique Skill Card (Base / `+` upgrade)**, **Unique P-Item (`LB0–LB4`)**, and banner history links.
2. **Support Cards Encyclopedia** — filterable by stat type (`Vo / Da / Vi / Assist`), Plan, Rarity, Availability, with an interactive **Limit Break (`0LB–4LB` / `Lv.40–60`) scaling slider**, passive effects, and granted Skill Card / P-Item.
3. **Skill Cards & P-Items Index** — instant EN / JP / Romaji / keyword search (`好調`, `集中`, `好印象`, `やる気`, `温存`, `強気`, `全力`), Base vs `+` toggle, and reverse links to every granting P-Idol / Support Card.
4. **Banner History & Rerun Archive** — complete chronological archive of Platina, Limited, Fes, Unit, and Birthday banners with dates, rates (`5%` / `7.5%`), Spark pool, featured cards, and days since last rerun.
5. **Events Timeline (Ended / Current / Upcoming)** — live JST → Local countdowns for Current & Known Upcoming events (Story Events, Contest Seasons, Tours, Strengthening Months, Birthdays, Campaigns) plus searchable Ended event archive & rewards.
6. **Side-by-Side Compare Tool** — compare 2–3 P-Idols or Support Cards simultaneously with independent or synced `0LB–4LB` sliders highlighting stat & bonus deltas.
7. **Produce & Support Event Choice Helper** — fast lookup by JP/EN event title, idol, or support card showing exact stat/skill/mood outcomes of Choice 1, Choice 2, and Choice 3 during Produce runs.

## Architecture Decisions
- **React Native (Expo SDK + Expo Router + TypeScript):** Single native codebase targeting **Android + iOS** with file-based tab/stack routing (`expo-router`), smooth native scrolling (`@shopify/flash-list`), and shared TypeScript schemas with the catalog build pipeline.
- **Offline-First SQLite (`expo-sqlite` + FTS5) with OTA Catalog Sync:**
  - App ships with a bundled pre-indexed catalog snapshot so it opens instantaneously offline on Day 1.
  - On launch when online, the app fetches a tiny `manifest.json` hosted free on GitHub Pages / jsDelivr (`catalogVersion`, file hashes). When Bandai Namco adds a new banner, idol, or event, the app silently downloads updated JSON deltas and rebuilds SQLite tables in <500ms — **instant updates without App Store/Play Store binary releases**.
- **Automated Open-Source Data Pipeline (`tools/catalog-sync/`):**
  - **Primary game mechanics source:** [`gakumas-tools/gakumas-tools`](https://github.com/gakumas-tools/gakumas-tools) (`packages/gakumas-data`, **BSD-3-Clause**) — P-Idols, Support Cards, Skill Cards, P-Items, and effect DSL (parsed into clean human-readable EN & JP cards).
  - **English translations:** Merged from community EN translation datasets (e.g. `NatsumeLS/Gakumas-Translation-Data-EN`) + our curated `furigana-dict.json` for kanji→kana ruby segments.
  - **Curated JSON registries:** `banners.json` (Banner History), `events.json` (Ended / Current / Upcoming Events), and `event_choices.json` (Produce & Support Event Choice outcomes), all strictly validated by **Zod** in CI (`npm run validate:catalog`).
- **Locked Visual Design System (`Sumi Dark` & `Washi Light` + `Hatsuboshi Gold`):**
  - Carry forward our verified editorial system from [`design/DESIGN.md`](../design/DESIGN.md): warm Sumi Dark (`#0e0d0c` / `#171615`), Washi Light (`#f8f8f6` / `#ffffff`), Hatsuboshi Gold (`#f2b33d` / `#b87a00`) strictly on data highlights & active filters, tabular numerals, pale idol color monogram badges, and custom React Native `<RubyText>` component rendering stacked furigana cleanly above kanji!
- **App Store / IP Safety Strategy:**
  - Keep the bundled app binary free of ripped copyrighted Bandai Namco artwork by default — every card renders crisply with official idol color accents, plan emblems, rarity foil stripes, and typography. Support optional pluggable remote image-pack URLs if desired later (with clear unofficial fan-reference disclaimer & BSD-3 attribution).

## Capability Map & Dependency Order
1. `catalog-pipeline` → Node/TS sync & Zod validation pipeline generating versioned JSON bundles (`idols`, `p_idols`, `support_cards`, `skill_cards`, `p_items`, `banners`, `events`, `event_choices`, `manifest.json`)
2. `app-core` → Expo Router shell (5 native bottom tabs), Sumi Dark / Washi Light theme provider, EN/JP/Ruby `<RubyText>` engine, `expo-sqlite` FTS5 local DB + OTA sync service *(depends on `catalog-pipeline` schemas)*
3. Parallelizable Core Encyclopedia Modules *(depend on `app-core`)*:
   - `p-idols` — P-Idol filterable grid & rich detail screen (Base/+ Unique Skill, LB0–4 P-Item, Banner appearances)
   - `support-cards` — Support Card filterable grid & detail screen (interactive LB0–4 slider, passives, granted Skill/P-Item)
   - `skills-items` — Unified Skill Cards & P-Items searchable index (keyword chips, Base/+ toggle, reverse grants)
   - `banners-events` — Ended / Current / Upcoming Events Timeline (live JST→Local timers) + Banner History & Rerun Archive
4. Cross-Entity Power Tools *(depend on `p-idols`, `support-cards`, `skills-items`)*:
   - `compare-tool` — Side-by-side 2–3 card comparator (P-Idols & Support Cards) with live LB0–4 scaling & diff highlights
   - `event-choices` — Produce & Support Event Choice Helper (instant JP/EN search, active Produce deck quick-pinning)

## Task List Summary
Full task checklist with acceptance criteria, verification commands, dependencies, and checkpoints is maintained in [`tasks/todo.md`](todo.md).

### Milestone 0: Visual Design & Spec Lock
- [ ] Task 0: Review & approve the Mobile GameTora UI Prototype (`design/mobile-app.html`), final app name, and artwork strategy

### Milestone 1: Open-Source Catalog Pipeline (`catalog-pipeline`)
- [ ] Task 1: Initialize monorepo/workspace scripts, Zod catalog schemas, and `manifest.json` builder
- [ ] Task 2: Build `gakumas-data` (BSD-3-Clause) + EN translation + Furigana dictionary ETL parser (P-Idols, Support Cards, Skill Cards, P-Items)
- [ ] Task 3: Author validated curated catalogs for `banners.json`, `events.json` (Ended / Current / Upcoming), and `event_choices.json`
- **Checkpoint 1:** `npm run sync:catalog && npm run validate:catalog` generates clean versioned JSON artifacts with 100% referential integrity.

### Milestone 2: Expo Native Foundation & Offline SQLite Engine (`app-core`)
- [ ] Task 4: Scaffold Expo + Expo Router + TypeScript + Jest/Vitest + NativeWind/StyleSheet token architecture
- [ ] Task 5: Build Sumi Dark / Washi Light theme engine, React Native `<RubyText>` furigana component, and 5-tab native navigation shell
- [ ] Task 6: Implement `expo-sqlite` schema, FTS5 full-text search index (EN/JP/Romaji), bundled DB seeder, and OTA `manifest.json` sync updater
- **Checkpoint 2:** App launches offline on Android/iOS simulator, searches instant SQLite index, toggles Sumi/Washi & EN/JP+Ruby, and updates cleanly from a mock OTA manifest.

### Milestone 3: Core Encyclopedias (`p-idols`, `support-cards`, `skills-items`)
- [ ] Task 7: Build P-Idols Encyclopedia (multi-axis filter chips, FlashList grid, P-Idol Detail with Unique Skill Base/+ toggle, LB0–4 P-Item, and Banner links)
- [ ] Task 8: Build Support Cards Encyclopedia (Type/Plan/Rarity/Effect filters, FlashList grid, Support Detail with interactive LB0–4 / Lv.40–60 scaling slider and granted cards)
- [ ] Task 9: Build Skill Cards & P-Items Index (keyword filter chips `好調/集中/好印象/やる気/温存/強気/全力`, Base/+ preview, reverse "Granted by" links)
- **Checkpoint 3:** Cross-navigation works seamlessly (P-Idol → Unique Skill → Keyword Filter → Support Card → Banner) with 60fps scrolling.

### Milestone 4: Events Timeline & Banner History (`banners-events`)
- [ ] Task 10: Implement pure JST (`UTC+9`) countdown & status classifier (`upcoming` / `current` / `ended`) with cross-timezone unit tests
- [ ] Task 11: Build Events Timeline (segmented tabs: Current / Upcoming / Ended; local + JST timestamps; rewards & featured cards)
- [ ] Task 12: Build Banner History & Rerun Archive (chronological feed, type/rate filters, days-since-rerun badges, clickable featured P-Idol & Support Card chips)
- **Checkpoint 4:** Live countdowns, Ended/Current/Upcoming filtering, and deep links from banners/events to cards verified.

### Milestone 5: GameTora Power Tools (`compare-tool`, `event-choices`)
- [ ] Task 13: Build Side-by-Side Card Compare Tool (compare 2–3 P-Idols or Support Cards, synced & per-card LB0–4 sliders, numeric diff highlights)
- [ ] Task 14: Build Produce & Support Event Choice Helper (instant search by JP/EN title, "Active Deck Pinning" to pin your 1 P-Idol + 6 Support Cards during a live Produce run so only relevant event choices show!)
- **Checkpoint 5:** Complete end-to-end QA on Android & iOS (offline airplane mode test, OTA update test, dark/light + furigana visual sweep, EAS build check).

## Risks and Mitigations
| Risk | Impact | Mitigation |
|---|---|---|
| **App Store / Play Store IP rejection** | High | Keep binary 100% free of ripped game sprites (editorial idol-color + typography cards), include clear unofficial fan-reference notice, and decouple optional image packs. |
| **React Native `<ruby>` rendering (no native HTML `<ruby>` tag)** | Medium | Build a clean, tested flexbox `<RubyText>` component pairing `flexWrap: 'wrap'` kanji+kana inline-block units with uniform line-height so ruby never clips across iOS/Android font scaling. |
| **`gakumas-data` DSL complexity for skill effects** | High | Build a deterministic AST-to-plain-text formatter (with unit tests over real cards) + graceful fallback to raw localized descriptions when Bandai Namco introduces brand-new mechanics. |
| **Event Choice Helper data coverage** | Medium | Seed all core P-Idol & top SSR Support Card choices first; design `event_choices.json` so community GitHub PRs can add new events with zero app code changes (delivered via OTA sync). |
| **Catalog freshness when new JP banners release** | Medium | Automated GitHub Actions workflow validates `banners.json` / `events.json` PRs and publishes updated `manifest.json` + JSON bundle to GitHub Pages for instant OTA sync in-app. |

## Open Questions
1. **Final App Name:** Commit to **Hatsuboshi Codex**, **Hatsuboshi Desk**, **Gakumas Codex**, or another name?
2. **Card Artwork Strategy:** Keep **IP-safe typographic + official idol color cards** in the App Store / Play Store binary (recommended to avoid store rejections) with an optional user-configured remote image pack, or target Android APK direct distribution with full card art?
3. **Optional Local Bookmark / Owned Star:** Even without full account sync, should users be able to locally star/bookmark favorite cards or pin their **Active Produce Deck (1 P-Idol + 6 Support Cards)** inside the Event Choice Helper? *(Strongly recommended — zero maintenance, massive live-play utility!)*
