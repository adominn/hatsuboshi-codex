# Task Checklist: Hatsuboshi Codex (Native React Native / Expo GameTora for Gakumas)

> Status: **Awaiting Native UI Design & Plan Approval (Milestone 0)** — Do not scaffold Expo until Milestone 0 is approved.

---

## Milestone 0: Visual Design & Spec Lock

### Task 0: Approve Native Mobile UI Design & Lock Expo Spec
**Description:** Review the updated native mobile GameTora UI prototype (`design/mobile-app.html`), confirm final app name, artwork/IP strategy, and whether to include local "Active Produce Deck" pinning inside the Event Choice Helper.

**Acceptance criteria:**
- [ ] User approves native mobile visual design across all 7 modules
- [ ] Final app name and artwork strategy locked
- [ ] Expo + TypeScript + SQLite/OTA architecture confirmed

**Verification:**
- [ ] User explicitly approves plan and design prototype

**Dependencies:** None

**Files likely touched:**
- `tasks/plan.md`
- `tasks/todo.md`

**Estimated scope:** XS (1–2 files)

---

## Milestone 1: Open-Source Catalog Pipeline (`catalog-pipeline`)

### Task 1: Catalog Workspace, Zod Schemas & Manifest Generator
**Description:** Set up `tools/catalog-sync/` with strict Zod schemas for `idols`, `p_idols`, `support_cards`, `skill_cards`, `p_items`, `banners`, `events`, and `event_choices`, plus a deterministic SHA-256 `manifest.json` generator for OTA mobile sync.

**Acceptance criteria:**
- [ ] Zod schemas enforce referential integrity across P-Idols, Support Cards, Skill Cards, P-Items, Banners, and Events
- [ ] `npm run validate:catalog` rejects broken foreign keys, malformed JST timestamps, or invalid LB arrays
- [ ] Manifest outputs semantic `catalogVersion`, timestamp, and per-file SHA-256 hashes

**Verification:**
- [ ] Tests pass: `npm test -- tests/catalog/schemas.test.ts`
- [ ] Command succeeds: `npm run validate:catalog`

**Dependencies:** Task 0

**Files likely touched:**
- `tools/catalog-sync/schemas.ts`
- `tools/catalog-sync/buildManifest.ts`
- `tests/catalog/schemas.test.ts`

**Estimated scope:** M (3–4 files)

---

### Task 2: `gakumas-data` (BSD-3-Clause) + EN Translation + Furigana ETL Sync
**Description:** Write the reproducible ingestion script converting `gakumas-data` CSV/JSON (`p_idols`, `support_cards`, `skill_cards`, `p_items`), merging EN translation overlays and our `furigana-dict.json` ruby segments, and formatting skill effect text cleanly.

**Acceptance criteria:**
- [ ] Parses all P-Idols, Support Cards (including LB0–LB4 stat & passive scaling), Skill Cards (Base & `+` upgrades), and P-Items
- [ ] Attaches EN + JP + structured ruby segments (`[[base, reading], ...]`) and BSD-3-Clause attribution metadata
- [ ] Deterministic unit tests verify effect formatting and reverse links (`skillCard -> grantedBy[]`)

**Verification:**
- [ ] Tests pass: `npm test -- tests/catalog/etl.test.ts`
- [ ] Command succeeds: `npm run sync:catalog && npm run validate:catalog`

**Dependencies:** Task 1

**Files likely touched:**
- `tools/catalog-sync/syncGakumasData.ts`
- `tools/catalog-sync/effectFormatter.ts`
- `catalog/source/furigana-dict.json`
- `tests/catalog/etl.test.ts`

**Estimated scope:** M (4–5 files)

---

### Task 3: Curated Registries (`banners.json`, `events.json`, `event_choices.json`)
**Description:** Author initial curated, Zod-validated catalogs for Banner History (Platina, Limited, Fes, Birthday), Events Timeline (Ended, Current, Known Upcoming), and Produce & Support Event Choices.

**Acceptance criteria:**
- [ ] `banners.json` records start/end JST timestamps, banner type, SSR rates (`5%`/`7.5%`), Spark eligibility, and featured P-Idol / Support Card IDs
- [ ] `events.json` covers Ended, Current, and Known Upcoming events with rewards and JST dates
- [ ] `event_choices.json` maps choice options to exact stat, stamina, skill card, and P-item outcomes

**Verification:**
- [ ] Command succeeds: `npm run validate:catalog`
- [ ] Tests pass: `npm test -- tests/catalog/curated.test.ts`

**Dependencies:** Task 2

**Files likely touched:**
- `catalog/source/banners.json`
- `catalog/source/events.json`
- `catalog/source/event_choices.json`
- `tests/catalog/curated.test.ts`

