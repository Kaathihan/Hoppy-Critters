# Hoppy Critters!

Zero-install, 100% offline **3D isometric voxel Crossy Road** & mini-game arcade built for everyday play on a **MacBook Air**, iPad, or desktop browser—designed specifically for a 6-year-old non-reader with spoken voice narration, tap-to-count objects, collectible Mystery Eggs, and private grown-up progress tracking.

---

## Quick Launch on MacBook Air

You have **two easy ways** to play—no internet connection or app installation required:

1. **Instant Direct Launch (Zero Setup):**
   Double-click **`index.html`** in Finder to open Hoppy Critters directly in Safari or Chrome (`file://` mode).
2. **One-Click Local Server Launcher (Recommended for consistent Safari/Chrome storage):**
   Double-click **`Play Games.command`** in Finder. It starts a private `127.0.0.1` local server with `python3` and opens the arcade in your browser automatically.

> **macOS Gatekeeper tip:** The very first time you double-click `Play Games.command`, if macOS asks for confirmation, Control-click (right-click) `Play Games.command` → **Open**.

---

## Games Included

- **Hoppy Critters!** *(3D Isometric Voxel Crossy Road)*: Hop across colorful 3D meadows, busy voxel roads, train crossings, and drifting river logs while collecting shiny coins! Every ~7–8 rows brings a **3-Door Magic Treasure Gate** with spoken voice prompts and interactive tap-to-count fruits/cookies so non-readers never have to read instructions.
- **Bubble Pop!**: Pop floating bubbles over the pond with spoken prompts and tap-to-count visual helpers.
- **Rocket Blast!**: Complete visual picture & number patterns to fuel and launch the Moon Rocket!

---

## Mystery Prize Machine, 12 Critters & 4 Worlds

- Collect coins (`🪙`) in any game to crank the **Mystery Egg** machine (`15 🪙` for the first 3 eggs, `25 🪙` after) and hatch **12 collectible 3D voxel critters**:
  `Sunny Bunny`, `Splash Ducky`, `Mochi Kitty`, `Clever Foxy`, `Sprout Dino`, `Bamboo Panda`, `Chilly Penguin`, `Bouncy Froggy`, `Cocoa Puppy`, `Starry Owl`, `Rainbow Unicorn`, and `Spark Dragon`.
- Hatching critters unlocks **4 3D Worlds**:
  - 🌳 **Sunny Meadow** (Starter)
  - 🍭 **Candy Creek** (`2 🐾`)
  - ❄️ **Snow Village** (`4 🐾`)
  - 🌌 **Rainbow Space** (`6 🐾`)

---

## Controls

- **Keyboard**: `Arrow Keys` / `W A S D` / `Space` to hop, `1` `2` `3` to pick doors/answers, `R` to hear voice again, `Esc` to return home.
- **Trackpad / Touch / Mouse**: Swipe on the 3D canvas or tap the D-pad, fruits/cookies (voice counts aloud `1, 2, 3...`), doors, or `🔊` speaker button.

---

## Voice Narration (Offline + Optional Gemini TTS Upgrade)

- Ships with 54 pre-baked `.m4a` voice clips in `audio/voice/` (numbers, story-framed Magic Gate prompts, and encouragement) plus automatic `speechSynthesis` fallback for dynamic prompts.
- To regenerate or upgrade the voice clips with **Gemini TTS (`Kore`)**, export `GEMINI_API_KEY` and run:
  ```zsh
  PYTHONDONTWRITEBYTECODE=1 python3 scripts/upgrade_voices_ai.py --provider gemini --pace 21
  ```

---

## Self-Host Privately on Cloudflare Workers (Optional)

Want to share your own private instance with family on phones/tablets with zero search-engine indexing and private play-log sync?

1. Create a Cloudflare Worker using `cloudflare/worker.js` and bind a KV namespace named `HOPPY_DATA`.
2. Add two Worker Secrets: `FAMILY_CODE` (passcode for family access) and `ADMIN_TOKEN` (bearer token for `/admin` logs and asset uploads).
3. Upload the static site and `.m4a` clips to KV:
   ```zsh
   HOPPY_BASE_URL="https://<your-worker>.workers.dev" HOPPY_ADMIN_TOKEN="<ADMIN_TOKEN>" python3 scripts/deploy_assets.py
   ```
4. Share `https://<your-worker>.workers.dev/?code=<FAMILY_CODE>` with family, and view progress reports at `/admin?token=<ADMIN_TOKEN>`.

---

## Private Grown-Up Corner & Play Telemetry

All educational details and logs stay hidden from the kid behind **⚙️** in the top-right corner (protected by a multiplication check):
- Edit **Kid Name** and **Skill Level (`Level 0: Count & Match` through `Level 8: Grade 2 Bridge`)**
- Toggle **Cozy Mode** (infinite forgiving hops, no Game Over) & **Voice**
- View **Private Skill Breakdown** (accuracy, average response time, tap-to-count usage per skill, and **Needs Extra Practice** facts)
- View **Recent Activity Log**, **Export Private Log JSON**, or **Copy Text Summary** to share privately!
- Includes `EduGames.Telemetry.configureRemoteSync({ endpointUrl, familyCode })` hook ready for private Cloudflare Workers hosting later.

---

## More Ideas & Environment Inventory

See **`CUSTOMIZATIONS_AND_GAME_IDEAS.md`** for a catalog of additional educational game ideas and a summary of local skills, plugins, and connectors.
