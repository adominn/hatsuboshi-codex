import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests

DATA = Path(__file__).resolve().parent.parent / "app" / "src" / "data" / "generated"
HD = Path(__file__).resolve().parent.parent / "app" / "android" / "app" / "src" / "main" / "assets" / "hd"

# 1. Fill clean English titles for brand-new Dec 26-28 releases not yet pushed to NatsumeLS masterTrans
PIDOL_TITLE_EN = {
    "ガラクタロード": "Garakuta Road",
}
SUPPORT_NAME_EN = {
    "我々に不可能はないッ！": "Nothing Is Impossible for Us!",
    "いたずらチャンス♪": "Mischief Chance♪",
}
EVENT_NAME_EN = {
    "年末の初星学園事件簿": "Year-End Hatsuboshi Academy Case Files",
}

pidols = json.loads((DATA / "p_idols.json").read_text(encoding="utf-8"))
for p in pidols:
    if p.get("titleEn") == p.get("titleJp") and p["titleJp"] in PIDOL_TITLE_EN:
        p["titleEn"] = PIDOL_TITLE_EN[p["titleJp"]]
        p["title"] = p["titleEn"]
(DATA / "p_idols.json").write_text(json.dumps(pidols, ensure_ascii=False, indent=2), encoding="utf-8")

supports = json.loads((DATA / "support_cards.json").read_text(encoding="utf-8"))
for s in supports:
    if s.get("nameEn") == s.get("nameJp") and s["nameJp"] in SUPPORT_NAME_EN:
        s["nameEn"] = SUPPORT_NAME_EN[s["nameJp"]]
(DATA / "support_cards.json").write_text(json.dumps(supports, ensure_ascii=False, indent=2), encoding="utf-8")

events = json.loads((DATA / "events.json").read_text(encoding="utf-8"))
for ev in events:
    if ev.get("nameEn") == ev.get("nameJp") and ev["nameJp"] in EVENT_NAME_EN:
        ev["nameEn"] = EVENT_NAME_EN[ev["nameJp"]]
(DATA / "events.json").write_text(json.dumps(events, ensure_ascii=False, indent=2), encoding="utf-8")

banners = json.loads((DATA / "banners.json").read_text(encoding="utf-8"))
for b in banners:
    if "ガラクタロード" in (b.get("nameEn") or ""):
        b["nameEn"] = b["nameEn"].replace("ガラクタロード", "Garakuta Road")
(DATA / "banners.json").write_text(json.dumps(banners, ensure_ascii=False, indent=2), encoding="utf-8")

# 2. Bundle local offline WebP icons for any P-Items missing Unity hdAsset (from gkimg.ris.moe, BSD-3-Clause)
pitems = json.loads((DATA / "p_items.json").read_text(encoding="utf-8"))
bundled_set = set()
bundled_file = Path(__file__).resolve().parent / "bundled-assets.json"
if bundled_file.exists():
    bundled_set = set(json.loads(bundled_file.read_text(encoding="utf-8")).get("files", []))

import os
ota_hd_env = os.environ.get("OTA_HD_DIR")
ota_hd = Path(ota_hd_env) if ota_hd_env else None
pitem_icon_dir = (ota_hd if ota_hd else HD) / "pitem_icons"
pitem_icon_dir.mkdir(parents=True, exist_ok=True)
session = requests.Session()
session.headers.update({"User-Agent": "HatsuboshiCodex/1.2"})


def ensure_pitem_icon(it):
    hd_asset = it.get("hdAsset")
    if hd_asset:
        rel = f"pitems/{hd_asset}.webp"
        if (HD / rel).exists() or rel in bundled_set:
            it["hdIconPath"] = rel
            return True
    url = it.get("iconUrl")
    if not url:
        return False
    rel = f"pitem_icons/{it['id']}.webp"
    if rel in bundled_set:
        it["hdIconPath"] = rel
        return True
    dst = (ota_hd if ota_hd else HD) / rel
    if not (dst.exists() and dst.stat().st_size > 150):
        try:
            r = session.get(url, timeout=15)
            if r.status_code == 200 and len(r.content) > 150:
                dst.write_bytes(r.content)
        except Exception:
            pass
    if dst.exists() and dst.stat().st_size > 150:
        it["hdIconPath"] = rel
        return True
    return False


ok_pi = 0
with ThreadPoolExecutor(max_workers=12) as pool:
    futs = [pool.submit(ensure_pitem_icon, it) for it in pitems]
    for f in as_completed(futs):
        if f.result():
            ok_pi += 1

(DATA / "p_items.json").write_text(json.dumps(pitems, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Finalized EN titles & local P-Item icons: {ok_pi}/{len(pitems)} bundled locally!")
