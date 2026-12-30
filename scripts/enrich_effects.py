import csv
import io
import json
import re
from pathlib import Path
import requests

DATA_DIR = Path(__file__).resolve().parent.parent / "app" / "src" / "data" / "generated"

# 1. Fetch exact skill_cards.csv from gakumas-tools for exact stamina cost, param power & raw effect tokens
csv_url = "https://raw.githubusercontent.com/gakumas-tools/gakumas-tools/master/packages/gakumas-data/csv/skill_cards.csv"
csv_text = requests.get(csv_url, timeout=20).text
csv_by_id = {}
for row in csv.DictReader(io.StringIO(csv_text)):
    try:
        csv_by_id[int(row["id"])] = row
    except Exception:
        pass
print(f"Loaded {len(csv_by_id)} rows from skill_cards.csv")

# Canonical EffectTag keys matching our official Gakumas icons!
# 'Good Condition' | 'Concentration' | 'Good Impression' | 'Motivation' | 'Preservation' | 'Strength' | 'Full Power' | 'Shield' | 'Extra Play'


def detect_effects_from_text(plan: str, text_en: str, text_jp: str, raw_expr: str = "") -> list[str]:
    en = (text_en or "").lower()
    jp = text_jp or ""
    expr = (raw_expr or "").lower()
    tags = []

    def add(t: str):
        if t not in tags:
            tags.append(t)

    # Sense plan powers
    if any(k in expr for k in ["goodconditionturns", "excellentcondition", "greatcondition"]) or \
       any(k in en for k in ["good shape", "good condition", "excellent shape", "great condition"]) or \
       ("好調" in jp or "絶好調" in jp):
        add("Good Condition")

    if any(k in expr for k in ["concentration"]) or \
       any(k in en for k in ["focus", "concentration"]) or \
       ("集中" in jp):
        add("Concentration")

    # Logic plan powers
    if any(k in expr for k in ["goodimpressionturns"]) or \
       any(k in en for k in ["good impression", "impression"]) or \
       ("好印象" in jp):
        add("Good Impression")

    if any(k in expr for k in ["motivation"]) or \
       any(k in en for k in ["motivation"]) or \
       ("やる気" in jp):
        add("Motivation")

    # Anomaly plan powers
    if any(k in expr for k in ["preservation", "leisure"]) or \
       any(k in en for k in ["preservation", "preserve", "relax", "leisure"]) or \
       ("温存" in jp or "のんびり" in jp):
        add("Preservation")

    if any(k in expr for k in ["strength", "stance==strength", "stance=strength"]) or \
       any(k in en for k in ["confidence", "strength", "strong stance", "firm"]) or \
       ("強気" in jp):
        add("Strength")

    if any(k in expr for k in ["fullpower"]) or \
       any(k in en for k in ["full power", "fullpower"]) or \
       ("全力" in jp):
        add("Full Power")

    # Universal exam effects
    if any(k in expr for k in ["genki+="]) or \
       any(k in en for k in ["energy +", "energy+", "shield +", "shield+", "gain energy", "gain shield"]) or \
       ("元気+" in jp or "元気を" in jp):
        add("Shield")

    if any(k in expr for k in ["cardusesremaining+="]) or \
       any(k in en for k in ["skill card uses +", "extra card", "card play +", "+1 play"]) or \
       ("スキルカード使用数追加" in jp):
        add("Extra Play")

    # Keep plan-matching effects prioritized first
    plan_order = {
        "Sense": ["Good Condition", "Concentration"],
        "Logic": ["Good Impression", "Motivation"],
        "Anomaly": ["Preservation", "Strength", "Full Power"],
    }.get(plan, [])
    orig = list(tags)
    tags.sort(key=lambda t: (0 if t in plan_order else 1, orig.index(t)))
    return tags


