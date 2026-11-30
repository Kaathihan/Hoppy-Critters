#!/usr/bin/env python3
"""Opaque-box E2E test suite (Tiers 1-4) for Sunny Sprout Arcade.

Derived strictly from ORIGINAL_REQUEST.md, PROJECT.md (§ Feature Inventory &
§ Interface Contracts § 2, § 3, § 7), and TEST_INFRA.md. Never accesses or mocks
`window.EduGames` JS internals.
"""

from __future__ import annotations

import sys

# Avoid leaving __pycache__ artifacts inside tests/e2e/ when executed directly.
sys.dont_write_bytecode = True

import argparse
import ast
import json
import os
import re
import subprocess
import time
import traceback
from pathlib import Path
from typing import Any, Callable

TESTS_E2E_DIR = Path(__file__).resolve().parent
if str(TESTS_E2E_DIR) not in sys.path:
    sys.path.insert(0, str(TESTS_E2E_DIR))

from cdp_harness import CDPError, ChromeCDPSession, _IS_VISIBLE_FN  # noqa: E402

PROJECT_ROOT = Path("/Users/kaathihan/Documents/Games")
DEFAULT_URL = f"file://{PROJECT_ROOT / 'index.html'}"
STORAGE_KEY = "sunny_sprout_arcade_v1"

_ANTONYMS = {
    "big": "small",
    "small": "big",
    "hot": "cold",
    "cold": "hot",
    "up": "down",
    "down": "up",
    "fast": "slow",
    "slow": "fast",
    "happy": "sad",
    "sad": "happy",
    "day": "night",
    "night": "day",
    "open": "closed",
    "closed": "open",
    "in": "out",
    "out": "in",
    "tall": "short",
    "short": "tall",
    "light": "dark",
    "dark": "light",
    "wet": "dry",
    "dry": "wet",
    "loud": "quiet",
    "quiet": "loud",
    "soft": "hard",
    "hard": "soft",
    "clean": "dirty",
    "dirty": "clean",
    "full": "empty",
    "empty": "full",
    "high": "low",
    "low": "high",
    "new": "old",
    "old": "new",
    "good": "bad",
    "bad": "good",
    "warm": "cool",
    "cool": "warm",
    "left": "right",
    "right": "left",
    "top": "bottom",
    "bottom": "top",
}

# Standard Dolch Pre-Primer / Primer / Grade 1 sight words and common early-reader vocabulary
_GRADE1_WORDS = frozenset({
    "a", "about", "after", "again", "all", "always", "am", "an", "and", "any", "are",
    "around", "as", "ask", "at", "ate", "away", "back", "bag", "bat", "be", "bear",
    "because", "bed", "been", "before", "best", "big", "bike", "bird", "bit", "bite",
    "black", "blue", "boat", "bone", "book", "boot", "both", "box", "boy", "bright",
    "brown", "bug", "bump", "bun", "but", "buy", "by", "cake", "call", "called",
    "came", "can", "car", "cat", "catch", "chip", "clean", "climb", "cold", "come",
    "could", "cow", "cup", "cut", "day", "did", "dig", "do", "does", "dog", "done",
    "down", "draw", "drink", "duck", "eat", "eight", "every", "fall", "far", "fast",
    "fed", "find", "first", "fish", "five", "fly", "fog", "for", "found", "four",
    "free", "friend", "frog", "from", "full", "fun", "funny", "gave", "get", "girl",
    "give", "go", "goes", "going", "good", "got", "green", "grow", "had", "hand",
    "happy", "has", "hat", "have", "he", "help", "her", "here", "him", "his", "hold",
    "home", "hop", "hot", "house", "how", "hurt", "i", "if", "in", "into", "is",
    "it", "its", "jar", "jump", "just", "keep", "kind", "know", "lamp", "laugh",
    "leaf", "left", "let", "light", "like", "little", "live", "loaf", "log", "long",
    "look", "made", "make", "many", "mat", "may", "me", "mop", "more", "much", "must",
    "my", "myself", "name", "nap", "near", "never", "new", "night", "no", "not",
    "now", "number", "of", "off", "old", "on", "once", "one", "only", "open", "or",
    "our", "out", "over", "own", "pen", "people", "pick", "pig", "play", "please",
    "pretty", "pull", "push", "put", "rain", "rainbow", "ran", "read", "red", "ride",
    "right", "ring", "round", "run", "sad", "said", "saw", "say", "see", "seven",
    "shall", "she", "ship", "short", "show", "sing", "sit", "six", "sleep", "slip",
    "slap", "slow", "small", "snail", "snow", "snowball", "so", "some", "soon",
    "star", "start", "stop", "sun", "sunflower", "swim", "take", "tall", "tell",
    "ten", "thank", "that", "the", "their", "them", "then", "there", "these", "they",
    "think", "this", "those", "three", "time", "to", "today", "together", "too",
    "top", "trail", "tree", "trip", "try", "two", "under", "up", "upon", "us", "use",
    "very", "walk", "want", "warm", "was", "wash", "water", "way", "we", "well",
    "went", "were", "whale", "what", "when", "where", "which", "white", "who",
    "why", "will", "wish", "with", "word", "work", "would", "write", "yellow",
    "yes", "you", "your",
})

_GRADE1_ACTION_VERBS = frozenset({
    "bounce", "catch", "clap", "climb", "close", "come", "crawl", "dance", "dash",
    "dig", "draw", "drink", "eat", "fly", "go", "help", "hop", "jump", "kick",
    "laugh", "leap", "listen", "look", "open", "play", "pull", "push", "read",
    "ride", "roll", "run", "sing", "sit", "skip", "sleep", "smile", "spin", "stand",
    "stomp", "stop", "swim", "throw", "walk", "wave", "write",
})

_ANIMAL_ACTION_HINTS: dict[str, tuple[str, ...]] = {
    "frog": ("jump", "hop", "leap", "swim"),
    "🐸": ("jump", "hop", "leap", "swim"),
    "bunny": ("hop", "jump"),
    "rabbit": ("hop", "jump"),
    "🐰": ("hop", "jump"),
    "fish": ("swim",),
    "🐟": ("swim",),
    "bird": ("fly", "sing"),
    "🐦": ("fly", "sing"),
    "duck": ("swim", "fly"),
    "🦆": ("swim", "fly"),
    "dog": ("run", "dig", "jump"),
    "🐶": ("run", "dig", "jump"),
}

_KNOWN_VOWEL_TEAMS = frozenset({
    "oa", "ai", "ea", "ee", "ay", "oo", "ou", "ow", "ie", "igh", "ar", "or", "er", "ir", "ur",
})

_DICT_WORDS_CACHE: frozenset[str] | None = None


def _get_system_dict_words() -> frozenset[str]:
    global _DICT_WORDS_CACHE
    if _DICT_WORDS_CACHE is not None:
        return _DICT_WORDS_CACHE
    dict_path = Path("/usr/share/dict/words")
    if dict_path.is_file():
        try:
            words = {
                w.strip().lower()
                for w in dict_path.read_text(encoding="utf-8", errors="ignore").splitlines()
                if w.strip().isalpha() and 2 <= len(w.strip()) <= 12
            }
            _DICT_WORDS_CACHE = frozenset(words)
            return _DICT_WORDS_CACHE
        except OSError:
            pass
    _DICT_WORDS_CACHE = frozenset()
    return _DICT_WORDS_CACHE


# ---------------------------------------------------------------------------
# Pure-Python Opaque-Box Solvers & Parsers
# ---------------------------------------------------------------------------


def normalize_expr(text: str) -> str:
    s = str(text or "")
    for src, dst in (
        ("×", "*"),
        ("✕", "*"),
        ("·", "*"),
        ("÷", "/"),
        ("−", "-"),
        ("–", "-"),
        ("—", "-"),
        ("？", "?"),
        ("[?]", "?"),
        ("⬜", "?"),
        ("□", "?"),
    ):
        s = s.replace(src, dst)
    s = re.sub(r"_{2,}", "?", s)
    s = re.sub(r"\s+", " ", s).strip()
    return s


def safe_eval_arithmetic_ast(expr: str) -> int:
    """Safely evaluate integer arithmetic AST (+, -, *, /) without eval()."""
    cleaned = str(expr or "").strip()
    for src, dst in (("×", "*"), ("✕", "*"), ("·", "*"), ("÷", "/"), ("−", "-"), ("–", "-"), ("—", "-")):
        cleaned = cleaned.replace(src, dst)
    try:
        node = ast.parse(cleaned, mode="eval")
    except SyntaxError as exc:
        raise ValueError(f"Invalid arithmetic expression: {expr!r}") from exc

    def _eval(n: ast.AST) -> int:
        if isinstance(n, ast.Expression):
            return _eval(n.body)
        if isinstance(n, ast.Constant) and isinstance(n.value, int) and not isinstance(n.value, bool):
            return int(n.value)
        if isinstance(n, ast.UnaryOp):
            val = _eval(n.operand)
            if isinstance(n.op, ast.UAdd):
                return val
            if isinstance(n.op, ast.USub):
                return -val
            raise ValueError(f"Unsupported unary op: {type(n.op).__name__}")
        if isinstance(n, ast.BinOp):
            left = _eval(n.left)
            right = _eval(n.right)
            if isinstance(n.op, ast.Add):
                return left + right
            if isinstance(n.op, ast.Sub):
                return left - right
            if isinstance(n.op, ast.Mult):
                return left * right
            if isinstance(n.op, (ast.Div, ast.FloorDiv)):
                if right == 0:
                    raise ValueError("Division by zero")
                if left % right != 0:
                    raise ValueError(f"Non-exact integer division: {left} / {right}")
                return left // right
            raise ValueError(f"Unsupported binary op: {type(n.op).__name__}")
        raise ValueError(f"Disallowed AST node: {type(n).__name__}")

    return _eval(node)


def _strip_round_prefix(text: str) -> str:
    return re.sub(
        r"^(?:Round|Level|Stage|Tier|Question|Q|Step|Part|Item|Wave)\s*#?\s*\d+(?:\s*(?:[-–—/]|of)\s*\d+)?(?:\s*[-:–—]\s*|\s*\n+\s*)",
        "",
        str(text or "").strip(),
        flags=re.IGNORECASE,
    ).strip()


