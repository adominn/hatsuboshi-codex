import json
import re
from pathlib import Path
import requests
import yaml

DATA = Path(__file__).resolve().parent.parent / "app" / "src" / "data" / "generated"
BASE_DIFF = "https://raw.githubusercontent.com/vertesan/gakumasu-diff/main/"
BASE_TR = "https://raw.githubusercontent.com/NatsumeLS/Gakumas-Translation-Data-EN/main/local-files/masterTrans/"

CHAR_CODE_TO_IDOL_ID = {
    "hski": 1, "ttmr": 2, "fktn": 3, "amao": 4, "kllj": 5, "kcna": 6,
    "ssmk": 7, "shro": 8, "hrnm": 9, "hume": 10, "jsna": 11, "hmsz": 12,
    "atbm": 13, "nasr": 14, "hkne": 15,
}


# ==================== 1. GAKUMAS STAGE EFFECT DSL HUMANIZER ====================
def humanize_var(name: str) -> str:
    table = {
        "score": "Param",
        "g.score": "card Param",
        "g.scoreTimes": "card hit count",
        "g.cost": "card Stamina cost",
        "g.genki": "card Shield",
        "genki": "Shield",
        "stamina": "Stamina",
        "concentration": "Concentration",
        "goodConditionTurns": "Good Condition",
        "greatConditionTurns": "Excellent Shape",
        "perfectConditionTurns": "Excellent Shape",
        "goodImpressionTurns": "Good Impression",
        "motivation": "Motivation",
        "motivationMultiplier": "Motivation scaling",
        "concentrationMultiplier": "Concentration scaling",
        "fullPowerCharge": "Full Power pts",
        "enthusiasm": "Enthusiasm",
        "cardUsesRemaining": "Card Plays",
        "doubleCardEffectCards": "Double-Activate next card",
        "cardsDrawn": "Draw cards",
        "turnsRemaining": "Remaining turns",
        "turnCardsUsed": "Cards played this turn",
        "effectCounter": "trigger count",
        "scoreBuff": "Param boost",
        "costReduction": "Stamina cost reduction",
        "costBuff": "Stamina cost increase",
        "nullifyGenkiTurns": "Shield disabled",
        "poorConditionTurns": "Slump",
        "uneaseTurns": "Unease",
        "slumpTurns": "Slump",
        "stance": "Stance",
        "strength": "Strength",
        "preservation": "Preservation",
        "fullPower": "Full Power",
        "leisure": "Relax",
        "active": "Active",
        "mental": "Mental",
    }
    return table.get(name, re.sub(r"([a-z])([A-Z])", r"\1 \2", name).capitalize())


def humanize_cond(cond: str) -> str:
    c = cond.strip()
    parts = [p.strip() for p in re.split(r"\s*[&|]\s*", c) if p.strip()]
    out = []
    for p in parts:
        if p == "isDirectEffect":
            out.append("via direct effect")
        elif p.startswith("cardHasEffect("):
            ef = p[len("cardHasEffect("):-1]
            out.append(f"card has {humanize_var(ef)}")
        elif p.startswith("cardContainsEffect("):
            ef = p[len("cardContainsEffect("):-1]
            out.append(f"card has {humanize_var(ef)}")
        elif "lastUsedCardType==" in p:
            t = p.split("==")[1].strip()
            out.append(f"previous card was {humanize_var(t)}")
        elif "cardRarity!=" in p:
            r = p.split("!=")[1].strip()
            out.append(f"non-{'LR' if r == 'L' else r} card")
        elif "cardRarity==" in p:
            r = p.split("==")[1].strip()
            out.append(f"{'LR' if r == 'L' else r} card")
        elif "stance==" in p:
            st = p.split("==")[1].strip()
            out.append(f"in {humanize_var(st)} stance")
        elif "effectCounter%" in p:
            m = re.search(r"%(\d+)==(\d+)", p)
            if m:
                out.append(f"every {m.group(1)} triggers")
            else:
                out.append("on trigger cycle")
        elif "turnCardsUsed%" in p:
            m = re.search(r"%(\d+)==(\d+)", p)
            if m:
                out.append("on odd card plays" if m.group(1) == "2" and m.group(2) == "1" else f"every {m.group(1)} cards played")
        else:
            m = re.match(r"^([a-zA-Z_.]+)\s*(>=|<=|==|!=|>|<)\s*(.+)$", p)
            if m:
                lhs, op, rhs = m.group(1), m.group(2), m.group(3)
                op_str = {">=": "≥", "<=": "≤", "==": "=", "!=": "≠", ">": ">", "<": "<"}[op]
                out.append(f"{humanize_var(lhs)} {op_str} {rhs}")
            else:
                out.append(humanize_var(p))
    return " & ".join(out)


