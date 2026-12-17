#!/usr/bin/env python3
"""
Hatsuboshi Codex — Storage-Friendly Full-Frame Clear WebP Asset Pack Compiler
Extracts full, clear game artwork via GkmasObjectManager and compresses it into
sharp, storage-friendly WebP (~50-85 MB total for the ENTIRE game, instead of 600+ MB!):
  - P-Idols (Base & Lv.3 Awakened): 540x960 portrait & 960x540 landscape WebP (q=80)
  - Support Cards: 960x540 full-frame WebP (q=80)
  - Gacha Banners & Event Headers: 780x320 wide WebP (q=80)

Prerequisites:
    pip install GkmasObjectManager Pillow

Usage:
    python scripts/sync-hd-assets.py --out ./dist-assets
    # Then upload ./dist-assets to a GitHub Release or static CDN and set its base URL in Settings!
"""

import argparse
import json
import os
from pathlib import Path


def main():
    parser = argparse.ArgumentParser(description="Compile storage-friendly clear WebP Gakumas image pack")
    parser.add_argument("--out", default="dist-assets", help="Output folder for optimized WebP asset pack")
    parser.add_argument("--quality", type=int, default=80, help="WebP quality (default: 80 — crisp & small)")
    args = parser.parse_args()

    try:
        import GkmasObjectManager as gom
        from PIL import Image
    except ImportError as exc:
        print("Missing optional asset extraction dependencies.")
        print("Install with:  pip install GkmasObjectManager Pillow")
        raise SystemExit(1) from exc

    out_root = Path(args.out).resolve()
    out_root.mkdir(parents=True, exist_ok=True)
    raw_dir = out_root / "_raw"
    raw_dir.mkdir(exist_ok=True)

    print("Fetching latest Gakuen Idolmaster asset manifest...")
    manifest = gom.fetch()

    targets = [
        ("pidols", r"img_general_cidol-.*(full|thumb-landscape-large).*", (540, 960), (960, 540)),
        ("supports", r"img_general_csprt.*full.*", (960, 540), (960, 540)),
        ("banners", r"img_general_(gacha|event)_.*", (780, 320), (780, 320)),
    ]

    summary = {}
    for folder, regex, portrait_box, landscape_box in targets:
        sub_raw = raw_dir / folder
        sub_out = out_root / folder
        sub_raw.mkdir(exist_ok=True)
        sub_out.mkdir(exist_ok=True)

        print(f"Downloading {folder} matching {regex} ...")
        manifest.download(regex, path=str(sub_raw), image_format="PNG")

        count = 0
        total_bytes = 0
        for png_path in sub_raw.rglob("*.png"):
            with Image.open(png_path) as im:
                im = im.convert("RGB")
                box = landscape_box if im.width >= im.height else portrait_box
                im.thumbnail(box, Image.Resampling.LANCZOS)
                webp_path = sub_out / f"{png_path.stem}.webp"
                im.save(webp_path, "WEBP", quality=args.quality, method=5)
                count += 1
                total_bytes += webp_path.stat().st_size

        summary[folder] = {"count": count, "sizeMB": round(total_bytes / (1024 * 1024), 2)}
        print(f"  -> {folder}: {count} clear WebPs ({summary[folder]['sizeMB']} MB)")

    (out_root / "assets-manifest.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print("Done! Upload", out_root, "to GitHub Releases / Pages and configure the URL in App Settings.")


if __name__ == "__main__":
    main()
