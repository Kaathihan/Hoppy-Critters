# Sunny Sprout Arcade — Family Guide, `/agy-customizations` Summary & Educational Game Ideas Catalog

> [!TIP]
> **Ready to Play Today — 100% Offline, $0, Zero Setup:**
> Your MacBook Air already runs **Sunny Sprout Arcade** right in Safari or Google Chrome—no Go, Node.js, internet connection, or paid API keys required. Double-click `index.html` (or `Play Games.command`) to start playing!

Welcome! This guide is written for **both audiences** helping a 6-year-old (Grade 1) learn and grow:
1. **Parents, Aunts, Uncles & Grown-Ups** — how to launch the 3 included games on a MacBook Air, how the gentle **8-Tier Adaptive Grading Engine** finds her starting level without stress, and **8 new Grade 1 → Grade 2 game ideas** you can pick from next.
2. **Developers & Antigravity Builders** — a complete, disk-verified inventory of everything discovered in `/agy-customizations` (**13 plugins**, **135 plugin skills/guides**, **2 global skills**, **14 active MCP servers** vs. **5 inactive/pending configs**), why offline HTML5 was chosen today, honest activation caveats for `agy-game-studio`, and transparent API/cost/runtime trade-offs for every future upgrade path.

---

## Quick Table of Contents