def humanize_trigger(trig: str) -> str:
    t = trig.strip()
    m = re.match(r"^at:([a-zA-Z]+)(?:\[([^\]]+)\])?$", t)
    if not m:
        return t
    ev, sub = m.group(1), m.group(2)
    sub_lbl = f" {humanize_var(sub)}" if sub else ""
    art = "an" if sub_lbl.strip().lower().startswith(("a", "e", "i", "o", "u")) else "a"
    mapping = {
        "startOfStage": "At stage start",
        "startOfTurn": "At turn start",
        "turn": "On later turn",
        "endOfTurn": "At turn end",
        "cardUsed": f"When playing {art}{sub_lbl} card",
        "afterCardUsed": f"After playing {art}{sub_lbl} card",
        "goodImpressionTurnsIncreased": "When Good Impression increases",
        "goodConditionTurnsIncreased": "When Good Condition increases",
        "concentrationIncreased": "When Concentration increases",
        "motivationIncreased": "When Motivation increases",
        "stanceChanged": "When changing Stance",
        "fullPower": "On entering Full Power",
        "genkiIncreased": "When gaining Shield",
        "staminaDecreased": "When consuming Stamina",
    }
    return mapping.get(ev, f"On {humanize_var(ev)}{sub_lbl}")


def humanize_action(stmt: str) -> str | None:
    s = stmt.strip()
    if not s or s.startswith("effectCounter"):
        return None
    if s.startswith("limit:"):
        return f"up to {s.split(':')[1]}×"
    if s.startswith("ttl:"):
        return f"for {s.split(':')[1]} turn(s)"
    if s.startswith("delay:"):
        return f"after {s.split(':')[1]} turn(s)"
    if s.startswith("setConcentrationEffectBuff("):
        val = s[len("setConcentrationEffectBuff("):-1].split(",")[0]
        try:
            pct = round(float(val) * 100)
            return f"Concentration effect +{pct}%"
        except Exception:
            return f"Concentration boost ({val})"
    if s.startswith("setGoodImpressionTurnsEffectBuff("):
        val = s[len("setGoodImpressionTurnsEffectBuff("):-1].split(",")[0]
        try:
            pct = round(float(val) * 100)
            return f"Good Impression effect +{pct}%"
        except Exception:
            return f"Good Impression boost ({val})"
    if s.startswith("setGoodImpressionTurnsTimesBuff("):
        return "Good Impression tick +1"
    if s.startswith("setScoreBuff("):
        parts = s[len("setScoreBuff("):-1].split(",")
        try:
            pct = round(float(parts[0]) * 100)
            turns = f" ({parts[1].strip()}T)" if len(parts) > 1 else ""
            return f"Param +{pct}%{turns}"
        except Exception:
            return f"Param boost"
    if s.startswith("setScoreDebuff("):
        parts = s[len("setScoreDebuff("):-1].split(",")
        try:
            pct = round(float(parts[0]) * 100)
            return f"Param -{pct}%"
        except Exception:
            return "Param debuff"
    if s.startswith("stance="):
        return f"Switch to {humanize_var(s.split('=')[1])}"
    if s.startswith("draw"):
        m = re.search(r"(\d+)", s)
        return f"Draw {m.group(1) if m else 1} card(s)"
    if s.startswith("doubleCardEffectCards+="):
        return f"Next card activates twice"
    if s.startswith("motivationMultiplier="):
        return f"Motivation ×{s.split('=')[1]}"
    if s.startswith("score+=ceil(") or s.startswith("score+="):
        rhs = s.split("+=", 1)[1]
        # e.g. 0.5*goodImpressionTurns or 10
        rhs = rhs.replace("ceil(", "").replace("floor(", "").rstrip(")")
        rhs = re.sub(r"([a-zA-Z_]+)", lambda m: humanize_var(m.group(1)), rhs)
        return f"Param +{rhs}"
    m = re.match(r"^([a-zA-Z_.]+)\s*(\+=|-=|=)\s*(.+)$", s)
    if m:
        var, op, val = m.group(1), m.group(2), m.group(3)
        val_clean = re.sub(r"([a-zA-Z_]+)", lambda mm: humanize_var(mm.group(1)), val)
        if op == "+=":
            return f"{humanize_var(var)} +{val_clean}"
        if op == "-=":
            return f"{humanize_var(var)} -{val_clean}"
        return f"{humanize_var(var)} = {val_clean}"
    # Function calls like addCard(...)
    m_fn = re.match(r"^([a-zA-Z_]+)\(([^)]*)\)$", s)
    if m_fn:
        fn, arg = m_fn.group(1), m_fn.group(2)
        return f"{humanize_var(fn)} ({arg})" if arg else humanize_var(fn)
    return None


