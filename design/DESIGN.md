# Hatsuboshi Desk — Visual Design System Specification

> Interactive prototype: [`design/index.html`](index.html)  
> Direction: `true-black-flat` (seed `266604357`) adapted with **Sumi Dark & Washi Light** grounds and **Hatsuboshi Gold** confined strictly to data marks and the Hatsuboshi star emblem.

---

## 1. Visual Identity & Core Principles
- **Product Face:** Calm, high-density Japanese editorial utility — zero ads, zero gradients, zero resting card shadows, zero decorative icons in tinted circles.
- **Colour Budget (`≤3%` chromatic pixels):** Colour belongs strictly to **data marks** (the 200-Pull Spark Runway, SSR rate trajectory, active spark progress bar, today's habit bar) and **semantic status** (`--positive`, `--negative`, `--warning`). Chrome, navigation, and secondary controls remain neutral monochrome; primary CTAs use high-contrast inversion (white pill on Sumi Dark, ink pill on Washi Light).
- **Idols as Themselves:** Each of the 13 playable Hatsuboshi Gakuen idols carries a pale tinted monogram badge (`20%` color-mix on dark / `14%` on light) exclusively for identity in the roster — kept out of chart legends and chrome.
- **Native JP + Furigana (`<ruby>`):** Supports live switching between `EN`, `JP+Ruby`, and `Both` modes using semantic HTML `<ruby>/<rt>` with `font-feature-settings: "palt" 1` and `11px` ruby readings calibrated to prevent clipping in compact tables and checklists.

---

## 2. Colour Tokens (WCAG ≥ 4.5:1 Verified)

| Token | Sumi Dark (Default) | Washi Light | Role |
|---|---|---|---|
| `--ground` | `#0e0d0c` | `#f8f8f6` | App canvas & sticky top bar |
| `--surface` | `#171615` | `#ffffff` | Panels, KPI strip, modals (lightness step on dark; `1px` border on light) |
| `--raised` | `#242220` | `#f0efeb` | Active segmented track, hover fill, progress tracks |
| `--border` | `#252321` | `#e6e4de` | Card borders (light mode) & scroll header rule |
| `--rule` | `#211f1d` | `#f0eee9` | Internal table row & KPI cell hairlines |
| `--control` | `#423f3c` | `#cdcac2` | Outlined buttons, inputs, checkbox borders |
| `--text` | `#ffffff` | `#141312` | Primary ink & active nav |
| `--muted` | `#b4b4b4` | `#595651` | Labels, inactive nav, sublines |
| `--faint` | `#949494` | `#67645e` | Meta captions & axis ticks (`≥4.5:1`) |
| `--accent` | `#f2b33d` | `#b87a00` | Hatsuboshi Gold — data series, Spark line, active filter border, brand mark |
| `--primary` | `#ffffff` (`#0e0d0c` ink) | `#141312` (`#ffffff` ink) | Primary inverted CTA pill (`Log 10-Pull`) |
| `--positive` | `#3fc07a` (`#172a1d` pill) | `#247b50` (`#dcfae5` pill) | Surplus pulls, positive SSR delta, Sparked / SSS badge |
| `--negative` | `#e5566f` (`#2c1a20` pill) | `#c4242a` (`#ffedea` pill) | Pull deficit, negative SSR delta |
| `--warning` | `#e5a93b` (`#2b2414` pill) | `#92400e` (`#fffbeb` pill) | `<24h` urgent event/contest expiry |

---

## 3. Typography & Scale
- **Font Stack:** `"Inter", "Noto Sans JP", system-ui, sans-serif` (weights `400`, `500`, `600`).
- **Tabular Numerals:** `font-variant-numeric: tabular-nums` enforced on all KPIs, jewel counts, pull ratios, countdowns, and right-aligned table numeric columns (`.num`).
- **Scale:**
  - Page title (`h1`): `22px` / `600` / `-0.015em`
  - Lead answer KPI (Planner): `32px` / `600`
  - Standard KPI value: `24px` / `500`
  - Section heading (`h2`): `16px` / `600`
  - Body & table cells: `14px` / `20px` line-height
  - Labels, pills, table headers, bilingual sublines: `13px`
  - Chart axis ticks & habit strip labels: `12px`
  - Furigana annotations (`<rt>`): `11px` / `letter-spacing: -0.02em`

---

## 4. Shell, Grid Arithmetic & Responsive Breakpoints
- **Shell:** No sidebar — `52px` sticky top bar sharing the exact `1152px` centered container edge (`1px` bottom rule appears only on scroll).
- **Uniform Gutter:** `--gap: 16px` horizontally and vertically across all views.
- **Exact Desktop Grid Closure (`1152px`):**
  - **Today (`overview`):** `752px` main column (`1fr`) + `16px` gap + `384px` fixed checklist/recent rail = `1152px`.
  - **Spark Planner (`wallet`):** `384px` wallet/income controls + `16px` gap + `752px` projection/odds column = `1152px`.
  - **Pull History (`analytics`):** 3-cell KPI strip (`1152px`) + two equal `568px` chart cards (`568 + 16 + 568 = 1152px`).
  - **Idol Roster (`list`):** 4 peer filter count cards (`4 × 276px + 3 × 16px = 1152px`).
- **Breakpoints:**
  - `≤1200px`: `20px` horizontal outer padding.
  - `≤980px` (Tablet): Multi-column layouts stack to single column; top nav folds cleanly into full-screen menu sheet (`≡`) so nav links never clip.
  - `≤720px` (Mobile): `16px` horizontal padding; KPI strip folds into balanced `2×2` grid (odd last cell spans full width); secondary table columns fold onto identity sublines (`.col-hide-sm`).
  - `≤560px` (Narrow Phone): Segmented language bar compacts to single cycle button (`Both` / `JP+Ruby` / `EN`) and theme switch becomes icon-only so `✦ Hatsuboshi Desk` stays legible beside controls.

---

## 5. Signature Product Elements
1. **200-Pull Spark Runway (`Today` & `Spark Planner`):** Solid actuals history splitting into a dashed forecast at `Today` with a horizontal dashed `Spark 200 (50,000 Jewels)` reference line and live switches (`Daily 60 Paid`, `Premium Pass`) that immediately bend the curve above `200`.
2. **JST `05:00` Auto-Resetting Checklist Rail (`Today`):** Live Daily (`05:00 JST`) and Weekly (`Mon 05:00 JST`) checklist with a 7-day completion bar strip anchored level with the top KPI strip.
3. **Banner-Weighted Luck Ledger (`Pull History`):** Per-banner bar chart paired with cumulative Observed vs Weighted Expected SSRs (`5%` Platina vs `7.5%` Fes) — excluding Spark exchanges from RNG denominators.
4. **Hatsuboshi Peer Milestone Filter Cards (`Idol Roster`):** 4 count cards filtering all 13 playable idols by Hajime True End, N.I.A Clear, and `SS+ / SSS` rank, with inline Affinity steppers, `特訓 / 開花` readout, and Oshi star selection.