**Estimated scope:** M (4 files)

---

### Checkpoint 1: Catalog Pipeline
- [ ] `npm run validate:catalog` passes with zero errors
- [ ] All catalog unit tests pass
- [ ] Generated bundle builds cleanly into `catalog/dist/` with valid `manifest.json`

---

## Milestone 2: Expo Native Foundation & Offline SQLite Engine (`app-core`)

### Task 4: Scaffold Expo (React Native + Expo Router + TypeScript)
**Description:** Initialize the Expo project configured for Android & iOS with Expo Router, TypeScript strict mode, `@shopify/flash-list`, `expo-sqlite`, Jest + React Native Testing Library, and lint/typecheck scripts.

**Acceptance criteria:**
- [ ] `npx tsc --noEmit` and `npm test` pass cleanly
- [ ] App boots cleanly in Expo Go / Android Emulator / iOS Simulator
- [ ] Clean directory layout separates `app/` routes, `src/core/`, `src/features/`, and `src/db/`

**Verification:**
- [ ] Tests pass: `npm test`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 1

**Files likely touched:**
- `package.json`
- `app.json`
- `tsconfig.json`
- `app/_layout.tsx`

**Estimated scope:** M (4–5 files)

---

### Task 5: Sumi Dark / Washi Light Theme, Native `<RubyText>` & 5-Tab Navigation Shell
**Description:** Implement the locked Sumi Dark & Washi Light token system, persistent EN / JP+Ruby / Both display context, custom React Native `<RubyText>` stacked-furigana renderer, and 5-tab bottom bar (`Idols`, `Supports`, `Skills`, `Events`, `Tools`).

**Acceptance criteria:**
- [ ] Theme switches instantaneously between Sumi Dark (`#0e0d0c`) and Washi Light (`#f8f8f6`) with persisted preference
- [ ] `<RubyText>` aligns furigana cleanly above kanji across multi-line wraps on both iOS and Android without clipping
- [ ] All 5 bottom tabs respect safe-area insets and maintain `≥44px` touch targets

**Verification:**
- [ ] Tests pass: `npm test -- tests/unit/RubyText.test.tsx`
- [ ] Manual check: Verify all 3 text modes & both themes on Android/iOS preview

**Dependencies:** Task 4

**Files likely touched:**
- `src/core/theme/tokens.ts`
- `src/core/theme/ThemeProvider.tsx`
- `src/core/i18n/LocaleProvider.tsx`
- `src/core/i18n/RubyText.tsx`
- `app/(tabs)/_layout.tsx`

**Estimated scope:** M (5 files)

---

### Task 6: Offline `expo-sqlite` FTS5 Database & OTA Catalog Sync Service
**Description:** Build the local SQLite database with FTS5 full-text indexing across EN, JP, Kana, and Romaji, bundled baseline database seeding on first run, and background OTA sync checking remote `manifest.json` with atomic transaction updates.

**Acceptance criteria:**
- [ ] First launch works 100% in Airplane Mode using the bundled catalog snapshot
- [ ] Instant FTS5 queries return matching cards/skills in `<50ms` across EN, JP, and Romaji
- [ ] OTA sync detects version bump, validates SHA-256 + Zod schema, and updates SQLite atomically without losing local pins/bookmarks

**Verification:**
- [ ] Tests pass: `npm test -- tests/unit/otaSync.test.ts`
- [ ] Manual check: Test offline cold start and mock remote manifest version bump

**Dependencies:** Task 3, Task 4

**Files likely touched:**
- `src/db/schema.ts`
- `src/db/database.ts`
- `src/db/search.ts`
- `src/db/otaSync.ts`
- `tests/unit/otaSync.test.ts`

**Estimated scope:** M (5 files)

---

### Checkpoint 2: Native Core & Offline Sync
- [ ] Typecheck & all unit tests pass
- [ ] App boots offline cleanly in both Sumi Dark and Washi Light
- [ ] OTA sync verified against a local test manifest

---

## Milestone 3: Core Encyclopedias (`p-idols`, `support-cards`, `skills-items`)

### Task 7: P-Idols Encyclopedia (Grid, Filters & Detail Screen)
**Description:** Implement the GameTora-style P-Idols screen with multi-axis filter chips (Idol, Plan `Sense/Logic/Anomaly`, Rarity `SSR/SR/R`, Specialty `Vo/Da/Vi`, Availability `Perm/Lim/Fes/Event`), FlashList grid, and P-Idol Detail screen displaying base stats, lesson bonuses, **Unique Skill Card (Base / `+` toggle)**, **Unique P-Item (`LB0–LB4` toggle)**, and clickable Banner History appearances.