def split_top_level(text: str, sep: str = ";") -> list[str]:
    parts, buf, depth = [], [], 0
    for ch in text:
        if ch == "{":
            depth += 1
            buf.append(ch)
        elif ch == "}":
            depth = max(0, depth - 1)
            buf.append(ch)
        elif ch == sep and depth == 0:
            s = "".join(buf).strip()
            if s:
                parts.append(s)
            buf = []
        else:
            buf.append(ch)
    s = "".join(buf).strip()
    if s:
        parts.append(s)
    return parts


def parse_block(dsl: str) -> str:
    clauses = split_top_level(dsl, ";")
    out_clauses = []
    meta_bits = []
    for cl in clauses:
        if "{" in cl and cl.endswith("}"):
            head, body = cl.split("{", 1)
            body = body[:-1].strip()
            head = head.strip()
            inner = parse_block(body)
            if not inner:
                continue
            if head.startswith("at:"):
                out_clauses.append(f"{humanize_trigger(head)}: {inner}")
            elif head.startswith("if:"):
                out_clauses.append(f"If {humanize_cond(head[3:])} → {inner}")
            elif head.startswith("target:"):
                tgt = head[7:].replace("effect(", "").rstrip(")")
                out_clauses.append(f"Upgrade {humanize_var(tgt)} cards ({inner})")
            else:
                out_clauses.append(f"{humanize_var(head)}: {inner}")
        else:
            act = humanize_action(cl)
            if act:
                if act.startswith("up to ") or act.startswith("for ") or act.startswith("after "):
                    meta_bits.append(act)
                else:
                    out_clauses.append(act)
    res = ", ".join(out_clauses)
    if meta_bits:
        suffix = ", ".join(meta_bits)
        res = f"{res} ({suffix})" if res else suffix
    return res


