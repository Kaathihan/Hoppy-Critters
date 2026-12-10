#!/usr/bin/env python3
"""Generate trimmed offline AAC (.m4a) voice clips for Hoppy Critters using macOS `say` + `afconvert`.

Usage:
  PYTHONDONTWRITEBYTECODE=1 python3 scripts/build_local_voices.py
"""

from __future__ import annotations

import array
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = ROOT / "audio" / "voice"

VOICE_NAME = "Samantha"
SPEECH_RATE = "168"

CLIPS: dict[str, str] = {
    "num_0": "Zero",
    "num_1": "One",
    "num_2": "Two",
    "num_3": "Three",
    "num_4": "Four",
    "num_5": "Five",
    "num_6": "Six",
    "num_7": "Seven",
    "num_8": "Eight",
    "num_9": "Nine",
    "num_10": "Ten",
    "num_11": "Eleven",
    "num_12": "Twelve",
    "num_13": "Thirteen",
    "num_14": "Fourteen",
    "num_15": "Fifteen",
    "num_16": "Sixteen",
    "num_17": "Seventeen",
    "num_18": "Eighteen",
    "num_19": "Nineteen",
    "num_20": "Twenty",
    "welcome": "Hi friend! Pick a game to play!",
    "count_items": "Tap each one to count! Then pick the matching door!",
    "plus": "plus",
    "and_more": "and",
    "how_many_total": "How many altogether? Tap to count!",
    "take_away": "Yum! Some got eaten! How many are left?",
    "cookies_start": "cookies!",
    "got_eaten_left": "got eaten! How many are left?",
    "minus": "take away",
    "how_many_left": "How many are left?",
    "pick_door": "Hop through the right door!",
    "yay_coins": "Woohoo! Treasure coins!",
    "awesome": "Awesome job!",
    "super_hop": "Super hop!",
    "oops_count": "Oops! Let's count together!",
    "prize_ready": "Ooh! You have enough coins for a Mystery Egg!",
    "hatched": "Yay! You hatched a new critter friend!",
    "bubble_prompt": "Pop the bubble with the right number!",
    "rocket_prompt": "Pick what comes next to blast off!",
    "more_coins": "Collect more coins to hatch an egg!",
    "story_count_gem": "Ooh, shiny treasure! How many gems are in the chest?",
    "story_count_potion": "Ooh, magic potions! How many glowing potions do we have?",
    "story_count_feed": "A cute little critter found yummy snacks! How many are there?",
    "story_potion_add_1": "Let's brew a magic potion! Put in",
    "story_treasure_add_1": "Ooh, a treasure chest! You found",
    "story_feed_add_1": "Snack time for our furry friend! We have",
    "story_altogether": "How many altogether?",
    "story_lock_sub_1": "Uh oh, the magic door is locked! You have",
    "story_lock_sub_2": "and the lock needs",
    "story_feed_sub_1": "A sleepy bear wants a snack! You have",
    "story_feed_sub_2": "and share",
    "story_potion_sub_1": "Time for a magic spell! You have",
    "story_potion_sub_2": "and pour",
    "story_count_star": "Look at the glowing stars! How many stars do you see?",
    "story_garden_add_1": "Let's plant pretty flowers in the garden! Put in",
    "story_total_now": "How many do we have now?",
    "story_dragon_sub_1": "A friendly baby dragon wants snacks! You have",
    "story_still_left": "How many do you still have?",
    "celebrate_1": "Woohoo! You nailed it!",
    "celebrate_2": "High five! That was super smart!",
    "celebrate_3": "Look at you go! Shiny coins!",
    "milestone_up": "Woohoo! Your critter powered up! Ready for bigger adventures?",
    "new_hat": "Ooh! You unlocked a cute new style for your critter!",
    "num_30": "Thirty",
    "num_40": "Forty",
    "num_50": "Fifty",
    "num_60": "Sixty",
    "num_70": "Seventy",
    "num_80": "Eighty",
    "num_90": "Ninety",
    "missing_add_1": "plus what makes",
    "place_value_1": "tens and",
    "place_value_2": "ones! What number is that?",
    "groups_1": "baskets with",
    "groups_2": "berries in each! How many altogether?",
    "skip_next": "Count the pattern! What number comes next?",
}


def trim_wav_silence(in_wav: Path, out_wav: Path, threshold: int = 420, pad_ms: int = 40) -> None:
    """Trim leading and trailing silence from a 16-bit PCM WAV file using pure Python stdlib."""
    with wave.open(str(in_wav), "rb") as w_in:
        params = w_in.getparams()
        if params.sampwidth != 2:
            out_wav.write_bytes(in_wav.read_bytes())
            return
        raw = w_in.readframes(params.nframes)

    samples = array.array("h")
    samples.frombytes(raw)
    n_ch = max(1, params.nchannels)
    n_frames = len(samples) // n_ch
    if n_frames == 0:
        out_wav.write_bytes(in_wav.read_bytes())
        return

    first_frame = None
    last_frame = None
    for fi in range(n_frames):
        base = fi * n_ch
        peak = max(abs(samples[base + c]) for c in range(n_ch))
        if peak >= threshold:
            if first_frame is None:
                first_frame = fi
            last_frame = fi

    if first_frame is None or last_frame is None:
        out_wav.write_bytes(in_wav.read_bytes())
        return

    pad_frames = int(params.framerate * pad_ms / 1000)
    start = max(0, first_frame - pad_frames)
    end = min(n_frames, last_frame + pad_frames + 1)
    trimmed = samples[start * n_ch : end * n_ch].tobytes()

    with wave.open(str(out_wav), "wb") as w_out:
        w_out.setnchannels(params.nchannels)
        w_out.setsampwidth(params.sampwidth)
        w_out.setframerate(params.framerate)
        w_out.writeframes(trimmed)


def build_clip(clip_id: str, text: str, tmp_dir: Path) -> Path:
    aiff_path = tmp_dir / f"{clip_id}.aiff"
    raw_wav = tmp_dir / f"{clip_id}_raw.wav"
    trimmed_wav = tmp_dir / f"{clip_id}_trim.wav"
    m4a_path = OUT_DIR / f"{clip_id}.m4a"

    subprocess.run(
        ["/usr/bin/say", "-v", VOICE_NAME, "-r", SPEECH_RATE, "-o", str(aiff_path), text],
        check=True,
    )
    subprocess.run(
        ["/usr/bin/afconvert", "-f", "WAVE", "-d", "LEI16", str(aiff_path), str(raw_wav)],
        check=True,
    )
    trim_wav_silence(raw_wav, trimmed_wav)
    subprocess.run(
        ["/usr/bin/afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", str(trimmed_wav), str(m4a_path)],
        check=True,
    )
    if not m4a_path.exists() or m4a_path.stat().st_size < 1500:
        raise RuntimeError(f"Generated invalid/empty voice clip: {m4a_path}")
    return m4a_path


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="hoppy_voice_") as tmp:
        tmp_dir = Path(tmp)
        for clip_id, text in CLIPS.items():
            out_path = build_clip(clip_id, text, tmp_dir)
            print(f"Built {out_path.relative_to(ROOT)} ({out_path.stat().st_size} bytes)")
    print(f"Done: {len(CLIPS)} clips ready in {OUT_DIR}")


if __name__ == "__main__":
    main()