**Acceptance criteria:**
- [ ] Filters compose cleanly and show accurate result counts
- [ ] Detail view toggles Base vs `+` Unique Skill and `LB0` vs `LB4` Unique P-Item cleanly
- [ ] Tapping Unique Skill, Unique P-Item, or Debut Banner navigates directly to that detail page

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/pIdols.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 5, Task 6

**Files likely touched:**
- `app/(tabs)/idols.tsx`
- `app/p-idol/[id].tsx`
- `src/features/p-idols/PIdolFilterBar.tsx`
- `src/features/p-idols/PIdolCard.tsx`
- `tests/features/pIdols.test.tsx`

**Estimated scope:** M (5 files)

---

### Task 8: Support Cards Encyclopedia (Grid, Filters & LB0–LB4 Detail Slider)
**Description:** Implement the Support Cards screen with multi-axis filters (`Vo / Da / Vi / Assist`, Rarity, Plan, Availability, Effect keyword), FlashList grid, and Support Detail screen featuring an interactive **Limit Break (`0LB`–`4LB` / `Lv.40–60`) scaling slider**, passive effect table, granted Skill Card / P-Item links, and Banner appearances.

**Acceptance criteria:**
- [ ] Sliding `0LB → 4LB` updates level cap (`Lv.40 → Lv.60`), stat bonuses, and unlocked passives instantaneously
- [ ] Links cleanly to the Support Card's granted Skill Card / P-Item and its Support Event Choices
- [ ] Multi-axis filtering stays instant (<50ms) across the full Support Card catalog

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/supportCards.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 5, Task 6

**Files likely touched:**
- `app/(tabs)/supports.tsx`
- `app/support/[id].tsx`
- `src/features/support-cards/SupportFilterBar.tsx`
- `src/features/support-cards/LimitBreakSlider.tsx`
- `tests/features/supportCards.test.tsx`

**Estimated scope:** M (5 files)

---

### Task 9: Skill Cards & P-Items Index (Keyword Search & Reverse Grants)
**Description:** Build the unified searchable Skill Cards & P-Items screen with segmented switch (`Skill Cards` / `P-Items`), keyword chips (`好調`, `集中`, `好印象`, `やる気`, `温存`, `強気`, `全力`), Plan/Rarity/Cost filters, inline Base vs `+` preview toggle, and detail sheet showing every P-Idol and Support Card that grants the item/card.

**Acceptance criteria:**
- [ ] Instant search matches English, Japanese Kanji/Kana, and Romaji (e.g. `kouchou` → `好調`)
- [ ] Keyword filter chips isolate every Skill Card & P-Item referencing that mechanic
- [ ] Reverse links list and navigate to every granting P-Idol or Support Card

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/skillsItems.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 5, Task 6

**Files likely touched:**
- `app/(tabs)/skills.tsx`
- `app/skill/[id].tsx`
- `src/features/skills-items/KeywordFilterChips.tsx`
- `src/features/skills-items/SkillCardRow.tsx`
- `tests/features/skillsItems.test.tsx`

**Estimated scope:** M (5 files)

---

### Checkpoint 3: Core Encyclopedias
- [ ] All 3 encyclopedia screens and cross-links pass tests & typecheck
- [ ] Smooth scrolling verified on mobile device/emulator in both themes and all 3 text modes

---

## Milestone 4: Events Timeline & Banner History (`banners-events`)

### Task 10: Pure JST (`UTC+9`) Event Status Classifier & Countdown Engine
**Description:** Implement DST-immune JST time utilities classifying every event & banner into `current`, `upcoming`, or `ended`, computing exact countdown strings, local timezone conversion, and "days since last rerun" per featured card.

**Acceptance criteria:**
- [ ] Accurately classifies `current`, `upcoming`, and `ended` across boundary timestamps regardless of device OS timezone
- [ ] Computes exact "days since last rerun" for limited/Fes cards from `banners.json`
- [ ] 100% unit test coverage across UTC-8, UTC+0, UTC+8, and UTC+9

**Verification:**
- [ ] Tests pass: `npm test -- tests/unit/jstSchedule.test.ts`

**Dependencies:** Task 3

**Files likely touched:**
- `src/core/clock/jstSchedule.ts`
- `tests/unit/jstSchedule.test.ts`

**Estimated scope:** S (2 files)

---

### Task 11: Events Timeline (Current, Known Upcoming & Ended Archive)
**Description:** Build the Events tab with 3 clear segments — **Current** (live countdowns + urgency badge `<24h`), **Upcoming** (known announced events + "Starts in Xd"), and **Ended** (searchable past event archive with dates, type filters, and welfare reward cards).