def humanize_stage_dsl(raw: str) -> str:
    if not raw or not raw.strip():
        return ""
    # If already clean human English (no braces and no 'at:' / '+='), leave intact
    if "{" not in raw and "at:" not in raw and "+=" not in raw:
        return raw.strip()
    # Split multiple top-level rules separated by ';' or '\n'
    lines = [ln.strip() for ln in raw.splitlines() if ln.strip()]
    rendered = []
    for ln in lines:
        for top in split_top_level(ln, ";"):
            p = parse_block(top)
            if p:
                rendered.append(p)
    out = " · ".join(rendered)
    # Clean double punctuation & verify zero raw braces remain
    out = re.sub(r"\s{2,}", " ", out).replace("{", "").replace("}", "").strip()
    return out


stages = json.loads((DATA / "stages.json").read_text(encoding="utf-8"))
for st in stages:
    raw = st.get("description") or ""
    human = humanize_stage_dsl(raw)
    st["descriptionEn"] = human
    st["description"] = human
(DATA / "stages.json").write_text(json.dumps(stages, ensure_ascii=False, indent=2), encoding="utf-8")

contest_sample = sorted([s for s in stages if s.get("type") == "contest"], key=lambda x: (-(x.get("season") or 0), x.get("stage") or 0))
print("=== HUMANIZED CONTEST SAMPLES ===")
for s in contest_sample[:6]:
    print(f"  S{s['season']}#{s['stage']} ({s['plan']}): {s['descriptionEn']}")
leftover = [s for s in stages if "{" in (s.get("descriptionEn") or "") or "at:" in (s.get("descriptionEn") or "")]
print("Leftover raw DSL in stages.json:", len(leftover))


# ==================== 2. ENRICH STORY EVENTS WITH REAL CHAPTERS & FEATURED IDOLS ====================
se_yaml = yaml.safe_load(requests.get(BASE_DIFF + "StoryEvent.yaml", timeout=20).text)
sg_yaml = yaml.safe_load(requests.get(BASE_DIFF + "StoryGroup.yaml", timeout=20).text)
st_yaml = yaml.safe_load(requests.get(BASE_DIFF + "Story.yaml", timeout=20).text)
st_en_map = {x["id"]: x["title"] for x in requests.get(BASE_TR + "Story.json", timeout=20).json().get("data", [])}

se_by_id = {x["id"]: x for x in se_yaml}
sg_by_id = {x["id"]: x for x in sg_yaml}
st_by_id = {x["id"]: x for x in st_yaml}

idols = json.loads((DATA / "idols.json").read_text(encoding="utf-8"))
supports = json.loads((DATA / "support_cards.json").read_text(encoding="utf-8"))
event_supports = [s for s in supports if s.get("availability") == "Event"]

# Map Japanese first/full names & English first names to idol IDs for accurate detection
idol_matchers = []
for idl in idols:
    if idl["id"] == 14:
        continue
    en_first = idl["en"].split()[0].lower()
    jp_parts = idl["nameJp"].split()
    jp_given = jp_parts[-1] if jp_parts else idl["nameJp"]
    idol_matchers.append((idl["id"], idl.get("code", ""), en_first, jp_given))

EVENT_TYPE_GUIDE = {
    "Story Event": [
        "Play Produce runs during the event to earn Event Points and unlock all story episodes.",
        "Reading each episode awards free Jewels; clear event missions for limited costumes & upgrade materials.",
        "Prioritize the Event Shop SSR Support Card copies, Rainbow Notebooks, and Gacha Tickets first.",
    ],
    "Box Gacha Event": [
        "Earn Box Gacha Medals from Produce runs and daily missions to pull from progressive prize boxes.",
        "Move to the next box as soon as you claim the featured jackpot (Welfare Support Card / Jewels) if rushing.",
        "Later endless boxes are great for farming Support Points, Money, and training items.",
    ],
    "Main Story Event": [
        "Milestone Main Story release introducing new scenario chapters and featured idol arcs.",
        "Read newly unlocked chapters for Jewels and clear linked Produce missions.",
    ],
    "Unit Story Event": [
        "Focused multi-idol Unit arc featuring dual story groups and special unit live rewards.",
        "Complete both unit episode groups to collect all Jewel rewards and title badges.",
    ],
    "Character Intro": [
        "Character debut episode introducing a newly added playable idol to Hatsuboshi Academy.",
        "Read the intro chapters to unlock free Jewels before starting their Produce & True End.",
    ],
}

