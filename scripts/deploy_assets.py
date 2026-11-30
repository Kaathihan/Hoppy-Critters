#!/usr/bin/env python3
"""Upload Hoppy Critters static HTML/CSS/JS/voice assets to Cloudflare Worker KV.

Reads configuration from environment variables (zero hardcoded secrets):
  HOPPY_BASE_URL     e.g. https://<your-worker>.workers.dev
  HOPPY_ADMIN_TOKEN  Admin bearer token configured on the Worker

Usage:
  PYTHONDONTWRITEBYTECODE=1 HOPPY_BASE_URL=... HOPPY_ADMIN_TOKEN=... python3 scripts/deploy_assets.py
"""

from __future__ import annotations

import os
import sys
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def collect_assets() -> list[tuple[Path, str, str]]:
    assets: list[tuple[Path, str, str]] = []
    assets.append((ROOT / "index.html", "asset:index.html", "text/html; charset=utf-8"))
    assets.append((ROOT / "css" / "styles.css", "asset:css/styles.css", "text/css; charset=utf-8"))
    for p in sorted((ROOT / "js" / "core").glob("*.js")):
        assets.append((p, f"asset:{p.relative_to(ROOT).as_posix()}", "application/javascript; charset=utf-8"))
    for p in sorted((ROOT / "js" / "games").glob("*.js")):
        assets.append((p, f"asset:{p.relative_to(ROOT).as_posix()}", "application/javascript; charset=utf-8"))
    assets.append((ROOT / "js" / "app.js", "asset:js/app.js", "application/javascript; charset=utf-8"))
    for p in sorted((ROOT / "audio" / "voice").glob("*.m4a")):
        assets.append((p, f"asset:{p.relative_to(ROOT).as_posix()}", "audio/mp4"))
    return assets


def main() -> int:
    base_url = os.environ.get("HOPPY_BASE_URL", "").strip().rstrip("/")
    token = os.environ.get("HOPPY_ADMIN_TOKEN", "").strip()
    if not base_url or not token:
        print("Error: Set HOPPY_BASE_URL and HOPPY_ADMIN_TOKEN in the environment.", file=sys.stderr)
        return 1

    assets = collect_assets()
    endpoint = f"{base_url}/api/admin/asset"
    for path, key, content_type in assets:
        data = path.read_bytes()
        req = urllib.request.Request(
            endpoint,
            data=data,
            method="PUT",
            headers={
                "Authorization": f"Bearer {token}",
                "X-Asset-Key": key,
                "Content-Type": content_type,
                "User-Agent": "HoppyCrittersDeploy/1.0",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                body = resp.read().decode("utf-8", errors="replace")
                if resp.status != 200:
                    raise RuntimeError(f"Unexpected status {resp.status}: {body}")
                print(f"Uploaded {key} ({len(data)} bytes) -> {body}")
        except urllib.error.HTTPError as exc:
            err_body = exc.read().decode("utf-8", errors="replace")
            print(f"Failed {key}: HTTP {exc.code}: {err_body}", file=sys.stderr)
            return 1

    print(f"All {len(assets)} assets uploaded cleanly!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
