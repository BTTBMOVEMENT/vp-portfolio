#!/usr/bin/env python3
"""Build the newspaper's daily Hebrew and Greek lessons.

Sources: words_hebrew.txt, words_greek.txt, grammar_hebrew.txt, grammar_greek.txt (beside this file)
Output:  data/paper/study/days.json   (never edit by hand)

Dictionary forms come from the Strong's data in the repo. Counts, first occurrences and the
phrases in the grammar lessons are read from the repo's own Bible text (WLC, RP2018), so a
phrase that is not in the verse named stops the build.

Run:  python3 scripts/paper/build_days.py
"""
import json
import re
import sys
import unicodedata
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[1]
sys.path.insert(0, str(ROOT / "scripts/bible"))
from build_daily import books, phrase, verse_words  # noqa: E402

LEVELS = ("basic", "intermediate", "advanced")
# How often a word must occur to belong to a level: at least, at most
RANGES = {"hebrew": ((300, 9999), (50, 299), (10, 49)), "greek": ((100, 9999), (25, 119), (1, 29))}
GREEK_CODE = {"Matt": "MAT", "Mark": "MAR", "Luke": "LUK", "John": "JOH", "Rom": "ROM", "1Cor": "1CO", "Eph": "EPH", "Phil": "PHP"}


def bare(text):
    """Letters only: no accents, vowel signs or punctuation, for finding a phrase in a verse."""
    text = unicodedata.normalize("NFD", text).lower().replace("ς", "σ")
    return "".join(c for c in text if c.isalpha())


def read_rows(name):
    lines = (HERE / name).read_text(encoding="utf-8").splitlines()
    return [line.split("|") for line in lines if line and not line.startswith("#") and line != "---"]


def survey(folder, wanted):
    """How often each word of the lexicon occurs, and where first."""
    count, first = {}, {}
    for code, book in BOOKS.items():
        if book["ot"] != (folder == "wlc"):
            continue
        data = json.loads((ROOT / "data/bible" / folder / f"{code}.json").read_text(encoding="utf-8"))
        for c, chapter in enumerate(data["chapters"], 1):
            for v in chapter:
                for w in v["w"]:
                    for n in w[1] if isinstance(w[1], list) else [w[1]]:
                        count[n] = count.get(n, 0) + 1
                        first.setdefault(n, (code, c, v["v"]))
    missing = [n for n in wanted if n not in count]
    if missing:
        sys.exit(f"not in the text: {missing}")
    return count, first


def place(code, c, v):
    b = BOOKS[code]
    en = "Psalm" if code == "Ps" else b["en"]
    return {"en": f"{en} {c}:{v}", "ko": f"{b['ko']} {c}:{v}", "href": f"/bible/{b['slug']}/{c}"}


def words(name):
    lexicon = json.loads((ROOT / f"data/bible/strongs-{name}.json").read_text(encoding="utf-8"))
    rows = read_rows(f"words_{name}.txt")
    count, first = survey("wlc" if name == "hebrew" else "rp2018", [int(r[0]) for r in rows])
    if len(rows) != 84 or len({r[0] for r in rows}) != 84:
        sys.exit(f"{name}: {len(rows)} words, {len({r[0] for r in rows})} different")
    out = []
    for i, (n, read, ko, en) in enumerate(rows):
        level = i // 28
        low, high = RANGES[name][level]
        times, entry = count[int(n)], lexicon[n]
        if not low <= times <= high:
            print(f"  {name} {entry['lemma']} occurs {times} times, outside {LEVELS[level]}")
        out.append({
            "level": LEVELS[level], "word": entry["lemma"], "translit": entry["translit"], "read": read,
            "ko": ko, "en": en, "times": times, "first": place(*first[int(n)]),
        })
        if "-v" in sys.argv:
            print(n, entry["lemma"], times, en, "<>", (entry.get("def") or entry.get("brief"))[:60])
    return out


def grammar(name):
    out = []
    for t_en, t_ko, b_en, b_ko, ref, text, g_en, g_ko in read_rows(f"grammar_{name}.txt"):
        code, cv = ref.split(" ")
        code = GREEK_CODE.get(code, code)
        c, v = (int(x) for x in cv.split(":"))
        verse = verse_words(code, name == "hebrew", c, v)
        want = bare(text)
        spans = ((a, z) for a in range(len(verse)) for z in range(a + 1, len(verse) + 1))
        found = next((s for s in spans if bare("".join(verse[s[0]:s[1]])) == want), None)
        if not found:
            sys.exit(f"{name}: {text!r} is not in {ref}: {' '.join(verse)}")
        out.append({
            "title": {"en": t_en, "ko": t_ko}, "body": {"en": b_en, "ko": b_ko},
            "text": phrase(verse[found[0]:found[1]], name == "hebrew"),
            "meaning": {"en": g_en, "ko": g_ko}, "ref": place(code, c, v),
        })
    if len(out) != 28:
        sys.exit(f"{name}: {len(out)} lessons")
    return out


BOOKS = books()

if __name__ == "__main__":
    parts = {name: (words(name), grammar(name)) for name in ("hebrew", "greek")}
    days = [{name: {"words": [w[d], w[d + 28], w[d + 56]], "grammar": g[d]} for name, (w, g) in parts.items()} for d in range(28)]
    (ROOT / "data/paper/study/days.json").write_text(json.dumps(days, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(days), "days")