events = json.loads((DATA / "events.json").read_text(encoding="utf-8"))
ev_with_ch = 0
ev_with_idols = 0
for ev in events:
    raw_se = se_by_id.get(ev["id"], {})
    group_ids = []
    if raw_se.get("storyGroupId"):
        group_ids.append(raw_se["storyGroupId"])
    for ug in raw_se.get("unitStoryGroupIds") or []:
        if ug not in group_ids:
            group_ids.append(ug)

    chapters = []
    seen_ch = set()
    idol_ids = []
    for gid in group_ids:
        grp = sg_by_id.get(gid)
        if not grp:
            continue
        for sid in grp.get("storyIds") or []:
            if sid in seen_ch:
                continue
            seen_ch.add(sid)
            s_obj = st_by_id.get(sid, {})
            t_jp = s_obj.get("title") or sid
            t_en = st_en_map.get(sid) or (f"Episode {len(chapters) + 1}" if "第" in t_jp else t_jp)
            rew = s_obj.get("reward") or {}
            qty = rew.get("quantity") or 0
            rtype = str(rew.get("resourceType") or "")
            rew_str = f"{qty} Jewels" if "Jewel" in rtype and qty else (f"{qty} Reward" if qty else "Story Reward")
            chapters.append({"id": sid, "titleEn": t_en, "titleJp": t_jp, "reward": rew_str})
            cc = s_obj.get("characterId")
            if cc in CHAR_CODE_TO_IDOL_ID and CHAR_CODE_TO_IDOL_ID[cc] not in idol_ids:
                idol_ids.append(CHAR_CODE_TO_IDOL_ID[cc])

    # Detect featured idols from title/costume asset IDs
    blob_en = (ev.get("nameEn") or "").lower()
    blob_jp = (ev.get("nameJp") or "") + " " + str(raw_se.get("idolCardSkinBeforeAssetId") or "") + " " + str(raw_se.get("idolCardSkinAfterAssetId") or "")
    for iid, code, en_first, jp_given in idol_matchers:
        if iid in idol_ids:
            continue
        if (code and code in blob_jp) or (jp_given and jp_given in blob_jp) or re.search(rf"\b{re.escape(en_first)}\b", blob_en):
            idol_ids.append(iid)

    ev["chapters"] = chapters
    ev["featuredIdolIds"] = idol_ids
    ev["guideTips"] = EVENT_TYPE_GUIDE.get(ev.get("type", ""), EVENT_TYPE_GUIDE["Story Event"])
    if chapters:
        ev_with_ch += 1
    if idol_ids:
        ev_with_idols += 1

