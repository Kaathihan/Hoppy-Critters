# Hoppy Critters! — Project Handoff

## 1. Goal
Build and maintain **Hoppy Critters!**, a private, offline-capable, browser-based educational arcade for a young pre-reader (approx. age 4–5) that feels like a playful toy—never like a school quiz or homework—while silently adapting math difficulty and logging private progress telemetry for family review.

- **Live URL**: Set `$HOPPY_BASE_URL` in `~/.hoppy-critters.env` (`https://<your-worker>.workers.dev`)
- **Local Launcher**: `Play Games.command` (opens `index.html` directly via `file://` in the default browser)

---

## 2. Requirements & Design Rules

### Core Experience ("Stealth Toy-First" Rules)
1. **Zero reading required**: The player does not read yet. Every prompt, gate, and minigame must be understandable via visuals, object counting (berries, dots, visual groups), and spoken audio cues.
2. **No "school" framing on kid screens**: Never display words like `Math`, `Quiz`, `Lesson`, `Level 1`, `Correct!`, or `Wrong!` in the child-facing UI. Frame everything as helping critters hop across paths, pop bubbles, or launch rockets.
3. **No harsh failure**: Wrong answers gently bump/wobble the critter or bubble and encourage another try—no buzzer, no "Game Over" math shaming.
4. **Reward loop**: Every solved gate/round awards coins/stars (`+3` to `+5`), feeding the **Prize Machine** (`15` coins for the first 3 hatches, `25` coins thereafter) to unlock **12 critters** and **4 worlds** (`meadow`, `candy`, `snow`, `space`).
5. **Silent adaptive curriculum (`js/core/curriculum.js`)**:
   - Tiers `0`–`8` (starts at Tier `0`: simple 1–3 visual counting; scales through counting, visual addition, visual subtraction, and mixed challenges).
   - Auto-promotes after `>= 5` recent attempts with `>= 85%` accuracy and `streak >= 4`; auto-demotes after `5` consecutive misses.
6. **Offline + Private Sync (`index.html`, `js/core/storage.js`, `js/core/telemetry.js`)**:
   - Must work offline over `file://` without a build step or ES modules (uses classic `<script defer>` tags).
   - When served over `http://` or `https://`, automatically syncs telemetry to `/api/log` and supports `?kid=<KidName>` URL parameters (no real names stored in repo).
7. **Privacy & No-Index**:
   - Hosted behind a family-code cookie gate (`FAMILY_CODE`) with `X-Robots-Tag: noindex, nofollow, noarchive` and disallow-all `/robots.txt`.
   - Separate `/admin` dashboard (sign in at `/admin/login`) protected by `ADMIN_TOKEN` for viewing family logs and exporting reports.

---

## 3. Architecture & File Map
- `index.html`, `css/styles.css` — Toy-first hub, `#prize-modal`, `#grownup-modal`, and canvas stage.
- `js/app.js` — Hub state, game switching, `?kid=` support, Prize Machine UI, Grown-Ups modal, `/api/log` sync wiring.
- `js/core/storage.js` — `STORAGE_KEY = 'sunny_sprout_arcade_v1'`, schema `version: 2`, v1-to-v2 migration (`normalizeProfile`), 12 critters, 4 worlds.
- `js/core/curriculum.js` — Tiers `0..8`, `tap_count` / `tap_add` / `tap_sub`, `buildVoiceInfo()`, adaptive promotion/demotion.
- `js/core/telemetry.js` — Rolling `profile.telemetryLog` (cap 300), `getSkillSummary`, `exportPrivateReport` (`schemaVersion: 2`), `flushRemote`, `flushBeacon`.
- `js/core/voice.js` — `CLIP_MANIFEST` (41 clips in `audio/voice/*.m4a`), sequential `.m4a` playback, `speechSynthesis` fallback, ducks BGM via `Audio.setDucking(true/false)`.
- `js/core/audio.js` — Web Audio procedural SFX & background music + `setDucking(active)`.
- `js/core/voxel3d.js`, `js/core/renderer_helpers.js` — Custom 3/4 isometric voxel-style HTML5 Canvas renderer (4 worlds, 12 critters).
- `js/games/crossy_math.js` — Main Crossy-style hopper with free lanes and a Magic Gate every ~7–8 rows.
- `js/games/bubble_math.js`, `js/games/rocket_hop.js` — Two companion minigames sharing the same curriculum and coin loop.
- `cloudflare/worker.js` — Cloudflare Worker `hoppy-critters` serving assets from KV `HOPPY_DATA`, cookie auth (`/auth/login`, `?code=`), `/api/log`, `/admin`, `/api/admin/logs`, `PUT /api/admin/asset`.
- `scripts/build_local_voices.py` — Generates macOS `say` (`Samantha`) + `afconvert` trimmed `.m4a` clips.
- `scripts/upgrade_voices_ai.py` / `scripts/upgrade_voices_gemini.py` — Upgrades `audio/voice/*.m4a` to Gemini 3.8 Flash TTS (`Kore` voice) via `generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent`.
- `scripts/deploy_assets.py` — Uploads all static assets (`54` files: HTML/CSS/JS + 41 `.m4a` clips) to Worker `PUT /api/admin/asset` into KV `HOPPY_DATA`.

