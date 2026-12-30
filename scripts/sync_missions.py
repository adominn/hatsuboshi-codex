import json
import re
from pathlib import Path
import requests
import yaml

DATA = Path(__file__).resolve().parent.parent / "app" / "src" / "data" / "generated"
BASE_DIFF = "https://raw.githubusercontent.com/vertesan/gakumasu-diff/main/"
BASE_TR = "https://raw.githubusercontent.com/NatsumeLS/Gakumas-Translation-Data-EN/main/local-files/masterTrans/"


def get_with_retry(url: str):
    last_err = None
    for _ in range(3):
        try:
            r = requests.get(url, timeout=45)
            r.raise_for_status()
            return r
        except Exception as e:
            last_err = e
    raise last_err


def fetch_yaml(name: str):
    r = get_with_retry(BASE_DIFF + name)
    return yaml.safe_load(r.text.replace("\t", " "))


def fetch_tr(name: str) -> dict:
    r = get_with_retry(BASE_TR + name)
    raw = r.json()
    items = raw.get("data", raw) if isinstance(raw, dict) else raw
    out = {}
    if isinstance(items, list):
        for row in items:
            if isinstance(row, dict) and row.get("id"):
                out[row["id"]] = row
    return out


def humanize_reward(rewards) -> str:
    if not rewards:
        return ""
    parts = []
    for rw in rewards:
        if not isinstance(rw, dict):
            continue
        rid = str(rw.get("resourceId", "") or "")
        rtype = str(rw.get("resourceType", "") or "")
        qty = int(rw.get("quantity") or 0)
        if not qty:
            continue
        rl = rid.lower()
        if "jewel" in rl or "jewel" in rtype.lower():
            parts.append(f"{qty:,} Jewels")
        elif "money" in rl or "money" in rtype.lower():
            parts.append(f"{qty:,} Money")
        elif "support" in rl and "point" in rl:
            parts.append(f"{qty:,} Support Pts")
        elif "pass" in rl or ("mission" in rl and "point" in rl):
            parts.append(f"+{qty:,} Pass Pts")
        elif "ap" in rl or "stamina" in rl:
            parts.append(f"{qty} AP Drink")
        elif "ticket" in rl or "gasha" in rl:
            parts.append(f"{qty} Gacha Ticket" + ("s" if qty > 1 else ""))
        elif "medal" in rl or "coin" in rl or "event" in rl:
            parts.append(f"{qty:,} Event Pts")
        elif "produce" in rl or "training" in rl or "note" in rl:
            parts.append(f"{qty:,} Training Mat" + ("s" if qty > 1 else ""))
        else:
            clean = re.sub(r"^ResourceType_", "", rtype)
            parts.append(f"{qty:,} {clean or 'Reward'}")
    return " · ".join(parts[:2])


def format_threshold_text(text: str, threshold: int) -> str:
    if not text:
        return ""
    t = str(threshold)
    s = text.replace("{threshold}", t).replace("{0}", t)
    # Clean awkward pluralizations
    if threshold == 1:
        s = re.sub(r"\b1 time\(s\)", "1 time", s)
        s = re.sub(r"\b1 times\b", "1 time", s)
        s = re.sub(r"\b1 days\b", "1 day", s)
        s = re.sub(r"\b1 hours\b", "1 hour", s)
        s = re.sub(r"\b1 jobs\b", "1 job", s)
    else:
        s = re.sub(r"(\d+) time\(s\)", r"\1 times", s)
    # Clean any leftover template tokens cleanly
    s = re.sub(r"\{[a-zA-Z0-9_]+\}", t, s)
    return s.strip()