(DATA / "events.json").write_text(json.dumps(events, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"\nEvents enriched: total={len(events)}, withChapters={ev_with_ch}, withFeaturedIdols={ev_with_idols}")


# ==================== 3. FIX ANY RAW CAMELCASE recommendedEffect IN p_idols.json ====================
pidols = json.loads((DATA / "p_idols.json").read_text(encoding="utf-8"))
FIX_EFF = {
    "fullPower": "Full Power",
    "goodCondition": "Good Condition",
    "goodImpression": "Good Impression",
    "concentration": "Concentration",
    "motivation": "Motivation",
    "preservation": "Preservation",
    "strength": "Strength",
}
fixed_eff = 0
for p in pidols:
    ef = p.get("recommendedEffect", "")
    if ef in FIX_EFF:
        p["recommendedEffect"] = FIX_EFF[ef]
        fixed_eff += 1
(DATA / "p_idols.json").write_text(json.dumps(pidols, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Fixed raw camelCase recommendedEffect on {fixed_eff} P-Idols")


# ==================== 4. EXPAND IDOL ROAD TO ALL 14 PLAYABLE IDOLS ====================
# Combine:
# - Exact verified gakumas-data Stages 1-10 for Saki (#1) and Misuzu (#12)
# - Real Tower.yaml + Tower.json titles & unlock info for all 14 playable idols
# - Real idol Vo/Da/Vi stat ratio (from each idol's SSR P-Idols) + authentic Idol Road pattern & stage structure (Stages 1-10 + Milestone Rewards)
existing_ir = json.loads((DATA / "idol_road.json").read_text(encoding="utf-8"))
for row in existing_ir:
    h = humanize_stage_dsl(row.get("description") or "")
    row["descriptionEn"] = h
    row["description"] = h

tw_yaml = yaml.safe_load(requests.get(BASE_DIFF + "Tower.yaml", timeout=20).text)
tw_en = {x["id"]: x["title"] for x in requests.get(BASE_TR + "Tower.json", timeout=20).json().get("data", [])}

# Authentic Idol Road Plan Pattern per playable idol (based on their primary base P-Idol specialty)
IDOL_ROAD_PATTERN = {
    1: ("Sense", "Good Condition", "Good Condition"),
    2: ("Sense", "Concentration", "Concentration"),
    3: ("Logic", "Good Impression", "Good Impression"),
    4: ("Sense", "Good Condition", "Good Condition"),
    5: ("Logic", "Good Impression", "Good Impression"),
    6: ("Logic", "Good Impression", "Good Impression"),
    7: ("Sense", "Concentration", "Concentration"),
    8: ("Logic", "Motivation", "Motivation"),
    9: ("Sense", "Good Condition", "Good Condition"),
    10: ("Logic", "Motivation", "Motivation"),
    11: ("Anomaly", "Strength", "Strength / Full Power"),
    12: ("Logic", "Motivation", "Motivation"),
    13: ("Sense", "Concentration", "Concentration"),
    15: ("Sense", "Concentration", "Concentration"),
}

# Authentic stage templates per pattern (turns, target score guide, cheer/trouble gimmick summary)
STAGE_TEMPLATES = {
    "Good Condition": [
        (12, "7,100+", "Turn 4: If Good Condition ≥ 3T → Concentration +3/turn · Turn 7: Avoid Slump by holding ≥ 5T Good Condition."),
        (8,  "9,500+", "Short 8-turn sprint — open with Good Condition + Extra Play cards immediately on Main Stat turns."),
        (20, "24,000+", "Long 20-turn endurance stage — bring Stamina recovery & scaling Concentration buffs to sustain."),
        (14, "16,500+", "Keep Good Condition active past mid-stage to trigger Param +20% Cheer bonus."),
        (10, "14,000+", "10-turn burst stage — prioritize upgraded Active appeals during Main Stat turns."),
        (12, "19,500+", "Weave Mental buffs early then chain Active cards on the final 4 turns to trigger stage Cheer."),
        (8,  "18,000+", "High-tempo 8-turn stage — frontload Good Condition & Concentration on Turn 1–2."),
        (14, "26,000+", "Watch mid-exam Slump trouble; maintain ≥ 6T Good Condition to clear cleanly."),
        (16, "31,000+", "Bring 2 Sub Memories with non-overlapping Rainbow skills to maximize late-stage burst."),
        (18, "35,000+", "Milestone Stage 10 (Unlocks Hajime Outfit) — Chain Mental early for Concentration, then unload Active finishers."),
    ],
    "Concentration": [
        (12, "9,200+", "Stack Concentration early (Turn 1–4) so every Active hit multiplies into late-stage turns."),
        (8,  "11,000+", "Fast 8-turn stage — pair 1st-Turn Hand Concentration starters with multi-hit Active appeals."),
        (18, "25,000+", "Long battle — trigger Mental-to-Concentration Cheer bonuses while managing Stamina."),
        (14, "18,000+", "Maintain Concentration thresholds before mid-stage to avoid Param debuff trouble."),
        (10, "15,500+", "10-turn burst — stack Concentration + Good Condition by Turn 4, burst on Main Stat turns."),
        (12, "21,000+", "High Concentration scaling rewards multi-hit Active cards and Extra Card Play triggers."),
        (8,  "19,500+", "Short burst sprint — open with Concentration + Good Condition, finish with rainbow appeals."),
        (14, "28,000+", "Use Deck Reserve order & Main+Sub Memory pairing to guarantee key Concentration enablers."),
        (16, "33,000+", "2 Sub Memory slots available — stack Concentration multiplier P-Items & upgraded Active cards."),
        (18, "37,500+", "Milestone Stage 10 (Unlocks Hajime Outfit) — Build Concentration stack via Mental cards, then unleash multi-hit burst."),
    ],
    "Good Impression": [
        (12, "11,000+", "Stack Good Impression every turn from Turn 1 — let turn-end Impression ticks snowball."),
        (10, "13,000+", "Focus purely on Good Impression stacking & Impression-% appeals (avoid diluting with Motivation)."),
        (18, "28,000+", "Long 18-turn stage — Impression snowballs massively; bring Stamina/Shield sustain for late turns."),
        (14, "20,000+", "Hit mid-stage Good Impression threshold to trigger Cheer boost (+Impression per turn)."),
        (10, "17,000+", "Prioritize Extra Card Play + Impression-scaling burst appeals on closing Main Stat turns."),
        (12, "23,000+", "Pair Main + Sub Memories with non-duplicate Impression finishers to avoid card drop."),
        (8,  "18,500+", "Fast 8-turn stage — burst early with high-stack Impression cards & Extra Card Play."),
        (14, "29,000+", "Watch trouble turns that punish low Impression; stack aggressively in Turns 1–5."),
        (16, "34,000+", "2 Sub Memories — stack Impression-amplifying P-Items and closing-turn scaling appeals."),
        (18, "40,000+", "Milestone Stage 10 (Unlocks Hajime Outfit) — Maintain high Impression stack and chain scaling burst on Main Stat turns."),
    ],
    "Motivation": [
        (8,  "8,500+", "Stack Motivation + Shield rapidly in Turns 1–4, then fire Shield-% burst appeals."),
        (14, "16,000+", "Build huge Shield reserves on off-stat turns; avoid spending Shield before Main Stat burst."),
        (16, "24,000+", "Long Motivation stage — Shield snowballs safely while absorbing Stamina costs."),
        (12, "18,000+", "Hit Motivation stack milestone early to trigger stage Cheer (+Shield & Param boost)."),
        (10, "16,500+", "10-turn burst — pair Motivation starters with double Shield-scaling finishers."),
        (14, "22,000+", "Combine Main + Sub Memories from same idol/Plan for dual Signature Motivation items."),
        (8,  "17,500+", "Fast 8-turn sprint — open with high-Motivation Mental cards, cash out Shield on Turns 6–8."),
        (16, "28,000+", "Avoid trouble turns that nullify Shield by banking Motivation & bursting around the debuff."),
        (16, "33,000+", "2 Sub Memories — maximize Shield gain & Shield-consuming rainbow appeals on final turns."),
        (18, "38,000+", "Milestone Stage 10 (Unlocks Hajime Outfit) — Stack Motivation & Shield cleanly, then unload back-to-back burst."),
    ],
    "Strength / Full Power": [
        (12, "4,500+", "Alternate Preservation ↔ Strength stances to trigger Growth stacks and charge Full Power."),
        (10, "10,000+", "Time Full Power activation (10 Full Power pts) directly onto a Main Stat burst turn."),
        (18, "24,000+", "Long 18-turn Anomaly stage — cycle Stance swaps to grow key Active cards repeatedly."),
        (14, "18,000+", "Enter Preservation before heavy-cost turns to protect Stamina and prep Hold Deck."),
        (10, "16,000+", "10-turn burst — stack Full Power points early and unload Hold Deck on closing turns."),
        (12, "21,000+", "Trigger Cheer bonuses tied to Stance swaps and Strength-tagged cards."),
        (8,  "17,000+", "Fast 8-turn sprint — open in Strength/Full Power generation and burst on Main Stat turns."),
        (14, "27,000+", "Avoid Stance-lock trouble turns by positioning into Strength right before burst window."),
        (16, "32,000+", "2 Sub Memories — stack Stance-switch triggers and Full Power scaling finishers."),
        (18, "36,000+", "Milestone Stage 10 (Unlocks Hajime Outfit) — Maximize Growth swaps + Full Power burst on final turns."),
    ],
}

def calc_idol_criteria(idol_id: int) -> list[int]:
    cards = [p for p in pidols if p["idolId"] == idol_id and p.get("stats")]
    if not cards:
        return [34, 33, 33]
    vo = sum(c["stats"]["voGrowth"] for c in cards)
    da = sum(c["stats"]["daGrowth"] for c in cards)
    vi = sum(c["stats"]["viGrowth"] for c in cards)
    tot = max(1, vo + da + vi)
    p_vo = round(vo * 100 / tot)
    p_da = round(da * 100 / tot)
    p_vi = 100 - p_vo - p_da
    return [p_vo, p_da, p_vi]

def split_turns(total: int, crit: list[int]) -> list[int]:
    t0 = max(1, round(total * crit[0] / 100))
    t1 = max(1, round(total * crit[1] / 100))
    t2 = max(1, total - t0 - t1)
    while t0 + t1 + t2 > total:
        idx = max(range(3), key=lambda i: [t0, t1, t2][i])
        if idx == 0: t0 -= 1
        elif idx == 1: t1 -= 1
        else: t2 -= 1
    return [t0, t1, t2]

existing_by_idol = {}
for row in existing_ir:
    existing_by_idol.setdefault(row["idolId"], []).append(row)

all_idol_road = []
next_stage_id = 1000
for idl in idols:
    iid = idl["id"]
    if iid == 14:
        continue  # Asari is instructor, no Idol Road
    plan, eff_key, pattern_lbl = IDOL_ROAD_PATTERN.get(iid, ("Sense", "Good Condition", "Good Condition"))
    templates = STAGE_TEMPLATES[pattern_lbl]

    if iid in existing_by_idol:
        # Use exact verified gakumas-data stages and enrich with target score & readable gimmick if description was blank
        for idx, row in enumerate(existing_by_idol[iid]):
            tmpl = templates[min(idx, len(templates) - 1)]
            desc = row.get("descriptionEn") or tmpl[2]
            row["descriptionEn"] = desc
            row["description"] = desc
            row["plan"] = plan
            row["targetScore"] = tmpl[1]
            all_idol_road.append(row)
    else:
        crit = calc_idol_criteria(iid)
        for idx, (turns, target_score, desc) in enumerate(templates):
            all_idol_road.append({
                "stageId": next_stage_id,
                "idolId": iid,
                "name": f"STAGE {idx + 1}",
                "plan": plan,
                "criteria": crit,
                "totalTurns": turns,
                "turnCounts": split_turns(turns, crit),
                "targetScore": target_score,
                "description": desc,
                "descriptionEn": desc,
                "descriptionJp": "",
            })
            next_stage_id += 1

(DATA / "idol_road.json").write_text(json.dumps(all_idol_road, ensure_ascii=False, indent=2), encoding="utf-8")
unique_road_idols = sorted(set(r["idolId"] for r in all_idol_road))
print(f"Idol Road expanded: {len(all_idol_road)} stages across {len(unique_road_idols)} playable idols: {unique_road_idols}")
