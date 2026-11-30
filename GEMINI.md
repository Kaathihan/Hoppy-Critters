# Project Rules — Hoppy Critters!

1. **Read context first**: Before taking any action, read `HANDOFF.md` and `ACCESS.md` in full.
2. **Update handoff and commit**: After completing any task, update `HANDOFF.md` (current state, tested vs. untested, known bugs, next tasks) and commit your changes with a clear message. Never commit secrets, API keys, family codes, admin tokens, or children's names.
3. **Test before claiming success**: Run the relevant automated checks (`jsc tests/unit/test_v2.js` and `PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py`, plus any live/script checks for changed areas) after your final edit before stating that anything works.
4. **Ask before deploying or touching data**: Always ask the user for explicit confirmation before deploying to Cloudflare Workers/KV, deleting files/resources, or modifying/deleting stored data (browser `localStorage` or Cloudflare KV `HOPPY_DATA`).
5. **Keep saved progress compatible**: Preserve backward compatibility with the `localStorage` key `sunny_sprout_arcade_v1` (schema `version: 2` and `normalizeProfile()` migration from v1) and the Cloudflare KV telemetry/asset schema (`latest:<kid>`, `log:<ts>:<kid>:<rand>`, and `asset:<path>`).
6. **Public repo hygiene**: This repository is public on GitHub. Never commit private live URLs (`*.workers.dev`), personal emails, Cloudflare Account/KV IDs, secrets, API keys, family codes, admin tokens, or children's names. Load personal deployment config from `~/.hoppy-critters.env` outside the repo.
