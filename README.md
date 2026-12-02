# Hoppy Critters!

A small, offline-friendly browser arcade built for young pre-readers, combining a 3D voxel-style road-hopper, a bubble popper, and a rocket pattern game with spoken stories and collectible critters.

**[Play it in your browser](https://kaathihan.github.io/Hoppy-Critters/)** (works on phones and tablets; progress stays on your device)

[![tests](https://github.com/Kaathihan/Hoppy-Critters/actions/workflows/ci.yml/badge.svg)](https://github.com/Kaathihan/Hoppy-Critters/actions/workflows/ci.yml)

![Hoppy Critters gameplay: a voxel bunny crossing roads and a river toward numbered Magic Gate doors](docs/gameplay.jpg)

## Why I Built This

My niece loves playing Crossy Road on a tablet, and I wanted to make something similar that could quietly help her practice early counting, addition, and subtraction.

When I first tested an early version with family around, I noticed two things right away:
1. The moment grown-ups called it a *"learning game"*, she lost interest. Nobody wants to play homework.
2. She doesn't read yet, so any on-screen instructions meant an adult had to sit beside her reading everything out loud.

That changed how the whole project was built. Every screen in **Hoppy Critters!** is designed to feel like a toy first:
- **Zero reading required**: Prompts are spoken aloud with short story setups (locked treasure doors, sleepy bears wanting snacks, magic potions) and visual objects she can tap to count if she wants.
- **No "school" labels on kid screens**: No grades, timers, or harsh red X buzzers, just gentle nudges and another try.
- **Motivation that actually works for kids**: Solving a gate earns coins to hatch **12 collectible critters** and unlock **4 worlds** (`Sunny Meadow`, `Candy Creek`, `Snow Village`, and `Rainbow Space`).

## How It Helps

- **Stealth adaptive pacing**: Starts at simple 1-3 visual counting (`Level 0`) and quietly adjusts up or down (`Levels 0-8`) based on recent accuracy and streaks, without ever announcing a "math test."
- **Works anywhere, zero ads or accounts**: Runs directly from `index.html` on a laptop or tablet with no build step, no tracking, and no internet required.
- **Optional private family hosting**: If you want to share it with family on phones or iPads and see which number facts need extra practice, you can self-host it privately on Cloudflare Workers behind a family passcode.

## What's Inside

- **Hoppy Critters!** (Crossy-style 3D isometric voxel lanes with roads, trains, river logs, and a **Magic Gate** every few rows)
- **Bubble Pop!** (floating number bubbles over a pond with visual counting helpers)
- **Rocket Blast!** (visual shape and number-pattern puzzles to launch a rocket)
- **Grown-Up Corner (gear icon)** (hidden behind a quick multiplication check so kids don't wander in; lets parents/family adjust the starting level, toggle Cozy Mode, or export a play summary)

## Quick Start (Local / Offline)

No Node, npm, or build tools needed, just plain HTML, CSS, and JavaScript:

1. Clone or download this repository.
2. Open `index.html` in Safari or Chrome (or double-click `Play Games.command` on macOS to start a local `python3` server).

### Controls
- **Touch / Mouse**: Swipe or tap the on-screen D-pad to hop, tap items to count aloud (`1, 2, 3...`), tap a door to answer, or tap the speaker button to replay the story.
- **Keyboard**: `Arrow Keys` / `WASD` / `Space` to hop, `1` `2` `3` to choose a door, `R` to replay voice, `Esc` to return to the hub.

## Self-Hosting Privately on Cloudflare Workers (Optional)

If you want a private URL to share with family (and a `/admin` dashboard to review play logs across devices):

1. Deploy `cloudflare/worker.js` to a Cloudflare Worker with a KV namespace bound as `HOPPY_DATA`.
2. Add two Worker secrets:
   - `FAMILY_CODE`: passcode required to open the game (`/?code=<FAMILY_CODE>`)
   - `ADMIN_TOKEN`: bearer token for `/admin` logs and asset uploads
3. Upload the static site and 54 `.m4a` voice clips to KV:
   ```zsh
   HOPPY_BASE_URL="https://<your-worker>.workers.dev" \
   HOPPY_ADMIN_TOKEN="<ADMIN_TOKEN>" \
   python3 scripts/deploy_assets.py
   ```
4. Share `https://<your-worker>.workers.dev/?code=<FAMILY_CODE>` with family, and sign in to the parent dashboard at `/admin/login`.
5. Optional: set `DISABLE_MAGIC_LINK="true"` to turn off the one-tap `?code=` link and require typing the passcode (the link is convenient, but the code ends up in browser history).

**What protects the hosted version** (see [SECURITY.md](SECURITY.md) for the full model):
- Signed, expiring `__Host-` session cookies (HttpOnly, Secure, SameSite=Lax): 30 days for family devices, 12 hours for the dashboard.
- Passcode and admin-token guessing locked out per IP after 10 misses in 15 minutes; telemetry writes capped at 60 per hour per IP.
- Strict Content Security Policy, HSTS, frame blocking and a locked-down Permissions-Policy on every response.
- The admin token is never accepted in a URL; the dashboard escapes every value it renders.

## Voice Clips (Included + Optional AI Regeneration)

- Ships with 54 pre-baked `.m4a` voice clips in `audio/voice/` (with automatic browser `speechSynthesis` fallback for higher-level dynamic prompts).
- To regenerate or customize clips using Gemini TTS (`Kore`), export `GEMINI_API_KEY` and run:
  ```zsh
  PYTHONDONTWRITEBYTECODE=1 python3 scripts/upgrade_voices_ai.py --provider gemini --pace 21
  ```

## Running Tests

From the repo root, on any OS with Node 18+ and Python 3.12+:

```bash
node tests/run-node.js tests/unit/test_v2.js          # 9 unit suites
CHROME_BIN="$(which google-chrome || which chromium)" \
  PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py   # headless Chrome end-to-end
```

On macOS you can still use JavaScriptCore directly: `jsc tests/unit/test_v2.js` (the E2E suite finds Chrome in `/Applications` by default). Both suites run on every push via GitHub Actions.

## Security

Threat model, controls, known limits, and private vulnerability reporting: [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE). Feel free to fork it, tweak the stories or critters for your own kids or family, and build on it.