def solve_math_prompt(prompt: str) -> int | None:
    """Deterministically solve Grade 1-2 math prompts from text only."""
    s = _strip_round_prefix(normalize_expr(prompt))

    # 1. Missing operand equations: e.g. "3 + ? = 7", "? + 4 = 9", "10 - ? = 4", "? - 3 = 5"
    missing_patterns = [
        (r"(-?\d+)\s*\+\s*\?\s*=\s*(-?\d+)", lambda a, c: c - a),
        (r"\?\s*\+\s*(-?\d+)\s*=\s*(-?\d+)", lambda b, c: c - b),
        (r"(-?\d+)\s*-\s*\?\s*=\s*(-?\d+)", lambda a, c: a - c),
        (r"\?\s*-\s*(-?\d+)\s*=\s*(-?\d+)", lambda b, c: c + b),
        (r"(-?\d+)\s*\*\s*\?\s*=\s*(-?\d+)", lambda a, c: c // a if a != 0 and c % a == 0 else None),
        (r"\?\s*\*\s*(-?\d+)\s*=\s*(-?\d+)", lambda b, c: c // b if b != 0 and c % b == 0 else None),
        # Reversed: "7 = 3 + ?"
        (r"(-?\d+)\s*=\s*(-?\d+)\s*\+\s*\?", lambda c, a: c - a),
        (r"(-?\d+)\s*=\s*\?\s*\+\s*(-?\d+)", lambda c, b: c - b),
        (r"(-?\d+)\s*=\s*(-?\d+)\s*-\s*\?", lambda c, a: a - c),
        (r"(-?\d+)\s*=\s*\?\s*-\s*(-?\d+)", lambda c, b: c + b),
    ]
    for pat, fn in missing_patterns:
        m = re.search(pat, s)
        if m:
            res = fn(int(m.group(1)), int(m.group(2)))
            if res is not None:
                return int(res)

    # 2. Equal groups & place value & Grade 1 phrasing
    m = re.search(
        r"(\d+)\s+(?:equal\s+)?(?:groups?|rows?|bags?|baskets?|box(?:es)?|packs?|sets?)\s+of\s+(\d+)",
        s,
        re.IGNORECASE,
    )
    if m:
        return int(m.group(1)) * int(m.group(2))

    m = re.search(
        r"(\d+)\s+hundreds?(?:\s*(?:\+|,|and)\s*)(\d+)\s+tens?(?:\s*(?:\+|,|and)\s*)(\d+)\s+ones?",
        s,
        re.IGNORECASE,
    )
    if m:
        return 100 * int(m.group(1)) + 10 * int(m.group(2)) + int(m.group(3))

    m = re.search(r"(\d+)\s+tens?(?:\s*(?:\+|,|and)\s*)(\d+)\s+ones?", s, re.IGNORECASE)
    if m:
        return 10 * int(m.group(1)) + int(m.group(2))

    m = re.search(r"how many tens in (\d+)", s, re.IGNORECASE)
    if m:
        return int(m.group(1)) // 10

    m = re.search(r"\bdouble\s+(?:of\s+)?(\d+)\b", s, re.IGNORECASE)
    if m:
        return 2 * int(m.group(1))

    m = re.search(r"\bhalf\s+(?:of\s+)?(\d+)\b", s, re.IGNORECASE)
    if m:
        return int(m.group(1)) // 2

    # 3. Numeric arithmetic sequences: "2, 4, 6, ?" or "Round 1 - 5, 10, ?, 20" or "2 -> 4 -> 6 -> ?"
    seq_candidate = s.split(":", 1)[-1].strip() if ":" in s else s
    seq_candidate = _strip_round_prefix(seq_candidate)
    seq_tokens: list[str] = []
    if re.search(r",|->|→|\|", seq_candidate) and "?" in seq_candidate:
        parts = [p.strip() for p in re.split(r"\s*(?:,|->|→|\|)\s*", seq_candidate) if p.strip()]
        if parts:
            parts[0] = re.sub(r"^.*?(?<![\d-])(-?\d+)$", r"\1", parts[0]).strip()
        if len(parts) >= 3 and all(re.fullmatch(r"-?\d+|\?", p) for p in parts):
            seq_tokens = parts
    elif not re.search(r"\d\s*[+\-*/=]\s*-?\d|=\s*\?", seq_candidate):
        seq_tokens = re.findall(r"-?\d+|\?", seq_candidate)

    if len(seq_tokens) >= 3 and seq_tokens.count("?") == 1:
        q_idx = seq_tokens.index("?")
        known = [(i, int(tok)) for i, tok in enumerate(seq_tokens) if tok != "?"]
        if len(known) >= 2:
            deltas = set()
            for (i1, v1), (i2, v2) in zip(known, known[1:]):
                gap = i2 - i1
                if gap > 0 and (v2 - v1) % gap == 0:
                    deltas.add((v2 - v1) // gap)
                else:
                    deltas.clear()
                    break
            if len(deltas) == 1:
                d = next(iter(deltas))
                ref_i, ref_v = known[0]
                return ref_v + (q_idx - ref_i) * d

    # 4. Standard arithmetic expression (single or multi-op, e.g. "7 + 5 = ?" or "4 * 5 + 3")
    m = re.search(r"(-?\d+(?:\s*[+\-*/]\s*-?\d+)+)", s)
    if m:
        return safe_eval_arithmetic_ast(m.group(1))

    return None


def extract_target_number(prompt: str) -> int | None:
    """Extract target integer for Bubble Pop target-sum prompts like 'Make 7!' or 'Target: 7'."""
    direct = solve_math_prompt(prompt)
    if direct is not None:
        return direct
    s = _strip_round_prefix(normalize_expr(prompt))
    m = re.search(
        r"(?:make|makes|target|equal(?:s|\s+to)?|sum(?:\s+of)?|find|pop(?:\s+bubbles?)?(?:\s+that\s+make)?)\s*:?\s*(-?\d+)\b",
        s,
        re.IGNORECASE,
    )
    if m:
        return int(m.group(1))
    nums = re.findall(r"-?\d+", s)
    if len(nums) == 1:
        return int(nums[0])
    return None


def _strip_pattern_lead_in(text: str) -> str:
    s = _strip_round_prefix(normalize_expr(text))
    if ":" in s:
        rhs = s.split(":", 1)[1].strip()
        if "?" in rhs:
            s = rhs
    # Strip sentence lead-in ending with word + ?/!/., e.g. "What comes next in the pattern? 🌈, 🐸, ..."
    m = re.match(r"^[A-Za-z][^.!?]*?[A-Za-z0-9][?!.]\s+(.+)$", s)
    if m and "?" in m.group(1):
        s = m.group(1).strip()
    s = re.sub(r"[.!]+$", "", s).strip()
    return s


def _solve_pattern_line(line: str) -> str | None:
    s = _strip_pattern_lead_in(line)
    raw_tokens = [
        tok.strip()
        for tok in re.split(r"(?:\s*(?:,|->|→|\|)\s*|\s+)", s)
        if tok.strip()
    ]
    if len(raw_tokens) < 3 or raw_tokens.count("?") != 1:
        return None
    q_idx = raw_tokens.index("?")
    n = len(raw_tokens)
    for period in range(1, n):
        if n - period < 2:
            continue
        ok = True
        verified_matches = 0
        for i in range(period, n):
            tok = raw_tokens[i]
            ref = raw_tokens[i % period]
            if tok == "?" or ref == "?":
                continue
            if ref.lower() != tok.lower():
                ok = False
                break
            verified_matches += 1
        if ok and verified_matches >= 1:
            target = raw_tokens[q_idx % period]
            if target != "?":
                return target
    return None


def solve_pattern_prompt(prompt: str) -> str | None:
    """Predict missing token '?' in a repeating sequence of words/symbols/emojis."""
    lines = [ln.strip() for ln in str(prompt or "").splitlines() if ln.strip()]
    for ln in reversed(lines):
        ans = _solve_pattern_line(ln)
        if ans is not None:
            return ans
    return _solve_pattern_line(str(prompt or ""))


def _extract_word_blank_regexes(raw_prompt: str) -> list[re.Pattern[str]]:
    """Convert blanked word clues like 'c _ k e', 'b _ _ t', 'sl _ _ p', 'SH _ _', 'c_ke' to regexes."""
    raw_text = str(raw_prompt or "")
    patterns: list[re.Pattern[str]] = []

    # 1. Spaced letter/blank chunks per clause (split on :, newlines, commas, semicolons, !)
    clauses = re.split(r"[:\n,;!()]+", raw_text)
    for clause in clauses:
        tokens = [t.strip("\"'[]{}.") for t in clause.strip().split() if t.strip("\"'[]{}.")]
        i = 0
        while i < len(tokens):
            j = i
            seq: list[str] = []
            has_blank = False
            has_alpha = False
            while j < len(tokens):
                tok = tokens[j]
                if re.fullmatch(r"[A-Za-z]+", tok):
                    if not has_blank:
                        if len(tok) >= 3:
                            break
                        if len(tok) == 2:
                            # A 2-letter chunk before a blank (like "sl _ _ p" or "SH _ _")
                            # must be immediately followed by a blank token.
                            if j + 1 >= len(tokens) or not re.fullmatch(r"_+|\?", tokens[j + 1]):
                                break
                    seq.append(tok)
                    has_alpha = True
                    j += 1
                elif re.fullmatch(r"_+|\?", tok):
                    seq.append(tok)
                    has_blank = True
                    j += 1
                else:
                    break
            if len(seq) >= 2 and has_blank and has_alpha:
                regex_parts = []
                for part in seq:
                    if set(part) <= {"_", "?"}:
                        regex_parts.append(f"[a-z]{{{len(part)}}}" if len(part) > 1 else "[a-z]")
                    else:
                        regex_parts.append(re.escape(part.lower()))
                patterns.append(re.compile("^" + "".join(regex_parts) + "$", re.IGNORECASE))
                i = j
            else:
                i += 1

    # 2. Unspaced blanked words: e.g. "c_ke", "b__t", "c_t", "c?t"
    raw_s = re.sub(r"\s+", " ", raw_text).strip()
    for tok in re.findall(r"\b[A-Za-z_?]+\b", raw_s):
        if ("_" in tok or "?" in tok) and re.search(r"[A-Za-z]", tok):
            regex_parts = ["[a-z]" if ch in ("_", "?") else re.escape(ch.lower()) for ch in tok]
            patterns.append(re.compile("^" + "".join(regex_parts) + "$", re.IGNORECASE))

    return patterns


def _filter_by_phonics_clues(prompt_text: str, candidates: list[str]) -> list[str]:
    """Narrow candidate words using explicit vowel-team or Silent-E phonics clues in the prompt."""
    if len(candidates) <= 1:
        return candidates

    # Explicit vowel team clue: e.g. "OA makes a long O sound" / "EE makes a long E sound"
    m_vt = re.search(r"\b([A-Za-z]{2,3})\s+(?:makes|says)\b", prompt_text)
    if m_vt:
        vt = m_vt.group(1).lower()
        if vt in _KNOWN_VOWEL_TEAMS:
            filtered = [c for c in candidates if vt in re.sub(r"[^a-z]", "", c.lower())]
            if filtered:
                return filtered

    # Silent E clue: e.g. "Silent E makes A say its name!"
    m_se = re.search(r"silent\s+e\s+makes\s+([a-z])\s+say", prompt_text, re.IGNORECASE)
    if m_se:
        v = m_se.group(1).lower()
        se_re = re.compile(rf"^[a-z]*{v}[bcdfghjklmnpqrstvwxyz]e$")
        filtered = [c for c in candidates if se_re.match(re.sub(r"[^a-z]", "", c.lower()))]
        if filtered:
            return filtered

    return candidates


def solve_rocket_prompt(prompt: str, choices: list[str]) -> int | str | None:
    """Solve Rocket Pattern & Word Hop prompts (math, pattern, or Grade 1 phonics/words)."""
    math_ans = solve_math_prompt(prompt)
    if math_ans is not None:
        return math_ans

    pat_ans = solve_pattern_prompt(prompt)
    if pat_ans is not None:
        return pat_ans

    raw_prompt = str(prompt or "")
    s = normalize_expr(raw_prompt)
    s_lower = s.lower()
    stripped_choices = [_strip_choice_prefix(c) for c in choices]

    # 1. Quoted target word: e.g. Find the sight word "the"
    m = re.search(r'["\']([A-Za-z]+)["\']', s)
    if m and "rhyme" not in s_lower and "opposite" not in s_lower:
        target = m.group(1)
        for c in stripped_choices:
            if c.lower() == target.lower():
                return c

    # 2. Sight word after colon: "Find the word: said"
    m = re.search(r"(?:word|find|tap|pick|choose)\s*:\s*([A-Za-z]+)\b", s, re.IGNORECASE)
    if m:
        target = m.group(1)
        for c in stripped_choices:
            if c.lower() == target.lower():
                return c

    # 3. Opposite of <word> or "<word> ↔ ?"
    m = re.search(r"opposite\s+of\s+[\"']?([A-Za-z]+)[\"']?", s, re.IGNORECASE)
    if not m:
        m = re.search(r"\b([A-Za-z]+)\s*(?:↔|<->)\s*\?", raw_prompt)
    if m:
        ant = _ANTONYMS.get(m.group(1).lower())
        if ant:
            for c in stripped_choices:
                if c.lower() == ant:
                    return c

    # 4. Compound word: e.g. "SUN + FLOWER" -> "SUNFLOWER"
    m = re.search(r"\b([A-Za-z]+)\s*\+\s*([A-Za-z]+)\b", raw_prompt)
    if m:
        compound = (m.group(1) + m.group(2)).lower()
        for c in stripped_choices:
            if re.sub(r"[^a-z]", "", c.lower()) == compound:
                return c

    # 5. Rhymes with <word> (or "hat / bat / ?")
    m = re.search(r"rhymes?\s+with\s+[\"']?([A-Za-z]+)[\"']?", s, re.IGNORECASE)
    if m:
        word = m.group(1).lower()
        best_choice = None
        best_len = 0
        for c in stripped_choices:
            cw = re.sub(r"[^a-z]", "", c.lower())
            if not cw or cw == word:
                continue
            common = 0
            while common < min(len(word), len(cw)) and word[-1 - common] == cw[-1 - common]:
                common += 1
            if common >= 2 and common > best_len:
                best_len = common
                best_choice = c
        if best_choice is not None:
            return best_choice

    m_rime = re.search(r"\b([A-Za-z]{2,})\s*/\s*([A-Za-z]{2,})\s*/\s*\?", raw_prompt)
    if m_rime:
        w1, w2 = m_rime.group(1).lower(), m_rime.group(2).lower()
        best_choice = None
        best_len = 0
        for c in stripped_choices:
            cw = re.sub(r"[^a-z]", "", c.lower())
            if not cw or cw in (w1, w2):
                continue
            common = 0
            while (
                common < min(len(w1), len(w2), len(cw))
                and w1[-1 - common] == cw[-1 - common]
                and w2[-1 - common] == cw[-1 - common]
            ):
                common += 1
            if common >= 2 and common > best_len:
                best_len = common
                best_choice = c
        if best_choice is not None:
            return best_choice

    # 6. Starts / ends with <letters> (handles "the P sound", "the SH sound", "the ST blend", "WH")
    m = re.search(
        r"starts?\s+with\s+(?:the\s+(?:letter|sound|blend|digraph)\s+|the\s+)?[\"']?([A-Za-z]+)[\"']?(?:\s+(?:sound|blend|letters?|digraph))?",
        s,
        re.IGNORECASE,
    )
    if m:
        pref = m.group(1).lower()
        matches = [c for c in stripped_choices if re.sub(r"[^a-z]", "", c.lower()).startswith(pref)]
        if len(matches) == 1:
            return matches[0]
        if len(matches) > 1:
            narrowed = _filter_by_phonics_clues(raw_prompt, matches)
            if len(narrowed) == 1:
                return narrowed[0]
            return matches[0]

    m = re.search(
        r"ends?\s+with\s+(?:the\s+(?:letter|sound|blend|digraph)\s+|the\s+)?[\"']?([A-Za-z]+)[\"']?(?:\s+(?:sound|blend|letters?|digraph))?",
        s,
        re.IGNORECASE,
    )
    if m:
        suf = m.group(1).lower()
        matches = [c for c in stripped_choices if re.sub(r"[^a-z]", "", c.lower()).endswith(suf)]
        if matches:
            return matches[0]

    # 7. Letter-blank pattern matching: "c _ k e", "b _ _ t", "sl _ _ p", "p l _ y", "P _ _", "c ? t"
    blank_regexes = _extract_word_blank_regexes(raw_prompt)
    for pat_re in blank_regexes:
        matches = [
            c
            for c in stripped_choices
            if len(re.sub(r"[^a-z]", "", c.lower())) > 1
            and pat_re.match(re.sub(r"[^a-z]", "", c.lower()))
        ]
        if len(matches) == 1:
            return matches[0]
        if len(matches) > 1:
            narrowed = _filter_by_phonics_clues(raw_prompt, matches)
            if len(narrowed) == 1:
                return narrowed[0]
            return narrowed[0]

    # 8. Vowel-team / Silent-E phonics clues directly on choices (even without blanks)
    phonics_filtered = _filter_by_phonics_clues(raw_prompt, stripped_choices)
    if len(phonics_filtered) == 1:
        return phonics_filtered[0]

    # 9. Action word / verb matching (using animal context hints when available, then core Grade 1 verbs)
    if "action word" in s_lower or "verb" in s_lower:
        for cue, preferred in _ANIMAL_ACTION_HINTS.items():
            if cue in s_lower or cue in raw_prompt:
                for pword in preferred:
                    for c in stripped_choices:
                        if re.sub(r"[^a-z]", "", c.lower()) == pword:
                            return c
        verb_matches = [
            c for c in stripped_choices if re.sub(r"[^a-z]", "", c.lower()) in _GRADE1_ACTION_VERBS
        ]
        if len(verb_matches) == 1:
            return verb_matches[0]

    # 10. Correctly spelled / sight word check against standard Grade 1 English vocabulary
    if any(kw in s_lower for kw in ("sight word", "correctly spelled", "spelled")):
        g1_matches = [
            c for c in stripped_choices if re.sub(r"[^a-z]", "", c.lower()) in _GRADE1_WORDS
        ]
        if len(g1_matches) == 1:
            return g1_matches[0]
        dict_words = _get_system_dict_words()
        if dict_words:
            dict_matches = [
                c for c in stripped_choices if re.sub(r"[^a-z]", "", c.lower()) in dict_words
            ]
            if len(dict_matches) == 1:
                return dict_matches[0]

    return None


def _strip_choice_prefix(choice_text: str) -> str:
    s = str(choice_text or "").strip()
    s = re.sub(
        r"^(?:\[\d+\]|\d+\s*[).:]|(?:Door|Key|Option)\s*#?\s*(?:\d+|[A-Da-d])\s*[:\-]?|[A-Da-d]\s*[).:])\s*",
        "",
        s,
        flags=re.IGNORECASE,
    )
    s = re.sub(
        r"\s*\((?:(?:Door|Key|Press|Option|Choice)\s*#?\s*[A-Za-z0-9]+|\d+)\)\s*$",
        "",
        s,
        flags=re.IGNORECASE,
    )
    return s.strip()


def _parse_choice_int(raw_choice: str) -> int | None:
    stripped = _strip_choice_prefix(raw_choice)
    if re.fullmatch(r"-?\d+", stripped):
        return int(stripped)
    # Support arithmetic expressions inside choices (e.g. Bubble Pop target sums: "3 + 4")
    norm = normalize_expr(stripped)
    if re.search(r"-?\d+\s*[+\-*/]\s*-?\d+", norm):
        expr_val = solve_math_prompt(norm)
        if expr_val is not None:
            return expr_val
    nums = re.findall(r"-?\d+", stripped)
    return int(nums[0]) if nums else None


def pick_choice_index(
    choices: list[str], expected: int | str | None, want_correct: bool = True
) -> int:
    """Pick matching (or deliberately non-matching) choice index safely."""
    if not choices:
        raise AssertionError("No choices provided to pick_choice_index")
    if expected is None:
        raise AssertionError(f"Cannot resolve prompt answer for choices={choices!r}")

    if isinstance(expected, int):
        parsed_vals = [_parse_choice_int(raw) for raw in choices]

        if want_correct:
            for i, val in enumerate(parsed_vals):
                if val == expected:
                    return i
            raise AssertionError(
                f"Expected int {expected} not found in choices={choices!r} (parsed={parsed_vals!r})"
            )
        for i, val in enumerate(parsed_vals):
            if val is not None and val != expected:
                return i
        for i, raw in enumerate(choices):
            if str(expected) not in _strip_choice_prefix(raw):
                return i
        raise AssertionError(f"No wrong choice found for expected={expected} in {choices!r}")

    # String matching
    target_l = str(expected).strip().lower()
    matches: list[bool] = []
    for raw in choices:
        stripped = _strip_choice_prefix(raw).lower()
        matches.append(stripped == target_l)
    if want_correct and not any(matches):
        matches = [target_l in _strip_choice_prefix(raw).lower() for raw in choices]

    if want_correct:
        for i, ok in enumerate(matches):
            if ok:
                return i
        raise AssertionError(f"Expected text {expected!r} not found in choices={choices!r}")

    for i, ok in enumerate(matches):
        if not ok:
            return i
    raise AssertionError(f"No wrong text choice found for expected={expected!r} in {choices!r}")


def parse_first_int(text: str) -> int:
    m = re.search(r"-?\d+", str(text or ""))
    if not m:
        raise AssertionError(f"No integer found in text: {text!r}")
    return int(m.group(0))


def parse_hearts(text: str) -> int:
    s = str(text or "")
    m = re.search(r"\d+", s)
    if m:
        return int(m.group(0))
    # Count full heart glyphs (ignoring empty/broken heart glyphs)
    return len(re.findall(r"[♥❤🩷💖💗]", s))


def solve_parent_gate_expr(modal_text: str) -> int:
    s = normalize_expr(modal_text)
    # Strip parenthetical/range annotations like "(1-8)", "Tiers 1 - 8", "Steps 1-3", and ISO dates
    cleaned = re.sub(r"\(\s*\d+\s*-\s*\d+\s*\)", " ", s)
    cleaned = re.sub(
        r"\b(?:Tiers?|Grades?|Ages?|Levels?|Steps?|Parts?|Items?|Questions?)\s+\d+\s*-\s*\d+\b",
        " ",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(r"\b\d{4}-\d{2}-\d{2}\b", " ", cleaned)
    # Support simple worded arithmetic between numbers
    cleaned = re.sub(
        r"(?<=\d)\s+(?:multiplied\s+by|times)\s+(?=-?\d)",
        " * ",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"(?<=\d)\s+divided\s+by\s+(?=-?\d)",
        " / ",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"(?<=\d)\s+plus\s+(?=-?\d)",
        " + ",
        cleaned,
        flags=re.IGNORECASE,
    )
    cleaned = re.sub(
        r"(?<=\d)\s+minus\s+(?=-?\d)",
        " - ",
        cleaned,
        flags=re.IGNORECASE,
    )
    raw_matches = list(re.finditer(r"-?\d+(?:\s*[+\-*/]\s*-?\d+)+", cleaned))
    if not raw_matches:
        raise AssertionError(f"Could not find parent gate arithmetic in: {modal_text!r}")

    valid_matches: list[re.Match[str]] = []
    for m in raw_matches:
        try:
            safe_eval_arithmetic_ast(m.group(0))
            valid_matches.append(m)
        except ValueError:
            pass
    matches = valid_matches if valid_matches else raw_matches

    status_label_re = re.compile(
        r"\b(?:score|accuracy|progress|hearts?|stars?|tier|level|correct|attempts?|step|round|date|page)\s*[:=]?\s*$",
        re.IGNORECASE,
    )
    math_verb_re = re.compile(
        r"\b(?:solve|what\s+is|calculate|compute|evaluate|find)\s*[:=]?\s*$",
        re.IGNORECASE,
    )

    def _score_candidate(m: re.Match[str]) -> tuple[int, int, int]:
        expr = m.group(0)
        prefix_ctx = cleaned[max(0, m.start() - 28) : m.start()].lower()
        suffix_ctx = cleaned[m.end() : m.end() + 8]
        has_math_verb = bool(math_verb_re.search(prefix_ctx))
        has_trailing_eq_q = bool(re.search(r"^\s*[=?]", suffix_ctx))
        if has_math_verb or has_trailing_eq_q:
            ctx_score = 2
        elif status_label_re.search(prefix_ctx):
            ctx_score = -2
        elif re.search(r"[:=]\s*$", prefix_ctx):
            ctx_score = 1
        else:
            ctx_score = 0

        is_bare_ratio = bool(re.fullmatch(r"\d+/\d+", expr))
        if is_bare_ratio and not (has_math_verb or has_trailing_eq_q):
            op_score = 0
        else:
            op_score = 1 if any(op in expr for op in ("*", "/", "+")) else 0
        return (ctx_score, op_score, len(expr))

    best = max(matches, key=_score_candidate)
    return safe_eval_arithmetic_ast(best.group(0))


# ---------------------------------------------------------------------------
# Browser / Opaque-Box UI Helpers
# ---------------------------------------------------------------------------


def read_profile(session: ChromeCDPSession) -> dict[str, Any] | None:
    raw = session.get_local_storage(STORAGE_KEY)
    if not raw:
        return None
    return json.loads(raw)


def reset_clean_state(session: ChromeCDPSession, url: str) -> None:
    session.navigate(url)
    session.clear_local_storage()
    session.clear_console_errors()
    session.navigate(url)
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=10.0)


def assert_zero_errors(session: ChromeCDPSession, context: str) -> None:
    errs = session.get_console_errors(drain=True)
    if errs:
        raise AssertionError(f"Console/runtime errors during {context}: {errs}")


def maybe_screenshot(
    session: ChromeCDPSession, screenshots_dir: Path | None, filename: str
) -> None:
    if screenshots_dir is None:
        return
    screenshots_dir.mkdir(parents=True, exist_ok=True)
    out = session.capture_screenshot(screenshots_dir / filename)
    data = Path(out).read_bytes()
    if data[:8] != b"\x89PNG\r\n\x1a\n":
        raise AssertionError(f"Invalid PNG header in screenshot {out}")


def find_visible_selector(session: ChromeCDPSession, candidates: list[str]) -> str | None:
    for sel in candidates:
        if session.is_visible(sel):
            return sel
    return None


def get_visible_choice_elements(
    session: ChromeCDPSession, prefix_or_selectors: str | list[str]
) -> list[tuple[str, str]]:
    """Return [(selector, text), ...] for visible, enabled choice buttons atomically."""
    if isinstance(prefix_or_selectors, str):
        selectors = [f'[data-testid="{prefix_or_selectors}{i}"]' for i in range(6)]
    else:
        selectors = list(prefix_or_selectors)

    if not selectors:
        return []

    items = session.eval_js(
        f"""(() => {{
            {_IS_VISIBLE_FN}
            const sels = {json.dumps(selectors)};
            const out = [];
            for (const sel of sels) {{
                const el = __findTarget(sel, true);
                if (!el) continue;
                const disabled = !!el.disabled || el.getAttribute('aria-disabled') === 'true';
                if (disabled) continue;
                const txt = (el.innerText !== undefined && el.innerText !== '' ? el.innerText : (el.textContent || '')).trim();
                out.push([sel, txt]);
            }}
            return out;
        }})()"""
    )
    return [(str(sel), str(txt)) for sel, txt in (items or [])]


def open_grownup_dashboard(session: ChromeCDPSession) -> None:
    session.click_selector('[data-testid="grownup-btn"]')
    session.wait_for_selector('[data-testid="grownup-modal"]', visible=True, timeout=8.0)

    if session.is_visible('[data-testid="parent-gate-input"]'):
        modal_text = session.get_text('[data-testid="grownup-modal"]')
        ans = solve_parent_gate_expr(modal_text)
        session.fill_selector('[data-testid="parent-gate-input"]', str(ans))
        session.click_selector('[data-testid="parent-gate-submit"]')
    elif not session.is_visible('[data-testid="manual-tier-select"]'):
        hold_sel = find_visible_selector(
            session,
            [
                '[data-testid="grownup-modal"] [data-testid*="hold"]',
                '[data-testid="grownup-modal"] [data-testid="parent-gate-submit"]',
            ],
        )
        if hold_sel:
            session.hold_selector(hold_sel, duration_sec=2.1)

    session.wait_for_selector('[data-testid="manual-tier-select"]', visible=True, timeout=8.0)
    session.wait_for_selector('[data-testid="tier-stats-list"]', visible=True, timeout=8.0)


def close_grownup_dashboard(session: ChromeCDPSession) -> None:
    session.click_selector('[data-testid="close-grownup-btn"]')
    deadline = time.monotonic() + 5.0
    while time.monotonic() < deadline:
        if not session.is_visible('[data-testid="grownup-modal"]'):
            return
        time.sleep(0.05)
    raise AssertionError("grownup-modal remained visible after clicking close-grownup-btn")


def set_tier_via_dashboard(session: ChromeCDPSession, tier: int) -> None:
    open_grownup_dashboard(session)
    session.select_option('[data-testid="manual-tier-select"]', str(tier))
    time.sleep(0.1)
    close_grownup_dashboard(session)


def _parse_cozy_toggle_text(text: str) -> bool:
    s = str(text or "").lower()
    m = re.search(r"(?::|cozy(?:\s+mode)?(?:\s+is)?)\s*(on|off)\b", s)
    if m:
        return m.group(1) == "on"
    stripped = re.sub(r"\([^)]*\)", " ", s)
    if re.search(r"\boff\b", stripped):
        return False
    return bool(re.search(r"\bon\b", stripped))


def ensure_cozy_mode(session: ChromeCDPSession, desired: bool) -> None:
    session.wait_for_selector('[data-testid="cozy-toggle-btn"]', visible=True)

    def _is_cozy_on() -> bool:
        prof = read_profile(session)
        if prof is not None and "cozyMode" in prof:
            return bool(prof["cozyMode"])
        pressed = session.get_attribute('[data-testid="cozy-toggle-btn"]', "aria-pressed")
        if pressed in ("true", "false"):
            return pressed == "true"
        txt = session.get_text('[data-testid="cozy-toggle-btn"]').lower()
        return _parse_cozy_toggle_text(txt)

    if _is_cozy_on() != desired:
        session.click_selector('[data-testid="cozy-toggle-btn"]')
        time.sleep(0.1)
    if _is_cozy_on() != desired:
        raise AssertionError(f"Failed to set Cozy mode to {desired}")


def complete_placement_adventure(
    session: ChromeCDPSession,
    want_correct_fn: Callable[[int], bool] | None = None,
    screenshots_dir: Path | None = None,
    screenshot_name: str | None = None,
) -> int:
    session.click_selector('[data-testid="start-placement-btn"]')
    session.wait_for_selector('[data-testid="placement-screen"]', visible=True, timeout=8.0)

    captured = False
    for step in range(12):
        if session.is_visible('[data-testid="placement-done-btn"]'):
            break
        session.wait_for_selector('[data-testid="placement-prompt"]', visible=True, timeout=5.0)

        # Poll briefly (~1.0s) for placement-choice-0 to become visible/enabled or placement-done-btn to appear
        ready_deadline = time.monotonic() + 1.0
        choices: list[tuple[str, str]] = []
        done_ready = False
        while time.monotonic() < ready_deadline:
            if session.is_visible('[data-testid="placement-done-btn"]'):
                done_ready = True
                break
            choices = get_visible_choice_elements(session, "placement-choice-")
            if choices and (
                any(sel == '[data-testid="placement-choice-0"]' for sel, _ in choices)
                or not session.is_visible('[data-testid="placement-choice-0"]')
            ):
                break
            time.sleep(0.05)

        if done_ready or session.is_visible('[data-testid="placement-done-btn"]'):
            break

        prompt_text = session.get_text('[data-testid="placement-prompt"]')
        if not choices:
            choices = get_visible_choice_elements(session, "placement-choice-")
        if not choices:
            if session.is_visible('[data-testid="placement-done-btn"]'):
                break
            raise AssertionError(f"No enabled placement choices for prompt={prompt_text!r}")

        if not captured and screenshots_dir is not None and screenshot_name:
            maybe_screenshot(session, screenshots_dir, screenshot_name)
            captured = True

        expected = solve_math_prompt(prompt_text)
        want_ok = True if want_correct_fn is None else bool(want_correct_fn(step))
        idx = pick_choice_index([c[1] for c in choices], expected, want_correct=want_ok)
        session.click_selector(choices[idx][0])
        time.sleep(0.15)

    session.wait_for_selector('[data-testid="placement-done-btn"]', visible=True, timeout=8.0)
    if not captured and screenshots_dir is not None and screenshot_name:
        maybe_screenshot(session, screenshots_dir, screenshot_name)
    session.click_selector('[data-testid="placement-done-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=8.0)
    return parse_first_int(session.get_text('[data-testid="current-tier-badge"]'))


def step_crossy_round(
    session: ChromeCDPSession,
    want_correct: bool = True,
    use_keyboard_choice: bool = False,
    max_hops: int = 16,
) -> dict[str, Any]:
    """Hop forward if needed until a math signal/door prompt activates, then answer it."""
    choices: list[tuple[str, str]] = []
    prompt_text = ""

    for hop in range(max_hops):
        if session.is_visible('[data-testid="math-prompt"]'):
            prompt_text = session.get_text('[data-testid="math-prompt"]').strip()
            choices = get_visible_choice_elements(session, "math-choice-")
            if choices and solve_math_prompt(prompt_text) is not None:
                break
        if hop % 2 == 0:
            session.press_key("ArrowUp", hold_ms=35)
        else:
            session.click_selector('[data-testid="move-up"]')
        time.sleep(0.18)
    else:
        # Final check after last hop
        if session.is_visible('[data-testid="math-prompt"]'):
            prompt_text = session.get_text('[data-testid="math-prompt"]').strip()
            choices = get_visible_choice_elements(session, "math-choice-")

    expected = solve_math_prompt(prompt_text)
    if expected is None or not choices:
        raise AssertionError(
            f"Crossy math prompt did not become solvable after {max_hops} hops: "
            f"prompt={prompt_text!r}, choices={choices!r}"
        )

    score_before = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    hearts_before = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
    tier_before = parse_first_int(session.get_text('[data-testid="crossy-tier"]'))
    feedback_before = session.get_text('[data-testid="crossy-feedback"]')
    canvas_before = session.inspect_canvas('[data-testid="crossy-canvas"]')

    idx = pick_choice_index([c[1] for c in choices], expected, want_correct=want_correct)

    if use_keyboard_choice and idx in (0, 1, 2):
        session.press_key(str(idx + 1), hold_ms=35)
    else:
        session.click_selector(choices[idx][0])

    time.sleep(0.22)
    if want_correct:
        # Cross the cleared road/river/door gate so score/progress advances cleanly.
        session.press_key("ArrowUp", hold_ms=35)
        time.sleep(0.2)

    score_after = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    hearts_after = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
    tier_after = parse_first_int(session.get_text('[data-testid="crossy-tier"]'))
    feedback_after = session.get_text('[data-testid="crossy-feedback"]')
    canvas_after = session.inspect_canvas('[data-testid="crossy-canvas"]')

    return {
        "prompt": prompt_text,
        "expected": expected,
        "picked_idx": idx,
        "score_before": score_before,
        "score_after": score_after,
        "hearts_before": hearts_before,
        "hearts_after": hearts_after,
        "tier_before": tier_before,
        "tier_after": tier_after,
        "feedback_before": feedback_before,
        "feedback_after": feedback_after,
        "canvas_changed": canvas_after.get("hash") != canvas_before.get("hash"),
    }


def _read_companion_display_context(
    session: ChromeCDPSession, screen_sel: str, screen_prefix: str
) -> list[str]:
    """Read visible displayItems / sequence / clue elements inside a mini-game screen."""
    explicit_sel = ", ".join(
        [
            f'{screen_sel} [data-testid="{screen_prefix}-display"]',
            f'{screen_sel} [data-testid*="display"]',
            f'{screen_sel} [data-testid*="sequence"]',
            f'{screen_sel} [data-testid*="items"]',
            f'{screen_sel} [data-testid*="clue"]',
        ]
    )
    texts = session.get_visible_texts(explicit_sel)
    if texts:
        return texts

    # Fallback: read visible non-choice, non-HUD card/clue elements inside screen_sel
    fallback_texts = session.eval_js(
        f"""(() => {{
            {_IS_VISIBLE_FN}
            const root = __findTarget({json.dumps(screen_sel)}, true);
            if (!root) return [];
            const out = [];
            const candidates = root.querySelectorAll('[data-testid], .display-items, .sequence, .clue, .card');
            for (const el of candidates) {{
                if (!__isElVisible(el)) continue;
                if (el.closest('button') || el.tagName === 'BUTTON' || el.tagName === 'CANVAS') continue;
                const tid = (el.getAttribute('data-testid') || '').toLowerCase();
                if (
                    tid.includes('choice') || tid.includes('score') || tid.includes('feedback') ||
                    tid.includes('prompt') || tid.includes('tier') || tid.includes('back-hub') ||
                    tid.includes('hearts') || tid.includes('title') || tid.includes('screen')
                ) continue;
                if (el.querySelector('button, [data-testid*="choice"], [data-testid*="prompt"]')) continue;
                const txt = (el.innerText !== undefined && el.innerText !== '' ? el.innerText : (el.textContent || '')).trim();
                if (txt) out.push(txt);
            }}
            return out;
        }})()"""
    )
    return [str(x) for x in (fallback_texts or []) if str(x).strip()]


def _probe_companion_choices(
    session: ChromeCDPSession,
    screen_sel: str,
    choice_candidates: list[str],
) -> tuple[list[tuple[str, str]], bool]:
    """Atomically return (enabled_visible_choices, any_choice_elements_in_dom)."""
    choices = get_visible_choice_elements(session, choice_candidates)
    if choices:
        return choices, True

    probe = session.eval_js(
        f"""(() => {{
            {_IS_VISIBLE_FN}
            const root = __findTarget({json.dumps(screen_sel)}, true);
            if (!root) return {{ hasChoiceDom: false, enabledChoices: [] }};
            const candSels = {json.dumps(choice_candidates)};
            const seen = new Set();
            const all = [];
            for (const s of candSels) {{
                for (const el of root.querySelectorAll(s)) {{
                    if (!seen.has(el)) {{ seen.add(el); all.push(el); }}
                }}
            }}
            for (const el of root.querySelectorAll('[data-testid*="choice"], [data-testid*="bubble-opt"], button[data-choice]')) {{
                if (!seen.has(el)) {{ seen.add(el); all.push(el); }}
            }}
            const vis = all.filter(el => __isElVisible(el));
            const enabledChoices = [];
            for (const el of vis) {{
                if (el.disabled || el.getAttribute('aria-disabled') === 'true') continue;
                const tid = el.getAttribute('data-testid');
                if (!tid) continue;
                const txt = (el.innerText !== undefined && el.innerText !== '' ? el.innerText : (el.textContent || '')).trim();
                enabledChoices.push([`[data-testid="${{tid}}"]`, txt]);
            }}
            return {{ hasChoiceDom: vis.length > 0 || all.length > 0, enabledChoices }};
        }})()"""
    )
    if not probe:
        return [], False
    has_choice_dom = bool(probe.get("hasChoiceDom"))
    dyn_choices = [(str(sel), str(txt)) for sel, txt in (probe.get("enabledChoices") or []) if sel]
    if dyn_choices:
        return dyn_choices, True
    return [], has_choice_dom


def play_companion_game_round(
    session: ChromeCDPSession, screen_prefix: str, want_correct: bool = True
) -> dict[str, Any]:
    """Interact with Bubble Pop or Rocket Hop via opaque-box selectors."""
    screen_sel = f'[data-testid="{screen_prefix}-screen"]'
    session.wait_for_selector(screen_sel, visible=True, timeout=8.0)

    canvas_sel = find_visible_selector(
        session, [f'[data-testid="{screen_prefix}-canvas"]', f"{screen_sel} canvas"]
    )

    choice_candidates = [
        f'[data-testid="{screen_prefix}-choice-{i}"]' for i in range(6)
    ]
    prompt_candidates = [
        f'[data-testid="{screen_prefix}-prompt"]',
        f"{screen_sel} [data-testid*='prompt']",
        '[data-testid="math-prompt"]',
    ]

    # Poll up to 2.5s for enabled visible choices (clearing 520ms/1050ms/560ms/1750ms
    # roundResolved locks) OR confirm zero choice buttons exist in DOM before canvas fallback.
    choices: list[tuple[str, str]] = []
    has_choice_dom = False
    poll_start = time.monotonic()
    choice_deadline = poll_start + 2.5
    while time.monotonic() < choice_deadline:
        choices, has_choice_dom = _probe_companion_choices(
            session, screen_sel, choice_candidates
        )
        if choices:
            break
        if (
            not has_choice_dom
            and (time.monotonic() - poll_start) >= 0.15
            and find_visible_selector(session, prompt_candidates)
        ):
            break
        time.sleep(0.05)

    if has_choice_dom and not choices:
        raise AssertionError(
            f"Timed out waiting for enabled choice buttons on {screen_sel} (choices remained disabled)"
        )

    # Check canvas & read prompt/display/score/feedback AFTER enabled choices appear
    # so prompt and choices are guaranteed to belong to the same round.
    canvas_before = None
    if canvas_sel:
        canvas_before = session.inspect_canvas(canvas_sel)
        if not canvas_before.get("ok"):
            raise AssertionError(f"{screen_prefix} canvas failed non-blank check: {canvas_before}")

    prompt_sel = find_visible_selector(session, prompt_candidates)
    if not prompt_sel:
        raise AssertionError(f"Could not find visible prompt on {screen_sel}")
    prompt_text = session.get_text(prompt_sel).strip()

    display_texts = _read_companion_display_context(session, screen_sel, screen_prefix)
    extra_display = [t for t in display_texts if t and t not in prompt_text]
    combined_prompt = (
        f"{prompt_text}\n" + "\n".join(extra_display) if extra_display else prompt_text
    )

    score_sel = find_visible_selector(
        session,
        [
            f'[data-testid="{screen_prefix}-score"]',
            f"{screen_sel} [data-testid*='score']",
        ],
    )
    score_before = parse_first_int(session.get_text(score_sel)) if score_sel else None

    feedback_sel = find_visible_selector(
        session,
        [
            f'[data-testid="{screen_prefix}-feedback"]',
            f"{screen_sel} [data-testid*='feedback']",
        ],
    )
    feedback_before = session.get_text(feedback_sel).strip() if feedback_sel else ""

    clicked_selector: str | None = None
    if choices:
        if screen_prefix == "rocket":
            expected = solve_rocket_prompt(combined_prompt, [c[1] for c in choices])
        else:
            expected = extract_target_number(combined_prompt)
        idx = pick_choice_index([c[1] for c in choices], expected, want_correct=want_correct)
        clicked_selector = choices[idx][0]
        session.click_selector(clicked_selector)
    elif canvas_sel:
        if screen_prefix == "rocket":
            expected = solve_rocket_prompt(combined_prompt, [])
        else:
            expected = extract_target_number(combined_prompt)
        if expected is None:
            raise AssertionError(
                f"Cannot resolve prompt target for canvas-only {screen_prefix}: {combined_prompt!r}"
            )
        session.click_selector(canvas_sel)
    else:
        raise AssertionError(f"No interactive choices or canvas found on {screen_sel}")

    # Poll briefly for score/feedback/prompt/canvas update
    score_after = score_before
    prompt_after = prompt_text
    feedback_after = feedback_before
    canvas_after = canvas_before
    deadline = time.monotonic() + 0.8
    while time.monotonic() < deadline:
        time.sleep(0.12)
        if score_sel:
            score_after = parse_first_int(session.get_text(score_sel))
        if session.is_visible(prompt_sel):
            prompt_after = session.get_text(prompt_sel).strip()
        if feedback_sel and session.is_visible(feedback_sel):
            feedback_after = session.get_text(feedback_sel).strip()
        if canvas_sel:
            canvas_after = session.inspect_canvas(canvas_sel)
        progressed_now = (
            (score_before is not None and score_after is not None and score_after > score_before)
            or (prompt_after != prompt_text)
            or (feedback_after != feedback_before and bool(feedback_after))
        )
        if progressed_now:
            break

    clicked_choice_disabled = (
        session.is_disabled(clicked_selector) if clicked_selector else False
    )

    canvas_changed = (
        canvas_after is not None
        and canvas_before is not None
        and canvas_after.get("hash") != canvas_before.get("hash")
    )

    return {
        "prompt": prompt_text,
        "display_context": extra_display,
        "expected": expected,
        "had_dom_choices": bool(choices),
        "clicked_selector": clicked_selector,
        "clicked_choice_disabled": clicked_choice_disabled,
        "score_before": score_before,
        "score_after": score_after,
        "prompt_changed": prompt_after != prompt_text,
        "feedback_changed": feedback_after != feedback_before and bool(feedback_after),
        "feedback_after": feedback_after,
        "canvas_changed": canvas_changed,
    }


def _strip_js_comments(js_text: str, strip_strings: bool = False) -> str:
    """Strip /* ... */ and // ... JS comments while respecting string/template literals."""
    pattern = re.compile(
        r"('(?:\\.|[^'\\])*'|\"(?:\\.|[^\"\\])*\"|`(?:\\.|[^`\\])*`)"
        r"|(/\*[\s\S]*?\*/|//[^\n]*)"
    )

    def _repl(m: re.Match[str]) -> str:
        if m.group(2) is not None:
            return ""
        return '""' if strip_strings else m.group(1)

    return pattern.sub(_repl, js_text)


# ---------------------------------------------------------------------------
# Tier 1: Feature Coverage (6 Tests)
# ---------------------------------------------------------------------------


def t1_deliverables_and_launchers(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del session, url, screenshots_dir

    index_path = PROJECT_ROOT / "index.html"
    if not index_path.is_file():
        raise AssertionError(f"Missing {index_path}")
    index_html = index_path.read_text(encoding="utf-8")
    if re.search(r'<script[^>]+type\s*=\s*["\']module["\']', index_html, re.IGNORECASE):
        raise AssertionError("index.html must not use <script type='module'> (breaks file://)")

    js_files = list((PROJECT_ROOT / "js").rglob("*.js")) if (PROJECT_ROOT / "js").is_dir() else []
    if not js_files:
        raise AssertionError(f"No JS files found under {PROJECT_ROOT / 'js'}")

    # Check only <script>...</script> bodies inside index.html (ignoring HTML prose) plus all *.js files
    script_bodies = re.findall(
        r"<script\b[^>]*>([\s\S]*?)</script>", index_html, flags=re.IGNORECASE
    )
    js_sources: list[tuple[str, str]] = [
        (f"{index_path}#script[{i}]", body)
        for i, body in enumerate(script_bodies)
        if body.strip()
    ]
    for path in js_files:
        js_sources.append((str(path), path.read_text(encoding="utf-8")))

    for label, txt in js_sources:
        no_comments_or_strings = _strip_js_comments(txt, strip_strings=True)
        if re.search(r"^\s*(?:import|export)\s+", no_comments_or_strings, re.MULTILINE):
            raise AssertionError(f"ES module import/export syntax found in {label}")
        no_comments = _strip_js_comments(txt, strip_strings=False)
        if re.search(r"\bfetch\s*\(\s*['\"](?!https?://)", no_comments):
            raise AssertionError(f"Local fetch() call found in {label} (unsafe on file://)")

    cmd_path = PROJECT_ROOT / "Play Games.command"
    if not cmd_path.is_file():
        raise AssertionError(f"Missing {cmd_path}")
    mode = cmd_path.stat().st_mode
    if (mode & 0o111) == 0:
        raise AssertionError(f"{cmd_path} is not executable (mode={oct(mode)})")
    cmd_text = cmd_path.read_text(encoding="utf-8")
    if not cmd_text.startswith("#!"):
        raise AssertionError("Play Games.command missing shebang (#!)")
    if "python3" not in cmd_text or "http.server" not in cmd_text:
        raise AssertionError("Play Games.command must invoke python3 -m http.server")
    syntax = subprocess.run(["bash", "-n", str(cmd_path)], capture_output=True, text=True)
    if syntax.returncode != 0:
        raise AssertionError(f"bash -n failed on Play Games.command: {syntax.stderr}")

    readme_path = PROJECT_ROOT / "README.md"
    if not readme_path.is_file():
        raise AssertionError(f"Missing {readme_path}")
    readme = readme_path.read_text(encoding="utf-8")
    if len(readme) < 400:
        raise AssertionError(f"README.md too short ({len(readme)} chars < 400)")
    for needle in ("index.html", "Play Games.command"):
        if needle not in readme:
            raise AssertionError(f"README.md missing reference to {needle!r}")

    ideas_path = PROJECT_ROOT / "CUSTOMIZATIONS_AND_GAME_IDEAS.md"
    if not ideas_path.is_file():
        raise AssertionError(f"Missing {ideas_path}")
    ideas = ideas_path.read_text(encoding="utf-8")
    if len(ideas) < 1500:
        raise AssertionError(f"CUSTOMIZATIONS_AND_GAME_IDEAS.md too short ({len(ideas)} < 1500)")
    ideas_l = ideas.lower()
    for required_kw in ("agy-customizations", "agy-game-studio", "skill", "plugin"):
        if required_kw not in ideas_l:
            raise AssertionError(f"CUSTOMIZATIONS_AND_GAME_IDEAS.md missing {required_kw!r}")
    if "mcp" not in ideas_l and "connector" not in ideas_l:
        raise AssertionError("CUSTOMIZATIONS_AND_GAME_IDEAS.md missing MCP/connectors inventory")
    idea_headings = re.findall(r"^#{2,4}\s+.*(?:\d+[.)]|Idea|Game).+$", ideas, re.MULTILINE | re.IGNORECASE)
    numbered_ideas = re.findall(r"^\s*\d+\.\s+\*\*[^*]+\*\*", ideas, re.MULTILINE)
    sub_headings = re.findall(r"^###\s+.+$", ideas, re.MULTILINE)
    if max(len(idea_headings), len(numbered_ideas), len(sub_headings)) < 5:
        raise AssertionError(
            "Expected >= 5 game ideas in CUSTOMIZATIONS_AND_GAME_IDEAS.md "
            f"(found idea_headings={len(idea_headings)}, numbered={len(numbered_ideas)}, h3={len(sub_headings)})"
        )


def t1_hub_boot_and_controls(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    reset_clean_state(session, url)
    for sel in (
        '[data-testid="hub-screen"]',
        '[data-testid="current-tier-badge"]',
        '[data-testid="stars-count"]',
        '[data-testid="play-crossy-btn"]',
        '[data-testid="play-bubble-btn"]',
        '[data-testid="play-rocket-btn"]',
        '[data-testid="start-placement-btn"]',
        '[data-testid="grownup-btn"]',
        '[data-testid="mute-btn"]',
        '[data-testid="cozy-toggle-btn"]',
    ):
        if not session.is_visible(sel):
            raise AssertionError(f"Hub control not visible: {sel}")
    tier = parse_first_int(session.get_text('[data-testid="current-tier-badge"]'))
    if not (1 <= tier <= 8):
        raise AssertionError(f"Unexpected initial tier badge value: {tier}")
    maybe_screenshot(session, screenshots_dir, "t1_hub.png")
    assert_zero_errors(session, "t1_hub_boot_and_controls")


def t1_placement_adventure(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    reset_clean_state(session, url)
    recommended = complete_placement_adventure(
        session, screenshots_dir=screenshots_dir, screenshot_name="t1_placement.png"
    )
    if not (1 <= recommended <= 6):
        raise AssertionError(f"Placement recommended tier out of expected 1..6 range: {recommended}")
    assert_zero_errors(session, "t1_placement_adventure")


def t1_crossy_math_launch_and_gameplay(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    reset_clean_state(session, url)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True, timeout=8.0)
    session.wait_for_selector('[data-testid="crossy-canvas"]', visible=True, timeout=8.0)

    canvas_info = session.inspect_canvas('[data-testid="crossy-canvas"]')
    if not canvas_info.get("ok"):
        raise AssertionError(f"Crossy canvas is blank or invalid: {canvas_info}")

    for hud in (
        '[data-testid="crossy-score"]',
        '[data-testid="crossy-hearts"]',
        '[data-testid="crossy-tier"]',
        '[data-testid="crossy-feedback"]',
        '[data-testid="crossy-screen"] [data-testid="back-hub-btn"]',
    ):
        if not session.is_visible(hud):
            raise AssertionError(f"Crossy HUD element not visible: {hud}")

    # Verify directional movement updates the live canvas
    before = session.inspect_canvas('[data-testid="crossy-canvas"]')
    session.press_key("ArrowUp", hold_ms=40)
    time.sleep(0.22)
    after = session.inspect_canvas('[data-testid="crossy-canvas"]')
    if after.get("hash") == before.get("hash"):
        raise AssertionError("Crossy canvas frame hash did not change after ArrowUp hop")

    # Solve at least 2 prompts (one via keyboard '1'..'3', one via choice click)
    r1 = step_crossy_round(session, want_correct=True, use_keyboard_choice=True)
    if r1["score_after"] <= r1["score_before"]:
        raise AssertionError(
            f"Expected Crossy score to increase after keyboard '1'..'3' answer (r1): {r1}"
        )
    r2 = step_crossy_round(session, want_correct=True, use_keyboard_choice=False)
    if r2["score_after"] <= r2["score_before"]:
        raise AssertionError(
            f"Expected Crossy score to increase after choice click (r2): {r2}"
        )

    maybe_screenshot(session, screenshots_dir, "t1_crossy.png")
    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=8.0)
    assert_zero_errors(session, "t1_crossy_math_launch_and_gameplay")


def _assert_companion_progression(name: str, res: dict[str, Any]) -> None:
    has_score = res["score_before"] is not None and res["score_after"] is not None
    score_increased = has_score and res["score_after"] > res["score_before"]
    if has_score and res["score_after"] < res["score_before"]:
        raise AssertionError(f"{name} score decreased on correct answer: {res}")

    if res["had_dom_choices"]:
        if not (score_increased or res["prompt_changed"] or res["feedback_changed"]):
            raise AssertionError(
                f"{name} showed no positive progression after solving choice: {res}"
            )
    else:
        if not (score_increased or res["canvas_changed"] or res["feedback_changed"]):
            raise AssertionError(
                f"{name} (canvas-only) showed no score/canvas/feedback change after interaction: {res}"
            )


def t1_companion_minigames(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    reset_clean_state(session, url)

    # Bubble Pop Math
    session.click_selector('[data-testid="play-bubble-btn"]')
    b_res = play_companion_game_round(session, "bubble", want_correct=True)
    _assert_companion_progression("Bubble Pop Math", b_res)
    maybe_screenshot(session, screenshots_dir, "t1_bubble.png")
    session.click_selector('[data-testid="bubble-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=8.0)

    # Rocket Pattern & Word Hop
    session.click_selector('[data-testid="play-rocket-btn"]')
    r_res = play_companion_game_round(session, "rocket", want_correct=True)
    _assert_companion_progression("Rocket Pattern & Word Hop", r_res)
    maybe_screenshot(session, screenshots_dir, "t1_rocket.png")
    session.click_selector('[data-testid="rocket-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=8.0)
    assert_zero_errors(session, "t1_companion_minigames")


def t1_grownup_dashboard(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    reset_clean_state(session, url)
    open_grownup_dashboard(session)
    maybe_screenshot(session, screenshots_dir, "t1_grownup.png")
    close_grownup_dashboard(session)
    assert_zero_errors(session, "t1_grownup_dashboard")


# ---------------------------------------------------------------------------
# Tier 2: Boundary & Corner Cases (8 Tests)
# ---------------------------------------------------------------------------


def t2_wrong_answer_and_cozy_vs_arcade(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)

    # Arcade mode: wrong choice decrements hearts and shows gentle feedback
    ensure_cozy_mode(session, False)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    res_arcade = step_crossy_round(session, want_correct=False)
    if res_arcade["hearts_after"] >= res_arcade["hearts_before"]:
        raise AssertionError(
            f"Expected Arcade wrong answer to decrement hearts: {res_arcade}"
        )
    if not res_arcade["feedback_after"].strip():
        raise AssertionError("Expected gentle feedback text on wrong answer in Arcade mode")
    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # Cozy mode: wrong choice shows gentle helper feedback WITHOUT decrementing hearts
    ensure_cozy_mode(session, True)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    res_cozy = step_crossy_round(session, want_correct=False)
    if res_cozy["hearts_after"] != res_cozy["hearts_before"]:
        raise AssertionError(
            f"Expected Cozy Mode wrong answer to preserve hearts: {res_cozy}"
        )
    if not res_cozy["feedback_after"].strip():
        raise AssertionError("Expected gentle helper feedback on wrong answer in Cozy mode")

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    assert_zero_errors(session, "t2_wrong_answer_and_cozy_vs_arcade")


def t2_obstacle_collision_handling(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)
    ensure_cozy_mode(session, False)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)

    hearts_start = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
    feedback_start = session.get_text('[data-testid="crossy-feedback"]')
    collision_observed = False
    collision_keywords = (
        "oops",
        "whoops",
        "careful",
        "bump",
        "bonk",
        "splash",
        "hit",
        "locked",
        "closed",
        "ouch",
        "bounce",
        "car",
        "water",
        "answer",
        "solve",
        "pick a door",
        "signal",
        "door",
        "math",
        "bridge",
        "cross",
        "wait",
        "stop",
        "first",
        "gate",
        "question",
        "choose",
    )

    # Keep pressing ArrowUp without answering math crossing signals/doors so the critter hits an obstacle or closed gate
    for _ in range(32):
        session.press_key("ArrowUp", hold_ms=30)
        time.sleep(0.14)
        hearts_now = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
        feedback_now = session.get_text('[data-testid="crossy-feedback"]')
        fb_l = feedback_now.lower()
        if hearts_now < hearts_start or (
            feedback_now != feedback_start and any(kw in fb_l for kw in collision_keywords)
        ):
            collision_observed = True
            break

    if not collision_observed:
        raise AssertionError(
            "No heart loss or obstacle/gate-blocking feedback observed after hopping across uncleared lanes"
        )
    if not session.canvas_is_non_blank('[data-testid="crossy-canvas"]'):
        raise AssertionError("Crossy canvas became blank after obstacle collision")

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    assert_zero_errors(session, "t2_obstacle_collision_handling")


def t2_rapid_repeated_inputs(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)

    burst = [
        "ArrowLeft",
        "ArrowRight",
        "ArrowUp",
        "ArrowDown",
        "ArrowUp",
        "1",
        "2",
        "3",
        "Space",
        "w",
        "a",
        "s",
        "d",
        "ArrowUp",
        "ArrowUp",
    ]
    for key in burst:
        session.press_key(key, hold_ms=10)
    time.sleep(0.2)

    if not session.is_visible('[data-testid="crossy-screen"]'):
        raise AssertionError("Crossy screen disappeared during rapid inputs")
    if not session.canvas_is_non_blank('[data-testid="crossy-canvas"]'):
        raise AssertionError("Crossy canvas became blank after rapid inputs")

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    assert_zero_errors(session, "t2_rapid_repeated_inputs")


def t2_mute_toggle_persists_reload(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)
    prof_0 = read_profile(session) or {}
    initial_sound = prof_0.get("soundEnabled", True)
    btn_before = session.get_text('[data-testid="mute-btn"]')

    session.click_selector('[data-testid="mute-btn"]')
    time.sleep(0.1)
    prof_1 = read_profile(session) or {}
    btn_after = session.get_text('[data-testid="mute-btn"]')
    if "soundEnabled" not in prof_1 or prof_1.get("soundEnabled") == initial_sound:
        raise AssertionError(
            f"Mute button click did not persist toggled soundEnabled (initial={initial_sound!r}, prof_1={prof_1!r})"
        )
    if btn_after == btn_before:
        raise AssertionError(
            f"Mute button click did not update button label ({btn_before!r} -> {btn_after!r})"
        )

    session.reload()
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    prof_2 = read_profile(session) or {}
    btn_reloaded = session.get_text('[data-testid="mute-btn"]')
    if prof_2.get("soundEnabled") != prof_1.get("soundEnabled"):
        raise AssertionError(
            f"Muted soundEnabled state did not persist across reload: {prof_1} vs {prof_2}"
        )
    if btn_reloaded != btn_after:
        raise AssertionError(
            f"Mute button UI state did not persist across reload: {btn_after!r} vs {btn_reloaded!r}"
        )
    assert_zero_errors(session, "t2_mute_toggle_persists_reload")


def t2_tier_bounds_1_to_8(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)

    # Lower bound: Tier 1 cannot drop below 1 even after >= 6 consecutive misses (in Cozy mode so hearts don't end run)
    ensure_cozy_mode(session, True)
    set_tier_via_dashboard(session, 1)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    for _ in range(6):
        res = step_crossy_round(session, want_correct=False)
        if res["tier_after"] < 1:
            raise AssertionError(f"Tier dropped below 1: {res}")
    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    if parse_first_int(session.get_text('[data-testid="current-tier-badge"]')) != 1:
        raise AssertionError("Hub tier badge changed away from Tier 1 after misses at floor")

    # Upper bound: Tier 8 cannot exceed 8 even after >= 9 consecutive correct answers
    set_tier_via_dashboard(session, 8)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    for _ in range(9):
        res = step_crossy_round(session, want_correct=True)
        if res["tier_after"] > 8:
            raise AssertionError(f"Tier exceeded 8: {res}")
    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    if parse_first_int(session.get_text('[data-testid="current-tier-badge"]')) != 8:
        raise AssertionError("Hub tier badge did not stay at Tier 8 cap")

    assert_zero_errors(session, "t2_tier_bounds_1_to_8")


def t2_json_export_import_validation(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)

    # 1. Verify wrong parent-gate answer does not unlock Grown-Up controls
    session.click_selector('[data-testid="grownup-btn"]')
    session.wait_for_selector('[data-testid="grownup-modal"]', visible=True)
    if session.is_visible('[data-testid="parent-gate-input"]'):
        modal_text = session.get_text('[data-testid="grownup-modal"]')
        ans = solve_parent_gate_expr(modal_text)
        session.fill_selector('[data-testid="parent-gate-input"]', str(ans + 97))
        session.click_selector('[data-testid="parent-gate-submit"]')
        time.sleep(0.15)
        if session.is_visible('[data-testid="manual-tier-select"]'):
            raise AssertionError("Wrong parent-gate answer unlocked Grown-Up Dashboard")
        close_grownup_dashboard(session)
    else:
        close_grownup_dashboard(session)

    # 2. Set recognizable state (Tier 4) then open Dashboard
    set_tier_via_dashboard(session, 4)
    open_grownup_dashboard(session)

    # Probe export button & JSON textarea (interactive element types before generic fallback)
    export_sel = find_visible_selector(
        session,
        [
            '[data-testid="grownup-modal"] [data-testid="export-btn"]',
            '[data-testid="grownup-modal"] button[data-testid*="export"]',
            '[data-testid="export-btn"]',
            '[data-testid="grownup-modal"] [data-testid*="export"]',
        ],
    )
    if not export_sel:
        raise AssertionError("Expected visible export control inside grownup-modal")
    session.click_selector(export_sel)
    time.sleep(0.1)

    textarea_sel = find_visible_selector(
        session,
        [
            '[data-testid="grownup-modal"] textarea[data-testid*="json"]',
            '[data-testid="grownup-modal"] textarea',
            '[data-testid="grownup-modal"] input[data-testid*="json"]',
            '[data-testid="grownup-modal"] [data-testid*="json"]',
        ],
    )
    if not textarea_sel:
        raise AssertionError("Expected visible JSON textarea/input inside grownup-modal")

    exported_str = session.get_value(textarea_sel).strip()
    if not exported_str:
        raise AssertionError(
            f"Export button ({export_sel}) did not populate JSON textarea ({textarea_sel})"
        )
    exported_obj = json.loads(exported_str)
    if exported_obj.get("currentTier") != 4:
        raise AssertionError(f"Expected exported JSON currentTier=4, got {exported_obj}")

    # 3. Attempt invalid JSON import and confirm profile is preserved
    import_btn_sel = find_visible_selector(
        session,
        [
            '[data-testid="grownup-modal"] button[data-testid*="import"]',
            '[data-testid="grownup-modal"] [data-testid*="import-btn"]',
            '[data-testid="grownup-modal"] [data-testid*="import"]',
        ],
    )
    if not import_btn_sel:
        raise AssertionError("Expected visible import button inside grownup-modal")
    if session.get_tag_name(import_btn_sel) not in ("BUTTON", "INPUT"):
        raise AssertionError(
            f"Import selector {import_btn_sel!r} resolved to non-button element: {session.get_tag_name(import_btn_sel)!r}"
        )

    session.fill_selector(textarea_sel, "{invalid json!!!")
    session.click_selector(import_btn_sel)
    time.sleep(0.15)
    prof_after_bad = read_profile(session)
    if not prof_after_bad or prof_after_bad.get("currentTier") != 4:
        raise AssertionError(
            f"Invalid JSON import corrupted existing profile: {prof_after_bad}"
        )

    # 4. Valid JSON import with modified tier/stars
    modified = dict(exported_obj)
    modified["currentTier"] = 6
    modified["stars"] = int(exported_obj.get("stars", 0)) + 25
    session.fill_selector(textarea_sel, json.dumps(modified))
    session.click_selector(import_btn_sel)
    time.sleep(0.15)
    prof_after_good = read_profile(session)
    if not prof_after_good or prof_after_good.get("currentTier") != 6:
        raise AssertionError(
            f"Valid JSON import did not update profile to Tier 6: {prof_after_good}"
        )

    # 5. Reset button check
    reset_sel = find_visible_selector(
        session,
        [
            '[data-testid="grownup-modal"] button[data-testid*="reset"]',
            '[data-testid="grownup-modal"] [data-testid*="reset-btn"]',
            '[data-testid="grownup-modal"] [data-testid*="reset"]',
        ],
    )
    if not reset_sel:
        raise AssertionError("Expected visible reset button inside grownup-modal")
    session.click_selector(reset_sel)
    time.sleep(0.1)
    # If there is a confirmation button (e.g., confirm-reset), click it
    confirm_sel = find_visible_selector(
        session,
        [
            '[data-testid="grownup-modal"] button[data-testid*="confirm"]',
            '[data-testid="grownup-modal"] button[data-testid*="reset-confirm"]',
            '[data-testid="grownup-modal"] [data-testid*="confirm"]',
            '[data-testid="grownup-modal"] [data-testid*="reset-confirm"]',
        ],
    )
    if confirm_sel:
        session.click_selector(confirm_sel)
        time.sleep(0.1)
    prof_reset = read_profile(session)
    if (
        not prof_reset
        or prof_reset.get("currentTier", 1) not in (1, 2)
        or prof_reset.get("stars", 0) != 0
        or prof_reset.get("totalAttempts", 0) != 0
    ):
        raise AssertionError(f"Profile reset did not clear tier/stars/attempts: {prof_reset}")

    close_grownup_dashboard(session)
    assert_zero_errors(session, "t2_json_export_import_validation")


def t2_companion_wrong_answer_hints(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    """Verify wrong-answer disabled choice + hint feedback and recovery on Bubble Pop & Rocket Hop."""
    del screenshots_dir
    reset_clean_state(session, url)

    for prefix, launch_sel in (
        ("bubble", '[data-testid="play-bubble-btn"]'),
        ("rocket", '[data-testid="play-rocket-btn"]'),
    ):
        session.click_selector(launch_sel)
        wrong_res = play_companion_game_round(session, prefix, want_correct=False)
        if not wrong_res["had_dom_choices"]:
            raise AssertionError(f"Expected DOM choice buttons for {prefix}: {wrong_res}")
        if wrong_res["score_before"] is not None and wrong_res["score_after"] != wrong_res["score_before"]:
            raise AssertionError(
                f"Expected {prefix} score to remain unchanged on wrong answer: {wrong_res}"
            )
        if wrong_res["prompt_changed"]:
            raise AssertionError(
                f"Expected {prefix} to stay on same round after wrong answer: {wrong_res}"
            )
        if not wrong_res["feedback_changed"] or not wrong_res["feedback_after"].strip():
            raise AssertionError(
                f"Expected hint feedback update on {prefix} wrong answer: {wrong_res}"
            )
        if not wrong_res["clicked_choice_disabled"]:
            raise AssertionError(
                f"Expected wrong choice {wrong_res['clicked_selector']} to become disabled in {prefix}: {wrong_res}"
            )
        remaining = get_visible_choice_elements(session, f"{prefix}-choice-")
        if len(remaining) < 2:
            raise AssertionError(
                f"Expected >= 2 remaining enabled choices in {prefix} after 1 wrong pick, got {remaining}"
            )

        right_res = play_companion_game_round(session, prefix, want_correct=True)
        _assert_companion_progression(f"{prefix} recovery after wrong choice", right_res)
        if (
            right_res["score_before"] is not None
            and right_res["score_after"] is not None
            and right_res["score_after"] <= right_res["score_before"]
        ):
            raise AssertionError(
                f"Expected {prefix} score to increase on recovery answer: {right_res}"
            )

        session.click_selector(f'[data-testid="{prefix}-screen"] [data-testid="back-hub-btn"]')
        session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=8.0)

    assert_zero_errors(session, "t2_companion_wrong_answer_hints")


def t2_crossy_arcade_game_over_and_play_again(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    """Verify 3-heart loss in Crossy Arcade triggers round-complete overlay and Play Again resets hearts/score."""
    del screenshots_dir
    reset_clean_state(session, url)
    ensure_cozy_mode(session, False)

    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True, timeout=8.0)

    # Earn points first so Play Again reset of score (> 0 -> 0) is also verified
    first = step_crossy_round(session, want_correct=True)
    if first["score_after"] <= 0:
        raise AssertionError(f"Expected score > 0 before draining hearts: {first}")
    if first["hearts_after"] != 3:
        raise AssertionError(f"Expected 3 hearts before wrong answers: {first}")

    # Drain all 3 hearts via wrong answers
    last_res: dict[str, Any] | None = None
    for miss_num in range(1, 4):
        last_res = step_crossy_round(session, want_correct=False)
        expected_hearts = 3 - miss_num
        if last_res["hearts_after"] != expected_hearts:
            raise AssertionError(
                f"Expected hearts={expected_hearts} after miss #{miss_num}, got {last_res}"
            )

    session.wait_for_selector('[data-testid="crossy-round-complete"]', visible=True, timeout=5.0)
    summary_txt = session.get_text('[data-testid="crossy-rc-summary"]').strip()
    if not summary_txt:
        raise AssertionError("Expected non-empty crossy-rc-summary on round complete overlay")
    if not session.is_visible('[data-testid="crossy-play-again-btn"]'):
        raise AssertionError("Expected crossy-play-again-btn to be visible on round complete overlay")

    # Click Play Again and verify overlay hides and hearts/score reset cleanly
    session.click_selector('[data-testid="crossy-play-again-btn"]')
    deadline = time.monotonic() + 3.0
    while time.monotonic() < deadline:
        if not session.is_visible('[data-testid="crossy-round-complete"]'):
            break
        time.sleep(0.05)
    if session.is_visible('[data-testid="crossy-round-complete"]'):
        raise AssertionError("crossy-round-complete overlay remained visible after Play Again")

    hearts_reset = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
    score_reset = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    if hearts_reset != 3:
        raise AssertionError(f"Expected hearts reset to 3 after Play Again, got {hearts_reset}")
    if score_reset != 0:
        raise AssertionError(f"Expected score reset to 0 after Play Again, got {score_reset}")

    # Verify gameplay resumes cleanly after Play Again
    after_reset = step_crossy_round(session, want_correct=True)
    if after_reset["score_after"] <= 0:
        raise AssertionError(f"Expected score > 0 after solving post-Play-Again round: {after_reset}")

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=8.0)
    assert_zero_errors(session, "t2_crossy_arcade_game_over_and_play_again")


# ---------------------------------------------------------------------------
# Tier 3: Cross-Feature Combinations (3 Tests)
# ---------------------------------------------------------------------------


def t3_placement_sets_crossy_starting_tier(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)

    hub_tier = complete_placement_adventure(session)
    if hub_tier < 3:
        raise AssertionError(
            f"Expected all-correct Placement Adventure to place >= Tier 3, got {hub_tier}"
        )

    prof = read_profile(session) or {}
    if not prof.get("placementDone"):
        raise AssertionError(f"Expected placementDone=True in localStorage, got {prof}")
    if prof.get("currentTier") != hub_tier:
        raise AssertionError(
            f"localStorage currentTier ({prof.get('currentTier')}) != Hub badge ({hub_tier})"
        )

    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    crossy_tier = parse_first_int(session.get_text('[data-testid="crossy-tier"]'))
    if crossy_tier != hub_tier:
        raise AssertionError(
            f"Crossy starting tier ({crossy_tier}) did not match placement tier ({hub_tier})"
        )

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    assert_zero_errors(session, "t3_placement_sets_crossy_starting_tier")


def t3_streak_promotion_and_review_queue_in_dashboard(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)
    ensure_cozy_mode(session, True)
    set_tier_via_dashboard(session, 2)

    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)

    # 1. Two deliberate misses -> gentle visual hint & review queue entry
    miss1 = step_crossy_round(session, want_correct=False)
    miss2 = step_crossy_round(session, want_correct=False)
    if not miss2["feedback_after"].strip():
        raise AssertionError("Expected gentle visual hint feedback after 2 consecutive misses")

    # 2. Streak of 10 consecutive accurate answers -> adaptive promotion (Tier 2 -> Tier 3+)
    promoted_tier = 2
    for _ in range(10):
        res = step_crossy_round(session, want_correct=True)
        promoted_tier = max(promoted_tier, res["tier_after"])
    if promoted_tier <= 2:
        raise AssertionError(
            f"Expected adaptive tier promotion from Tier 2 after 10 consecutive corrects, stayed at {promoted_tier}"
        )

    # 3. Record 1 fresh miss on the new tier so reviewQueue is guaranteed non-empty in Dashboard
    miss3 = step_crossy_round(session, want_correct=False)

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # Verify Hub & Grown-Up Dashboard reflect promotion, stats, and tricky fact
    hub_tier = parse_first_int(session.get_text('[data-testid="current-tier-badge"]'))
    if hub_tier < promoted_tier:
        raise AssertionError(f"Hub tier {hub_tier} < promoted tier {promoted_tier}")

    open_grownup_dashboard(session)
    stats_text = session.get_text('[data-testid="tier-stats-list"]')
    if not stats_text.strip():
        raise AssertionError("tier-stats-list is empty after Crossy Math session")

    modal_text = session.get_text('[data-testid="grownup-modal"]')
    prof = read_profile(session) or {}
    if not prof.get("reviewQueue"):
        raise AssertionError(f"Expected non-empty reviewQueue after miss {miss3['prompt']!r}")
    # Check that dashboard text mentions the missed fact or tricky/review section
    if "tricky" not in modal_text.lower() and "review" not in modal_text.lower():
        raise AssertionError(f"Grown-Up Dashboard missing tricky/review section: {modal_text[:300]!r}")

    close_grownup_dashboard(session)
    assert_zero_errors(session, "t3_streak_promotion_and_review_queue_in_dashboard")


def _find_selectable_secondary_critter(
    session: ChromeCDPSession, initial_critter: str
) -> tuple[str, str] | None:
    critter_candidates = ["ducky", "foxy", "dino", "unicorn", "bunny"]
    for cid in critter_candidates:
        if cid == initial_critter:
            continue
        sel = find_visible_selector(
            session,
            [
                f'[data-testid="critter-{cid}"]',
                f'[data-testid="hub-screen"] button[data-testid*="{cid}"]',
                f'[data-testid="hub-screen"] [data-testid*="{cid}"]',
            ],
        )
        if not sel:
            continue
        if session.is_disabled(sel):
            continue
        return cid, sel
    return None


def t3_stars_and_critter_unlock_persistence(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)
    stars_initial = parse_first_int(session.get_text('[data-testid="stars-count"]'))

    # Earn stars across Crossy Math and Bubble Pop
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    for _ in range(5):
        step_crossy_round(session, want_correct=True)
    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    session.click_selector('[data-testid="play-bubble-btn"]')
    for _ in range(6):
        play_companion_game_round(session, "bubble", want_correct=True)
    session.click_selector('[data-testid="bubble-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    stars_earned = parse_first_int(session.get_text('[data-testid="stars-count"]'))
    if stars_earned <= stars_initial:
        raise AssertionError(
            f"Expected stars to increase after gameplay: initial={stars_initial}, now={stars_earned}"
        )

    prof_before = read_profile(session) or {}
    initial_critter = prof_before.get("selectedCritter", "bunny")

    # If secondary critter isn't unlocked yet (e.g., ducky unlocks at 10 stars), earn additional stars in Bubble Pop
    candidate = _find_selectable_secondary_critter(session, initial_critter)
    if candidate is None and stars_earned < 12:
        session.click_selector('[data-testid="play-bubble-btn"]')
        for _ in range(10):
            play_companion_game_round(session, "bubble", want_correct=True)
        session.click_selector('[data-testid="bubble-screen"] [data-testid="back-hub-btn"]')
        session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
        stars_earned = parse_first_int(session.get_text('[data-testid="stars-count"]'))
        candidate = _find_selectable_secondary_critter(session, initial_critter)

    if candidate is None:
        raise AssertionError(
            f"No unlocked secondary critter selectable in Hub wardrobe (stars={stars_earned}, initial={initial_critter})"
        )

    cid, sel = candidate
    session.click_selector(sel)
    time.sleep(0.15)
    prof_now = read_profile(session) or {}
    if prof_now.get("selectedCritter") != cid:
        raise AssertionError(
            f"Clicking wardrobe critter {cid!r} ({sel}) did not update selectedCritter: {prof_now}"
        )
    switched_critter = cid

    # Reload full page and verify persistence in both UI and localStorage
    session.reload()
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    stars_reloaded = parse_first_int(session.get_text('[data-testid="stars-count"]'))
    if stars_reloaded != stars_earned:
        raise AssertionError(
            f"Stars did not persist across reload: before={stars_earned}, after={stars_reloaded}"
        )
    prof_reloaded = read_profile(session) or {}
    if prof_reloaded.get("stars") != stars_earned:
        raise AssertionError(
            f"localStorage stars mismatch after reload: {prof_reloaded.get('stars')} != {stars_earned}"
        )
    if prof_reloaded.get("selectedCritter") != switched_critter:
        raise AssertionError(
            f"Selected critter {switched_critter!r} did not persist across reload: {prof_reloaded}"
        )

    assert_zero_errors(session, "t3_stars_and_critter_unlock_persistence")


# ---------------------------------------------------------------------------
# Tier 4: Real-World Grade 1 Play Session (1 Comprehensive Scenario)
# ---------------------------------------------------------------------------


def t4_grade1_full_play_session(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    # Verify deliverables exist alongside browser play session
    t1_deliverables_and_launchers(session, url, screenshots_dir)

    reset_clean_state(session, url)
    maybe_screenshot(session, screenshots_dir, "hub.png")

    # 1. Placement Adventure (realistic 6-year-old: mostly accurate with 1 miss)
    placed_tier = complete_placement_adventure(
        session,
        want_correct_fn=lambda step: step != 2,
        screenshots_dir=screenshots_dir,
        screenshot_name="placement.png",
    )
    if not (1 <= placed_tier <= 6):
        raise AssertionError(f"Unexpected placement tier: {placed_tier}")

    # 2. Critter Crossy Math: safe crossings + 3-door gates, 2 mistakes (visual helper) + winning streak
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    tier_at_start = parse_first_int(session.get_text('[data-testid="crossy-tier"]'))

    # 2 gentle mistakes
    step_crossy_round(session, want_correct=False)
    step_crossy_round(session, want_correct=False)
    maybe_screenshot(session, screenshots_dir, "crossy.png")

    # Winning streak to earn stars & promote (unless already at Tier 8)
    tier_peak = tier_at_start
    for i in range(10):
        res = step_crossy_round(session, want_correct=True, use_keyboard_choice=(i % 2 == 0))
        tier_peak = max(tier_peak, res["tier_after"])

    if tier_at_start < 8 and tier_peak <= tier_at_start:
        raise AssertionError(
            f"Expected winning streak in Grade 1 session to promote from Tier {tier_at_start}, stayed at {tier_peak}"
        )

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 3. Companion Mini-Game 1: Bubble Pop Math
    session.click_selector('[data-testid="play-bubble-btn"]')
    b1 = play_companion_game_round(session, "bubble", want_correct=True)
    _assert_companion_progression("Bubble Pop Math (round 1)", b1)
    maybe_screenshot(session, screenshots_dir, "bubble.png")
    b2 = play_companion_game_round(session, "bubble", want_correct=True)
    _assert_companion_progression("Bubble Pop Math (round 2)", b2)
    session.click_selector('[data-testid="bubble-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 4. Companion Mini-Game 2: Rocket Pattern & Word Hop
    session.click_selector('[data-testid="play-rocket-btn"]')
    r1 = play_companion_game_round(session, "rocket", want_correct=True)
    _assert_companion_progression("Rocket Hop (round 1)", r1)
    maybe_screenshot(session, screenshots_dir, "rocket.png")
    r2 = play_companion_game_round(session, "rocket", want_correct=True)
    _assert_companion_progression("Rocket Hop (round 2)", r2)
    session.click_selector('[data-testid="rocket-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 5. Grown-Up Dashboard review of stats & session history
    open_grownup_dashboard(session)
    maybe_screenshot(session, screenshots_dir, "grownup.png")
    stats_text = session.get_text('[data-testid="tier-stats-list"]')
    if not stats_text.strip():
        raise AssertionError("Grown-Up Dashboard tier-stats-list empty after full play session")

    prof = read_profile(session) or {}
    if prof.get("stars", 0) <= 0:
        raise AssertionError(f"Expected stars > 0 after full Grade 1 play session, got {prof}")

    close_grownup_dashboard(session)
    assert_zero_errors(session, "t4_grade1_full_play_session")


# ---------------------------------------------------------------------------
# TIER 5 — Adversarial Hardening (1280x720 Fit, Direct Canvas, Full Loops, Shortcuts)
# ---------------------------------------------------------------------------


def _measure_viewport_fit(session: ChromeCDPSession, selectors: list[str]) -> dict[str, Any]:
    return session.eval_js(
        f"""(() => {{
            {_IS_VISIBLE_FN}
            const sels = {json.dumps(selectors)};
            const rects = {{}};
            for (const sel of sels) {{
                const el = __findTarget(sel, true);
                if (!el) {{
                    rects[sel] = null;
                    continue;
                }}
                const r = el.getBoundingClientRect();
                rects[sel] = {{
                    top: r.top,
                    bottom: r.bottom,
                    left: r.left,
                    right: r.right,
                    width: r.width,
                    height: r.height
                }};
            }}
            return {{
                innerWidth: window.innerWidth,
                innerHeight: window.innerHeight,
                scrollY: window.scrollY,
                scrollHeight: document.documentElement.scrollHeight,
                scrollWidth: document.documentElement.scrollWidth,
                rects: rects
            }};
        }})()"""
    )


def _assert_screen_fits_720(
    session: ChromeCDPSession, label: str, selectors: list[str], hit_target_selectors: list[str]
) -> None:
    session.eval_js("window.scrollTo(0, 0);")
    time.sleep(0.05)
    all_sels = list(dict.fromkeys([*selectors, *hit_target_selectors]))
    m = _measure_viewport_fit(session, all_sels)
    if m["scrollHeight"] > 720:
        raise AssertionError(
            f"{label}: scrollHeight {m['scrollHeight']} > 720 (innerHeight={m['innerHeight']})"
        )
    for sel in selectors:
        r = m["rects"].get(sel)
        if not r:
            raise AssertionError(f"{label}: expected visible element {sel}")
        if r["top"] < -0.5 or r["bottom"] > 720.5:
            raise AssertionError(
                f"{label}: element {sel} clipped vertically top={r['top']:.1f} bottom={r['bottom']:.1f}"
            )
    for sel in hit_target_selectors:
        r = m["rects"].get(sel)
        if not r:
            raise AssertionError(f"{label}: missing hit target {sel}")
        if r["width"] < 47.5 or r["height"] < 47.5:
            raise AssertionError(
                f"{label}: hit target {sel} too small ({r['width']:.1f}x{r['height']:.1f} < 48x48)"
            )


def _click_canvas_logical(
    session: ChromeCDPSession,
    canvas_selector: str,
    lx: float,
    ly: float,
    logical_w: float = 1280.0,
    logical_h: float = 720.0,
) -> None:
    pt = session.eval_js(
        f"""(() => {{
            {_IS_VISIBLE_FN}
            const c = __findTarget({json.dumps(canvas_selector)}, true);
            if (!c) return null;
            const r = c.getBoundingClientRect();
            if (!r || r.width <= 0 || r.height <= 0) return null;
            const targetAspect = {logical_w} / {logical_h};
            const boxAspect = r.width / r.height;
            let renderW = r.width, renderH = r.height, offsetX = 0, offsetY = 0;
            if (boxAspect > targetAspect) {{
                renderW = r.height * targetAspect;
                offsetX = (r.width - renderW) / 2;
            }} else if (boxAspect < targetAspect) {{
                renderH = r.width / targetAspect;
                offsetY = (r.height - renderH) / 2;
            }}
            return {{
                x: r.left + offsetX + ({lx} / {logical_w}) * renderW,
                y: r.top + offsetY + ({ly} / {logical_h}) * renderH
            }};
        }})()"""
    )
    if not pt:
        raise AssertionError(f"Canvas {canvas_selector} not visible for logical click ({lx}, {ly})")
    cx, cy = float(pt["x"]), float(pt["y"])
    session.send_cdp("Input.dispatchMouseEvent", {"type": "mouseMoved", "x": cx, "y": cy})
    session.send_cdp(
        "Input.dispatchMouseEvent",
        {"type": "mousePressed", "x": cx, "y": cy, "button": "left", "clickCount": 1},
    )
    session.send_cdp(
        "Input.dispatchMouseEvent",
        {"type": "mouseReleased", "x": cx, "y": cy, "button": "left", "clickCount": 1},
    )
    time.sleep(0.05)


def t5_viewport_fit_1280x720(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    reset_clean_state(session, url)

    # 1. Hub at scrollY=0: Play buttons must sit cleanly above the 720px fold
    hub_m = _measure_viewport_fit(
        session,
        [
            '[data-testid="play-crossy-btn"]',
            '[data-testid="play-bubble-btn"]',
            '[data-testid="play-rocket-btn"]',
        ],
    )
    for sel, r in hub_m["rects"].items():
        if not r or r["bottom"] > 720.5:
            raise AssertionError(f"Hub button {sel} sits below 720px fold at scrollY=0: {r}")
    maybe_screenshot(session, screenshots_dir, "t5_hub_1280x720.png")

    # 2. Placement screen fit & >=48px targets
    session.click_selector('[data-testid="start-placement-btn"]')
    session.wait_for_selector('[data-testid="placement-screen"]', visible=True)
    _assert_screen_fits_720(
        session,
        "placement-screen",
        [
            '[data-testid="placement-exit-btn"]',
            '[data-testid="placement-step-pill"]',
            '[data-testid="placement-prompt"]',
            '[data-testid="placement-choice-0"]',
            '[data-testid="placement-choice-1"]',
            '[data-testid="placement-choice-2"]',
            '[data-testid="placement-feedback"]',
        ],
        [
            '[data-testid="placement-exit-btn"]',
            '[data-testid="placement-choice-0"]',
            '[data-testid="placement-choice-1"]',
            '[data-testid="placement-choice-2"]',
        ],
    )
    session.click_selector('[data-testid="placement-exit-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 3. Crossy Math (Tier 1): initial + active Tier 1 hint + >=48px HUD/D-pad + uncleared lane prompt
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    _assert_screen_fits_720(
        session,
        "crossy-screen (initial)",
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="crossy-tier"]',
            '[data-testid="crossy-score"]',
            '[data-testid="crossy-hearts"]',
            '[data-testid="crossy-feedback"]',
            '[data-testid="crossy-canvas"]',
            '[data-testid="math-prompt"]',
            '[data-testid="math-choice-0"]',
            '[data-testid="move-up"]',
            '[data-testid="move-down"]',
            '[data-testid="move-left"]',
            '[data-testid="move-right"]',
        ],
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="move-up"]',
            '[data-testid="move-down"]',
            '[data-testid="move-left"]',
            '[data-testid="move-right"]',
            '[data-testid="math-choice-0"]',
            '[data-testid="math-choice-1"]',
            '[data-testid="math-choice-2"]',
        ],
    )
    # Hop onto Road 0 approach -> Tier 1 hint text is visible
    for _ in range(4):
        if session.is_visible('[data-testid="crossy-hint-text"]'):
            break
        session.click_selector('[data-testid="move-up"]')
        time.sleep(0.18)
    session.wait_for_selector('[data-testid="crossy-hint-text"]', visible=True, timeout=4.0)
    _assert_screen_fits_720(
        session,
        "crossy-screen (Tier 1 hint active)",
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="crossy-canvas"]',
            '[data-testid="math-prompt"]',
            '[data-testid="crossy-hint-text"]',
            '[data-testid="math-choice-0"]',
            '[data-testid="math-choice-1"]',
            '[data-testid="math-choice-2"]',
            '[data-testid="move-up"]',
            '[data-testid="move-down"]',
        ],
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="move-up"]',
            '[data-testid="move-down"]',
        ],
    )
    maybe_screenshot(session, screenshots_dir, "t5_crossy_hint_1280x720.png")
    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 4. Bubble Pop Math: initial + after miss visual hint
    session.click_selector('[data-testid="play-bubble-btn"]')
    session.wait_for_selector('[data-testid="bubble-screen"]', visible=True)
    _assert_screen_fits_720(
        session,
        "bubble-screen (initial)",
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="bubble-score"]',
            '[data-testid="bubble-tier"]',
            '[data-testid="bubble-prompt"]',
            '[data-testid="bubble-feedback"]',
            '[data-testid="bubble-canvas"]',
            '[data-testid="bubble-choice-0"]',
            '[data-testid="bubble-choice-1"]',
            '[data-testid="bubble-choice-2"]',
        ],
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="bubble-choice-0"]',
            '[data-testid="bubble-choice-1"]',
            '[data-testid="bubble-choice-2"]',
        ],
    )
    play_companion_game_round(session, "bubble", want_correct=False)
    _assert_screen_fits_720(
        session,
        "bubble-screen (after miss hint)",
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="bubble-prompt"]',
            '[data-testid="bubble-feedback"]',
            '[data-testid="bubble-canvas"]',
            '[data-testid="bubble-choice-0"]',
            '[data-testid="bubble-choice-2"]',
        ],
        ['[data-testid="back-hub-btn"]'],
    )
    maybe_screenshot(session, screenshots_dir, "t5_bubble_1280x720.png")
    session.click_selector('[data-testid="bubble-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 5. Rocket Hop: initial + after miss hint
    session.click_selector('[data-testid="play-rocket-btn"]')
    session.wait_for_selector('[data-testid="rocket-screen"]', visible=True)
    _assert_screen_fits_720(
        session,
        "rocket-screen (initial)",
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="rocket-score"]',
            '[data-testid="rocket-tier"]',
            '[data-testid="rocket-prompt"]',
            '[data-testid="rocket-feedback"]',
            '[data-testid="rocket-canvas"]',
            '[data-testid="rocket-choice-0"]',
            '[data-testid="rocket-choice-1"]',
            '[data-testid="rocket-choice-2"]',
        ],
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="rocket-choice-0"]',
            '[data-testid="rocket-choice-1"]',
            '[data-testid="rocket-choice-2"]',
        ],
    )
    play_companion_game_round(session, "rocket", want_correct=False)
    _assert_screen_fits_720(
        session,
        "rocket-screen (after miss hint)",
        [
            '[data-testid="back-hub-btn"]',
            '[data-testid="rocket-prompt"]',
            '[data-testid="rocket-feedback"]',
            '[data-testid="rocket-canvas"]',
            '[data-testid="rocket-choice-0"]',
            '[data-testid="rocket-choice-2"]',
        ],
        ['[data-testid="back-hub-btn"]'],
    )
    maybe_screenshot(session, screenshots_dir, "t5_rocket_1280x720.png")
    session.click_selector('[data-testid="rocket-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    assert_zero_errors(session, "t5_viewport_fit_1280x720")


def t5_direct_canvas_and_full_loops(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)

    # 1. Bubble Pop: pop a full 5-bubble wave via direct bubble-canvas clicks (+2 bonus stars -> 7 total)
    bubble_slots = [(350.0, 335.0), (640.0, 265.0), (930.0, 340.0)]
    session.click_selector('[data-testid="play-bubble-btn"]')
    session.wait_for_selector('[data-testid="bubble-screen"]', visible=True)
    for round_i in range(5):
        # Wait for enabled bubble choices for the new round
        choices: list[tuple[str, str]] = []
        deadline = time.monotonic() + 4.0
        while time.monotonic() < deadline:
            choices = get_visible_choice_elements(session, "bubble-choice-")
            if len(choices) == 3:
                break
            time.sleep(0.05)
        if len(choices) != 3:
            raise AssertionError(f"Bubble round {round_i + 1}: choices not ready: {choices}")
        prompt_text = session.get_text('[data-testid="bubble-prompt"]')
        expected = extract_target_number(prompt_text)
        idx = pick_choice_index([c[1] for c in choices], expected, want_correct=True)
        bx, by = bubble_slots[idx]
        _click_canvas_logical(session, '[data-testid="bubble-canvas"]', bx, by)
        time.sleep(1.15 if round_i == 4 else 0.62)

    b_hud = session.get_text('[data-testid="bubble-score"]')
    if "Wave: 0/5" not in b_hud or "⭐ 7" not in b_hud:
        raise AssertionError(f"Expected 5-bubble wave completion (+2 bonus -> 7 stars), got {b_hud!r}")
    session.click_selector('[data-testid="bubble-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    if parse_first_int(session.get_text('[data-testid="stars-count"]')) != 7:
        raise AssertionError("Hub stars did not update to 7 after Bubble wave")

    # 2. Rocket Hop: complete full 5-crystal Orbit Launch via direct rocket-canvas pad clicks (+2 bonus -> 14 total)
    pad_centers = [(174.0, 481.0), (422.0, 481.0), (670.0, 481.0)]
    session.click_selector('[data-testid="play-rocket-btn"]')
    session.wait_for_selector('[data-testid="rocket-screen"]', visible=True)
    for round_i in range(5):
        choices = []
        deadline = time.monotonic() + 5.0
        while time.monotonic() < deadline:
            choices = get_visible_choice_elements(session, "rocket-choice-")
            if len(choices) == 3:
                break
            time.sleep(0.05)
        if len(choices) != 3:
            raise AssertionError(f"Rocket round {round_i + 1}: choices not ready: {choices}")
        prompt_text = session.get_text('[data-testid="rocket-prompt"]')
        expected = solve_rocket_prompt(prompt_text, [c[1] for c in choices])
        idx = pick_choice_index([c[1] for c in choices], expected, want_correct=True)
        px, py = pad_centers[idx]
        _click_canvas_logical(session, '[data-testid="rocket-canvas"]', px, py)
        time.sleep(1.9 if round_i == 4 else 0.65)

    r_hud = session.get_text('[data-testid="rocket-score"]')
    if "Fuel: 0/5" not in r_hud or "⭐ 7" not in r_hud:
        raise AssertionError(f"Expected 5-crystal Orbit Launch (Fuel: 0/5, ⭐ 7), got {r_hud!r}")
    session.click_selector('[data-testid="rocket-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    if parse_first_int(session.get_text('[data-testid="stars-count"]')) != 14:
        raise AssertionError("Hub stars did not update to 14 after Rocket Orbit Launch")

    # 3. Crossy Math: 3-Door Gate via direct crossy-canvas clicks AND D-pad (move-left/move-right/move-up)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)

    def _advance_to_gate() -> tuple[str, list[tuple[str, str]]]:
        for _ in range(25):
            sig_label = session.get_text('[data-testid="crossy-signal-label"]')
            choices = get_visible_choice_elements(session, "math-choice-")
            prompt = session.get_text('[data-testid="math-prompt"]')
            if choices and "Gate" in sig_label:
                return prompt, choices
            if choices and solve_math_prompt(prompt) is not None:
                ans = solve_math_prompt(prompt)
                idx = pick_choice_index([c[1] for c in choices], ans, want_correct=True)
                session.click_selector(choices[idx][0])
                time.sleep(0.18)
            session.click_selector('[data-testid="move-up"]')
            time.sleep(0.2)
        raise AssertionError("Did not reach a 3-Door Math Gate")

    # Gate 0: direct crossy-canvas clicks (wrong door loses heart, right door opens)
    g0_prompt, g0_choices = _advance_to_gate()
    time.sleep(0.55)  # wait for camera settle so gate row sits cleanly at y=406
    g0_ans = solve_math_prompt(g0_prompt)
    g0_wrong = pick_choice_index([c[1] for c in g0_choices], g0_ans, want_correct=False)
    g0_right = pick_choice_index([c[1] for c in g0_choices], g0_ans, want_correct=True)
    door_xs = [178.0 + col * 132.0 + 66.0 for col in (1, 3, 5)]

    hearts_0 = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
    _click_canvas_logical(session, '[data-testid="crossy-canvas"]', door_xs[g0_wrong], 406.0)
    time.sleep(0.3)
    hearts_after_wrong = parse_hearts(session.get_text('[data-testid="crossy-hearts"]'))
    if hearts_after_wrong != hearts_0 - 1:
        raise AssertionError(
            f"Direct wrong crossy-canvas door click should drop heart {hearts_0}->{hearts_0 - 1}, got {hearts_after_wrong}"
        )

    score_before_g0 = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    _click_canvas_logical(session, '[data-testid="crossy-canvas"]', door_xs[g0_right], 406.0)
    time.sleep(0.3)
    score_after_g0 = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    if score_after_g0 != score_before_g0 + 20:
        raise AssertionError(
            f"Direct right crossy-canvas door click should award +20 ({score_before_g0}->+20), got {score_after_g0}"
        )

    # Gate 1: physical entry via D-pad move-left / move-right / move-up
    session.click_selector('[data-testid="move-up"]')
    time.sleep(0.2)
    g1_prompt, g1_choices = _advance_to_gate()
    g1_ans = solve_math_prompt(g1_prompt)
    g1_right = pick_choice_index([c[1] for c in g1_choices], g1_ans, want_correct=True)
    target_col = (1, 3, 5)[g1_right]

    # Reset to col 0 via D-pad left, then hop right to target_col, then hop up into door
    for _ in range(6):
        session.click_selector('[data-testid="move-left"]')
        time.sleep(0.16)
    for _ in range(target_col):
        session.click_selector('[data-testid="move-right"]')
        time.sleep(0.16)
    score_before_g1 = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    session.click_selector('[data-testid="move-up"]')
    time.sleep(0.28)
    score_after_g1 = parse_first_int(session.get_text('[data-testid="crossy-score"]'))
    if score_after_g1 != score_before_g1 + 20:
        raise AssertionError(
            f"D-pad physical door entry should award +20 ({score_before_g1}->+20), got {score_after_g1}"
        )

    session.click_selector('[data-testid="crossy-screen"] [data-testid="back-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    assert_zero_errors(session, "t5_direct_canvas_and_full_loops")


def t5_keyboard_overlay_persistence_and_rapid_switch(
    session: ChromeCDPSession, url: str, screenshots_dir: Path | None
) -> None:
    del screenshots_dir
    reset_clean_state(session, url)

    # 1. BGM toggle reload persistence
    session.click_selector('[data-testid="bgm-btn"]')
    time.sleep(0.1)
    if session.get_attribute('[data-testid="bgm-btn"]', "aria-pressed") != "true":
        raise AssertionError("bgm-btn did not toggle aria-pressed to true")
    session.reload()
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)
    if session.get_attribute('[data-testid="bgm-btn"]', "aria-pressed") != "true":
        raise AssertionError("bgm-btn state did not persist across reload")

    # 2. Grown-Up Modal: Enter on parent-gate-input, modal-cozy-toggle-btn sync, export + stale clear, Escape close
    session.click_selector('[data-testid="grownup-btn"]')
    session.wait_for_selector('[data-testid="grownup-modal"]', visible=True)
    gate_ans = solve_parent_gate_expr(session.get_text('[data-testid="grownup-modal"]'))
    session.fill_selector('[data-testid="parent-gate-input"]', str(gate_ans))
    session.press_key("Enter", hold_ms=30)
    session.wait_for_selector('[data-testid="manual-tier-select"]', visible=True, timeout=4.0)

    session.click_selector('[data-testid="modal-cozy-toggle-btn"]')
    time.sleep(0.1)
    session.click_selector('[data-testid="export-btn"]')
    time.sleep(0.1)
    exported_json = session.get_value('[data-testid="profile-json-textarea"]')
    if not exported_json.strip():
        raise AssertionError("Export button produced empty textarea")

    session.press_key("Escape", hold_ms=30)
    time.sleep(0.12)
    if session.is_visible('[data-testid="grownup-modal"]'):
        raise AssertionError("Escape did not close grownup-modal")
    if session.get_attribute('[data-testid="cozy-toggle-btn"]', "aria-pressed") != "true":
        raise AssertionError("modal-cozy-toggle-btn did not sync to Hub cozy-toggle-btn")

    # Reopen Grown-Up Modal -> stale export textarea must be cleared
    session.click_selector('[data-testid="grownup-btn"]')
    session.wait_for_selector('[data-testid="grownup-modal"]', visible=True)
    gate_ans2 = solve_parent_gate_expr(session.get_text('[data-testid="grownup-modal"]'))
    session.fill_selector('[data-testid="parent-gate-input"]', str(gate_ans2))
    session.press_key("Enter", hold_ms=30)
    session.wait_for_selector('[data-testid="profile-json-textarea"]', visible=True, timeout=4.0)
    reopened_val = session.get_value('[data-testid="profile-json-textarea"]')
    if reopened_val != "":
        raise AssertionError(f"Stale profile-json-textarea lingered on reopen: {reopened_val[:80]!r}")

    # Import 70 stars via JSON to unlock Star Unicorn and test unicorn rendering across all 3 games
    prof_obj = json.loads(exported_json)
    prof_obj["stars"] = 70
    prof_obj["cozyMode"] = False
    session.fill_selector('[data-testid="profile-json-textarea"]', json.dumps(prof_obj))
    session.click_selector('[data-testid="import-btn"]')
    time.sleep(0.12)
    session.press_key("Escape", hold_ms=30)
    time.sleep(0.12)

    # 3. Select Unicorn critter on Hub
    session.click_selector('[data-testid="critter-unicorn"]')
    time.sleep(0.15)
    if "Unicorn" not in session.get_text('[data-testid="hub-critter-name"]'):
        raise AssertionError("Hub critter name did not switch to Unicorn")
    hub_canvas_info = session.inspect_canvas('[data-testid="hub-critter-canvas"]')
    if not hub_canvas_info.get("ok") or hub_canvas_info.get("nonZeroAlpha", 0) <= 0 or hub_canvas_info.get("distinctColors", 0) < 5:
        raise AssertionError(f"Hub unicorn canvas blank: {hub_canvas_info}")

    # 4. Placement 1..3 + Escape
    session.click_selector('[data-testid="start-placement-btn"]')
    session.wait_for_selector('[data-testid="placement-screen"]', visible=True)
    session.press_key("1", hold_ms=30)
    time.sleep(0.15)
    if "Step 2" not in session.get_text('[data-testid="placement-step-pill"]'):
        raise AssertionError("Key '1' did not advance Placement Step 1 -> Step 2")
    session.press_key("Escape", hold_ms=30)
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 5. Bubble & Rocket Escape exits + Unicorn non-blank canvas check
    session.click_selector('[data-testid="play-bubble-btn"]')
    session.wait_for_selector('[data-testid="bubble-screen"]', visible=True)
    b_info = session.inspect_canvas('[data-testid="bubble-canvas"]')
    if not b_info.get("ok") or b_info.get("distinctColors", 0) < 5:
        raise AssertionError(f"Bubble unicorn canvas blank: {b_info}")
    session.press_key("Escape", hold_ms=30)
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    session.click_selector('[data-testid="play-rocket-btn"]')
    session.wait_for_selector('[data-testid="rocket-screen"]', visible=True)
    r_info = session.inspect_canvas('[data-testid="rocket-canvas"]')
    if not r_info.get("ok") or r_info.get("distinctColors", 0) < 5:
        raise AssertionError(f"Rocket unicorn canvas blank: {r_info}")
    session.press_key("Escape", hold_ms=30)
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    # 6. Crossy Unicorn canvas + round_complete Enter Play Again & crossy-overlay-hub-btn
    ensure_cozy_mode(session, False)
    session.click_selector('[data-testid="play-crossy-btn"]')
    session.wait_for_selector('[data-testid="crossy-screen"]', visible=True)
    c_info = session.inspect_canvas('[data-testid="crossy-canvas"]')
    if not c_info.get("ok") or c_info.get("distinctColors", 0) < 5:
        raise AssertionError(f"Crossy unicorn canvas blank: {c_info}")

    for _ in range(3):
        step_crossy_round(session, want_correct=False)
    session.wait_for_selector('[data-testid="crossy-round-complete"]', visible=True, timeout=5.0)
    session.press_key("Enter", hold_ms=30)
    time.sleep(0.2)
    if session.is_visible('[data-testid="crossy-round-complete"]'):
        raise AssertionError("Enter did not trigger Play Again on crossy-round-complete")
    if parse_hearts(session.get_text('[data-testid="crossy-hearts"]')) != 3:
        raise AssertionError("Play Again via Enter did not restore 3 hearts")

    for _ in range(3):
        step_crossy_round(session, want_correct=False)
    session.wait_for_selector('[data-testid="crossy-round-complete"]', visible=True, timeout=5.0)
    session.click_selector('[data-testid="crossy-overlay-hub-btn"]')
    session.wait_for_selector('[data-testid="hub-screen"]', visible=True, timeout=5.0)

    # 7. 5 rapid switch cycles (Hub <-> Crossy <-> Bubble <-> Rocket) with zero console errors
    for _ in range(5):
        for btn_sel, scr_sel in (
            ('[data-testid="play-crossy-btn"]', '[data-testid="crossy-screen"]'),
            ('[data-testid="play-bubble-btn"]', '[data-testid="bubble-screen"]'),
            ('[data-testid="play-rocket-btn"]', '[data-testid="rocket-screen"]'),
        ):
            session.click_selector(btn_sel)
            session.wait_for_selector(scr_sel, visible=True)
            session.click_selector(f'{scr_sel} [data-testid="back-hub-btn"]')
            session.wait_for_selector('[data-testid="hub-screen"]', visible=True)

    assert_zero_errors(session, "t5_keyboard_overlay_persistence_and_rapid_switch")


# ---------------------------------------------------------------------------
# Pure-Python Solver Self-Tests (--self-test)
# ---------------------------------------------------------------------------


def run_self_tests() -> int:
    """Verify pure-Python opaque-box solvers/parsers without launching Chrome."""
    cases: list[tuple[str, Callable[[], None]]] = []

    def _add(name: str, fn: Callable[[], None]) -> None:
        cases.append((name, fn))

    def test_math_arithmetic() -> None:
        assert solve_math_prompt("3 + 4 = ?") == 7
        assert solve_math_prompt("9 − 5 = ___") == 4
        assert solve_math_prompt("4 × 3 = ?") == 12
        assert solve_math_prompt("12 ÷ 3 = ?") == 4
        assert solve_math_prompt("What is 27 + 15?") == 42
        assert solve_math_prompt("5 - -3 = ?") == 8
        assert solve_math_prompt("-8 - -2 = ?") == -6
        assert solve_math_prompt("Step 1-2: 3 + 4 = ?") == 7

    def test_math_missing_operands() -> None:
        assert solve_math_prompt("3 + ? = 8") == 5
        assert solve_math_prompt("? + 6 = 14") == 8
        assert solve_math_prompt("15 - □ = 9") == 6
        assert solve_math_prompt("___ - 4 = 7") == 11
        assert solve_math_prompt("12 = 5 + ?") == 7

    def test_math_groups_place_value_sequences() -> None:
        assert solve_math_prompt("3 groups of 4") == 12
        assert solve_math_prompt("4 bags of 2") == 8
        assert solve_math_prompt("5 baskets of 3") == 15
        assert solve_math_prompt("3 boxes of 4") == 12
        assert solve_math_prompt("4 tens and 7 ones") == 47
        assert solve_math_prompt("2 tens + 5 ones") == 25
        assert solve_math_prompt("Count by 2s: 2, 4, 6, ?") == 8
        assert solve_math_prompt("5, 10, ?, 20") == 15
        assert solve_math_prompt("Round 1 - 5, 10, ?, 20") == 15
        assert solve_math_prompt("Level 2: 4, 8, ?, 16") == 12
        assert solve_math_prompt("20 → 18 → 16 → ?") == 14
        assert solve_math_prompt("-2, -4, -6, ?") == -8

    def test_patterns_and_rocket_words() -> None:
        assert solve_pattern_prompt("Complete the pattern: 🌟, 🌙, 🌟, ?") == "🌙"
        assert solve_pattern_prompt("What comes next in the pattern? 🌈, 🐸, 🌈, 🐸, 🌈, ?") == "🐸"
        assert solve_pattern_prompt("What comes next in the pattern?\n🍎, 🍎, ⭐, ⭐, 🍎, ?") == "🍎"
        assert solve_pattern_prompt("🍎 🍎 ⭐ ⭐ 🍎 ?") == "🍎"
        assert solve_pattern_prompt("🍎, ⭐, ⭐, 🍎, 🍎, ?") == "⭐"
        assert solve_pattern_prompt("A B C A B ?") == "C"
        assert solve_rocket_prompt("Which word rhymes with cat?", ["dog", "hat", "sun"]) == "hat"
        assert solve_rocket_prompt('Find the sight word "the"', ["a", "the", "is"]) == "the"
        assert solve_rocket_prompt("Starts with sh: ?", ["ship", "boat", "car"]) == "ship"
        assert solve_rocket_prompt("Which word starts with the P sound?\n🐷 P _ _", ["PIG", "BIG", "DIG"]) == "PIG"
        assert solve_rocket_prompt("Which word starts with the SH sound?", ["SHIP", "CHIP", "TRIP"]) == "SHIP"
        assert solve_rocket_prompt("Which word starts with the ST blend?", ["STAR", "CAR", "JAR"]) == "STAR"
        assert solve_rocket_prompt("Which word starts with WH?", ["WHALE", "SNAIL", "TRAIL"]) == "WHALE"
        assert solve_rocket_prompt("Fill in: c ? t", ["dog", "cat", "sun"]) == "cat"
        assert solve_rocket_prompt("Silent E makes A say its name! Pick the word:\n🎂 c _ k e", ["CAKE", "CAT", "CUP"]) == "CAKE"
        assert solve_rocket_prompt("OA makes a long O sound. Pick the matching word:\n⛵ b _ _ t", ["BOAT", "BOOT", "BITE"]) == "BOAT"
        assert solve_rocket_prompt("EE makes a long E sound. Pick the word:\n😴 sl _ _ p", ["SLEEP", "SLIP", "SLAP"]) == "SLEEP"
        assert solve_rocket_prompt("Pick the compound word made from SUN + FLOWER:\n🌻 sun + flower", ["SUNFLOWER", "SNOWBALL", "RAINBOW"]) == "SUNFLOWER"
        assert solve_rocket_prompt("Pick the correctly spelled sight word:\n💬 Sight Word", ["SAID", "SED", "SIAD"]) == "SAID"
        assert solve_rocket_prompt("Pick the correctly spelled sight word:\n⭐ Sight Word", ["THEY", "THAY", "TEHY"]) == "THEY"
        assert solve_rocket_prompt("Which action word matches the frog?\n🐸 Action Word", ["JUMP", "LAMP", "BUMP"]) == "JUMP"
        assert solve_rocket_prompt("What is the OPPOSITE of DAY?\n🌙 day ↔ ?", ["NIGHT", "LIGHT", "BRIGHT"]) == "NIGHT"

    def test_choice_matching_and_bubble_target_sums() -> None:
        doors = ["Door 1: 7", "Door 2: 9", "Door 3: 5"]
        assert pick_choice_index(doors, 9, want_correct=True) == 1
        assert pick_choice_index(doors, 7, want_correct=False) == 1
        badged = ["[1] 12", "[2] 8", "[3] 10"]
        assert pick_choice_index(badged, 10, want_correct=True) == 2
        tagged = ["5 stars (Door 1)", "7 stars (Door 2)", "9 stars (Door 3)"]
        assert pick_choice_index(tagged, 5, want_correct=True) == 0
        assert pick_choice_index(tagged, 7, want_correct=True) == 1
        lettered = ["A) cat", "B) dog", "C) bird"]
        assert pick_choice_index(lettered, "dog", want_correct=True) == 1
        assert pick_choice_index(lettered, "cat", want_correct=False) == 1
        target = extract_target_number("Pop bubbles that make 7!")
        assert target == 7
        assert pick_choice_index(["2 + 3", "3 + 4", "1 + 5"], target, want_correct=True) == 1
        assert extract_target_number("Make 10") == 10
        assert extract_target_number("Target: 9") == 9

    def test_hearts_and_parent_gate() -> None:
        assert parse_hearts("3") == 3
        assert parse_hearts("Hearts: 2") == 2
        assert parse_hearts("3/3 ♥") == 3
        assert parse_hearts("♥♥♥") == 3
        assert parse_hearts("♥♥♡") == 2
        assert parse_hearts("0") == 0
        assert solve_parent_gate_expr("Grown-Up Check: Solve 4 × 5 + 3") == 23
        assert solve_parent_gate_expr("Grown-Up Gate (1-8): Solve 7+8") == 15
        assert solve_parent_gate_expr("Tiers 1 - 8\nSolve 3*4") == 12
        assert solve_parent_gate_expr("What is 18 − 9?") == 9
        # Worded arithmetic & date/step/part/item/question stripping
        assert solve_parent_gate_expr("Grown-Up Gate: What is 6 times 7?") == 42
        assert solve_parent_gate_expr("Solve 4 multiplied by 5") == 20
        assert solve_parent_gate_expr("What is 8 plus 5?") == 13
        assert solve_parent_gate_expr("Calculate 19 minus 7") == 12
        assert solve_parent_gate_expr("What is 24 divided by 6?") == 4
        assert solve_parent_gate_expr("What is 4 times 5 plus 3?") == 23
        assert solve_parent_gate_expr("Date: 2026-11-29\nSteps 1-3\nWhat is 9 plus 4?") == 13
        assert solve_parent_gate_expr("Parts 1 - 4 · Items 2-5 · Questions 1-7\nSolve 6 * 3") == 18
        assert solve_parent_gate_expr("Step 1-2 (2026-11-29): 15 minus 8 = ?") == 7
        assert solve_parent_gate_expr("Score: 100/10\nSolve 2 + 3 = ?") == 5
        assert solve_parent_gate_expr("Score: 17/20\nSolve 2 + 3 = ?") == 5
        assert solve_parent_gate_expr("Score: 17/20\nSolve 2+3") == 5
        # Cozy mode word-boundary & label-precedence matching
        assert _parse_cozy_toggle_text("Button: Off") is False
        assert _parse_cozy_toggle_text("Cozy Mode: Off") is False
        assert _parse_cozy_toggle_text("Cozy: ON") is True
        assert _parse_cozy_toggle_text("Cozy Mode On (Practice)") is True
        assert _parse_cozy_toggle_text("Cozy Mode: Off (Click to turn on)") is False
        assert _parse_cozy_toggle_text("Cozy Mode: On (Click to turn off)") is True
        try:
            safe_eval_arithmetic_ast("__import__('os').system('echo bad')")
            raise AssertionError("safe_eval_arithmetic_ast did not reject unsafe call")
        except ValueError:
            pass

    def test_companion_round_and_rocket_edge_cases() -> None:
        # solve_rocket_prompt canvas-only (choices=[]) and word/pattern edge cases
        assert solve_rocket_prompt("What comes next in the pattern?\n🌟, 🌙, 🌟, ?", []) == "🌙"
        assert solve_rocket_prompt("Find the next number in the sequence:\n5, 10, 15, 20, ?", []) == 25
        assert solve_rocket_prompt("Count by 2s: 2, 4, 6, ?", []) == 8
        assert solve_rocket_prompt("Pick the word that rhymes with CAT:\n🐱 hat / bat / ?", ["DOG", "MAT", "SUN"]) == "MAT"
        assert solve_rocket_prompt("Pick the word that rhymes with CAT:\n🐱 hat / bat / ?", []) is None

        # Stub ChromeCDPSession exercising play_companion_game_round timing-race & canvas fallback
        class _StubCompanionSession:
            def __init__(self, mode: str) -> None:
                self.mode = mode
                self.polls = 0
                self.clicked: list[str] = []
                self.score = 0

            def wait_for_selector(self, selector: str, visible: bool = True, timeout: float = 10.0) -> bool:
                del selector, visible, timeout
                return True

            def is_visible(self, selector: str) -> bool:
                if "canvas" in selector or "prompt" in selector or "score" in selector or "feedback" in selector:
                    return True
                return False

            def get_text(self, selector: str) -> str:
                if "prompt" in selector:
                    if self.mode == "delayed":
                        return "1 + 1 = ?" if self.polls <= 2 else "4 + 5 = ?"
                    if self.mode == "canvas_rocket":
                        return "What comes next in the pattern?\n🍎, ⭐, 🍎, ?"
                if "score" in selector:
                    return f"Score: {self.score}"
                if "feedback" in selector:
                    return "Pop!" if self.clicked else "Go!"
                return ""

            def get_visible_texts(self, selector: str) -> list[str]:
                del selector
                return []

            def inspect_canvas(self, selector: str) -> dict[str, Any]:
                del selector
                return {"ok": True, "hash": 123 if not self.clicked else 456}

            def eval_js(self, expr: str) -> Any:
                if "return out;" in expr and "const sels =" in expr:
                    # Atomic get_visible_choice_elements call
                    self.polls += 1
                    if self.mode == "delayed":
                        if self.polls <= 2:
                            return []
                        return [
                            ['[data-testid="bubble-choice-0"]', "[1] 7"],
                            ['[data-testid="bubble-choice-1"]', "[2] 9"],
                            ['[data-testid="bubble-choice-2"]', "[3] 11"],
                        ]
                    return []
                if "return out;" in expr:
                    return []
                if "hasChoiceDom" in expr:
                    if self.mode == "canvas_rocket":
                        return {"hasChoiceDom": False, "enabledChoices": []}
                    if self.mode == "stuck_disabled":
                        return {"hasChoiceDom": True, "enabledChoices": []}
                    return {"hasChoiceDom": True, "enabledChoices": []}
                return None

            def click_selector(self, selector: str) -> None:
                self.clicked.append(selector)
                self.score += 10

            def is_disabled(self, selector: str) -> bool:
                del selector
                return False

        # 1. Delayed enable clears disabled transition lock and reads the NEW prompt ("4 + 5 = ?" -> 9)
        s_delayed = _StubCompanionSession("delayed")
        res_delayed = play_companion_game_round(s_delayed, "bubble", want_correct=True)  # type: ignore[arg-type]
        assert res_delayed["had_dom_choices"] is True
        assert res_delayed["expected"] == 9
        assert s_delayed.clicked == ['[data-testid="bubble-choice-1"]']

        # 2. Canvas-only Rocket screen uses solve_rocket_prompt(combined_prompt, []) instead of extract_target_number
        s_canvas = _StubCompanionSession("canvas_rocket")
        res_canvas = play_companion_game_round(s_canvas, "rocket", want_correct=True)  # type: ignore[arg-type]
        assert res_canvas["had_dom_choices"] is False
        assert res_canvas["expected"] == "⭐"
        assert s_canvas.clicked == ['[data-testid="rocket-canvas"]']

    _add("self_math_arithmetic", test_math_arithmetic)
    _add("self_math_missing_operands", test_math_missing_operands)
    _add("self_math_groups_place_value_sequences", test_math_groups_place_value_sequences)
    _add("self_patterns_and_rocket_words", test_patterns_and_rocket_words)
    _add("self_choice_matching_and_bubble_target_sums", test_choice_matching_and_bubble_target_sums)
    _add("self_hearts_and_parent_gate", test_hearts_and_parent_gate)
    _add("self_companion_round_and_rocket_edge_cases", test_companion_round_and_rocket_edge_cases)

    passed = 0
    for name, fn in cases:
        try:
            fn()
            print(f"[PASS] {name}")
            passed += 1
        except Exception as exc:
            print(f"[FAIL] {name}: {exc}")
            traceback.print_exc()

    print(f"\nSelf-test summary: {passed}/{len(cases)} passed")
    return 0 if passed == len(cases) else 1


# ---------------------------------------------------------------------------
# Suite Registry & Main Runner
# ---------------------------------------------------------------------------

TIER_1_TESTS = [
    ("t1_deliverables_and_launchers", t1_deliverables_and_launchers),
    ("t1_hub_boot_and_controls", t1_hub_boot_and_controls),
    ("t1_placement_adventure", t1_placement_adventure),
    ("t1_crossy_math_launch_and_gameplay", t1_crossy_math_launch_and_gameplay),
    ("t1_companion_minigames", t1_companion_minigames),
    ("t1_grownup_dashboard", t1_grownup_dashboard),
]

TIER_2_TESTS = [
    ("t2_wrong_answer_and_cozy_vs_arcade", t2_wrong_answer_and_cozy_vs_arcade),
    ("t2_obstacle_collision_handling", t2_obstacle_collision_handling),
    ("t2_rapid_repeated_inputs", t2_rapid_repeated_inputs),
    ("t2_mute_toggle_persists_reload", t2_mute_toggle_persists_reload),
    ("t2_tier_bounds_1_to_8", t2_tier_bounds_1_to_8),
    ("t2_json_export_import_validation", t2_json_export_import_validation),
    ("t2_companion_wrong_answer_hints", t2_companion_wrong_answer_hints),
    ("t2_crossy_arcade_game_over_and_play_again", t2_crossy_arcade_game_over_and_play_again),
]

TIER_3_TESTS = [
    ("t3_placement_sets_crossy_starting_tier", t3_placement_sets_crossy_starting_tier),
    (
        "t3_streak_promotion_and_review_queue_in_dashboard",
        t3_streak_promotion_and_review_queue_in_dashboard,
    ),
    ("t3_stars_and_critter_unlock_persistence", t3_stars_and_critter_unlock_persistence),
]

TIER_4_TESTS = [
    ("t4_grade1_full_play_session", t4_grade1_full_play_session),
]

TIER_5_TESTS = [
    ("t5_viewport_fit_1280x720", t5_viewport_fit_1280x720),
    ("t5_direct_canvas_and_full_loops", t5_direct_canvas_and_full_loops),
    ("t5_keyboard_overlay_persistence_and_rapid_switch", t5_keyboard_overlay_persistence_and_rapid_switch),
]

TIER_MAP = {
    "1": TIER_1_TESTS,
    "2": TIER_2_TESTS,
    "3": TIER_3_TESTS,
    "4": TIER_4_TESTS,
    "5": TIER_5_TESTS,
}


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Opaque-box E2E test suite for Sunny Sprout Arcade (Chrome CDP pipe)."
    )
    parser.add_argument(
        "--tier",
        choices=("1", "2", "3", "4", "5", "all"),
        default="all",
        help="Which test tier to execute (default: all).",
    )
    parser.add_argument(
        "--screenshots-dir",
        type=Path,
        default=None,
        help="Optional directory to save PNG screenshots during Tier 1, Tier 4, and Tier 5.",
    )
    parser.add_argument(
        "--url",
        default=DEFAULT_URL,
        help=f"Target URL to test (default: {DEFAULT_URL}).",
    )
    parser.add_argument(
        "--self-test",
        action="store_true",
        help="Run pure-Python solver/parser self-tests without launching Chrome.",
    )
    args = parser.parse_args(argv)

    if args.self_test:
        return run_self_tests()

    selected: list[tuple[str, Callable[[ChromeCDPSession, str, Path | None], None]]] = []
    if args.tier == "all":
        for t in ("1", "2", "3", "4", "5"):
            selected.extend(TIER_MAP[t])
    else:
        selected.extend(TIER_MAP[args.tier])

    if args.screenshots_dir is not None:
        args.screenshots_dir.mkdir(parents=True, exist_ok=True)

    passed = 0
    failed = 0
    needs_browser = any(name != "t1_deliverables_and_launchers" for name, _ in selected)

    session: ChromeCDPSession | None = None
    try:
        if needs_browser:
            session = ChromeCDPSession(width=1280, height=720, device_scale_factor=2.0)

        for name, fn in selected:
            t0 = time.monotonic()
            try:
                fn(session, args.url, args.screenshots_dir)  # type: ignore[arg-type]
                dt = time.monotonic() - t0
                print(f"[PASS] {name} ({dt:.2f}s)")
                passed += 1
            except Exception as exc:
                dt = time.monotonic() - t0
                print(f"[FAIL] {name} ({dt:.2f}s): {exc}")
                traceback.print_exc()
                failed += 1
                if session is not None:
                    # Drain any remaining errors so the next test starts isolated
                    session.clear_console_errors()
    finally:
        if session is not None:
            session.close()

    total = passed + failed
    print(f"\nE2E Summary (tier={args.tier}): {passed}/{total} passed, {failed} failed")
    return 0 if failed == 0 and total > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