def parse_cost_and_power(row: dict | None, desc_en: str, desc_jp: str):
    stamina_cost = 0
    is_true_stamina = False
    param_power = None

    if row:
        cost_str = row.get("cost", "") or ""
        # cost-=N -> normal stamina cost (absorbed by Shield); fixedStamina-=N or directStamina -> true stamina
        m_fix = re.search(r"(?:fixedStamina|directStamina|stamina)-=(\d+)", cost_str, re.I)
        m_cost = re.search(r"\bcost-=(\d+)", cost_str, re.I)
        if m_fix:
            stamina_cost = int(m_fix.group(1))
            is_true_stamina = True
        elif m_cost:
            stamina_cost = int(m_cost.group(1))
            is_true_stamina = False

        # Parse base direct parameter score (e.g. score+=9 or score+=8; score+=8 -> "8×2")
        actions_str = row.get("actions", "") or ""
        scores = [int(x) for x in re.findall(r"\bscore\+=(\d+)(?!\s*\*)", actions_str)]
        if scores:
            if len(scores) >= 2 and all(v == scores[0] for v in scores):
                param_power = f"{scores[0]}×{len(scores)}"
            else:
                param_power = str(scores[0])

    # Fallback parse from description if CSV missed it (e.g. newest cards)
    if stamina_cost == 0:
        m_en = re.search(r"stamina\s*(?:cost|usage)?\s*[-−]?\s*(\d+)", desc_en or "", re.I)
        m_jp = re.search(r"体力消費(\d+)", desc_jp or "")
        if m_jp:
            stamina_cost = int(m_jp.group(1))
        elif m_en and "0" not in m_en.group(1):
            stamina_cost = int(m_en.group(1))
    if param_power is None:
        m_p = re.search(r"param(?:eter)?\s*\+(\d+)", desc_en or "", re.I)
        if m_p:
            param_power = m_p.group(1)

    return stamina_cost, is_true_stamina, param_power


# Enrich skill_cards.json
skills = json.loads((DATA_DIR / "skill_cards.json").read_text(encoding="utf-8"))
sk_with_eff = 0
sk_with_cost = 0
sk_with_pow = 0
for s in skills:
    row = csv_by_id.get(s["id"])
    raw_expr = " ".join([
        (row.get("conditions") or ""),
        (row.get("cost") or ""),
        (row.get("actions") or ""),
        (row.get("effects") or ""),
    ]) if row else ""
    effs = detect_effects_from_text(s.get("plan", "Free"), s.get("descriptionEn", ""), s.get("descriptionJp", ""), raw_expr)
    st_cost, is_true, p_pow = parse_cost_and_power(row, s.get("descriptionEn", ""), s.get("descriptionJp", ""))
    s["effectTags"] = effs
    s["staminaCost"] = st_cost
    s["isTrueStamina"] = is_true
    if p_pow:
        s["paramPower"] = p_pow
    elif "paramPower" in s:
        del s["paramPower"]
    if effs:
        sk_with_eff += 1
    if st_cost > 0:
        sk_with_cost += 1
    if p_pow:
        sk_with_pow += 1

(DATA_DIR / "skill_cards.json").write_text(json.dumps(skills, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Skills enriched: total={len(skills)}, withEffect={sk_with_eff}, withStaminaCost={sk_with_cost}, withParamPower={sk_with_pow}")

# Enrich support_cards.json with effectTags (from passives + events + upgradeDescEn)
supports = json.loads((DATA_DIR / "support_cards.json").read_text(encoding="utf-8"))
sup_with_eff = 0
for sc in supports:
    blob_en = " ".join([
        sc.get("upgradeDescEn", "") or "",
        *[ps.get("label", "") + " " + " ".join(ps.get("vals", [])) for ps in sc.get("passives", [])],
        *[ev.get("effectEn", "") for ev in (sc.get("events") or [])],
    ])
    effs = detect_effects_from_text(sc.get("plan", "Free"), blob_en, "")
    # Keep only the 7 Plan Effect archetypes for Support Cards (not generic Shield)
    plan_effs = [e for e in effs if e in ("Good Condition", "Concentration", "Good Impression", "Motivation", "Preservation", "Strength", "Full Power")]
    sc["effectTags"] = plan_effs
    if plan_effs:
        sup_with_eff += 1
(DATA_DIR / "support_cards.json").write_text(json.dumps(supports, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Supports enriched: total={len(supports)}, withPlanEffect={sup_with_eff}")

# Enrich p_items.json & p_drinks.json with effectTags
for fname in ("p_items.json", "p_drinks.json"):
    arr = json.loads((DATA_DIR / fname).read_text(encoding="utf-8"))
    cnt = 0
    for it in arr:
        effs = detect_effects_from_text(it.get("plan", "Free"), it.get("descriptionEn", ""), it.get("descriptionJp", ""))
        it["effectTags"] = effs
        if effs:
            cnt += 1
    (DATA_DIR / fname).write_text(json.dumps(arr, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{fname} enriched: total={len(arr)}, withEffect={cnt}")