---

## 4. Current State (Tested vs. Untested)

### Tested & Passing
- **v2 Unit Tests**: `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/unit/test_v2.js` → **9/9 suites pass** (covers storage migration, curriculum tiers 0–8, Story Gates, telemetry, voice manifest).
- **v2 E2E Browser Tests**: `PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py` → **6/6 flows pass** (`file://` mode in headless Chrome via CDP, 0 console errors).
- **Cute Story Gates (Levels 0–3), Voice Variations, Mastery Progression & Cosmetic Accessories (Local Complete)**:
  - Anti-repeat story rotation + new themes (`star`/⭐, `garden`/🌸, `dragon`/🐉) and celebration/ending variations (`story_total_now`, `story_still_left`, `celebrate_1..3`, `milestone_up`, `new_hat`).
  - Mastery promotion in `js/core/curriculum.js` now requires `>= 8` recent attempts at `>= 85%` accuracy with `streak >= 5` before advancing, triggering a celebratory milestone narration.
  - Added cosmetic critter accessories (`crown`, `wizard`, `sunglasses`, `party`, `bowtie`) in `js/core/storage.js`, `js/core/voxel3d.js`, `js/games/crossy_math.js`, and `js/app.js` (unlocked on 3-gate streaks or mastery milestones; tap the hub critter to swap styles).
  - Added Web Audio `AudioContext` + `decodeAudioData` seamless sequence scheduling in `js/core/voice.js` for `http:`/`https:` (eliminates iOS Safari mid-sentence `NotAllowedError` fallbacks and falls back cleanly to `speechSynthesis` on non-AAC browsers), while keeping `<audio>` fallback for `file://`.
  - All `64` of `64` voice clips in `audio/voice/` are now Gemini 3.8 Flash TTS (`Kore`), and all `celebrate_1..3`, `milestone_up`, and `new_hat` clips are active in `crossy_math.js`.

### Untested / Incomplete
- **Live Browser Playtest**: Spot-check `$HOPPY_BASE_URL/?code=$FAMILY_CODE&kid=Test` on iPhone Safari and Mac to confirm seamless lock/story audio and celebration lines.
- **Legacy v1 E2E Script**: `tests/e2e/run_e2e.py` is from v1 (replaced by `tests/e2e/run_e2e_v2.py`).

---

## 5. Known Bugs & Gaps
1. **Gemini Free Tier Rate & Daily Quota Limits**: `gemini-3.8-flash-tts` enforces `3 RPM` and a low daily RPD quota (~15–17 requests/day, resetting at midnight Pacific Time / 03:00 EST) on the free tier.

---

## 6. Decisions & Rejected Ideas
- **3/4 Isometric Canvas (`voxel3d.js`) over Unity WebGL**: Rejected Unity WebGL because of heavy bundle size, slow mobile/tablet load times, and harder offline `file://` execution. Custom Canvas loads instantaneously and works offline.
- **Pre-baked `.m4a` clips + `speechSynthesis` fallback over runtime TTS API calls**: Avoids latency, API key exposure in client JS, and offline breakage.
- **Cloudflare Worker + KV (`HOPPY_DATA`) over Cloudflare Pages / Workers Static Assets**: Allows cookie-based `FAMILY_CODE` gating on every HTML/JS/audio asset so the site is completely private and non-indexed.
- **No `ffmpeg` dependency**: Uses built-in macOS `afconvert` / `say` and Python stdlib (`urllib`, `json`, `wave`, `subprocess`) to avoid extra Homebrew installs.

---

## 7. Next Tasks (With Verification)

### Task 1: Finish Gemini 3.8 Flash TTS Voice Upgrade — DONE
- All 41 of 41 `.m4a` clips in `audio/voice/` are now upgraded to Gemini 3.8 Flash TTS (`Kore`) and verified with `test_v2.js` (`9/9`) and `run_e2e_v2.py` (`6/6`).

### Task 2: Deploy Updated Voice Assets to Cloudflare KV — DONE
- Uploaded all `54/54` assets (HTML/CSS/JS + 41 Gemini `Kore` `.m4a` clips) to `HOPPY_DATA` via `scripts/deploy_assets.py` (and later `67/67` with the 13 Story Gate clips).
- Spot-check recommended: open `$HOPPY_BASE_URL/?code=$FAMILY_CODE` in Chrome/Safari and listen through Tier 0–3.

