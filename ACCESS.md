# Access, Connectors, Tools & Environment Reference

> **Security rule**: Never commit real secrets, API keys, `FAMILY_CODE`, `ADMIN_TOKEN`, or children's names to this repository. Keep real values in your local shell environment, password manager, or Cloudflare Worker secret bindings.

---

## 1. Antigravity Plugins & MCP Servers

| Component | Purpose in This Project | Where Configured | Safe Read-Only Test |
|---|---|---|---|
| `cloudflare_cloudflare` (MCP) | Inspect/manage Cloudflare Workers, KV namespaces (`hoppy-critters-data`), and deploy `cloudflare/worker.js`. | Antigravity Plugins Manager (`<CLOUDFLARE_ACCOUNT_ID>`). | Call `whoami` or `execute` read-only list on Workers/KV (`hoppy-critters`). |
| `gemini-api_gemini-api-docs` (MCP) | Look up official Gemini TTS / GenAI API docs (`gemini-3.8-flash-tts`). | Antigravity Plugins Manager (`gemini-api` plugin). | Call `gemini_get_doc` on a known chunk ID. |
| `agy-game-studio` (Plugin, optional) | Reference skills only; **not** used at runtime (this project is HTML5 Canvas/JS, not Go/Ebitengine). | `~/.gemini/config/plugins/agy-game-studio` | `ls ~/.gemini/config/plugins/agy-game-studio` |
| Google Workspace plugins (`gcalendar`, `gdocs`, `gdrive`, `gsheets`, `gslides`) | Optional; **not** used by Hoppy Critters!. | Antigravity Plugins Manager | `list_plugin_accounts` |

---

## 2. Local CLIs & System Binaries

| Binary | Purpose | Location | Safe Read-Only Test |
|---|---|---|---|
| `git` | Version control across both Antigravity accounts. | `/usr/bin/git` | `git status` |
| `python3` | Runs E2E CDP tests (`run_e2e_v2.py`), voice scripts, and `deploy_assets.py`. | `/opt/homebrew/bin/python3` | `python3 --version` |
| `jsc` | JavaScriptCore CLI used to run unit tests (`test_v2.js`) without Node.js. | `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc` | `/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -e "print('ok')"` |
| `Google Chrome` | Headless browser for E2E CDP test suite (`tests/e2e/cdp_harness.py`). | `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome` | `"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --version` |
| `say` & `afconvert` | macOS built-in TTS fallback & `.wav`/`.aiff` → `.m4a` audio encoding. | `/usr/bin/say`, `/usr/bin/afconvert` | `say -v '?' \| head -n 5` |

### Not Installed Locally (By Design)
`node`, `npm`, `wrangler`, `cf`, `ffmpeg`, `go`, `agy`, `gemini-api` CLI are **not** installed in the current environment. Do not assume they exist; use `jsc`, `python3`, `afconvert`, and the `cloudflare_cloudflare` MCP instead.

---

## 3. Environment Variables & Cloudflare Bindings (Names Only)

| Name | Where Used | Where Configured | Safe Read-Only Check |
|---|---|---|---|
| `HOPPY_BASE_URL` | `scripts/deploy_assets.py` target Worker URL (`https://<your-worker>.workers.dev`). | `~/.hoppy-critters.env` (untracked, outside repo). | `python3 -c "import os; print('set' if os.getenv('HOPPY_BASE_URL') else 'unset')"` |
| `GEMINI_API_KEY` | Local voice upgrade scripts (`scripts/upgrade_voices_ai.py`) calling `generativelanguage.googleapis.com`. | `~/.hoppy-critters.env` or shell environment. | `python3 -c "import os; print('set' if os.getenv('GEMINI_API_KEY') else 'unset')"` |
| `ADMIN_TOKEN` | `scripts/deploy_assets.py` (`HOPPY_ADMIN_TOKEN`) & `/admin` / `/api/admin/logs` Worker endpoints. | Cloudflare Worker secret binding (`ADMIN_TOKEN`) + `~/.hoppy-critters.env`. | `curl -s -o /dev/null -w "%{http_code}\n" "$HOPPY_BASE_URL/admin"` (expects `401` without a session; sign in at `/admin/login`) |
| `FAMILY_CODE` | Cookie gate (`?code=<FAMILY_CODE>` and `/auth/login`) for family access to the live Worker. | Cloudflare Worker secret binding (`FAMILY_CODE`) + `~/.hoppy-critters.env`. | `curl -s -o /dev/null -w "%{http_code}\n" "$HOPPY_BASE_URL/"` (expects `200` login gate without leaking game assets) |
| `HOPPY_DATA` | Cloudflare KV namespace binding (`hoppy-critters-data`, `<KV_NAMESPACE_ID>`) storing assets + `latest:*` / `log:*` telemetry. | Cloudflare Worker KV binding on `hoppy-critters`. | Inspect keys read-only via `cloudflare_cloudflare` MCP (`execute`). |

---

## 4. Switching Between Your Two Antigravity Accounts on This MacBook
1. Both accounts share the same local workspace (`/Users/kaathihan/Documents/Games`), so `GEMINI.md`, `HANDOFF.md`, `ACCESS.md`, and git history are immediately available to either account.
2. **Plugin auth is per-account/profile**: When switching Antigravity accounts, run `list_plugin_accounts` in the new thread to verify whether `cloudflare_cloudflare` is signed in on that profile.
3. **API keys / URLs / tokens**: Keep `HOPPY_BASE_URL`, `FAMILY_CODE`, `ADMIN_TOKEN`, and `GEMINI_API_KEY` in `~/.hoppy-critters.env` (`chmod 600`) outside the repo so both accounts' terminals can load them with `source ~/.hoppy-critters.env`.
