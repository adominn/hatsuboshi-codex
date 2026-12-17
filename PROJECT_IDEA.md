# Gakumas Producer Hub — Project Idea & MVP Blueprint

> **Concept:** The clean, fast, zero-ad **"Paimon.moe for Gakuen Idolmaster (Gakumas)"** — a mobile-first English/Japanese Producer Account Tracker, Jewel & Spark Planner, and Shareable Profile Hub hosted free on Vercel as an installable PWA.

---

## 1. Why This Exists (The Market Gap)

| Existing Tool | What It Covers | What's Missing |
|---|---|---|
| **`gktools.ris.moe`** | Hardcore math & simulation (Produce Rank calc, Contest simulator, Memory calc, P-Index) — like *Genshin Optimizer* | Personal account progress, pull history, jewel budgeting, daily/weekly checklists, shareable profile card |
| **Fandom Wiki / Discord Sheets** | Scattered idol/card/story text and manual spreadsheets | Fast mobile UX, zero ads, interactive tracking, local-timezone countdowns |
| **Gakumas Note** | Basic gacha rate simulator & stat calculator | Real account pull logging, spark timeline, roster/True End/Affinity tracker |

**Positioning:** Do **not** compete with `gktools.ris.moe` on contest simulations. Complement it by owning the **everyday Producer Account Hub** players open daily on phone and desktop.

---

## 2. Core Principles

- **Zero Login, Local-First:** Instant start with `localStorage` / IndexedDB + 1-click JSON export/import backup.
- **Mobile-First PWA:** Installs to Android/iOS home screen like a native app and works offline.
- **Zero Ads & High Craft:** Clean dark/light aesthetic (Sumi Dark & Washi Light), fast load times, tabular numerals.
- **JP + Furigana + EN Friendly:** Optional furigana toggle on Japanese idol, card, and skill names (natural synergy with FuriLens).

---

## 3. Feature Breakdown

### Phase 1 — Core MVP (Launchable v1)
1. **Jewel & 200-Pull Spark Savings Planner**
   - Input current Jewels, Gacha Tickets, and Paid Jewels.
   - Toggle income presets (daily/weekly missions, Contest rewards, login bonuses, events, optional monthly pass).
   - Pick a target date or upcoming banner → outputs **projected total pulls**, **spark readiness (`X / 200`)**, and **exact probability (%) of pulling the featured SSR**.
2. **Pull History & Luck Tracker**
   - Fast manual or batch pull logger per banner (P-Idol / Support Card, SSR/SR/R breakdown).
   - Summary stats: total pulls, SSR rate vs expected `4%` / featured rate, pity/spark history, luck percentile.
3. **Live Reset & Event Countdowns (Auto JST → Local Time)**
   - Daily reset (`05:00 JST`), Weekly reset, active banners, and current event end timers automatically shown in the user's local timezone.
   - Quick **Daily / Weekly Producer Checklist** (Contest runs, Work, Club donations, Weekly missions) that auto-resets on JST reset boundaries.
4. **Idol Roster, Affinity & True End Tracker**
   - Visual grid of all Hatsuboshi Gakuen idols & P-Idol variants.
   - Track owned status, Limit Break (LB / ★), Affinity level, True End cleared (`✓`), and highest Produce Rank (`A+`, `S`, `SS`).

### Phase 2 — Community & Viral Growth
5. **Shareable Producer Profile Card (PNG Export + Share Link)**
   - One-click export of a sleek card showing favorite idol (Oshi), Producer Level, top ranks, roster completion %, and current pull luck — built to share on Discord, Reddit, and X/Twitter.
6. **Support Card Collection & LB Tracker**
   - Filter by type (`Vocal / Dance / Visual / Assist`), rarity, plan (`Sense / Logic / Anomaly`), and owned Limit Break level.
7. **Commu & Song Checklist**
   - Track read Idol/Support/Event Commus and favorite live songs.

### Phase 3 — Immersion & Ecosystem Extras
8. **Built-in JP + Furigana + EN Glossary**
   - Quick searchable reference for Gakumas terms, skill keywords, and idol names with furigana ruby text.
9. **FuriLens Companion Integration**
   - Optional import/link to jump between Gakumas terms and your FuriLens vocabulary progress.

---

## 4. Recommended Tech Stack (\$0 Hosting)

- **Framework:** Next.js (App Router, static export) or Vite + React + TypeScript
- **Styling:** Tailwind CSS + clean custom design tokens (Dark + Light theme)
- **Persistence:** `localStorage` / Dexie (IndexedDB) + JSON Export/Import
- **Share Card Export:** `html-to-image` / Canvas renderer for crisp PNG Producer Cards
- **PWA:** Web App Manifest + Service Worker for offline mobile install
- **Hosting:** **Vercel** (free tier, auto-deploy from GitHub, instant custom domain support)
- **Data Layer:** Clean static JSON files (`idols.json`, `support_cards.json`, `banners.json`, `events.json`) so adding new banners/idols is a 1-minute JSON edit or PR.

---

## 5. Name Ideas

- **Hatsuboshi Desk** / **Hatsuboshi.moe**
- **Gakumas.moe**
- **P-Desk** (Producer Desk)
- **StarNote** (初星ノート)

---

## 6. Next Step When Ready

1. Pick a name & confirm whether to start with **Gakumas-only** (recommended for fastest community traction) or a **multi-game** architecture.
2. Scaffold the Vite/Next.js + Tailwind PWA project inside this folder and ship **Phase 1 MVP** to Vercel.