- [Part 1: Sunny Sprout Arcade — Included Games & 8-Tier Adaptive Engine](#part-1-sunny-sprout-arcade--included-games--8-tier-adaptive-engine)
  - [How to Play Offline on MacBook Air](#how-to-play-offline-on-macbook-air)
  - [The 3 Included Playable Games](#the-3-included-playable-games)
  - [The 8-Tier Placement & Adaptive Grading Engine](#the-8-tier-placement--adaptive-grading-engine)
  - [The Grown-Up Corner & Progress Backups](#the-grown-up-corner--progress-backups)
- [Part 2: What `/agy-customizations` Is & Verified Environment Inventory](#part-2-what-agy-customizations-is--verified-environment-inventory)
  - [Verified Inventory of All 13 Installed Plugins](#verified-inventory-of-all-13-installed-plugins)
  - [Global User Skills & MCP Connector Status](#global-user-skills--mcp-connector-status)
  - [Why Offline HTML5 / Canvas 2D / Web Audio Was Chosen Today](#why-offline-html5--canvas-2d--web-audio-was-chosen-today)
  - [Optional: How to Activate `agy-game-studio` Later (With Honest Caveats)](#optional-how-to-activate-agy-game-studio-later-with-honest-caveats)
- [Part 3: Educational Game Ideas & Options Catalog (8 Additional Grade 1 → Grade 2 Concepts)](#part-3-educational-game-ideas--options-catalog-8-additional-grade-1--grade-2-concepts)
  - [1. Clockwork Bakery (Time-Telling & Daily Routines)](#1-clockwork-bakery-time-telling--daily-routines)
  - [2. Coin Piggy Market (Money, Counting & Making Change)](#2-coin-piggy-market-money-counting--making-change)
  - [3. Shape Builder Bridge (2D/3D Geometry, Attributes & Fractions)](#3-shape-builder-bridge-2d3d-geometry-attributes--fractions)
  - [4. Code-a-Caterpillar (Early Coding Logic, Sequencing & Debugging)](#4-code-a-caterpillar-early-coding-logic-sequencing--debugging)
  - [5. Story Echo Buddy (Read-Aloud Phonics, Sight Words & Interactive Mad-Libs)](#5-story-echo-buddy-read-aloud-phonics-sight-words--interactive-mad-libs)
  - [6. Wonder World Explorer (Immersive Scavenger Hunts & World Math)](#6-wonder-world-explorer-immersive-scavenger-hunts--world-math)
  - [7. Fraction Pizza & Picnic Party (Fair Shares & Early Fractions)](#7-fraction-pizza--picnic-party-fair-shares--early-fractions)
  - [8. Family Arcade Sync & Grown-Up Progress Sheet (Platform & Mastery Option)](#8-family-arcade-sync--grown-up-progress-sheet-platform--mastery-option)
- [Part 4: Future Upgrade & Trade-Off Comparison Matrix](#part-4-future-upgrade--trade-off-comparison-matrix)

---

## Part 1: Sunny Sprout Arcade — Included Games & 8-Tier Adaptive Engine

### How to Play Offline on MacBook Air

Sunny Sprout Arcade is packaged as a zero-install HTML5 web application using classic `<script defer src="...">` scripts under a single `window.EduGames` namespace—with **no** `<script type="module">`, **no** `import`/`export` syntax, and **no** `fetch()` calls for local assets. That means Safari and Google Chrome run it with zero `file://` CORS errors, even with Wi-Fi turned completely off.

- **Option A — Zero-Step Finder Launch (`file://`):**
  Open `/Users/kaathihan/Documents/Games/` in Finder and double-click **`index.html`**.
- **Option B — 1-Click Local Web Server:**
  Double-click **`Play Games.command`**, which starts Python 3's built-in local HTTP server (`python3 -m http.server`) and opens the arcade in your browser.
- **Automatic Local Save (`sunny_sprout_arcade_v1`):**
  Progress, stars, unlocked critters, tier stats, and tricky-fact review queues save automatically in `window.localStorage` under the key **`sunny_sprout_arcade_v1`** (with an automatic in-memory fallback if storage is restricted, plus JSON backup export/import inside the Grown-Up Corner).

> [!NOTE]
> **Tip for First-Time Play:** Sound effects and soft marimba/chiptune background music unlock automatically on her first click or keypress, and there is always a prominent **Mute** button and a **Cozy Practice Mode** toggle on the hub.

---

### The 3 Included Playable Games

All three games share one unified **Critter Wardrobe**, **Star Counter**, and **8-Tier Adaptive Engine**, rendered on a crisp high-DPI `1280x720` Canvas 2D stage with 60 TPS fixed-step physics and synthesized Web Audio sound effects.

#### 1. Critter Crossy Math *(Flagship Crossy Road-Style Game)*
- **What Happens:** Guide your critter across colorful 2.5D meadow, country road, and river lanes while math puzzles control when it is safe to cross and which gates open!
- **Two Interlocking Math Mechanics:**
  1. **Math Traffic & River Crossing Signals:** Before crossing busy car roads or wide rivers, a friendly math prompt appears. Choosing the right answer flips traffic lights red to stop cars or raises a safe **lily-pad bridge** across the water.
  2. **3-Door Math Gates:** Periodic hedge and castle gates block the path with **3 labeled doors**. Pick the door matching the answer to swing it open for bonus Stars and a safe meadow checkpoint!
- **Gentle, Kid-Friendly Failure Handling:** Stepping onto a wrong door or bumping a car never shows scary "Game Over" screens—your critter does a cute cartoon **bounce-back** to the safe grass, flashes a **visual dot/fruit counting helper** to teach *why*, and either deducts one forgiving Arcade heart or lets her keep trying endlessly in **Cozy Practice Mode**.
- **Controls (Kid-Friendly on MacBook Air):**
  - **Keyboard:** `Arrow` keys or `WASD` to hop, `1` / `2` / `3` keys to pick math doors/signals, `Space` to confirm/hop forward.
  - **Trackpad / Mouse:** Clickable large answer cards, an on-screen directional pad, or click directly on lanes.
- **Unlockable Critters:** Spend earned Stars in the Critter Wardrobe to unlock all **5 animated critters** (**Bunny**, **Ducky**, **Foxy**, **Dino**, and **Unicorn**), each drawn with procedural squash-and-stretch animations and confetti celebrations.

#### 2. Bubble Pop Math *(Companion Mini-Game 1)*
- **What Happens:** A calm, sunny pond filled with floating pastel bubbles carrying numbers and math expressions.
- **Core Loop:** Read the target sum or number bond at the top of the pond and pop the matching floating bubbles before they drift away. Designed specifically for **untimed, low-stress mental-math fluency** and quick number-bond recognition.
- **Shared Rewards:** Every correct pop earns Stars toward critter unlocks and feeds directly into her adaptive tier mastery.

#### 3. Rocket Pattern & Word Hop *(Companion Mini-Game 2)*
- **What Happens:** Fuel a Moon Rocket by hopping through pattern and early-literacy challenges!
- **Core Loop:** Completes **number & shape sequences**, **skip-counting patterns** (by 2s, 5s, 10s), and **Grade 1 phonics & sight-word prompts** (powered by `EduGames.Curriculum.generatePatternOrWordQuestion(tier)`), giving her a refreshing break from pure arithmetic while keeping her learning streak alive.

---

### The 8-Tier Placement & Adaptive Grading Engine

To grade her starting level accurately and help her grow smoothly from early Grade 1 into Grade 2 concepts, Sunny Sprout Arcade uses an **8-Tier Curriculum Engine** (`js/core/curriculum.js`):

| Tier | Badge Name | Grade Band | Focus & Skills Practiced | Visual Helper Defaults |
|---|---|---|---|---|
| **1** | **Seedling** | K / Early G1 | Counting & addition within `5` (`1+2`, `3+2`) | Visual dots **always shown** |
| **2** | **Sprout** | Early Grade 1 | Addition within `10` (`4+5`, `6+2`) | Toggleable dots / ten-frame |
| **3** | **Hopper** | Mid Grade 1 | Subtraction within `10` (`8-3`, `9-4`) | Visual scaffolding on misses |
| **4** | **Runner** | Core Grade 1 | Mixed `+` and `-` within `10` & doubles (`4+4`, `5+5`) | Visual scaffolding on misses |
| **5** | **Explorer** | Solid Grade 1 | Addition within `20` & make-10 strategies (`8+5`, `7+6`) | Ten-frame scaffolding on misses |
| **6** | **Champion** | Late Grade 1 | Subtraction within `20` & missing addends (`5 + ? = 12`) | Ten-frame scaffolding on misses |
| **7** | **Rocket** | G1 → G2 Bridge | Skip-counting, tens/ones place value, 2-digit `±` 1-digit (no regrouping) | Place-value / group helpers |
| **8** | **Trailblazer** | Grade 2 Bridge | 2-digit `±` with simple regrouping & intro equal groups | Equal-group visual helpers |

#### How Grading & Adaptation Work Behind the Scenes

1. **Placement Adventure (Starting Level Check):**
   A quick **6–7 step adaptive staircase** (`maxSteps: 7`, starting at Tier 2) adjusts up or down after each answer to recommend a comfortable starting tier from **Tier 1 to Tier 6**. It is both **skippable** (defaults safely to Tier 2) and **re-runnable** anytime from the hub.
2. **Smart Promotion (`>= 85%` + `>= 4` Streak):**
   She advances to the next tier (up to **Tier 8**) only when she shows real fluency—not lucky guesses: her rolling window of up to **10 recent answers** must reach **`>= 85%` accuracy** (at least 8 correct on `>= 7` attempts) **and** a current streak of **`>= 4` in a row**.
3. **2-Miss Visual Scaffolding & Spaced Review Queue:**
   Missing 2 questions in a row never punishes her—instead, the engine turns on **dot / ten-frame visual helpers** (`showVisualHint: true`) and adds the missed fact into a gentle **`reviewQueue`**. A tricky fact stays in spaced review until she answers it correctly **2 times in a row**.
4. **No-Shame Step-Back Guard:**
   She is never dropped down a tier for one or two mistakes. Only after **`5` consecutive misses** (when above Tier 1) does the engine quietly step back one tier so frustration stays near zero.

---

### The Grown-Up Corner & Progress Backups

From the main hub, adults can open the **Grown-Up Corner** behind a simple parent gate to:
- View **per-tier accuracy and streaks** (`tierStats`) across Tiers 1–8.
- Inspect the **tricky facts list** (`reviewQueue`) to see which math facts she is practicing.
- Toggle **Cozy Practice Mode** (no hearts lost, untimed exploration) or **Mute Audio / BGM**.
- **Manually override her tier** (`1–8`) if you want to lock in a specific school topic.
- **Export / Import JSON Backups** of `sunny_sprout_arcade_v1` (great before clearing browser data or moving to another Mac) or reset progress for a fresh start.

---

## Part 2: What `/agy-customizations` Is & Verified Environment Inventory

In Antigravity, **`/agy-customizations`** refers to Antigravity's **Customizations** system—the installed plugins (`~/.gemini/config/plugins/`), global user skills (`~/.agents/skills/`), and MCP connectors—rather than a literal directory at `/agy-customizations` on disk (checking `/agy-customizations` on the root filesystem returns `No such file or directory`).

An independent disk inspection of this MacBook Air verified:
- **13 installed plugins** under `/Users/kaathihan/.gemini/config/plugins/`
- **102 top-level plugin skill directories** + **33 indexed Unity skill guides** in `references/` = **135 total plugin skills/guides**
- **2 global user skills** under `/Users/kaathihan/.agents/skills/` (`gepeto`, `pinokio`)
- **14 active MCP servers** currently exposed in the runtime vs. **5 inactive/pending MCP configurations**

> [!NOTE]
> **Security & Privacy Note:** Every count and path below was verified directly from `plugin.json`, `SKILL.md`, `README.md`, and `mcp_config.json` / `mcp.json` manifests. No `auth.json`, API keys, OAuth tokens, or credential files were read or disclosed.

### Verified Inventory of All 13 Installed Plugins

| # | Plugin Directory | Display Name & Version | Exact Skill Count & Names | MCP Config Status |
|---|---|---|---|---|
| 1 | `agy-game-studio` | `Game Dev Studio` `0.4.0` *(git `69822f6`)* | **9**: `ebitengineer`, `game-design`, `game-dev-studio`, `lyria`, `nano-banana`, `procedural-music`, `procedural-sfx`, `sprite-design`, `vibe-game-developer` | `game-studio` (`command: "node"`, `args: ["scripts/run-mcp.mjs"]`, 10 Go MCP tools) — **Inactive** |
| 2 | `cloudflare` | `Cloudflare` `1.0.4-agy.b60dbb07` | **24**: `agents-sdk`, `artifacts`, `basin`, `cf-cli`, `cloudflare`, `cloudflare-app-bootstrap`, `cloudflare-email-service`, `cloudflare-one`, `cloudflare-one-migrations`, `durable-objects`, `flagship`, `frameworks-on-cloudflare`, `gateway-workers`, `k2`, `nextjs-on-cloudflare`, `sandbox-migrate-to-next`, `sandbox-next`, `sandbox-stable`, `turnstile-spin`, `web-perf`, `workers-best-practices`, `workers-development`, `workers-profiling`, `wrangler` *(+ `rules/workers.md`)* | `cloudflare` (`https://mcp.cloudflare.com/mcp`) — **Active** (`cloudflare_cloudflare`) |
| 3 | `data-agent-kit-plugin` | `Data Agent Kit` `1.3.0` | **41** *(listed in full below)* | **15** `dak-*` configs: **12 Active**, **3 Inactive** (`$GCP_REGION` unset) |
| 4 | `gemini-api` | `Gemini API` `2.9.0` | **5**: `gemini-api-cli`, `gemini-api-dev`, `gemini-live-api-dev`, `gemini-omni-flash-api`, `genie-4-live-world` | `gemini-api-docs` (`https://gemini-api-docs-mcp.dev`) — **Active** (`gemini-api_gemini-api-docs`) |
| 5 | `unity` | `Unity` `0.1.10-beta` | **1** top-level (`using-unity`) indexing **33** skills in `references/` *(34 guides total)* | None |
| 6 | `google-cloud-developer` | `Google Cloud Developer` `1.1.20` | **5**: `finding-google-skills`, `gcloud`, `google-cloud-recipe-auth`, `google-cloud-recipe-onboarding`, `retrieving-developer-knowledge` *(+ `rules/google-cloud-discovery.md`)* | `developer-knowledge` (`https://developerknowledge.googleapis.com/mcp`) — **Inactive** |
| 7 | `google-antigravity-sdk` | `Google Antigravity SDK` `0.0.9` | **1**: `google-antigravity-sdk` | None |
| 8 | `invideo` | `invideo` `0.1.5` | **11**: `higgsfield-to-invideo`, `hyperframes-to-invideo`, `invideo`, `invideo-generate`, `invideo-media`, `invideo-pipeline`, `invideo-timeline`, `magnific-to-invideo`, `openedit-to-invideo`, `remotion-to-invideo`, `runway-to-invideo` | None *(CLI-driven via `invideo` CLI; requires invideo account & credits)* |
| 9 | `gcalendar` | `Google Calendar` `0.0.8` | **1**: `gcalendar` | None |
| 10 | `gdocs` | `Google Docs` `0.0.9` | **1**: `gdocs` | None |
| 11 | `gdrive` | `Google Drive` `0.0.11` | **1**: `gdrive` *(+ `drive` context provider)* | None |
| 12 | `gsheets` | `Google Sheets` `0.0.8` | **1**: `gsheets` | None |
| 13 | `gslides` | `Google Slides` `0.0.8` | **1**: `gslides` | None |

<details>
<summary>Expand full skill &amp; tool lists for <code>agy-game-studio</code>, <code>data-agent-kit-plugin</code> (41 skills), and <code>unity</code> (33 indexed skills)</summary>

- **`agy-game-studio` Go MCP Server (`mcp/server.go:156-204`, 10 tools):**
  `sound_presets`, `music_synthesize`, `music_validate`, `sfx_synthesize`, `sprite_inspect`, `sprite_compile`, `sprite_normalize`, `sprite_extract_palette`, `image_generate`, `music_generate`.
- **`data-agent-kit-plugin` (41 skills):**
  `accidental-data-loss-prevention`, `bigquery-ai-ml`, `bigquery-bigframes`, `bigquery-data-transfer-service`, `bigquery-graph-author`, `bigquery-graph-query`, `bigquery-observability`, `bigquery-optimization`, `bigquery-troubleshooting`, `bigtable-basics`, `building-data-apps`, `cloud-databases-onboarding`, `curate-context`, `dak-setup`, `data-autocleaning`, `dataform-bigquery`, `dbt-bigquery`, `discover-assets`, `enforcing-resource-attribution`, `federate-lakehouse-catalog`, `gcp-composer-troubleshooting`, `gcp-data-pipelines`, `gcp-dataflow`, `gcp-managed-airflow-dag-authoring`, `gcp-managed-airflow-migrations`, `gcp-managed-airflow-recommendations`, `gcp-managed-spark-upgrades`, `gcp-pipeline-orchestration`, `gcp-pipeline-resource-provisioning`, `gcp-spark`, `gcp-spark-observability`, `gcp-spark-troubleshooting`, `gcs-security-assessment`, `google-cloud-storage-basics`, `google-cloud-storage-bucket-architect`, `google-cloud-storage-fuse`, `managing-python-dependencies`, `ml-best-practices`, `notebook-guidance`, `resolving-mcp-region-configs`, `schema-mapping`.
- **`unity` (`using-unity/references/`, 33 skills):**
  - *2D / Sprites / Tilemaps (6):* `configure-2d-pixel-perfect`, `create-2d-physics`, `create-tile-palette-or-rule-tiles`, `manage-sprite-atlas`, `sprite-editor`, `sprite-segment-3x3grid`
  - *Gameplay / UI / Audio / Localization (7):* `craft-game-floors`, `create-ui`, `initialize-ai-navigation`, `localize-unity-project`, `optimize-audio`, `optimize-text-mesh-pro`, `route-audio-to-mixer-groups`
  - *Rendering / 3D / Shaders / XR (7):* `create-xr`, `fix-3d-physics-collisions`, `import-and-optimize-cad-models`, `migrate-birp-to-urp`, `shader-graph-create-custom-node`, `urp-postprocessing`, `validate-urp-render-graph-renderer-feature`
  - *Multiplayer / Live Services / Monetization / Telemetry (6):* `build-live-game`, `build-multiplayer-game`, `implement-in-app-purchases`, `instrument-game-telemetry`, `levelplay-unity-integration`, `setup-vivox-voice-chat`
  - *Project / Editor Tooling / CLI / Web Builds (7):* `build-gtk`, `generate-editor-search-query`, `new-unity-project`, `optimize-web`, `unity-cli`, `unity-package-management`, `unity-pipeline`

</details>

---

### Global User Skills & MCP Connector Status

- **Global User Skills (`/Users/kaathihan/.agents/skills/`, 2 skills):**
  - **`gepeto`** — Guide for building 1-click Pinokio launchers and apps with launchers built-in.
  - **`pinokio`** — Runtime control of Pinokio apps via `pterm` (`pterm search`, `pterm run`, `pterm open`, etc.).
- **Active MCP Connectors (14 total):**
  - `cloudflare_cloudflare` (`docs`, `search`, `execute`, `whoami`, `submit_feedback`)
  - `gemini-api_gemini-api-docs` (`gemini_get_doc`, `gemini_search_docs`)
  - **12 active `dak-*` servers:** `dak-alloydb`, `dak-bigquery`, `dak-bigtable`, `dak-bigtable-data`, `dak-cloudsql`, `dak-data-agent-kit`, `dak-firestore`, `dak-gcs`, `dak-kc`, `dak-notebook`, `dak-spanner`, `dak-spark`
- **Inactive / Pending MCP Configurations (5 total):**
  - `game-studio` (`agy-game-studio`) — requires `go` (`1.26+`), `node`, Antigravity reload, plus the checkout caveat noted below.
  - `developer-knowledge` (`google-cloud-developer`) — configured for Google Developer Knowledge API (`google_credentials`), not currently active in runtime.
  - `dak-dataform`, `dak-composer`, `dak-dataflow` (`data-agent-kit-plugin`) — regional endpoints containing literal `$GCP_REGION` placeholders until `/dak-setup` configures a region.

---

### Why Offline HTML5 / Canvas 2D / Web Audio Was Chosen Today

Checking the local MacBook Air developer toolchain on `PATH` revealed:
- **Present:** `python3` (`/opt/homebrew/bin/python3`, **Python 3.14.6**), `brew` (`/opt/homebrew/bin/brew`), `curl` (`/usr/bin/curl`), plus built-in macOS browsers (Safari / Chrome).
- **Missing:** `go`, `node`, `npm`, `npx`, and `gcloud` are **not installed** on `PATH`.

Because **`agy-game-studio`** requires **Go 1.26+** (`mcp/go.mod` declares `go 1.26`) to compile its Go MCP server and build Ebitengine games to WebAssembly (`GOOS=js GOARCH=wasm`), and requires **`node`** for `mcp_config.json` and `./scripts/check_env.sh`, it could not run out of the box without installing extra developer runtimes first.

By contrast, building **Sunny Sprout Arcade** in **100% offline HTML5 + Canvas 2D + Web Audio**:
- Launches in **one double-click** from Finder (`index.html` or `Play Games.command`).
- Requires **zero Homebrew installs, zero internet, and zero API keys**.
- Delivers 60 FPS animations, responsive trackpad/keyboard controls, procedural audio, and persistent `localStorage` grading immediately.

---

### Optional: How to Activate `agy-game-studio` Later (With Honest Caveats)

If you ever want to unlock **Game Dev Studio** (`agy-game-studio` v0.4.0) to build Go/Ebitengine WASM games, procedural `.sfx`/`.music`/`.sprite` packs, or `/playtest` DVR debugging:

1. **Install Go (1.26+) and Node.js via Homebrew:**
   ```bash
   brew install go node
   ```
2. **Restart Antigravity & Check Customizations:**
   Restart Antigravity so it discovers `~/.gemini/config/plugins/agy-game-studio`, then open **Customizations -> Installed** and confirm **Game Dev Studio** is enabled.
3. **Run the Environment Check:**
   ```bash
   cd ~/.gemini/config/plugins/agy-game-studio
   ./scripts/check_env.sh
   ```
   This verifies `go`, `wasm_exec.js`, `node`, and optional AI credentials.
4. **Honest Caveat in Commit `69822f6` (`mcp_client.mjs` Missing on Disk):**
   In this cloned `v0.4.0` checkout (`69822f6`), `scripts/run-mcp.mjs` line 17 imports `../server/services/mcp_client.mjs`, **which does not exist on disk** (`server/services/` currently contains only `wasm-builder.mjs`). As a result, even after installing `go` and `node`, starting the `game-studio` MCP server through `scripts/run-mcp.mjs` will fail with `ERR_MODULE_NOT_FOUND` unless you either:
   - `git pull` an upstream fix once `mcp_client.mjs` is added, **or**
   - Compile the Go MCP binary directly (`cd ~/.gemini/config/plugins/agy-game-studio/mcp && go build -o game-studio-mcp .`) and point `mcp_config.json` to that binary.
5. **Optional Credentials for AI Art & Music (`nano-banana` & `lyria`):**
   - Procedural tools (`sprite_compile`, `sfx_synthesize`, `music_synthesize`, `music_validate`, `sprite_normalize`) and Ebitengine WASM builds work **offline at $0** once Go is installed.
   - AI generators (`image_generate` via Nano Banana and `music_generate` via Lyria) require either a **`GEMINI_API_KEY`** / **`GOOGLE_API_KEY`** or **Vertex AI / Gemini Enterprise ADC** (`gcloud auth application-default login` with `GOOGLE_CLOUD_PROJECT` and `GOOGLE_CLOUD_LOCATION="global"`).

---

## Part 3: Educational Game Ideas & Options Catalog (8 Additional Grade 1 → Grade 2 Concepts)

All 8 concepts below are tailored for a 6-year-old playing on a MacBook Air and plug cleanly into Sunny Sprout Arcade's **8-Tier Adaptive Engine** and shared Star/Critter rewards.

### 1. Clockwork Bakery *(Time-Telling & Daily Routines)*
- **Hook:** Run a cozy critter bakery where setting analog and digital clocks pulls warm muffins out of the oven right on time!
- **Core Gameplay Loop:** Woodland customers place timed orders (*"Fox wants blueberry scones at 3:30!"*). Drag the friendly hour and minute hands on an oversized analog clock—or pick the matching digital card—then press the bakery bell to serve.
- **MacBook Air Controls:** Trackpad click/drag on clock hands, `←`/`→` arrows to step by 30 or 5 minutes, `1`–`3` keys in card mode, `Space`/`Enter` to ring the bell.
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Telling and writing time to the **hour** (`3:00`) and **half-hour** (`3:30`) on analog and digital clocks; distinguishing the short hour hand from the long minute hand.
  - *Grade 2 Bridge:* Quarter-hours (`:15`, `:45`), 5-minute intervals, and simple elapsed time (*"Bake for 30 minutes after 2:00"*).
- **Adaptive Engine Hook:** Tiers 1–3 practice whole hours with color-coded hands; Tiers 4–5 introduce half-hours; Tier 6 mixes `:00` and `:30`; Tiers 7–8 unlock quarter-hours, 5-minute ticks, and elapsed-time orders.
- **Relevant Discovered Plugins/Skills:** Offline HTML5 Canvas 2D today; or `agy-game-studio` (`sprite-design` for bakery props, `procedural-sfx` for oven *ding!* cues, `nano-banana` for cozy animal portraits).
- **Cost / Offline / Runtime Trade-Offs:** HTML5 is **100% offline and $0**. Using `agy-game-studio` requires `go` + `node` (`procedural-sfx` stays $0 offline, while `nano-banana` customer art uses a paid/keyed Gemini or Vertex AI call only during asset baking).

### 2. Coin Piggy Market *(Money, Counting & Making Change)*
- **Hook:** Shop at a whimsical forest stall where counting pennies, nickels, dimes, and quarters buys silly hats and stickers for her critter!
- **Core Gameplay Loop:** A market item appears with a price tag (*"Star Sunglasses — 17¢"*). Click or drag coins into the piggy counter until the total matches the tag, then click **Pay!**. Later tiers challenge her to use the *fewest coins* or calculate change back.
- **MacBook Air Controls:** Trackpad click/drag on oversized coins, keys `1`–`4` to drop 1¢/5¢/10¢/25¢ coins, `Backspace` to return a coin, `Enter` to pay.
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Identifying coins (1¢, 5¢, 10¢, 25¢) and skip-counting by 1s, 5s, and 10s up to 30¢–50¢.
  - *Grade 2 Bridge:* Mixed coin totals up to `$1.00`, making the same amount two ways, and simple change subtraction.
- **Adaptive Engine Hook:** Tiers 1–2 use pennies & nickels (`<= 15¢`) with live dot-value counters; Tiers 3–4 add dimes (`<= 30¢`); Tiers 5–6 introduce quarters (`<= 50¢`); Tiers 7–8 go up to `99¢` and *"change from 50¢"*. Rewards sync into `EduGames.Storage` wardrobe items.
- **Relevant Discovered Plugins/Skills:** Offline HTML5 + `EduGames.Storage`; optionally `agy-game-studio` (`sprite-design` for crisp coins/hats, `lyria` for cheerful acoustic market music).
- **Cost / Offline / Runtime Trade-Offs:** HTML5 is **100% offline and $0**. Pre-baking a `.wav` loop with `lyria` requires `go` + `node` + Gemini/Vertex credentials once at build time, then plays offline forever.

### 3. Shape Builder Bridge *(2D/3D Geometry, Attributes & Fractions)*
- **Hook:** Snap triangles, squares, and hexagons together like wooden tangrams to build bridges so friendly ants can carry picnic berries across a canyon!
- **Core Gameplay Loop:** A bridge blueprint displays either a missing tangram silhouette or a clue (*"Pick the shape with 3 sides and 3 corners!"*). Click, rotate, and magnet-snap shapes into place; once complete, tiny ants march across!
- **MacBook Air Controls:** Trackpad click-to-place or drag with generous magnetic snapping, `R` (or rotate button) to turn pieces, `1`–`3` for attribute clues.
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Defining shape attributes (sides, corners/vertices), composing composite shapes, and partitioning rectangles/circles into **halves** and **quarters**.
  - *Grade 2 Bridge:* Pentagons, hexagons, 3D solids (cubes, cones, cylinders), thirds, and lines of symmetry.
- **Adaptive Engine Hook:** Tiers 1–3 match basic shapes & count sides; Tiers 4–6 build composite tangrams and halves/quarters; Tiers 7–8 add rotated tangrams, thirds, and 3D shape faces.
- **Relevant Discovered Plugins/Skills:** Offline HTML5 Canvas 2D; `agy-game-studio` (`ebitengineer` for crisp `GeoM` transforms, `sprite-design` `.sprite` SDF geometry); or `unity` (`create-2d-physics`, `craft-game-floors`) if ever expanded into a true physics bridge simulator.
- **Cost / Offline / Runtime Trade-Offs:** HTML5 Canvas 2D is **$0 and instant**. `unity` unlocks real rigid-body bridge physics and iPad builds, but requires installing the multi-GB Unity Editor and C# toolchain—unnecessary for a lightweight MacBook Air game.

### 4. Code-a-Caterpillar *(Early Coding Logic, Sequencing & Debugging)*
- **Hook:** Program a hungry caterpillar across a garden grid using arrow tiles (`Forward`, `Turn Left`, `Turn Right`, `Repeat`) to reach strawberries while dodging puddles!
- **Core Gameplay Loop:** Queue big visual command cards into a tray and press **Go!** to watch the caterpillar step tile-by-tile. If it bumps a puddle or stops short, the mistaken command card glows softly so she can *debug* it and try again.
- **MacBook Air Controls:** Trackpad click on arrow cards (`↑`, `↶`, `↷`, `×2 Loop`), drag to reorder, `Space` to run/pause, `R` to reset.
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Step-by-step sequencing, spatial orientation (left vs. right from the caterpillar's view), counting steps, and calm debugging.
  - *Grade 2 Bridge:* `Repeat N times` loops, simple `If mud, jump!` rules, and shortest-path thinking.
- **Adaptive Engine Hook:** Tiers 1–2 use compass arrows (`N/S/E/W`) on `4x4` grids; Tiers 3–5 switch to relative `Forward`/`Turn` on `5x5` grids; Tiers 6–8 introduce "Fix 1 bug!" puzzles and `Repeat (x2/x3)` loops.
- **Relevant Discovered Plugins/Skills:** Offline HTML5 Canvas 2D; optionally `agy-game-studio` (`procedural-music` for playful step ticks, `game-dev-studio` 10-second DVR rewind to inspect paths).
- **Cost / Offline / Runtime Trade-Offs:** HTML5 is **100% offline and $0**. `agy-game-studio` adds `go` + `node` setup while keeping final WASM gameplay 100% offline.

### 5. Story Echo Buddy *(Read-Aloud Phonics, Sight Words & Interactive Mad-Libs)*
- **Hook:** Co-create silly illustrated afternoon stories where picking or reading Grade 1 sight words unlocks the next animated page!
- **Core Gameplay Loop:**
  - *Offline Card Mode:* Choose 1 of 3 phonics or sight-word cards (`sh-ip`, `ch-at`, `because`, `friend`) to complete a funny sentence; the storybook scene animates with chimes.
  - *Optional Live Voice Mode:* Using a MacBook Air microphone, an AI reading buddy listens as she reads the sentence aloud, cheers her on, and gives gentle phonics hints when stuck.
- **MacBook Air Controls:** Trackpad click on big word cards, `1`–`3` keys, or (in Live Voice mode) a big **Hold to Read Aloud** button (`Space`).
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Short/long vowels, consonant digraphs (`sh`, `ch`, `th`, `wh`), Grade 1 Dolch sight words, and sentence comprehension.
  - *Grade 2 Bridge:* Vowel teams (`oa`, `ee`, `ai`), multi-syllable decoding, and 3-sentence story sequencing.
- **Adaptive Engine Hook:** Extends `generatePatternOrWordQuestion(tier)` into a full Literacy Ladder (Tiers 1–2: CVC words with picture cues; Tiers 3–4: blends & digraphs; Tiers 5–6: silent-e & Grade 1 sight words; Tiers 7–8: compound words & reading comprehension).
- **Relevant Discovered Plugins/Skills:** `gemini-api` (`gemini-live-api-dev` with `gemini-3.8-live` & `gemini-3.5-transcribe-live`; `gemini-api-dev` with `gemini-3.8-flash-tts` narration & `gemini-nano-banana-2.1` illustrations); `agy-game-studio` (`nano-banana` for pre-baked offline story art).
- **Cost / Offline / Runtime Trade-Offs:**
  - *Offline Card Mode:* **$0, 100% offline, zero microphone or privacy setup.**
  - *Live Voice Mode (`gemini-live-api-dev`):* Requires internet, `GEMINI_API_KEY`, microphone permission, and a **backend server minting short-lived ephemeral tokens** (never ship `GEMINI_API_KEY` inside browser HTML/JS). Live sessions also enforce one primary response modality (`TEXT` **or** `AUDIO`, not both) and session caps without compression (`15 min` audio-only, `2 min` audio+video, `~10 min` connection lifetime).

### 6. Wonder World Explorer *(Immersive Scavenger Hunts & World Math)*
- **Hook:** Explore an enchanted meadow, coral reef, or dinosaur valley and hunt for math clues hidden right inside the scenery!
- **Core Gameplay Loop:**
  - *Baked-Panorama Mode (Offline):* Walk through wide `4:1` illustrated parallax worlds; clicking glowing fireflies or seashells pops up math riddles (*"Find 2 groups of 4 shells!"*).
  - *Experimental Live World Mode (`genie-4-live-world`):* Stream a live `720p` `24 fps` interactive 3D world over WebRTC where arrow keys steer through a real-time AI-generated candy forest for 60-second scavenger quests.
- **MacBook Air Controls:** `Arrow` keys / `WASD` to explore, Trackpad click to inspect glowing objects, `1`–`3` to answer riddles.
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Real-world counting, comparing quantities (`more` / `fewer`), spatial words (`above`, `behind`, `between`), and visual word problems.
  - *Grade 2 Bridge:* Equal groups/arrays in nature, simple measurement estimates, and two-step clues.
- **Adaptive Engine Hook:** Scales clues from Tier 1 (*"Count 4 mushrooms"*) up to Tier 8 (*"2 baskets with 5 berries each = ?"*).
- **Relevant Discovered Plugins/Skills:** `agy-game-studio` (`nano-banana` with `aspectRatio: "4:1"` for seamless baked parallax backgrounds); `gemini-api` (`genie-4-live-world` using `models/genie-4` over WebRTC).
- **Cost / Offline / Runtime Trade-Offs:**
  - *Baked `nano-banana` Mode:* One-time image generation cost only, then **100% offline and $0 to replay forever**.
  - *Live `genie-4` Mode:* **Paid-tier only** (`0` free streams), costs **`~$6.05/min`** (`~$0.101/sec`, `$17.50 / 1M` video+audio output tokens), enforces a hard **`120-second` session cap** with no resumption, requires a backend (`Node.js >= 22` or `Python >= 3.11`) minting ephemeral tokens (`v1beta`), and must call `session.complete()` on exit to stop billing. Best treated as a supervised grown-up tech demo rather than everyday solo play.

### 7. Fraction Pizza & Picnic Party *(Fair Shares & Early Fractions)*
- **Hook:** Slice warm pizzas, berry pies, and watermelon wedges into fair equal shares for hungry woodland friends!
- **Core Gameplay Loop:** 2, 3, or 4 critters gather on a picnic blanket. Click slice guides to cut a pizza into **equal** parts (`halves`, `quarters`, later `thirds`) and drag toppings onto the requested fraction (*"1/2 pepperoni, 1/4 mushrooms"*). Unequal cuts wobble playfully to show visually why shares aren't fair yet!
- **MacBook Air Controls:** Trackpad click on slice guides + topping buttons (`1`–`3` keys).
- **Grade 1 → Grade 2 Learning Goals:**
  - *Grade 1:* Partitioning circles and rectangles into **halves** and **fourths/quarters**, and noticing that more equal shares create smaller pieces.
  - *Grade 2 Bridge:* **Thirds**, non-unit fractions (`3/4`), and visual equivalence (`2/4 = 1/2`).
- **Adaptive Engine Hook:** Tiers 1–4 focus on 2 friends (`halves`) and spotting fair vs. unfair cuts; Tiers 5–6 add 4 friends (`quarters`); Tiers 7–8 introduce `thirds` and multi-slice orders (`3/4`).
- **Relevant Discovered Plugins/Skills:** Offline HTML5 Canvas 2D; optionally `agy-game-studio` (`sprite-design`, `procedural-sfx`).
- **Cost / Offline / Runtime Trade-Offs:** **100% offline and $0** in HTML5.

### 8. Family Arcade Sync & Grown-Up Progress Sheet *(Platform & Mastery Option)*
- **Hook:** Turn local MacBook Air play into a private family web link with automatic progress charts for parents, aunts, and uncles!
- **Core Workflow:** Keep the exact same Sunny Sprout Arcade HTML5 games, publish them to a private HTTPS link using **Cloudflare Workers + Workers Static Assets** (with optional **D1** or **Durable Objects** sync so scores follow her across an iPad and MacBook), and optionally export `sunny_sprout_arcade_v1` logs into a **Google Sheet** chart—or wrap local apps in a 1-click **Pinokio / Gepeto** launcher, or add an **on-device** AI hint tutor via `google-antigravity-sdk`.
- **Grade 1 → Grade 2 Learning Goals:** Multi-month mastery tracking across Tiers 1–8, spotting tricky facts early, and celebrating milestones (including optional celebratory progress slides or highlight reels).
- **Relevant Discovered Plugins/Skills:**
  - `cloudflare` (`cloudflare`, `workers-best-practices`, Workers Static Assets, optional `D1` / `durable-objects` / `cloudflare-one` family access gating).
  - `gsheets` (spreadsheet export & mastery charts), `gslides` / `invideo` (optional end-of-month award certificates or highlight videos).
  - `gepeto` / `pinokio` (1-click local app launcher packaging).
  - `google-antigravity-sdk` (`LiteRTAgentConfig` for offline on-device Gemma 4 hint generation).
- **Cost / Offline / Runtime Trade-Offs:**
  - *Cloudflare Workers Static Assets:* Free-tier friendly for static hosting, but requires a Cloudflare account and internet when loading/syncing.
  - *`gsheets`:* Free with a Google account, requires OAuth sign-in when exporting.
  - *`invideo`:* Requires an invideo account and paid credits for AI video generation.
  - *`google-antigravity-sdk` (`LiteRTAgentConfig`):* $0 API cost and works offline once downloaded, but requires Python and storing multi-GB local model weights on disk.

---

## Part 4: Future Upgrade & Trade-Off Comparison Matrix

Use this quick comparison table to decide whether to stay 100% offline or adopt any of the discovered `/agy-customizations` capabilities later:

| Upgrade Path | Key Plugins / Skills Used | Ongoing Cost | Works Offline? | Extra Software / Credentials Needed | Best Use Case |
|---|---|---|---|---|---|
| **1. Stay Pure Offline HTML5 *(Active Today)*** | Built-in Safari / Chrome + Python 3 (`Play Games.command`) | **$0** | **Yes (100%)** | **None** (already works on this MacBook Air) | Everyday Grade 1 solo play by your 6-year-old niece |
| **2. Upgrade Art, SFX & WASM via `agy-game-studio`** | `agy-game-studio` (`ebitengineer`, `sprite-design`, `procedural-sfx`, `procedural-music`, `nano-banana`, `lyria`) | **$0** procedural; low 1-time API fee for baked AI art/music | **Yes** once compiled/baked | `brew install go node`, Antigravity restart, manual Go MCP build/upstream fix for `mcp_client.mjs`; optional `GEMINI_API_KEY` or Vertex ADC for AI art/music | Richer pixel/HD sprites, synthesized FM/chiptune soundtracks, 10s DVR `/playtest` debugging |
| **3. Private Family Web Link & Cloud Sync** | `cloudflare` (`workers-best-practices`, Workers Static Assets, `D1`, `cloudflare-one`), `gsheets` | **$0** on Cloudflare Free tier & Google account | Cached offline possible, sync needs **Internet** | Cloudflare account (`wrangler` / `cf-cli`) + optional Google OAuth for `gsheets` | Sharing the arcade URL with parents/grandparents & charting progress across devices |
| **4. Native / Cross-Platform 2D/3D Engine** | `unity` (`using-unity` + 33 guides) | **$0** Personal license | **Yes** once built | Multi-GB **Unity Editor** install + C# build pipeline | Physics-heavy 2D/3D games or shipping native iPad/App Store builds |
| **5. Live AI Voice Tutor or Live 3D Worlds** | `gemini-api` (`gemini-live-api-dev`, `genie-4-live-world`), `google-antigravity-sdk` | **Paid API** (`genie-4` is **`~$6.05/min`**, 120s cap); or **$0** local `LiteRTAgentConfig` | **No** (cloud); **Yes** (multi-GB `LiteRTAgentConfig`) | Backend server (`Node >= 22` / `Python >= 3.11`) minting ephemeral tokens + `GEMINI_API_KEY` | Supervised read-aloud phonics coaching or short grown-up interactive world demos |
