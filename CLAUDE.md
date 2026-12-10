# CLAUDE.md — Hoppy Critters!

Read `HANDOFF.md`, `GEMINI.md`, and `SECURITY.md` before making changes.

## Project Summary
Offline-first educational arcade (`index.html`, classic `<script defer>` tags, no bundler) with a Cloudflare Worker + KV backend (`cloudflare/worker.js`, `HOPPY_DATA`).
- **Storage**: `localStorage` key `sunny_sprout_arcade_v1` (`version: 2`, `normalizeProfile()` in `js/core/storage.js`).
- **Curriculum**: Levels `0–8` in `js/core/curriculum.js` with `numberClips(0..99)` and recorded `.m4a` clips in `audio/voice/` (`js/core/voice.js`).
- **Roster & Customizations**: `24` critters, `6` worlds, `12` accessories, `6` hopping trails (`js/core/storage.js`, `js/core/voxel3d.js`).

## Test Commands
Run after any edit before claiming success:
```bash
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc tests/unit/test_v2.js
PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py
```

## Rules & Hygiene
- **Public repo**: Never commit real names, `*.workers.dev` URLs, Cloudflare Account/KV IDs, emails, API keys, family codes, or admin tokens.
- **Credentials**: Load deployment/TTS secrets from `~/.hoppy-critters.env` outside the repo (`HOPPY_BASE_URL`, `HOPPY_ADMIN_TOKEN`, `GEMINI_API_KEY`).
- **Deploy assets**: After user confirmation, run `PYTHONDONTWRITEBYTECODE=1 python3 scripts/deploy_assets.py` with `HOPPY_BASE_URL` and `HOPPY_ADMIN_TOKEN` set.
- **Always update `HANDOFF.md`** after completing work.