### Task 3: Clean Up Legacy v1 Unit Tests — DONE
- Removed the 5 stale v1 unit tests (`test_core.js`, `test_crossy.js`, `test_hub.js`, `test_minigames.js`, `test_tier5_adversarial.js`). `tests/unit/test_v2.js` (`9/9`) and `tests/e2e/run_e2e_v2.py` (`6/6`) pass cleanly.

### Suggested Next Improvements
1. **Live audio & tablet/iPad Safari check**: Test `$HOPPY_BASE_URL/?code=$FAMILY_CODE` on iOS/iPadOS Safari (where audio unlock on first tap is strictest) and check `/admin` logs after a short play session.
2. **Preload / warm voice clips + audio-unlock polish**: Ensure first-tap audio unlock in `js/core/voice.js` pre-warms `welcome.m4a` and common number clips so there is zero pause between sequential clips on mobile.
3. **Real-kid playtest tuning**: Watch a kid play 5–10 minutes without coaching—if they still hesitate at Magic Gates or miss hops, tune lane speed / Magic Gate frequency in `js/games/crossy_math.js` or add visual finger-tap hints.
4. **Remove or archive `tests/e2e/run_e2e.py`**: Once confirmed unused, remove the remaining v1 E2E script (keep `tests/e2e/cdp_harness.py`, which `run_e2e_v2.py` uses).

---

## 8. Run, Deploy & Rollback

### Run Locally (Offline)
- Double-click `Play Games.command`, or run:
  ```zsh
  open index.html
  ```
- Optional local HTTP server for testing `/api/log` fallback behavior or Chrome without `file://` restrictions:
  ```zsh
  python3 -m http.server 8080
  ```

### Run Automated Tests
```zsh
jsc tests/unit/test_v2.js
PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py
```

### Deploy Assets (HTML / CSS / JS / Audio)
Requires `ADMIN_TOKEN` (stored as a Cloudflare Worker secret):
```zsh
ADMIN_TOKEN="<ADMIN_TOKEN>" python3 scripts/deploy_assets.py
```

### Deploy Worker Code (`cloudflare/worker.js`)
Use the Cloudflare MCP (`cloudflare_cloudflare` plugin) or Wrangler/API targeting:
- **Account ID**: `<CLOUDFLARE_ACCOUNT_ID>`
- **Worker Name**: `hoppy-critters`
- **KV Namespace**: `hoppy-critters-data` (`<KV_NAMESPACE_ID>`)
- **Required Secret Bindings**: `FAMILY_CODE`, `ADMIN_TOKEN`

### Rollback
- **Worker code**: Revert `cloudflare/worker.js` in git and redeploy the previous Worker version via Cloudflare Dashboard/MCP.
- **Static assets / Audio**: `git checkout <commit> -- index.html css js audio` and re-run `scripts/deploy_assets.py` (with user confirmation).
- **Stored KV / `localStorage` data**: Do **not** overwrite or clear `latest:*` / `log:*` KV keys or `sunny_sprout_arcade_v1` unless explicitly requested by the user.

---

## Update 2026-11-30: portable tests, CI, public demo
- Unit tests no longer hardcode `/Users/kaathihan/...`; run from the repo root with `node tests/run-node.js tests/unit/<file>.js` (jsc still works).
- E2E harness resolves the project root from its own path and accepts `CHROME_BIN` (verified with headless Chromium on Linux).
- `.github/workflows/ci.yml` runs unit + E2E on every push; `.github/workflows/pages.yml` publishes only `index.html`, `css/`, `js/`, `audio/` to GitHub Pages.
- On `*.github.io` the app skips `/api/log` remote sync (no backend there); self-hosted Worker deployments are unchanged.

---

## Update 2026-12-01 (evening): Admin Analytics, Notes, Weekly Rollups & Print View
- Added `GET/POST /api/admin/notes` (KV `note:*`), **Weekly Rollups** (`weeklyRollups` from `log:*`), **Skill-Level Struggle Analytics** (`Focus areas` banner + missed facts), and **Printable Progress Summary** (`GET /admin/print` + `@media print` CSS, 0 inline scripts / CSP-compliant) in `cloudflare/worker.js`.
- Added `wrangler.example.jsonc` template (zero real IDs).
- **Not yet deployed**: ask user before deploying updated `cloudflare/worker.js` to Cloudflare Workers.

---

