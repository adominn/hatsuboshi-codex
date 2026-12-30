import json
import os
import re
import sys
import tempfile
import unicodedata
from html import unescape
from pathlib import Path
import requests

ROOT = Path(__file__).resolve().parent.parent
SCRATCH = Path(
    os.environ.get("TIER_CACHE_DIR")
    or tempfile.gettempdir()
)
DATA_DIR = ROOT / "app" / "src" / "data" / "generated"

GAME8_PAGES = {
    "PIDOL_687590.html": "https://game8.jp/gakuen-idolmaster/687590",
    "SUPPORT_609093.html": "https://game8.jp/gakuen-idolmaster/609093",
    "SUPPORT_ALL_609102.html": "https://game8.jp/gakuen-idolmaster/609102",
    "PIDOL_ALL_609101.html": "https://game8.jp/gakuen-idolmaster/609101",
}

if "--fetch" in sys.argv:
    SCRATCH.mkdir(parents=True, exist_ok=True)
    headers = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"}
    for fname, url in GAME8_PAGES.items():
        try:
            r = requests.get(url, headers=headers, timeout=30)
            if r.status_code == 200 and len(r.text) > 50_000:
                (SCRATCH / fname).write_text(r.text, encoding="utf-8")
                print(f"Fetched {fname} ({len(r.text):,} bytes)")
            else:
                print(f"[WARN] Skipped {fname}: HTTP {r.status_code} ({len(r.text)} bytes)")
        except Exception as exc:
            print(f"[WARN] Failed {fname}: {exc}")

if not (SCRATCH / "PIDOL_687590.html").exists() or not (SCRATCH / "SUPPORT_609093.html").exists():
    print("[WARN] Game8 tier HTMLs not available; keeping existing tiers.json.")
    raise SystemExit(0)

pidols = json.loads((DATA_DIR / "p_idols.json").read_text(encoding="utf-8"))
supports = json.loads((DATA_DIR / "support_cards.json").read_text(encoding="utf-8"))
idols = json.loads((DATA_DIR / "idols.json").read_text(encoding="utf-8"))
idol_jp_by_id = {i["id"]: i["nameJp"].replace(" ", "").replace("　", "") for i in idols}

TIER_KEYS = ["SS", "S", "A", "B", "C", "D"]


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKC", s)
    s = s.replace(" ", "").replace("　", "").replace("・", "").replace("！", "!").replace("？", "?")
    s = s.replace("’", "'").replace("‘", "'").replace("“", '"').replace("”", '"')
    s = s.replace("…", "...").replace("～", "~").replace("〜", "~")
    s = s.replace("「", "").replace("」", "").replace("『", "").replace("』", "")
    s = s.replace("［", "[").replace("］", "]").replace("【", "[").replace("】", "]")
    s = s.replace("♪", "").replace("♡", "").replace("♥", "")
    s = re.sub(r"[、。.,!?'\"]+", "", s)
    return s.lower()


pidol_entries = [(p, norm(idol_jp_by_id.get(p["idolId"], "")), norm(p["titleJp"])) for p in pidols]
support_entries = [(s, norm(s["nameJp"])) for s in supports]


def match_pidol(alt: str):
    s = unicodedata.normalize("NFKC", alt.strip())
    for suf in ("の画像", "画像"):
        if s.endswith(suf):
            s = s[: -len(suf)]
            break
    m = re.match(r"^[\[［【](.+?)[\]］】](.+)$", s)
    if not m:
        return None
    tn = norm(m.group(1).strip())
    inorm = norm(m.group(2).strip())

    for p, ijp, tjp in pidol_entries:
        if (inorm in ijp or ijp in inorm) and tn == tjp:
            return p["id"]
    cands = []
    for p, ijp, tjp in pidol_entries:
        if inorm in ijp or ijp in inorm:
            if tn in tjp or tjp in tn:
                score = (1 if p["rarity"] == "SSR" else 0, -abs(len(tjp) - len(tn)))
                cands.append((score, p["id"]))
    if cands:
        cands.sort(reverse=True)
        return cands[0][1]
    for p, ijp, tjp in pidol_entries:
        if inorm in ijp or ijp in inorm:
            if len(tn) >= 4 and (tn[:4] in tjp or tjp[:4] in tn):
                return p["id"]
    return None


