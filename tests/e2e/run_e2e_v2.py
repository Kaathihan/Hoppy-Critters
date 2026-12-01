#!/usr/bin/env python3
"""Live Chrome CDP E2E test suite for Hoppy Critters! (v2).

Saves screenshots strictly outside the workspace in /tmp/v2_screenshots/.
Run with: PYTHONDONTWRITEBYTECODE=1 python3 tests/e2e/run_e2e_v2.py
"""

from __future__ import annotations

import sys

sys.dont_write_bytecode = True

import json
import re
import time
from pathlib import Path

TESTS_E2E_DIR = Path(__file__).resolve().parent
if str(TESTS_E2E_DIR) not in sys.path:
    sys.path.insert(0, str(TESTS_E2E_DIR))

from cdp_harness import ChromeCDPSession  # noqa: E402

PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_URL = f"file://{PROJECT_ROOT / 'index.html'}"
STORAGE_KEY = "sunny_sprout_arcade_v1"
SHOT_DIR = Path("/tmp/v2_screenshots")

FORBIDDEN_KID_WORDS = ("math", "grade 1", "placement", "tier 1", "number bonds", "learning")


def assert_stealth_text(text: str, screen_label: str) -> None:
    lower = text.lower()
    for word in FORBIDDEN_KID_WORDS:
        if word in lower:
            raise AssertionError(f"Stealth violation on {screen_label}: found forbidden word {word!r} in {text!r}")


def parse_parent_gate_answer(prompt: str) -> int:
    m = re.search(r"(\d+)\s*[×x*]\s*(\d+)\s*\+\s*(\d+)", prompt)
    if not m:
        raise AssertionError(f"Could not parse parent gate prompt: {prompt!r}")
    return int(m.group(1)) * int(m.group(2)) + int(m.group(3))


