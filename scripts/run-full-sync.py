#!/usr/bin/env python3
"""
Hatsuboshi Codex — Unified Game Data & OTA Asset Sync Orchestrator
Runs the complete bilingual MasterDB sync, enrichment, Game8 tier list refresh,
Kanji-to-Kana reading index build, and (optionally) new-only OTA WebP extraction
for both local runs and daily GitHub Actions automation.

Usage:
    python scripts/run-full-sync.py [--manifest <gom-manifest.json>] [--ota-dir <dir>] [--skip-tiers]
"""

import argparse
import concurrent.futures
import json
import os
import subprocess
import sys
import warnings
from pathlib import Path
import requests

warnings.filterwarnings("ignore")

ROOT = Path(__file__).resolve().parent.parent
SCRIPTS = ROOT / "scripts"
DATA = ROOT / "app" / "src" / "data" / "generated"
BUNDLED_INDEX = SCRIPTS / "bundled-assets.json"


def run_step(label: str, cmd: list[str], env=None, allow_fail=False):
    print(f"\n=== {label} ===", flush=True)
    res = subprocess.run(cmd, cwd=str(ROOT), env=env)
    if res.returncode != 0:
        if allow_fail:
            print(f"[WARN] {label} exited with {res.returncode} — continuing.", flush=True)
        else:
            raise SystemExit(res.returncode)


