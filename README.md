# Hatsuboshi Codex — Gakuen Idolmaster Companion App

A native Android companion app for **Gakuen Idolmaster (学園アイドルマスター / Gakumas)** built with React Native + Expo. It brings together the complete bilingual game database, official in-game artwork & skill cards, a step-by-step Run Helper & visual Mechanics Lab, mission trackers, exact produce calculators, and event/banner archives in one fast offline-ready app.

---

## Download & Install (Android APK)

[![Latest Release](https://img.shields.io/github/v/release/adominn/hatsuboshi-codex?label=Download%20APK&color=FF6B1A&style=for-the-badge)](https://github.com/adominn/hatsuboshi-codex/releases/latest)

1. Open the **[Releases page](https://github.com/adominn/hatsuboshi-codex/releases/latest)** on your Android phone and download **`Hatsuboshi-Codex-v1.2.0-arm64.apk`** (~109 MB).
2. Tap the downloaded `.apk` file. If Android asks, enable **Install unknown apps** for your browser or file manager.
3. Tap **Install**, then open **Hatsuboshi Codex** — all game data, icons, and full card artwork are bundled inside the app so it works smoothly right away.

> **Compatibility:** Android 7.0+ (`arm64-v8a`, standard on modern Android devices).

---

## Features

- **Hatsuboshi Dex (`172` P-Idols · `222` Support Cards · `979` Skill Cards · `584` P-Items · `35` P-Drinks · `111` Customizations)**
  - **My Collection (`My Box`):** Track owned P-Idols (`✦0–6`, `❖0–4`) and Support Cards (`LB0–LB4`, exact level) with **`⚡ Quick Select`**, 1-tap **`+ All R & SR`**, JSON backup/sync between phone and emulator, and automatic **`My Box`** deck building inside the Run Helper.
  - **1-Button Live Data Updates:** Daily GitHub Actions sync keeps MasterDB, English translations, tiers, missions, and new card WebPs up to date — tap **Update** inside **Home** or **Settings** to pull fresh data in seconds without reinstalling the APK.
  - **Universal Romaji + Japanese Search:** Search every card, idol, skill, item, drink, mission, and event in English, Kanji, Hiragana, Katakana, or Romaji (Hepburn/Kunrei/long-vowel tolerant).
  - Official in-game composited Skill Card frames, Plan & Plan Power icons (`Good Condition`, `Concentration`, `Good Impression`, `Motivation`, `Preservation`, `Strength`, `Full Power`, `Shield`, `Extra Play`), Vocal/Dance/Visual icons, Support LB0–LB4 diamonds & cap levels, P-Idol `✦` / `❖` level strips, and color-highlighted native descriptions.
  - Context-aware **Plan → Plan Power** filters, multi-axis **Sorting** (Release Date, Rarity, Character, Stats, Contest Power, Unlock PLv, Name), and pinch-to-zoom full artwork viewer.
  - Switchable **English / JP + Ruby (Furigana) / EN + JP** text modes.
- **Centralized Producer Guide**
  - **Run Helper (`Setup` & `Live Run`):** Pick your P-Idol + 6 Support Cards (with optional per-card LB0–LB4 uncap & passive preview), save & search unlimited **Saved Setups**, run real-time Deck & SP Coverage checks, and view auto-filtered event choices during your produce run.
  - **Visual Mechanics Lab (`Learn`):** Beginner-friendly plain-English guides and 4-step visual exam storyboards for **Logic**, **Sense**, **Anomaly**, **Rest & Memory**, and **Modes** with tappable official example Skill Cards.
  - **Missions Checklist:** Interactive **Daily**, **Weekly**, and **Story Event** mission checklists synced from MasterDB with point bars, Jewel milestones, and automatic 05:00 JST reset.
  - **Walkthrough, Tier Lists & Best Builds:** Steps 1–8 PlayRun walkthrough with annotated in-game screenshots, **100% ranked P-Idol (`172`)** & **Support (`222`)** tier lists (*Hajime Legend* & *H.I.F*, Tiers `SS`–`D`) with Grid/List toggle and Plan/Effect/Owned filters, per-idol recommended builds, Event Choices, Support Compare (LB0–LB4), and True End Tracker.
- **Exact Produce Calculators**
  - **Produce Rank Calculator:** *Hajime* (Regular / Pro / Master / Legend), *N.I.A* (Pro / Master), and *H.I.F*.
  - **Lesson Calculator**, **Memory Lottery Odds Calculator**, and **Contest Power Estimator**.
- **Events & Modes**
  - Active & Past **Story Events (`38`)** (with chapter listings & event missions), **Gacha Banners (`81`)**, **Contest Seasons** (with 1-tap `Farm Memory` handoff to Run Helper), and **Idol Road** (`140` stages across all 14 playable idols).
- **Personalization**
  - **Hatsuboshi Light** & **Stage Dark** modes, **all 14 playable idol Oshi accent themes**, default P-Idol artwork toggle (`Base` vs `Awakened ★`), Producer Level (`PLv`), and default scenario/difficulty preferences.

---

## Companion App Recommendation: FuriLens

Playing *Gakuen Idolmaster* in Japanese? Pair Hatsuboshi Codex with **[FuriLens](https://github.com/adominn/FuriLens)** — my Android kanji furigana overlay built specifically for Japanese mobile games like Gakumas (live hiragana readings, tap-to-peek JMdict dictionary, Gakumas cast readings, and AnkiDroid mining).

---

## Building from Source

```bash
# 1. Sync bilingual game data (MasterDB + English translations)
node scripts/sync-data.mjs

# 2. Bundle official HD WebP artworks into Android assets (requires local GkmasObjectManager + manifest)
python scripts/bundle-hd-assets.py --gom-dir <GkmasObjectManager> --manifest <manifest.json>

# 3. Install dependencies, verify checks & build Android release APK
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

Hatsuboshi Codex is an **unofficial, non-commercial fan project** built by [@adominn](https://github.com/adominn). Huge thanks to the open-source developers, translators, and community guide authors who made their tools and data openly available to the Gakumas community:

- **[gakumas-tools / gakumas-data](https://github.com/gakumas-tools/gakumas-tools)** (`gktools.ris.moe`, **BSD-3-Clause License**) — Exact Produce Rank, Lesson, Memory Lottery, and Contest calculation formulas, plus structured `skill_cards`, `p_idols`, `p_items`, `p_drinks`, `stages`, and `idol_road_stages` datasets.
- **[vertesan/gakumasu-diff](https://github.com/vertesan/gakumasu-diff)** — Open MasterDB YAML diffs (`IdolCard`, `SupportCard`, `ProduceCard`, `ProduceItem`, `ProduceDrink`, `StoryEvent`, `Mission`, and Support skills/events).
- **[NatsumeLS/Gakumas-Translation-Data-EN](https://github.com/NatsumeLS/Gakumas-Translation-Data-EN)** — Community English translations for P-Idols, Support Cards, Skill Cards, P-Items, P-Drinks, Customizations, Support Events, and Story Events.
- **[GkmasObjectManager](https://github.com/gakumas-tools/GkmasObjectManager)** — Open-source asset manifest & unpacking utility used during local asset preparation.
- **Rezarhb (`@BAKUHATSURYU`) & the Gakumas ENG Discord Community** — Authors of the free community *Gakuen Idolmaster Play/Run Guide* (walkthrough flow, decision strategies, deck priorities, and annotated in-game screenshots) and drink translations (`aradicalia`).
- **[Game8 JP (学園アイドルマスター攻略Wiki)](https://game8.jp/gakuen-idolmaster)** — Reference for community P-Idol and Support Card meta tier rankings (*Hajime Legend* & *H.I.F*).

### Fan Project Disclaimer

*Gakuen Idolmaster (学園アイドルマスター)*, its characters, illustrations, icons, logos, and game assets are the intellectual property and trademarks of **Bandai Namco Entertainment Inc.** and **QualiArts Inc.** This app is an independent, free, non-commercial fan companion created purely for informational and personal reference purposes and is not affiliated with or endorsed by Bandai Namco Entertainment Inc.