def main() -> int:
    SHOT_DIR.mkdir(parents=True, exist_ok=True)
    with ChromeCDPSession(width=1280, height=800, device_scale_factor=2.0) as cdp:
        # 1. Open Hub fresh (with clean localStorage)
        cdp.navigate(DEFAULT_URL)
        cdp.clear_local_storage()
        cdp.reload()
        cdp.wait_for_selector('[data-testid="hub-screen"]', visible=True)
        time.sleep(0.35)

        hub_text = cdp.get_text('[data-testid="hub-screen"]')
        assert_stealth_text(hub_text, "Hub")
        if not cdp.canvas_is_non_blank('[data-testid="hub-critter-canvas"]'):
            raise AssertionError("Hub 3D critter canvas rendered blank!")
        cdp.capture_screenshot(SHOT_DIR / "01_hub.png")
        print("PASS: 1. Hub loaded, stealth check clean, 3D critter canvas non-blank")

        # 2. Launch Hoppy Critters! (3D Crossy Road)
        # Enable Cozy Mode in storage first so automated hopping across random lanes reaches Magic Gate reliably
        raw_p = cdp.get_local_storage(STORAGE_KEY)
        p_obj = json.loads(raw_p) if raw_p else {}
        p_obj["cozyMode"] = True
        p_obj["currentTier"] = 0
        cdp.set_local_storage(STORAGE_KEY, json.dumps(p_obj))
        cdp.reload()
        cdp.wait_for_selector('[data-testid="play-crossy-btn"]', visible=True)
        cdp.click_selector('[data-testid="play-crossy-btn"]')
        cdp.wait_for_selector('[data-testid="crossy-canvas"]', visible=True)
        time.sleep(0.35)

        if not cdp.canvas_is_non_blank('[data-testid="crossy-canvas"]'):
            raise AssertionError("Hoppy Critters 3D canvas rendered blank!")

        # Hop a couple of free lanes first
        cdp.press_key("ArrowUp")
        time.sleep(0.22)
        cdp.press_key("ArrowUp")
        time.sleep(0.22)
        crossy_hud_text = cdp.get_text('[data-testid="crossy-screen"]')
        assert_stealth_text(crossy_hud_text, "Hoppy Critters HUD")
        cdp.capture_screenshot(SHOT_DIR / "02_crossy_3d.png")
        print("PASS: 2. Hoppy Critters 3D canvas non-blank & free Crossy lanes playable")

        # Hop forward until Magic Treasure Gate activates
        gate_reached = False
        for _ in range(25):
            if cdp.is_visible('[data-testid="crossy-gate-overlay"]'):
                gate_reached = True
                break
            cdp.press_key("ArrowUp")
            time.sleep(0.18)

        if not gate_reached:
            raise AssertionError("Did not reach Magic Treasure Gate within 25 hops")

        gate_text = cdp.get_text('[data-testid="crossy-gate-overlay"]')
        assert_stealth_text(gate_text, "Magic Treasure Gate")

        # Tap interactive fruit/cookie objects to count!
        cdp.wait_for_selector('[data-testid="tap-item-0"]', visible=True)
        cdp.click_selector('[data-testid="tap-item-0"]')
        time.sleep(0.12)
        if cdp.is_visible('[data-testid="tap-item-1"]'):
            cdp.click_selector('[data-testid="tap-item-1"]')
            time.sleep(0.12)

        tapped_cls = cdp.get_attribute('[data-testid="tap-item-0"]', "class") or ""
        if "is-tapped" not in tapped_cls:
            raise AssertionError(f"Expected tap-item-0 to have is-tapped class, got {tapped_cls!r}")

        cdp.capture_screenshot(SHOT_DIR / "03_crossy_gate.png")

        # Answer wrong door first, then right door!
        # Count remaining tappable items on Level 0 to deduce answer purely from UI (opaque-box!)
        item_count = cdp.eval_js(
            "document.querySelectorAll('[data-testid=\"crossy-visual-tray\"] .ssa-tap-item:not(.is-eaten)').length"
        )
        choices = [
            int(cdp.get_text('[data-testid="crossy-choice-0"]').strip()),
            int(cdp.get_text('[data-testid="crossy-choice-1"]').strip()),
            int(cdp.get_text('[data-testid="crossy-choice-2"]').strip()),
        ]
        right_idx = choices.index(int(item_count))
        wrong_idx = 0 if right_idx != 0 else 1

        cdp.click_selector(f'[data-testid="crossy-choice-{wrong_idx}"]')
        time.sleep(0.15)
        if not cdp.is_disabled(f'[data-testid="crossy-choice-{wrong_idx}"]'):
            raise AssertionError("Wrong door button should be disabled after wrong attempt")

        cdp.click_selector(f'[data-testid="crossy-choice-{right_idx}"]')
        time.sleep(0.35)
        if cdp.is_visible('[data-testid="crossy-gate-overlay"]'):
            raise AssertionError("Magic Treasure Gate should close after picking the right door")

        coins_text = cdp.get_text('[data-testid="crossy-coins"]')
        coins_val = int(re.search(r"(\d+)", coins_text).group(1))
        if coins_val < 5:
            raise AssertionError(f"Expected >= 5 coins after gate clear, got {coins_text!r}")
        print(f"PASS: 3. Magic Gate tap-to-count, wrong/right door flow, coins={coins_val}")

        # Return Home
        cdp.click_selector('[data-testid="back-hub-btn"]')
        cdp.wait_for_selector('[data-testid="hub-screen"]', visible=True)

        # 3. Mystery Prize Machine Hatch (ensure >= 15 coins for deterministic test)
        raw_p2 = json.loads(cdp.get_local_storage(STORAGE_KEY))
        if raw_p2.get("coins", 0) < 15:
            raw_p2["coins"] = 18
            cdp.set_local_storage(STORAGE_KEY, json.dumps(raw_p2))
            cdp.reload()
            cdp.wait_for_selector('[data-testid="prize-hatch-btn"]', visible=True)

        cdp.click_selector('[data-testid="prize-hatch-btn"]')
        cdp.wait_for_selector('[data-testid="prize-modal"]', visible=True, timeout=5.0)
        time.sleep(0.25)
        cdp.capture_screenshot(SHOT_DIR / "04_prize_hatch.png")
        cdp.click_selector('[data-testid="prize-modal-ok-btn"]')
        time.sleep(0.15)

        critter_pill = cdp.get_text('[data-testid="critter-count-pill"]')
        if "2 / 12" not in critter_pill:
            raise AssertionError(f"Expected 2 / 12 critters after hatching, got {critter_pill!r}")
        if cdp.is_disabled('[data-testid="world-btn-candy"]'):
            raise AssertionError("Expected Candy Creek world to unlock at 2 critters")
        print("PASS: 4. Mystery Prize Machine hatched critter #2 & unlocked Candy Creek")

        # 4. Companion Mini-Games: Bubble Pop! & Rocket Blast!
        cdp.click_selector('[data-testid="play-bubble-btn"]')
        cdp.wait_for_selector('[data-testid="bubble-canvas"]', visible=True)
        time.sleep(0.25)
        assert_stealth_text(cdp.get_text('[data-testid="bubble-screen"]'), "Bubble Pop!")
        if not cdp.canvas_is_non_blank('[data-testid="bubble-canvas"]'):
            raise AssertionError("Bubble Pop canvas rendered blank")
        b_count = cdp.eval_js(
            "document.querySelectorAll('[data-testid=\"bubble-visual-tray\"] .ssa-tap-item:not(.is-eaten)').length"
        )
        for idx in range(3):
            if int(cdp.get_text(f'[data-testid="bubble-choice-{idx}"]').strip()) == int(b_count):
                cdp.click_selector(f'[data-testid="bubble-choice-{idx}"]')
                break
        time.sleep(0.25)
        cdp.click_selector('[data-testid="back-hub-btn"]')
        cdp.wait_for_selector('[data-testid="hub-screen"]', visible=True)

        cdp.click_selector('[data-testid="play-rocket-btn"]')
        cdp.wait_for_selector('[data-testid="rocket-canvas"]', visible=True)
        time.sleep(0.25)
        assert_stealth_text(cdp.get_text('[data-testid="rocket-screen"]'), "Rocket Blast!")
        if not cdp.canvas_is_non_blank('[data-testid="rocket-canvas"]'):
            raise AssertionError("Rocket Blast canvas rendered blank")
        cdp.click_selector('[data-testid="rocket-choice-0"]')
        time.sleep(0.25)
        cdp.click_selector('[data-testid="back-hub-btn"]')
        cdp.wait_for_selector('[data-testid="hub-screen"]', visible=True)
        print("PASS: 5. Companion mini-games (Bubble Pop! & Rocket Blast!) playable & stealth-clean")

        # 5. Private Grown-Up Corner & Telemetry Export + Persistence
        cdp.click_selector('[data-testid="grownup-btn"]')
        cdp.wait_for_selector('[data-testid="parent-gate-panel"]', visible=True)
        gate_q = cdp.get_text('[data-testid="parent-gate-question"]')
        ans = parse_parent_gate_answer(gate_q)
        cdp.fill_selector('[data-testid="parent-gate-input"]', str(ans))
        cdp.click_selector('[data-testid="parent-gate-submit"]')
        cdp.wait_for_selector('[data-testid="grownup-dashboard-panel"]', visible=True)
        time.sleep(0.2)

        cdp.click_selector('[data-testid="export-btn"]')
        time.sleep(0.15)
        exported_raw = cdp.get_value('[data-testid="profile-json-textarea"]')
        report = json.loads(exported_raw)
        if report.get("schemaVersion") != 2 or len(report.get("telemetryLog", [])) < 2:
            raise AssertionError(f"Invalid telemetry report: {report}")

        cdp.select_option('[data-testid="manual-tier-select"]', "2")
        time.sleep(0.15)
        cdp.capture_screenshot(SHOT_DIR / "05_grownup_telemetry.png")

        cdp.reload()
        cdp.wait_for_selector('[data-testid="hub-screen"]', visible=True)
        persisted = json.loads(cdp.get_local_storage(STORAGE_KEY))
        if persisted.get("currentTier") != 2:
            raise AssertionError(f"Expected persisted currentTier=2, got {persisted.get('currentTier')}")

        errs = cdp.get_console_errors()
        if errs:
            raise AssertionError(f"Console/runtime errors detected: {errs}")
        print("PASS: 6. Grown-Up Corner Telemetry export & Level persistence verified (0 console errors)")

        # 7. Security: an imported backup must never execute as HTML (stored XSS)
        malicious = {
            "schemaVersion": 2,
            "playerName": "Sprout",
            "telemetryLog": [{
                "ts": 1, "game": "<img src=x onerror=window.__xssFired=1>",
                "prompt": "<img src=x onerror=window.__xssFired=1>",
                "chosen": "<svg onload=window.__xssFired=1>", "correct": False,
            }],
        }
        cdp.click_selector('[data-testid="grownup-btn"]')
        cdp.wait_for_selector('[data-testid="parent-gate-panel"]', visible=True)
        ans = parse_parent_gate_answer(cdp.get_text('[data-testid="parent-gate-question"]'))
        cdp.fill_selector('[data-testid="parent-gate-input"]', str(ans))
        cdp.click_selector('[data-testid="parent-gate-submit"]')
        cdp.wait_for_selector('[data-testid="grownup-dashboard-panel"]', visible=True)
        cdp.fill_selector('[data-testid="profile-json-textarea"]', json.dumps(malicious))
        cdp.click_selector('[data-testid="import-btn"]')
        time.sleep(0.6)
        fired = cdp.eval_js("Boolean(window.__xssFired)")
        injected = cdp.eval_js("document.querySelectorAll('#grownup-modal img, #grownup-modal svg[onload]').length")
        shown = cdp.eval_js("document.getElementById('grownup-modal').textContent.includes('<img src=x')")
        if fired or injected:
            raise AssertionError(f"Imported profile data was rendered as HTML (fired={fired}, injected nodes={injected})")
        if not shown:
            raise AssertionError("Imported prompt text should be visible as plain text in the Grown-Up Corner")
        print("PASS: 7. Imported backup data renders as text, not HTML (stored XSS regression)")

    print("ALL V2 CHROME CDP E2E CHECKS PASSED!")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