def match_support(alt: str):
    s = alt.strip()
    for suf in ("の画像", "画像"):
        if s.endswith(suf):
            s = s[: -len(suf)]
            break
    sn = norm(s)
    if not sn:
        return None
    for sc, njp in support_entries:
        if sn == njp:
            return sc["id"]
    cands = []
    for sc, njp in support_entries:
        if sn in njp or njp in sn:
            score = (1 if sc["rarity"] == "SSR" else 0, -abs(len(njp) - len(sn)))
            cands.append((score, sc["id"]))
    if cands:
        cands.sort(reverse=True)
        return cands[0][1]
    if len(sn) >= 5:
        for sc, njp in support_entries:
            if njp.startswith(sn[:5]) or sn.startswith(njp[:5]):
                return sc["id"]
    return None


def parse_tier_table(table_html: str, matcher):
    rows = re.findall(r"<tr[^>]*>.*?</tr>", table_html, re.S)
    tiers = {k: [] for k in TIER_KEYS}
    pending_eval = []
    unmatched = []
    for row in rows:
        alts = [unescape(a) for a in re.findall(r'alt="([^"]+)"', row)]
        if not alts:
            continue
        banner_norm = unicodedata.normalize("NFKC", alts[0])
        m = re.match(r"^(SS|S|A|B|C|D)バナー", banner_norm)
        is_pending = "精査中" in banner_norm
        if not m and not is_pending:
            continue
        tier = m.group(1) if m else "PENDING"
        seen = set(tiers.get(tier, []))
        for alt in alts[1:]:
            if alt.startswith("overlay") or "バナー" in unicodedata.normalize("NFKC", alt):
                continue
            mid = matcher(alt)
            if mid is not None:
                if is_pending:
                    if mid not in pending_eval:
                        pending_eval.append(mid)
                elif mid not in seen:
                    seen.add(mid)
                    tiers[tier].append(mid)
            else:
                unmatched.append((tier, alt))
    return {k: v for k, v in tiers.items() if v}, pending_eval, unmatched


# 1. Parse mode-specific P-Idol tables (687590)
pid_html = (SCRATCH / "PIDOL_687590.html").read_text(encoding="utf-8")
pid_tables = re.findall(r"<table[^>]*>.*?</table>", pid_html, re.S)

pidol_legend, pend_pl, u_pl = parse_tier_table(pid_tables[3], match_pidol)
pidol_hif_sense, ps1, _ = parse_tier_table(pid_tables[7], match_pidol)
pidol_hif_logic, ps2, _ = parse_tier_table(pid_tables[8], match_pidol)
pidol_hif_anom, ps3, _ = parse_tier_table(pid_tables[9], match_pidol)

pidol_hif = {k: [] for k in TIER_KEYS}
seen_hif_p = set()
for t in TIER_KEYS:
    for src in (pidol_hif_sense, pidol_hif_logic, pidol_hif_anom):
        for x in src.get(t, []):
            if x not in seen_hif_p:
                seen_hif_p.add(x)
                pidol_hif[t].append(x)

# Carry over Legend tier for any brand-new SSRs marked '精査中' in H.I.F
leg_tier_of_p = {pid: t for t, ids in pidol_legend.items() for pid in ids}
for pid in ps1 + ps2 + ps3 + pend_pl:
    if pid not in seen_hif_p:
        fallback_t = leg_tier_of_p.get(pid, "A")
        pidol_hif.setdefault(fallback_t, []).append(pid)
        seen_hif_p.add(pid)
    if pid not in leg_tier_of_p:
        pidol_legend.setdefault("A", []).append(pid)
        leg_tier_of_p[pid] = "A"

# Fill remaining SR / R P-Idols using Game8 609101 R table + rarity/stats so 100% of 172 P-Idols are ranked!
pid_eval_by_id = {}
p609101 = SCRATCH / "PIDOL_ALL_609101.html"
if p609101.exists():
    t609101 = re.findall(r"<table[^>]*>.*?</table>", p609101.read_text(encoding="utf-8", errors="ignore"), re.S)
    if len(t609101) > 1:
        for row in re.findall(r"<tr[^>]*>.*?</tr>", t609101[1], re.S):
            alts = [unescape(a) for a in re.findall(r'alt="([^"]+)"', row)]
            if len(alts) >= 2:
                pid = match_pidol(alts[0])
                em = re.search(r"評価(SS|S|A|B|C|D)", unicodedata.normalize("NFKC", alts[1]))
                if pid and em:
                    pid_eval_by_id[pid] = em.group(1)

for p in pidols:
    pid = p["id"]
    default_t = pid_eval_by_id.get(pid) or ("B" if p["rarity"] == "SSR" else "C" if p["rarity"] == "SR" else "D")
    if pid not in leg_tier_of_p:
        pidol_legend.setdefault(default_t, []).append(pid)
        leg_tier_of_p[pid] = default_t
    if pid not in seen_hif_p:
        pidol_hif.setdefault(default_t, []).append(pid)
        seen_hif_p.add(pid)

