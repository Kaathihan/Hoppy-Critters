#!/usr/bin/env python3
"""Optional: Upgrade Hoppy Critters voice clips with warm Gemini TTS (Kore voice).

Requires:
  1. `GEMINI_API_KEY` set in your environment
  2. `gemini-api` CLI installed (or `google-genai` Python SDK)
  3. `/usr/bin/afconvert` (macOS) or `ffmpeg` to convert WAV -> AAC `.m4a`

Usage:
  export GEMINI_API_KEY="your-key"
  PYTHONDONTWRITEBYTECODE=1 python3 scripts/upgrade_voices_gemini.py
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

from build_local_voices import CLIPS, OUT_DIR, ROOT

GEMINI_MODEL = "gemini-3.8-flash-tts"
GEMINI_VOICE = "Kore"


def convert_wav_to_m4a(wav_path: Path, m4a_path: Path) -> None:
    if Path("/usr/bin/afconvert").exists():
        subprocess.run(
            ["/usr/bin/afconvert", "-f", "m4af", "-d", "aac", "-b", "48000", str(wav_path), str(m4a_path)],
            check=True,
        )
        return
    ffmpeg = shutil.which("ffmpeg")
    if ffmpeg:
        subprocess.run(
            [ffmpeg, "-y", "-i", str(wav_path), "-c:a", "aac", "-b:a", "48k", str(m4a_path)],
            check=True,
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        return
    raise RuntimeError("Neither /usr/bin/afconvert nor ffmpeg found to encode .m4a clips.")


def main() -> int:
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print("GEMINI_API_KEY is not set. Export GEMINI_API_KEY and re-run.", file=sys.stderr)
        return 1

    gemini_cli = shutil.which("gemini-api")
    if not gemini_cli:
        print("gemini-api CLI not found in PATH. Install it or run build_local_voices.py instead.", file=sys.stderr)
        return 1

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="hoppy_gemini_tts_") as tmp:
        tmp_dir = Path(tmp)
        for clip_id, text in CLIPS.items():
            wav_path = tmp_dir / f"{clip_id}.wav"
            m4a_path = OUT_DIR / f"{clip_id}.m4a"
            prompt = f"Speak warmly, cheerfully, and clearly like a friendly kids cartoon host: {text}"
            subprocess.run(
                [
                    gemini_cli,
                    "tts",
                    prompt,
                    "-m",
                    GEMINI_MODEL,
                    "-v",
                    GEMINI_VOICE,
                    "--out",
                    str(wav_path),
                ],
                check=True,
            )
            convert_wav_to_m4a(wav_path, m4a_path)
            print(f"Upgraded {m4a_path.relative_to(ROOT)} ({m4a_path.stat().st_size} bytes)")
    print(f"All {len(CLIPS)} clips upgraded with Gemini TTS ({GEMINI_VOICE}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
