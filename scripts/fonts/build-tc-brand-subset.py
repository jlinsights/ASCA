#!/usr/bin/env python3
"""Noto Serif TC 브랜드 서브셋 만들기.

사이트가 늘 쓰는 번체 한자(scripts/fonts/tc-brand-chars.json)만 담은 작은 woff2 를 굵기별로 만든다.
글리프는 이미 저장소에 있는 조각(public/fonts/noto-serif-tc/, @fontsource 5.3.1 = Google Fonts 와 같은
파일)에서 뽑아 합친다 — 외부에서 받지 않고, 지금 화면과 글자 모양이 같다.

결과:
  public/fonts/noto-serif-tc/noto-serif-tc-brand-<굵기>.woff2
  app/fonts/noto-serif-tc-brand.css   (app/layout.tsx 가 조각 CSS 다음에 불러온다)

실행 (macOS, conda-forge 만):
  conda create -n asca-fonts -c conda-forge --override-channels python=3.12 fonttools brotli-python -y
  conda activate asca-fonts
  python scripts/fonts/build-tc-brand-subset.py
  npx prettier --write app/fonts/noto-serif-tc-brand.css   # CI format:check
"""

from __future__ import annotations

import json
import logging
import re
import sys
import tempfile
from pathlib import Path

from fontTools import subset
from fontTools.merge import Merger
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parents[2]
CHARS_FILE = ROOT / "scripts/fonts/tc-brand-chars.json"
SLICES_CSS = ROOT / "app/fonts/noto-serif-tc.css"
FONT_DIR = ROOT / "public/fonts/noto-serif-tc"
OUT_CSS = ROOT / "app/fonts/noto-serif-tc-brand.css"
WEIGHTS = ("600", "700")

log = logging.getLogger("tc-brand-subset")

FACE_RE = re.compile(r"@font-face\s*{([^}]*)}")


def parse_ranges(value: str) -> list[tuple[int, int]]:
    ranges = []
    for part in value.split(","):
        start, _, end = part.strip()[2:].partition("-")
        ranges.append((int(start, 16), int(end or start, 16)))
    return ranges


def load_slices(weight: str) -> list[tuple[Path, list[tuple[int, int]]]]:
    """조각 CSS 에서 이 굵기의 (파일, unicode-range) 목록을 읽는다."""
    slices = []
    for body in FACE_RE.findall(SLICES_CSS.read_text(encoding="utf-8")):
        if f"font-weight: {weight};" not in body or "font-style: normal;" not in body:
            continue
        url = re.search(r"url\('([^']+)'\)", body)
        rng = re.search(r"unicode-range:\s*([^;]+);", body)
        if url and rng:
            slices.append((ROOT / "public" / url.group(1).lstrip("/"), parse_ranges(rng.group(1))))
    if not slices:
        raise SystemExit(f"{SLICES_CSS} 에 굵기 {weight} 조각이 없다")
    return slices


def slice_for(cp: int, slices: list[tuple[Path, list[tuple[int, int]]]]) -> Path:
    for path, ranges in slices:
        if any(a <= cp <= b for a, b in ranges):
            return path
    raise SystemExit(f"U+{cp:04X} ({chr(cp)}) 를 덮는 조각이 없다")


def subset_slice(path: Path, cps: set[int], out: Path) -> None:
    options = subset.Options()
    options.flavor = None
    options.layout_features = ["*"]
    options.name_IDs = ["*"]
    options.notdef_outline = True
    options.hinting = False
    font = TTFont(path)
    subsetter = subset.Subsetter(options=options)
    subsetter.populate(unicodes=sorted(cps))
    subsetter.subset(font)
    # 합칠 때 같은 이름 테이블끼리 부딪히지 않게 조각마다 다른 표·메타 테이블을 뺀다
    for tag in ("STAT", "BASE"):
        if tag in font:
            del font[tag]
    font.save(out)


def build_weight(weight: str, chars: str, workdir: Path) -> Path:
    slices = load_slices(weight)
    groups: dict[Path, set[int]] = {}
    for ch in chars:
        cp = ord(ch)
        groups.setdefault(slice_for(cp, slices), set()).add(cp)
    parts = []
    for i, (path, cps) in enumerate(sorted(groups.items())):
        out = workdir / f"{weight}-{i}.ttf"
        subset_slice(path, cps, out)
        parts.append(str(out))
    log.info("굵기 %s: 글자 %d개, 조각 %d개에서 뽑음", weight, len(chars), len(parts))
    merged = Merger().merge(parts) if len(parts) > 1 else TTFont(parts[0])
    merged.flavor = "woff2"
    target = FONT_DIR / f"noto-serif-tc-brand-{weight}.woff2"
    merged.save(target)

    check = TTFont(target)
    cmap = check.getBestCmap()
    missing = [ch for ch in chars if ord(ch) not in cmap]
    if missing:
        raise SystemExit(f"굵기 {weight} 결과에 없는 글자: {''.join(missing)}")
    log.info("  → %s (%d bytes)", target.relative_to(ROOT), target.stat().st_size)
    return target


def unicode_range(chars: str) -> str:
    return ", ".join(f"U+{ord(ch):04X}" for ch in sorted(set(chars)))


def write_css(chars: dict[str, str]) -> None:
    lines = [
        "/* Noto Serif TC 브랜드 서브셋 — scripts/fonts/build-tc-brand-subset.py 가 만든다. 손으로 고치지 말 것.",
        "   사이트가 늘 쓰는 한자(scripts/fonts/tc-brand-chars.json)만 담았다. app/fonts/noto-serif-tc.css 의 조각보다",
        "   나중에 선언돼야 한다 — unicode-range 가 겹치면 나중에 선언한 @font-face 를 먼저 쓴다.",
        "   목록 밖 글자는 조각에서 받는다. 글꼴: SIL Open Font License 1.1 */",
    ]
    for weight in WEIGHTS:
        lines += [
            "@font-face {",
            "  font-family: 'Noto Serif TC';",
            "  font-style: normal;",
            "  font-display: swap;",
            f"  font-weight: {weight};",
            f"  src: url('/fonts/noto-serif-tc/noto-serif-tc-brand-{weight}.woff2') format('woff2');",
            f"  unicode-range: {unicode_range(chars[weight])};",
            "}",
        ]
    OUT_CSS.write_text("\n".join(lines) + "\n", encoding="utf-8")
    log.info("CSS → %s", OUT_CSS.relative_to(ROOT))


def main() -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    data = json.loads(CHARS_FILE.read_text(encoding="utf-8"))
    chars = {w: "".join(dict.fromkeys(data[w])) for w in WEIGHTS}
    with tempfile.TemporaryDirectory() as tmp:
        for weight in WEIGHTS:
            build_weight(weight, chars[weight], Path(tmp))
    write_css(chars)
    return 0


if __name__ == "__main__":
    sys.exit(main())