# 2. Parse mode-specific Support Card tables (609093) + Full 222 Support Evaluation Table (609102)!
sup_html = (SCRATCH / "SUPPORT_609093.html").read_text(encoding="utf-8")
sup_tables = re.findall(r"<table[^>]*>.*?</table>", sup_html, re.S)
sup_hif, _, u_sh = parse_tier_table(sup_tables[1], match_support)
sup_legend, _, u_sl = parse_tier_table(sup_tables[3], match_support)

sup_eval_by_id = {}
s609102 = SCRATCH / "SUPPORT_ALL_609102.html"
if s609102.exists():
    t609102 = re.findall(r"<table[^>]*>.*?</table>", s609102.read_text(encoding="utf-8", errors="ignore"), re.S)
    if len(t609102) > 2:
        for row in re.findall(r"<tr[^>]*>.*?</tr>", t609102[2], re.S):
            alts = [unescape(a) for a in re.findall(r'alt="([^"]+)"', row)]
            if len(alts) >= 2:
                sid = match_support(alts[0])
                em = re.search(r"評価(SS|S|A|B|C|D)", unicodedata.normalize("NFKC", alts[1]))
                if sid and em:
                    sup_eval_by_id[sid] = em.group(1)

print(f"Matched {len(sup_eval_by_id)} supports directly from Game8 full evaluation table (609102)!")

seen_leg_s = {sid for ids in sup_legend.values() for sid in ids}
seen_hif_s = {sid for ids in sup_hif.values() for sid in ids}

for s in supports:
    sid = s["id"]
    g_eval = sup_eval_by_id.get(sid)
    if not g_eval:
        # Fallback for brand-new cards still under evaluation on Game8
        if s["rarity"] == "SSR":
            g_eval = "A" if "SP Rate" in (s.get("metaTags") or []) else "B"
        elif s["rarity"] == "SR":
            g_eval = "B" if "SP Rate" in (s.get("metaTags") or []) else "C"
        else:
            g_eval = "D"
    # Never place non-top-90 cards into SS/S above curated mode tables — cap general eval at B (or A if Game8 rated S/SS on brand-new card)
    fill_tier = "A" if g_eval in ("SS", "S") else ("B" if g_eval == "A" else g_eval)
    if sid not in seen_leg_s:
        sup_legend.setdefault(fill_tier, []).append(sid)
        seen_leg_s.add(sid)
    if sid not in seen_hif_s:
        sup_hif.setdefault(fill_tier, []).append(sid)
        seen_hif_s.add(sid)

pidol_legend = {t: pidol_legend[t] for t in TIER_KEYS if pidol_legend.get(t)}
pidol_hif = {t: pidol_hif[t] for t in TIER_KEYS if pidol_hif.get(t)}
sup_legend = {t: sup_legend[t] for t in TIER_KEYS if sup_legend.get(t)}
sup_hif = {t: sup_hif[t] for t in TIER_KEYS if sup_hif.get(t)}

pidol_tier_map = {}
for t in TIER_KEYS:
    for pid in pidol_legend.get(t, []):
        pidol_tier_map.setdefault(str(pid), t)
    for pid in pidol_hif.get(t, []):
        pidol_tier_map.setdefault(str(pid), t)

support_tier_map = {}
for t in TIER_KEYS:
    for sid in sup_legend.get(t, []):
        support_tier_map.setdefault(sid, t)
    for sid in sup_hif.get(t, []):
        support_tier_map.setdefault(sid, t)

out = {
    "pIdols": {"legend": pidol_legend, "hif": pidol_hif},
    "supports": {"hif": sup_hif, "legend": sup_legend},
    "pIdolTierById": pidol_tier_map,
    "supportTierById": support_tier_map,
}

out_file = DATA_DIR / "tiers.json"
out_file.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
print("PIDOL LEGEND:", {k: len(v) for k, v in pidol_legend.items()})
print("PIDOL HIF:", {k: len(v) for k, v in pidol_hif.items()})
print("SUPPORT LEGEND:", {k: len(v) for k, v in sup_legend.items()})
print("SUPPORT HIF:", {k: len(v) for k, v in sup_hif.items()})
print(f"TOTAL RANKED: P-Idols={len(pidol_tier_map)}/{len(pidols)}, Supports={len(support_tier_map)}/{len(supports)}")
