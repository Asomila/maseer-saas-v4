#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Prepare web bundle for Tauri desktop (desktop/dist) or Capacitor Android (mobile/www).
In CI, downloads & vendors CDN libraries locally for instant offline startup!
"""

import argparse
import shutil
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = BASE_DIR / "web"

VENDOR_JS = {
    "vendor/exceljs.min.js": "https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.3.0/exceljs.min.js",
    "vendor/qrcode.min.js": "https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js",
    "vendor/html5-qrcode.min.js": "https://cdnjs.cloudflare.com/ajax/libs/html5-qrcode/2.3.8/html5-qrcode.min.js",
}


def download_file(url: str, dest: Path) -> bool:
    try:
        dest.parent.mkdir(parents=True, exist_ok=True)
        req = urllib.request.Request(url, headers={"User-Agent": "MaseerBuilder/4.0"})
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
        if len(data) < 1000:
            return False
        dest.write_bytes(data)
        return True
    except Exception as exc:
        print(f"Warning: could not download {url}: {exc}")
        return False


def prepare(target: str, no_download: bool) -> None:
    out_dir = BASE_DIR / ("desktop/dist" if target == "desktop" else "mobile/www")
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    for fname in ["index.html", "style.css", "app.js", "manifest.json", "icon.svg"]:
        shutil.copy2(WEB_DIR / fname, out_dir / fname)

    if not no_download:
        html_path = out_dir / "index.html"
        html = html_path.read_text(encoding="utf-8")
        for rel_path, url in VENDOR_JS.items():
            if download_file(url, out_dir / rel_path):
                html = html.replace(url, f"./{rel_path}")
                print(f"Vendored {rel_path}")
        html_path.write_text(html, encoding="utf-8")

    print(f"Prepared {target} bundle at: {out_dir}")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--target", choices=["desktop", "mobile"], required=True)
    parser.add_argument("--no-download", action="store_true")
    args = parser.parse_args()
    prepare(args.target, args.no_download)


if __name__ == "__main__":
    main()
