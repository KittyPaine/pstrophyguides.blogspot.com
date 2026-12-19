#!/usr/bin/env python3
"""Mechanical pre-push checker for Kaz's trophy-guide HTML.

Stdlib only. Usage:  python3 guide_check.py path/to/guide.html

It only flags mechanical patterns from her settled rules; it does not
judge accuracy, thin entries or duplicates of strategy text. Official
description quotes (.official-desc) are excluded from prose checks,
since those strings are verbatim. Findings print a short exact excerpt
to Ctrl+F in VS Code. Oxford-comma and duplicate-image hits are
candidates to eyeball, not confirmed errors (clause-joining commas are
legitimate; Overwatch reuses DLC banners on purpose).
"""
import re
import sys
from collections import Counter
from pathlib import Path

BRITISH = {
    "specialities": "specialties", "speciality": "specialty",
    "organised": "organized", "organise": "organize",
    "behaviour": "behavior", "favour": "favor", "favours": "favors",
    "centre": "center", "defence": "defense", "licence": "license",
    "practise": "practice", "realise": "realize", "recognise": "recognize",
    "customise": "customize", "minimise": "minimize", "maximise": "maximize",
    "utilise": "utilize", "armour": "armor", "colour": "color",
    "honour": "honor", "labour": "labor", "neighbour": "neighbor",
    "grey": "gray", "cheque": "check", "programme": "program",
    "standardise": "standardize", "standardised": "standardized",
    "capitalised": "capitalized", "itemised": "itemized",
}

def excerpt(text, start, width=90):
    s = text[max(0, start - 25): start + width].replace("\n", " ")
    return re.sub(r"\s+", " ", s).strip()

def line_of(text, pos):
    return text.count("\n", 0, pos) + 1

def main(path):
    raw = Path(path).read_text(encoding="utf-8", errors="replace")
    findings = []  # (rule, line, excerpt, note)

    def add(rule, pos, note, src=None):
        src = raw if src is None else src
        findings.append((rule, line_of(src, pos), excerpt(src, pos), note))

    # Prose copy with official-desc quotes blanked (same length, so
    # positions and line numbers still line up with the raw file).
    prose = re.sub(
        r'<div class="official-desc">.*?</div>',
        lambda m: " " * len(m.group(0)),
        raw, flags=re.S,
    )

    # Placeholder IDs / markers
    for pat, note in [
        (r'data-name="trophy"', 'placeholder data-name'),
        (r'id="game-trophy"', 'placeholder id'),
        (r'\b(TODO|TBD|FIXME|lorem ipsum)\b', 'placeholder marker'),
    ]:
        for m in re.finditer(pat, raw, re.I):
            add("placeholder", m.start(), note)

    # Duplicate ids and duplicate trophy data-names
    for label, pat in [("duplicate id", r'(?<![\w-])id="([^"]+)"'),
                       ("duplicate data-name", r'data-name="([^"]+)"')]:
        seen = {}
        for m in re.finditer(pat, raw):
            if m.group(1) in seen:
                add(label, m.start(), f'"{m.group(1)}" also used earlier')
            seen[m.group(1)] = m.start()

    # Images: missing/empty alt, duplicate src (candidate)
    srcs = Counter()
    for m in re.finditer(r"<img\b[^>]*>", raw, re.I):
        tag = m.group(0)
        alt = re.search(r'alt="([^"]*)"', tag)
        if alt is None or not alt.group(1).strip():
            add("missing alt", m.start(), "img with no usable alt text")
        src = re.search(r'src="([^"]+)"', tag)
        if src:
            srcs[src.group(1)] += 1
            if srcs[src.group(1)] > 1:
                add("duplicate image?", m.start(),
                    "same img src used more than once (Overwatch DLC banners excepted)")

    # <strong> around / inside a trophy title heading
    for m in re.finditer(r"<strong>\s*<h3\b|<h3\b[^>]*>\s*<strong>", raw, re.I):
        add("strong title", m.start(), "<strong> wrapped around a trophy title")

    # Trophy blocks that say buggy/glitchy but lack data-glitchy="true"
    starts = [m.start() for m in re.finditer(r'<div class="trophy"', raw)]
    for i, s in enumerate(starts):
        end = starts[i + 1] if i + 1 < len(starts) else len(raw)
        block = prose[s:end]
        opening = raw[s: raw.find(">", s) + 1]
        word = re.search(r"\b(buggy|glitchy)\b", block, re.I)
        if word and 'data-glitchy="true"' not in opening:
            add("missing data-glitchy", s + word.start(),
                'entry says buggy/glitchy but the trophy div lacks data-glitchy="true"')

    # Prose-only word checks (official quotes already blanked)
    for m in re.finditer(r"\btil\b", prose, re.I):
        add("partial word", m.start(), '"til" -> "until"', prose)
    for word, us in BRITISH.items():
        for m in re.finditer(rf"\b{word}\b", prose, re.I):
            add("British spelling", m.start(), f'"{word}" -> "{us}"', prose)

    # Bare "Please see X." with no explanation after the pointer
    for m in re.finditer(r"Please see [^.<]{1,80}\.(?=\s*(?:</p>|</li>|$))", prose):
        if re.search(r"\bfor\b", m.group(0), re.I):
            continue  # explained pointer, e.g. "Please see X for the full list."
        add("bare pointer", m.start(),
            '"Please see X" with no brief explanation', prose)

    # Oxford-comma candidates: "a, b, and c" in prose. A comma joining
    # two complete instructions is a different, legitimate rule, so
    # these are candidates to eyeball, not confirmed errors.
    text_only = re.sub(r"<[^>]+>", " ", prose)
    for m in re.finditer(r"\b[\w'-]+, [\w'-]+(?: [\w'-]+)?, and [\w'-]+", text_only):
        findings.append(("Oxford comma?", line_of(text_only, m.start()),
                         excerpt(text_only, m.start()),
                         "candidate only - clause-joining commas are fine"))

    findings.sort(key=lambda f: (f[1], f[0]))
    if not findings:
        print(f"{path}: clean - no mechanical findings.")
        return 0
    print(f"{path}: {len(findings)} mechanical finding(s)\n")
    for rule, line, ex, note in findings:
        print(f"[{rule}] line {line}: {note}\n    Ctrl+F: {ex}\n")
    return 1

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: python3 guide_check.py path/to/guide.html")
    sys.exit(main(sys.argv[1]))