## Update 2026-12-01: security hardening (Worker v2)
- **Auth:** session cookies are now `__Host-hoppy_auth` / `__Host-hoppy_admin` holding `v1.<expiry>.<HMAC>` tokens (signed with `FAMILY_CODE` / `ADMIN_TOKEN`; rotating a secret logs everyone out). Family sessions last 30 days, admin 12 hours. **Old cookies stop working after redeploy: family members enter the passcode once.**
- **Admin login moved** from `/admin?token=` (removed: leaked into history/logs) to a POST form at `/admin/login`. `Authorization: Bearer` still works for `scripts/deploy_assets.py`.
- **Rate limits (KV counters):** 10 wrong passcodes/tokens per IP per 15 min → 429; `/api/log` capped at 60 writes per IP per hour.
- **Headers on every response:** CSP (`script-src 'self'`, `frame-ancestors 'none'`, …), HSTS, X-Frame-Options, Permissions-Policy, COOP/CORP.
- **Fixed stored XSS** in the `/admin` dashboard (unescaped numeric telemetry fields) and asset uploads now ignore the client `Content-Type`.
- New optional var `DISABLE_MAGIC_LINK="true"` turns off `/?code=`.
- Tests: `cd tests/worker && npm ci && npm test` (12 security tests on workerd via Miniflare; run in CI).
- **Deployed (2026-12-01)**: Worker v2 (`cloudflare/worker.js`) deployed to Cloudflare Workers.

---

## Update 2026-12-01 (late): Collision, 3D Painter's-Order & Mobile Layout Fixes
- **`js/games/crossy_math.js`**: Tightened `bus` (`1.82`) & `bike` (`0.72`) collision bounds, fixed Magic Gate hop-duration backward-slide/sink (`player.hopDuration = HOP_DURATION * 1.4`), kept river-log drift during bounce-back (`if (!wasBouncing)` gate on `hop_landed`), and sorted river logs before same-row coins.
- **`js/core/voxel3d.js`**: Fixed painter's-order z-fighting on `drawVoxelVehicle` (chassis before front wheels, left-facing truck `cabX` before `bedX`, `halfSpan` taillight positioning), `drawVoxelDoorGate` (strict `+x` pillar → door → pillar order), and `drawVoxelCritter` (back-side wings, spines, and unicorn mane drawn before body/head).
- **`css/styles.css`**: Added `@media (max-width: 540px)` rules fixing mobile (`390x844`) hub card overflow, `.games-grid-v2` single-column stack, Grown-Up gate/select clipping, HUD heart wrapping, and Magic Gate overlay scrolling.
- **Verified**: `jsc tests/unit/test_v2.js` (9/9 suites), `PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py` (7/7 CDP E2E checks, 0 console errors), and mobile `390x844` layout (`scrollWidth === 390` across Hub, Grown-Up modal, and Crossy HUD).

---

## Update 2026-12-10: Roster Expansion, Coin Exploit Fix, Level 3–8 Voice Lines & Anti-Frustration
- **`js/core/storage.js` & `js/core/voxel3d.js`**: Expanded roster from `12` → `24` critters (added `axolotl`, `capybara`, `koala`, `otter`, `hedgehog`, `flamingo`, `bee`, `butterfly`, `narwhal`, `redpanda`, `tiger`, `phoenix`), worlds from `4` → `6` (`ocean`, `sunset`), hats/accessories from `6` → `12` (`flower`, `halo`, `pirate`, `headphones`, `astro`, `rainbow`), and added `6` hopping trails (`TRAIL_CATALOG`). Scaled `getNextPrizeCost()` (`15`/`25`/`35`/`45`) and preserved backward compatibility with `sunny_sprout_arcade_v1`.
- **`js/games/crossy_math.js`**: Capped free-lane coin pickups to `1` `🪙` per solved Magic Gate (`freeLaneCoinsSinceGate` resets only on gate solve, not death/respawn) to block die-to-farm exploits; added hopping trail particles and alternating hat/trail streak unlocks.
- **`js/core/curriculum.js`, `js/core/voice.js`, `scripts/build_local_voices.py`**: Enabled story themes across all Levels `0–8`, added `numberClips(0..99)` and `13` new `.m4a` voice clips (`num_30`–`num_90`, `missing_add_1`, `place_value_1`, `place_value_2`, `groups_1`, `groups_2`, `skip_next`) so Levels `3–8` speak with recorded `.m4a` clips (`10/13` Gemini `Kore`, `3/13` `Samantha` fallback). Lowered auto-demotion threshold from `5` → `3` consecutive misses to reduce frustration.
- **`index.html`, `css/styles.css`, `js/app.js`**: Added Hub hat/trail switcher pills (`cycle-hat-btn`, `cycle-trail-btn`) and expanded Sticker Shelf to `12` badges.
- **Verified**: `jsc tests/unit/test_v2.js` (9/9 suites, including 1,800-question Levels 0–8 `voiceClips` manifest check) and `PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py` (7/7 CDP E2E checks, 0 console errors).
- **Next for Claude Code**: Optionally upgrade the `3` `Samantha`-fallback clips (`num_80`, `missing_add_1`, `groups_2`) to Gemini `Kore` via `scripts/upgrade_voices_ai.py`, and monitor `/admin` telemetry as the player advances through Levels `3–8`.
