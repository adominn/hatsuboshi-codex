# Hatsuboshi Codex — Gakuen Idolmaster Companion App

A native Android companion app for **Gakuen Idolmaster (学園アイドルマスター / Gakumas)** built with React Native + Expo, bringing together the full P-Idol, Support Card, Skill Card, P-Item, P-Drink, and Banner/Event wiki, exact produce calculators, and a centralized PlayRun Guide + Tier List + Best Builds hub.

---

## Features

- **Hatsuboshi Dex (`168` P-Idols · `220` Support Cards · `941` Skill Cards · `545` P-Items · `35` P-Drinks · `111` Customizations):**
  - Native Gakumas visuals: rainbow SSR & prism LR borders, official Plan & Plan Power icons (`Good Condition`, `Concentration`, `Good Impression`, `Motivation`, `Preservation`, `Strength`, `Full Power`, `Shield`, `Extra Play`), official Vocal/Dance/Visual icons, and in-game Stamina Heart cost & Parameter Power overlays on Skill Cards.
  - Context-aware **Plan → Plan Power** filters, multi-axis **Sorting** (Release Date, Rarity, Character, Stats, Contest Power, Unlock PLv, Name), and minimalist pinch-to-zoom full artwork viewer.
  - Full **EN / JP + Ruby / EN + JP** language toggle & **Oshi Accent Themes** (Light & Stage Dark).
- **Centralized Producer Guide:**
  - **Step-by-Step PlayRun Walkthrough:** Visual Steps 1–8 + Endgame Modes (*True End*, *Contest*, *Rest Meta*, *Master & Legend*) with real in-game screenshots and `IF → THEN` decision flow.
  - **Tier Rankings:** `128` ranked P-Idols (`SS / S / A / B / C`) and `99` ranked Support Cards (`SS / S / A`) across *Hajime Legend* and *H.I.F*.
  - **Best Builds (What to Equip per Idol):** Recommended stat spread, best 6-card Support Core, Legend LR & core Skill Cards, Exam P-Drinks, Memory priorities, and Exam rotation for all 168 P-Idols.
  - **Tips & Tools:** Event Choices Helper (with Active Deck filter), Side-by-Side Support Card Compare (LB0–LB4), True End Tracker, and Mechanics Glossary.
- **Exact Produce Calculators:**
  - **Produce Rank Calculator:** Hajime (Regular / Pro / Master / Legend), N.I.A (Pro / Master), and H.I.F.
  - **Lesson Calculator**, **Memory Lottery Odds Calculator**, and **Contest Power Estimator**.
- **Events & Modes:**
  - Current & Past Story Events (`37`), Current & Past Gacha Banners (`79`), Contest Seasons, and Idol Road stages.

---

## Companion App Recommendation: FuriLens

Playing *Gakuen Idolmaster* in Japanese? Pair Hatsuboshi Codex with **[FuriLens](https://github.com/adominn/FuriLens)** — my Android kanji furigana overlay built specifically for Japanese mobile games like Gakumas (live hiragana readings, tap-to-peek JMdict dictionary, Gakumas cast readings, and AnkiDroid mining).

---

## Building from Source

```bash
# 1. Sync bilingual game data (MasterDB + English translations)
node scripts/sync-data.mjs

# 2. Bundle visual assets (optional local build step)
python scripts/bundle-hd-assets.py --gom-dir <GkmasObjectManager> --manifest <manifest.json>

# 3. Install dependencies, run tests & build Android release APK
cd app
npm install
npm run typecheck
npm test
npx expo prebuild --platform android
cd android
./gradlew :app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

---

## Special Thanks & Attribution

Hatsuboshi Codex is an **unofficial, non-commercial fan project** built by [@adominn](https://github.com/adominn). Huge thanks to the incredible open-source developers, translators, and community guide authors who made their tools and data openly available to the Gakumas community:

- **[gakumas-tools / gakumas-data](https://github.com/gakumas-tools/gakumas-tools)** (`gktools.ris.moe`, **BSD-3-Clause License**) — Exact Produce Rank, Lesson, Memory Lottery, and Contest calculation formulas, plus structured `skill_cards`, `p_idols`, `p_items`, `p_drinks`, `stages`, and `idol_road_stages` datasets.
- **[vertesan/gakumasu-diff](https://github.com/vertesan/gakumasu-diff)** — Open MasterDB YAML diffs (`IdolCard`, `SupportCard`, `ProduceCard`, `ProduceItem`, `ProduceDrink`, `StoryEvent`, and Support skills/events).
- **[NatsumeLS/Gakumas-Translation-Data-EN](https://github.com/NatsumeLS/Gakumas-Translation-Data-EN)** — Community English translations for P-Idols, Support Cards, Skill Cards, P-Items, P-Drinks, Customizations, Support Events, and Story Events.
- **[GkmasObjectManager](https://github.com/gakumas-tools/GkmasObjectManager)** — Open-source asset manifest & unpacking utility used during local asset preparation.
- **Rezarhb (`@BAKUHATSURYU`) & the Gakumas ENG Discord Community** — Authors of the free community *Gakuen Idolmaster Play/Run Guide* (walkthrough flow, decision strategies, deck priorities, and annotated in-game screenshots) and drink translations (`aradicalia`).
- **[Game8 JP (学園アイドルマスター攻略Wiki)](https://game8.jp/gakuen-idolmaster)** — Reference for community P-Idol and Support Card meta tier rankings (*Hajime Legend* & *H.I.F*).

### Fan Project Disclaimer

*Gakuen Idolmaster (学園アイドルマスター)*, its characters, illustrations, icons, logos, and game assets are the intellectual property and trademarks of **Bandai Namco Entertainment Inc.** and **QualiArts Inc.** This app is an independent, free, non-commercial fan companion created purely for informational and personal reference purposes and is not affiliated with or endorsed by Bandai Namco Entertainment Inc.
