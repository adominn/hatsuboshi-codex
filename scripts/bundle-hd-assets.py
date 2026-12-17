#!/usr/bin/env python3
"""
Hatsuboshi Codex — Parallel Official HD WebP Asset Bundler
Reads app/src/data/generated/hd_asset_jobs.json and downloads + converts all
official full-resolution Gakumas artworks via GkmasObjectManager + UnityPy + Pillow
into app/android/app/src/main/assets/hd/ (bundled directly inside the APK for
instant, razor-sharp, 100% offline display well under 250 MB).
"""

import argparse
import concurrent.futures
import json
import os
import sys
import time
import warnings
from pathlib import Path

warnings.filterwarnings("ignore")

ROOT = Path(__file__).resolve().parent.parent
JOBS_FILE = ROOT / "app" / "src" / "data" / "generated" / "hd_asset_jobs.json"
DEFAULT_OUT = ROOT / "app" / "android" / "app" / "src" / "main" / "assets" / "hd"

# Exact official Gakumas display dimensions (fixing Unity power-of-2 texture squish!)
SPECS = {
    "cidol":      {"size": (720, 1280), "quality": 85, "exact_stretch": True},   # 9:16 P-Idol Base & Awakened
    "cidol_land": {"size": (960, 540),  "quality": 84, "exact_stretch": True},   # 16:9 Landscape P-Idol Banner Art
    "csprt":      {"size": (1152, 648), "quality": 85, "exact_stretch": True},   # 16:9 Support Card Full Art
    "events":     {"size": (896, 320),  "quality": 85, "exact_stretch": True},   # 2.8:1 Official Story Event Banner (unsquished!)
    "pdrinks":    {"size": (256, 256),  "quality": 85, "exact_stretch": False},  # 1:1 P-Drink Bottle
    "skills":     {"size": (224, 224),  "quality": 85, "exact_stretch": False},  # 1:1 Skill Card Artwork
    "pitems":     {"size": (224, 224),  "quality": 85, "exact_stretch": False},  # 1:1 P-Item Artwork
}


def target_rel_path(category: str, bundle_name: str) -> str:
    if category == "cidol":
        # img_general_cidol-amao-3-000_0-full -> cidol/cidol-amao-3-000_0.webp
        stem = bundle_name.replace("img_general_", "").replace("-full", "")
        return f"cidol/{stem}.webp"
    if category == "cidol_land":
        # img_general_cidol-amao-3-000_0-thumb-landscape-large -> cidol_land/cidol-amao-3-000_0.webp
        stem = bundle_name.replace("img_general_", "").replace("-thumb-landscape-large", "")
        return f"cidol_land/{stem}.webp"
    if category == "csprt":
        # img_general_csprt-3-0000_full -> csprt/csprt-3-0000.webp
        stem = bundle_name.replace("img_general_", "").replace("_full", "")
        return f"csprt/{stem}.webp"
    if category == "events":
        return f"events/{bundle_name}.webp"
    if category == "pdrinks":
        return f"pdrinks/{bundle_name}.webp"
    if category == "skills":
        return f"skills/{bundle_name}.webp"
    if category == "pitems":
        return f"pitems/{bundle_name}.webp"
    return f"{category}/{bundle_name}.webp"


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--gom-dir", required=True)
    parser.add_argument("--manifest", required=True)
    parser.add_argument("--out", default=str(DEFAULT_OUT))
    parser.add_argument("--workers", type=int, default=12)
    args = parser.parse_args()

    sys.path.insert(0, args.gom_dir)
    import GkmasObjectManager as gom
    import UnityPy
    from PIL import Image

    out_root = Path(args.out)
    out_root.mkdir(parents=True, exist_ok=True)

    jobs_map = json.loads(JOBS_FILE.read_text(encoding="utf-8"))
    manifest = gom.load(args.manifest)

    # Index manifest objects by exact base name (without .unity3d)
    by_name = {}
    for obj in list(manifest):
        base = obj.name[:-8] if obj.name.endswith(".unity3d") else obj.name
        by_name[base] = obj

    # Auto-derive landscape 16:9 banner art for every base P-Idol (_0-full -> _0-thumb-landscape-large)
    cidol_land = []
    for bn in jobs_map.get("cidol", []):
        if bn.endswith("_0-full"):
            cand = bn.replace("_0-full", "_0-thumb-landscape-large")
            if cand in by_name:
                cidol_land.append(cand)
    jobs_map["cidol_land"] = cidol_land

    tasks = []
    for cat, names in jobs_map.items():
        if cat not in SPECS:
            continue
        for bn in names:
            rel = target_rel_path(cat, bn)
            dst = out_root / rel
            if cat != "events" and dst.exists() and dst.stat().st_size > 200:
                continue
            obj = by_name.get(bn)
            if obj is not None:
                tasks.append((cat, bn, obj, dst))

    print(f"Total HD assets to download & encode: {len(tasks)} (out={out_root})", flush=True)
    if not tasks:
        print("All HD assets already present!", flush=True)
        return

    t0 = time.time()
    done = 0
    failed = 0
    total_bytes = 0

    def process_one(item):
        cat, bn, obj, dst = item
        spec = SPECS[cat]
        dst.parent.mkdir(parents=True, exist_ok=True)
        for attempt in range(3):
            try:
                raw = obj.media.raw
                env = UnityPy.load(raw)
                imgs = [o.read() for o in env.objects if o.type.name == "Texture2D"]
                if not imgs:
                    return (False, bn, "no Texture2D", 0)
                best = max(imgs, key=lambda x: x.m_Width * x.m_Height)
                im = best.image
                tw, th = spec["size"]
                if spec["exact_stretch"]:
                    im = im.resize((tw, th), Image.Resampling.LANCZOS)
                else:
                    im.thumbnail((tw, th), Image.Resampling.LANCZOS)
                if im.mode == "RGBA":
                    # Drop alpha channel when fully opaque for smaller, faster WebPs
                    if im.getchannel("A").getextrema()[0] >= 254:
                        im = im.convert("RGB")
                elif im.mode not in ("RGB", "RGBA"):
                    im = im.convert("RGBA")
                tmp_dst = dst.with_suffix(".tmp.webp")
                im.save(tmp_dst, "WEBP", quality=spec["quality"], method=4)
                tmp_dst.replace(dst)
                return (True, bn, "", dst.stat().st_size)
            except Exception as e:
                if attempt == 2:
                    return (False, bn, str(e), 0)
                time.sleep(0.5 * (attempt + 1))

    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        for ok, bn, err, sz in ex.map(process_one, tasks):
            if ok:
                done += 1
                total_bytes += sz
            else:
                failed += 1
                if failed <= 10:
                    print(f"  [WARN] {bn}: {err}", flush=True)
            if (done + failed) % 100 == 0 or (done + failed) == len(tasks):
                elapsed = time.time() - t0
                print(
                    f"  Progress: {done + failed}/{len(tasks)} "
                    f"(ok={done}, fail={failed}, {total_bytes/1048576:.1f} MB, {elapsed:.1f}s)",
                    flush=True,
                )

    # Measure total folder size across all bundled assets
    all_files = [p for p in out_root.rglob("*.webp")]
    grand_mb = sum(p.stat().st_size for p in all_files) / 1048576
    print(f"\nDONE! Bundled {len(all_files)} crystal-clear HD WebPs ({grand_mb:.1f} MB total).", flush=True)


if __name__ == "__main__":
    main()
