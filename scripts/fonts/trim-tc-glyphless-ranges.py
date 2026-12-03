#!/usr/bin/env python3
"""Drop Hangul and Han code points that a Noto Serif TC slice declares but has no glyph for.

Google Fonts' unicode-range for several Noto Serif TC slices (23, 96, 104, 105, 114, 115) lists
Hangul syllables the font does not contain. A heading with one of those syllables makes the
browser download the slice, find no glyph, and fall back to Noto Serif KR anyway, so the download
is wasted (23 KB for slice 23 on the home page, 2026-12-03). Han has the same problem: 畵 (U+7575)
is not in Noto Serif TC, yet slice 56 declares it, so /application downloaded 29 KB for one
character. Removing those code points from the declaration does not change rendering: the browser
already fell back to the next font because the slice has no glyph.

Only Hangul and Han blocks are touched. Spaces, punctuation and other code points stay exactly as
Google Fonts declared them: a shaper may draw a missing space or hyphen from the current font, so
dropping those could move them to another font.

Run after regenerating app/fonts/noto-serif-tc.css (macOS, conda-forge only):
  conda create -n asca-fonts -c conda-forge --override-channels python=3.12 fonttools brotli-python -y
  conda activate asca-fonts
  python scripts/fonts/trim-tc-glyphless-ranges.py
  npx prettier --write app/fonts/noto-serif-tc.css   # CI format:check
"""

from __future__ import annotations

import logging
import re
import sys
from pathlib import Path

from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
CSS = ROOT / "app/fonts/noto-serif-tc.css"
HANGUL_BLOCKS = ((0x1100, 0x11FF), (0x3130, 0x318F), (0xA960, 0xA97F), (0xAC00, 0xD7FF))
HAN_BLOCKS = ((0x3400, 0x4DBF), (0x4E00, 0x9FFF), (0xF900, 0xFAFF), (0x20000, 0x3FFFF))
TRIMMED_BLOCKS = HANGUL_BLOCKS + HAN_BLOCKS
FACE_RE = re.compile(r"@font-face\s*{[^}]*}")
RANGE_RE = re.compile(r"(unicode-range:)([^;]+)(;)")
URL_RE = re.compile(r"url\('([^']+)'\)")
LINE_WIDTH = 100

log = logging.getLogger("tc-glyphless-trim")


def is_trimmed_block(cp: int) -> bool:
    return any(a <= cp <= b for a, b in TRIMMED_BLOCKS)


def parse_token(token: str) -> tuple[int, int]:
    start, _, end = token[2:].partition("-")
    return int(start, 16), int(end or start, 16)


def format_token(start: int, end: int) -> str:
    return f"U+{start:x}" if start == end else f"U+{start:x}-{end:x}"


def split_token(token: str, drop: set[int]) -> list[str]:
    """Return the token unchanged, or the runs left after removing `drop`."""
    start, end = parse_token(token)
    if not any(start <= cp <= end for cp in drop):
        return [token]
    runs, run_start = [], None
    for cp in range(start, end + 2):
        keep = cp <= end and cp not in drop
        if keep and run_start is None:
            run_start = cp
        elif not keep and run_start is not None:
            runs.append(format_token(run_start, cp - 1))
            run_start = None
    return runs


def wrap(tokens: list[str]) -> str:
    lines, line = [], ""
    for token in tokens:
        piece = f"{token},"
        if line and len(line) + 1 + len(piece) > LINE_WIDTH:
            lines.append(line)
            line = piece
        else:
            line = f"{line} {piece}" if line else piece
    lines.append(line)
    return "\n    " + "\n    ".join(lines)[:-1]


def trim_face(face: str) -> str:
    url = URL_RE.search(face)
    rng = RANGE_RE.search(face)
    if not url or not rng:
        return face
    tokens = [t.strip() for t in rng.group(2).split(",")]
    declared = {
        cp for t in tokens for cp in range(parse_token(t)[0], parse_token(t)[1] + 1) if is_trimmed_block(cp)
    }
    if not declared:
        return face
    cmap = set(TTFont(ROOT / "public" / url.group(1).lstrip("/")).getBestCmap())
    drop = declared - cmap
    if not drop:
        return face
    kept = [part for t in tokens for part in split_token(t, drop)]
    log.info("%s: dropped %d glyphless Hangul/Han code points", Path(url.group(1)).name, len(drop))
    return face[: rng.start(2)] + wrap(kept) + face[rng.end(2) :]


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    css = CSS.read_text(encoding="utf-8")
    trimmed = FACE_RE.sub(lambda m: trim_face(m.group(0)), css)
    if trimmed == css:
        log.info("nothing to trim")
        return 0
    CSS.write_text(trimmed, encoding="utf-8")
    log.info("updated %s", CSS.relative_to(ROOT))
    return 0


if __name__ == "__main__":
    sys.exit(main())