def fetch_new_skill_icons(ota_dir: Path, bundled_set: set[str]):
    skills_path = DATA / "skill_cards.json"
    skills = json.loads(skills_path.read_text(encoding="utf-8"))
    out_dir = ota_dir / "skill_icons"
    out_dir.mkdir(parents=True, exist_ok=True)
    session = requests.Session()
    session.headers.update({"User-Agent": "HatsuboshiCodex-OTA/1.0"})

    def fetch_one(card):
        rel = f"skill_icons/{card['id']}.webp"
        if rel in bundled_set:
            return card["id"], rel, False
        dst = ota_dir / rel
        if dst.exists() and dst.stat().st_size > 200:
            return card["id"], rel, True
        url = card.get("iconUrl")
        if not url:
            return card["id"], "", False
        try:
            r = session.get(url, timeout=15)
            if r.status_code == 200 and len(r.content) > 200:
                dst.write_bytes(r.content)
                return card["id"], rel, True
        except Exception:
            pass
        return card["id"], "", False

    updated = 0
    by_id = {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:
        for cid, rel, is_new in pool.map(fetch_one, skills):
            if rel:
                by_id[cid] = rel
            if is_new:
                updated += 1

    for c in skills:
        if c["id"] in by_id:
            c["hdIconPath"] = by_id[c["id"]]
    skills_path.write_text(json.dumps(skills, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Skill card icons synced: {len(by_id)}/{len(skills)} ({updated} new in OTA dir)", flush=True)


def extract_new_hd_from_manifest(manifest_path: Path, ota_dir: Path, bundled_set: set[str]):
    try:
        import GkmasObjectManager as gom  # type: ignore
        import UnityPy  # type: ignore
        from PIL import Image  # type: ignore
    except ImportError as exc:
        print(f"[WARN] Skipping UnityPy HD extraction (missing dep: {exc})", flush=True)
        return

    jobs_path = DATA / "hd_asset_jobs.json"
    if not jobs_path.exists():
        return
    jobs_map = json.loads(jobs_path.read_text(encoding="utf-8"))
    manifest = gom.load(str(manifest_path))

    specs = {
        "cidol": ((720, 1280), 85, True),
        "cidol_land": ((960, 540), 84, True),
        "csprt": ((1152, 648), 85, True),
        "events": ((896, 320), 85, True),
        "pdrinks": ((256, 256), 85, False),
        "skills": ((224, 224), 85, False),
        "pitems": ((224, 224), 85, False),
    }

    def rel_for(cat: str, bn: str) -> str:
        if cat == "cidol":
            return f"cidol/{bn.replace('img_general_', '').replace('-full', '')}.webp"
        if cat == "cidol_land":
            return f"cidol_land/{bn.replace('img_general_', '').replace('-thumb-landscape-large', '')}.webp"
        if cat == "csprt":
            return f"csprt/{bn.replace('img_general_', '').replace('_full', '')}.webp"
        return f"{cat}/{bn}.webp"

    by_name = {}
    for obj in list(manifest):
        base = obj.name[:-8] if obj.name.endswith(".unity3d") else obj.name
        by_name[base] = obj

    cidol_land = []
    for bn in jobs_map.get("cidol", []):
        if bn.endswith("_0-full"):
            cand = bn.replace("_0-full", "_0-thumb-landscape-large")
            if cand in by_name:
                cidol_land.append(cand)
    jobs_map["cidol_land"] = cidol_land

    tasks = []
    for cat, names in jobs_map.items():
        if cat not in specs:
            continue
        for bn in names:
            rel = rel_for(cat, bn)
            if rel in bundled_set:
                continue
            dst = ota_dir / rel
            if dst.exists() and dst.stat().st_size > 200:
                continue
            obj = by_name.get(bn)
            if obj is not None:
                tasks.append((cat, bn, obj, dst))

    print(f"New HD WebPs to extract for OTA: {len(tasks)}", flush=True)
    if not tasks:
        return

    def process_one(item):
        cat, bn, obj, dst = item
        size, quality, stretch = specs[cat]
        dst.parent.mkdir(parents=True, exist_ok=True)
        try:
            env = UnityPy.load(obj.media.raw)
            imgs = [o.read() for o in env.objects if o.type.name == "Texture2D"]
            if not imgs:
                return False
            best = max(imgs, key=lambda x: x.m_Width * x.m_Height)
            im = best.image
            if stretch:
                im = im.resize(size, Image.Resampling.LANCZOS)
            else:
                im.thumbnail(size, Image.Resampling.LANCZOS)
            if im.mode == "RGBA" and im.getchannel("A").getextrema()[0] >= 254:
                im = im.convert("RGB")
            elif im.mode not in ("RGB", "RGBA"):
                im = im.convert("RGBA")
            im.save(dst, "WEBP", quality=quality, method=4)
            return True
        except Exception as e:
            print(f"  [WARN] {bn}: {e}", flush=True)
            return False

    ok = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
        for res in ex.map(process_one, tasks):
            if res:
                ok += 1
    print(f"Extracted {ok}/{len(tasks)} new OTA HD WebPs into {ota_dir}", flush=True)


def write_ota_manifest_metadata(ota_dir: Path | None):
    manifest_path = DATA / "manifest.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    # Merge any existing otaImages already tracked on disk/manifest so incremental updates never drop older OTA images
    ota_images = set(manifest.get("otaImages") or [])
    if ota_dir and ota_dir.exists():
        for p in ota_dir.rglob("*.webp"):
            if p.stat().st_size > 150:
                ota_images.add(p.relative_to(ota_dir).as_posix())
    manifest["dataVersion"] = manifest["syncedAt"][:10]
    manifest["otaImages"] = sorted(ota_images)
    manifest["dataFiles"] = [
        "idols.json",
        "p_idols.json",
        "support_cards.json",
        "skill_cards.json",
        "p_items.json",
        "p_drinks.json",
        "customizations.json",
        "events.json",
        "banners.json",
        "stages.json",
        "idol_road.json",
        "tiers.json",
        "missions.json",
        "readings.json",
    ]
    manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Updated manifest.json (dataVersion={manifest['dataVersion']}, otaImages={len(manifest['otaImages'])})", flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", default="")
    parser.add_argument("--ota-dir", default="")
    parser.add_argument("--skip-tiers", action="store_true")
    args = parser.parse_args()

    py = sys.executable
    env = os.environ.copy()
    if args.ota_dir:
        env["OTA_HD_DIR"] = args.ota_dir

    sync_cmd = ["node", str(SCRIPTS / "sync-data.mjs")]
    if args.manifest and Path(args.manifest).exists():
        sync_cmd.extend(["--manifest", args.manifest])
    run_step("1/6 MasterDB Sync", sync_cmd, env=env)
    run_step("2/6 Effect & Stat Enrichment", [py, str(SCRIPTS / "enrich_effects.py")], env=env)
    run_step("3/6 Events, Stages & Idol Road Enrichment", [py, str(SCRIPTS / "enrich_events_stages_road.py")], env=env)
    run_step("4/6 Missions Sync", [py, str(SCRIPTS / "sync_missions.py")], env=env)

    if not args.skip_tiers:
        run_step("5/6 Game8 Tier Lists Refresh", [py, str(SCRIPTS / "build_tiers.py"), "--fetch"], env=env, allow_fail=True)

    run_step("6/6 Kanji-to-Kana Readings & Completeness", [py, str(SCRIPTS / "build_readings.py")], env=env)
    run_step("Finalizing EN Titles & Missing P-Item Icons", [py, str(SCRIPTS / "finalize_completeness.py")], env=env, allow_fail=True)

    bundled_set = set()
    if BUNDLED_INDEX.exists():
        bundled_set = set(json.loads(BUNDLED_INDEX.read_text(encoding="utf-8")).get("files", []))

    ota_dir = Path(args.ota_dir) if args.ota_dir else None
    if ota_dir:
        ota_dir.mkdir(parents=True, exist_ok=True)
        fetch_new_skill_icons(ota_dir, bundled_set)
        if args.manifest and Path(args.manifest).exists():
            extract_new_hd_from_manifest(Path(args.manifest), ota_dir, bundled_set)

    write_ota_manifest_metadata(ota_dir)
    print("\nALL SYNC STEPS COMPLETE!", flush=True)


if __name__ == "__main__":
    main()