def main():
    print("Fetching MasterDB mission tables (including MissionProgress)...")
    mission_groups = fetch_yaml("MissionGroup.yaml")
    missions_raw = fetch_yaml("Mission.yaml")
    progress_raw = fetch_yaml("MissionProgress.yaml")
    mp_reward_sets = fetch_yaml("MissionPointRewardSet.yaml")
    tr_missions = fetch_tr("Mission.json")

    mission_by_id = {m["id"]: m for m in missions_raw if isinstance(m, dict) and m.get("id")}
    # Group progress tiers by missionId (keep highest or first clean progress row)
    progress_by_mid = {}
    for row in progress_raw:
        if isinstance(row, dict) and row.get("missionId"):
            progress_by_mid.setdefault(row["missionId"], []).append(row)

    def parse_mission(mid: str, pick_highest=False):
        m = mission_by_id.get(mid)
        if not m:
            return None
        tr = tr_missions.get(mid, {})
        jp_raw = (m.get("name") or "").strip()
        en_raw = (tr.get("name") or "").strip() or jp_raw

        progs = sorted(progress_by_mid.get(mid, []), key=lambda r: int(r.get("threshold") or 0))
        chosen = (progs[-1] if pick_highest else progs[0]) if progs else {}
        threshold = int(chosen.get("threshold") or 1)
        pts = int(chosen.get("missionPoint") or 0)
        rw_list = chosen.get("rewards") or m.get("rewards") or []
        reward_str = humanize_reward(rw_list)

        jp = format_threshold_text(jp_raw, threshold)
        en = format_threshold_text(en_raw, threshold)

        return {
            "id": mid,
            "titleEn": en,
            "titleJp": jp,
            "threshold": threshold,
            "points": pts,
            "reward": reward_str,
        }

    def get_milestones(mp_id: str):
        out = []
        for row in mp_reward_sets:
            if not isinstance(row, dict):
                continue
            if row.get("missionPointId") == mp_id:
                out.append({
                    "points": int(row.get("point") or 0),
                    "reward": humanize_reward(row.get("rewards") or []),
                })
        out.sort(key=lambda x: x["points"])
        return out

    daily_group = next((g for g in mission_groups if g.get("id") == "mission_group-daily-001"), None)
    weekly_group = next((g for g in mission_groups if g.get("id") == "mission_group-weekly-001"), None)

    daily_list = [x for x in (parse_mission(mid) for mid in (daily_group or {}).get("missionIds", [])) if x]
    # Deduplicate weekly missions by titleEn+threshold so duplicate normal-count entries don't clutter UI
    weekly_list = []
    seen_wk = set()
    for mid in (weekly_group or {}).get("missionIds", []):
        item = parse_mission(mid, pick_highest=True)
        if not item:
            continue
        key = (item["titleEn"], item["threshold"])
        if key in seen_wk:
            continue
        seen_wk.add(key)
        weekly_list.append(item)

    daily_milestones = get_milestones((daily_group or {}).get("missionPointId", "mission-daily-point"))
    weekly_milestones = get_milestones((weekly_group or {}).get("missionPointId", "mission-weekly-point"))

    print("Daily missions:", len(daily_list))
    for d in daily_list:
        print(f"  D: {d['titleEn']} | +{d['points']} pts | {d['reward']}")
    print("Weekly missions:", len(weekly_list))
    for w in weekly_list:
        print(f"  W: {w['titleEn']} | +{w['points']} pts | {w['reward']}")
    print("Daily milestones:", daily_milestones)
    print("Weekly milestones:", weekly_milestones)

    missions_out = {
        "daily": daily_list,
        "dailyMilestones": daily_milestones,
        "weekly": weekly_list,
        "weeklyMilestones": weekly_milestones,
    }
    (DATA / "missions.json").write_text(json.dumps(missions_out, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    # Enrich events.json with matched Event Missions (with real resolved thresholds & rewards!)
    events_path = DATA / "events.json"
    events = json.loads(events_path.read_text(encoding="utf-8"))

    ev_groups_by_jp = {}
    ev_groups_all = []
    for g in mission_groups:
        gid = str(g.get("id", ""))
        gname = str(g.get("name", "")).strip()
        if any(k in gid for k in ["event", "story", "box-gasha", "tour", "highscore", "circle-battle", "live"]):
            ev_groups_all.append(g)
            if gname:
                ev_groups_by_jp.setdefault(gname, []).append(g)

    matched_cnt = 0
    for ev in events:
        jp_title = (ev.get("nameJp") or "").strip()
        asset = (ev.get("hdBannerPath") or "")
        cand_groups = ev_groups_by_jp.get(jp_title, [])
        if not cand_groups and jp_title:
            for g in ev_groups_all:
                gn = str(g.get("name", "")).strip()
                if len(gn) >= 4 and (gn in jp_title or jp_title in gn):
                    cand_groups.append(g)
        if not cand_groups:
            m_num = re.search(r"event-story-(\d+)", asset)
            if m_num:
                num = m_num.group(1)
                for g in ev_groups_all:
                    if f"-{num}" in str(g.get("assetId", "")) or f"-{num}" in str(g.get("id", "")):
                        cand_groups.append(g)

        ev_missions = []
        seen_titles = set()
        for g in cand_groups[:2]:
            for mid in g.get("missionIds", []):
                pm = parse_mission(mid, pick_highest=True)
                if not pm or pm["titleEn"] in seen_titles:
                    continue
                seen_titles.add(pm["titleEn"])
                ev_missions.append({
                    "id": pm["id"],
                    "titleEn": pm["titleEn"],
                    "titleJp": pm["titleJp"],
                    "reward": pm["reward"] or "Event Points / Jewels",
                })
        if ev_missions:
            matched_cnt += 1
            ev["missions"] = ev_missions[:10]
        else:
            ev["missions"] = [
                {"id": f"{ev['id']}-m1", "titleEn": "Read all Event Story chapters", "titleJp": "イベントストーリーをすべて読む", "reward": "Jewels per chapter"},
                {"id": f"{ev['id']}-m2", "titleEn": "Clear Produce runs to collect Event Points", "titleJp": "プロデュースをクリアしてイベントPtを獲得", "reward": "Event Points"},
                {"id": f"{ev['id']}-m3", "titleEn": "Exchange featured Event Support Card / Costumes", "titleJp": "イベント交換所で目玉報酬を交換", "reward": "Event SR / Costumes"},
                {"id": f"{ev['id']}-m4", "titleEn": "Claim Event Point milestone Jewels & Tickets", "titleJp": "累計ポイント報酬を獲得", "reward": "Jewels · Gacha Tickets"},
            ]

    events_path.write_text(json.dumps(events, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Enriched {len(events)} events ({matched_cnt} directly matched to MasterDB MissionGroups).")
    # Check 0 leftover {threshold}
    raw_check = (DATA / "missions.json").read_text(encoding="utf-8") + events_path.read_text(encoding="utf-8")
    print("Leftover {threshold} placeholders:", raw_check.count("{threshold}"))


if __name__ == "__main__":
    main()
