#!/usr/bin/env python3
"""Build data/bible/origins-greek.json, the origins shown on the newspaper's Greek page and in /bible.

Source: origins_greek.txt (beside this file). Every number is checked against the Greek lexicon in the repo.
Run:    python3 scripts/bible/build_origins.py
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
DATA = HERE.parents[1] / "data/bible"
KINDS = ("root", "greek", "pre", "loan", "unknown")
LANGUAGES = {
    "myc": ("Mycenaean", "미케네"), "la": ("Latin", "라틴어"), "en": ("English", "영어"), "de": ("German", "독일어"),
    "oe": ("Old English", "고대 영어"), "on": ("Old Norse", "고대 노르드어"), "go": ("Gothic", "고트어"), "oir": ("Old Irish", "고대 아일랜드어"),
    "sa": ("Sanskrit", "산스크리트어"), "av": ("Avestan", "아베스타어"), "hit": ("Hittite", "히타이트어"), "hy": ("Armenian", "아르메니아어"),
    "phr": ("Phrygian", "프리기아어"), "al": ("Albanian", "알바니아어"), "lt": ("Lithuanian", "리투아니아어"), "ru": ("Russian", "러시아어"),
    "sl": ("Old Slavic", "고대 슬라브어"), "he": ("Hebrew", "히브리어"), "arc": ("Aramaic", "아람어"), "ak": ("Akkadian", "아카드어"),
}


def bare(text):
    return "".join(c for c in unicodedata.normalize("NFD", text).lower() if c.isalpha())


def relatives(text):
    rows = [r.strip().split(" ", 1) for r in text.split(";") if r.strip()]
    if not rows:
        return None
    return {name: " · ".join(f"{LANGUAGES[code][i]} {form}" for code, form in rows) for i, name in enumerate(("en", "ko"))}


def main():
    lexicon = json.loads((DATA / "strongs-greek.json").read_text(encoding="utf-8"))
    out = {}
    for line in (HERE / "origins_greek.txt").read_text(encoding="utf-8").splitlines():
        if not line or line.startswith("#"):
            continue
        head, kind, kin, ko, en = (p.strip() for p in line.split("|"))
        n, lemma = head.split(" ")
        # Strong's has one or two older spellings (σώζω, ἀῤῥαβών); accents and breathings are left out of the check
        if n not in lexicon or bare(lexicon[n]["lemma"]) != bare(lemma):
            sys.exit(f"{head}: the lexicon has {lexicon.get(n, {}).get('lemma')}")
        if n in out or kind not in KINDS or not ko or not en or re.search("[가-힣]", en):
            sys.exit(f"{head}: check this line")
        out[n] = {"kind": kind, **({"kin": k} if (k := relatives(kin)) else {}), "text": {"en": en, "ko": ko}}
    (DATA / "origins-greek.json").write_text(json.dumps(out, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(out), "origins")


if __name__ == "__main__":
    main()