**Acceptance criteria:**
- [ ] Cleanly displays **Current**, **Upcoming**, and **Ended** events with local time + JST badge
- [ ] Tapping an event opens rewards, event type (`Story / Contest / Tour / Birthday / Campaign`), and links to featured/welfare cards
- [ ] Empty states (e.g. if no upcoming event is announced yet) render honestly with a quiet message and last catalog sync timestamp

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/eventsTimeline.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 5, Task 6, Task 10

**Files likely touched:**
- `app/(tabs)/events.tsx`
- `app/event/[id].tsx`
- `src/features/banners-events/EventRowCard.tsx`
- `tests/features/eventsTimeline.test.tsx`

**Estimated scope:** M (4 files)

---

### Task 12: Banner History & Rerun Archive
**Description:** Build the chronological Banner History view (accessible as a top segment inside the Events/Banners tab or dedicated sub-view) listing every Platina, Season Limited, Fes, Unit, and Birthday banner with type/rate filter chips, Spark pool notes, featured P-Idol & Support Card chips, and rerun interval indicators.

**Acceptance criteria:**
- [ ] Filterable by `All`, `Platina 5%`, `Limited`, `Fes 7.5%`, and `Birthday`
- [ ] Displays exact dates, rates, Spark status, and clickable featured P-Idol & Support Card chips
- [ ] Shows rerun history & "days since last featured" on card detail screens

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/bannerHistory.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 11

**Files likely touched:**
- `src/features/banners-events/BannerHistoryList.tsx`
- `app/banner/[id].tsx`
- `tests/features/bannerHistory.test.tsx`

**Estimated scope:** S (3 files)

---

### Checkpoint 4: Events & Banners
- [ ] JST classification, countdowns, and rerun calculations pass all unit & feature tests
- [ ] Ended / Current / Upcoming switching and Banner → Card deep links verified

---

## Milestone 5: GameTora Power Tools (`compare-tool`, `event-choices`)

### Task 13: Side-by-Side Card Compare Tool (P-Idols & Support Cards)
**Description:** Build the GameTora-style Compare tool letting producers pick 2–3 P-Idols or Support Cards side-by-side, toggle synced or individual `0LB–4LB` sliders, and immediately see highlighted highest values across stats, lesson bonuses, passive totals, and granted skills/items.

**Acceptance criteria:**
- [ ] Supports comparing 2–3 Support Cards OR 2–3 P-Idols side-by-side on mobile with crisp tabular columns
- [ ] Changing LB (`0LB–4LB`) recalculates every stat and highlights the winning value in Hatsuboshi Gold / positive ink
- [ ] One-tap "Compare" button from any P-Idol or Support Card detail page adds that card directly to the tray

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/compareTool.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 7, Task 8

**Files likely touched:**
- `app/(tabs)/tools.tsx`
- `app/compare.tsx`
- `src/features/compare/CompareTable.tsx`
- `src/features/compare/CardPickerSheet.tsx`
- `tests/features/compareTool.test.tsx`

**Estimated scope:** M (5 files)

---

### Task 14: Produce & Support Event Choice Helper (with Active Deck Pinning)
**Description:** Build GameTora's signature Training Event Helper adapted for Gakumas: search any Produce or Support Card event by JP/EN title to see Choice 1 / 2 / 3 outcomes, PLUS an optional **"Active Produce Deck" bar** where you can pin your current run's `1 P-Idol + up to 6 Support Cards` locally so only the events from your active deck appear at the top!

**Acceptance criteria:**
- [ ] Instant JP/EN/Romaji search shows exact outcomes for every dialogue choice (Vocal/Dance/Visual, Stamina, Skill Card, P-Item, Status)
- [ ] Pinning a P-Idol + up to 6 Support Cards filters the quick-access event list to that exact Produce run (persisted locally)
- [ ] One-tap "Clear Deck" resets for the next Produce run

**Verification:**
- [ ] Tests pass: `npm test -- tests/features/eventChoices.test.tsx`
- [ ] Typecheck passes: `npx tsc --noEmit`

**Dependencies:** Task 7, Task 8, Task 9

**Files likely touched:**
- `app/event-helper.tsx`
- `src/features/event-choices/ActiveDeckBar.tsx`
- `src/features/event-choices/ChoiceOutcomeCard.tsx`
- `tests/features/eventChoices.test.tsx`

**Estimated scope:** M (4 files)

---

### Checkpoint 5: Native v1 Release Readiness
- [ ] Full Jest/Vitest suite (`npm test`), `npx tsc --noEmit`, and `npm run validate:catalog` pass with zero errors
- [ ] Airplane-mode offline test verified on Android & iOS
- [ ] Live OTA catalog update verified end-to-end
- [ ] Sumi Dark, Washi Light, EN, JP+Ruby, and Both modes verified across all 7 modules
- [ ] EAS preview build succeeds cleanly for Android (`.apk`) and iOS simulator
