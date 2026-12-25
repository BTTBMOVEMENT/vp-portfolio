#!/usr/bin/env python3
"""Build the newspaper's daily Hebrew and Greek lessons.

Sources: words.txt, notes_basic.txt, notes_intermediate.txt, notes_advanced.txt, grammar_hebrew.txt, grammar_greek.txt (beside this file)
Output:  data/paper/study/days.json   (never edit by hand)

The Hebrew and the Greek word of a level carry the same sense. Dictionary forms come from the
Strong's data in the repo. Counts and the phrases in the grammar lessons are read from the repo's
own Bible text (WLC, RP2018). Origins of the Greek words come from data/bible/origins-greek.json, built by
scripts/bible/build_origins.py; run that first when they change. A word or phrase that is not in the verse named stops the build.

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
# Strong's prints these in an older or rarer form than the lexicons in use now
FORMS = {
    ("hebrew", "3068"): ("יְהוָה", "YHWH, read as Adonai"), ("hebrew", "2403"): ("חַטָּאת", "chaṭṭâʼth"),
    ("hebrew", "6162"): ("עֵרָבוֹן", "ʻêrâbôwn"), ("hebrew", "6532"): ("פָּרֹכֶת", "pârôketh"), ("greek", "728"): ("ἀρραβών", "arrhabṓn"),
}
GREEK_CODE = {"Matt": "MAT", "Mark": "MAR", "Luke": "LUK", "John": "JOH", "Rom": "ROM", "1Cor": "1CO", "Eph": "EPH", "Phil": "PHP"}


def bare(text):
    """Letters only: no accents, vowel signs or punctuation, for finding a phrase in a verse."""
    text = unicodedata.normalize("NFD", text).lower().replace("ς", "σ")
    return "".join(c for c in text if c.isalpha())


def read_rows(name):
    lines = (HERE / name).read_text(encoding="utf-8").splitlines()
    return [line.split("|") for line in lines if line and not line.startswith("#") and line != "---"]


def numbers(word):
    return word[1] if isinstance(word[1], list) else [word[1]]


def survey(folder):
    """How often each word of the lexicon occurs, and the words of every verse."""
    count, verses = {}, {}
    for code, book in BOOKS.items():
        if book["ot"] != (folder == "wlc"):
            continue
        data = json.loads((ROOT / "data/bible" / folder / f"{code}.json").read_text(encoding="utf-8"))
        for c, chapter in enumerate(data["chapters"], 1):
            for v in chapter:
                found = [str(n) for w in v["w"] for n in numbers(w)]
                verses[f"{code} {c}:{v['v']}"] = set(found)
                for n in found:
                    count[n] = count.get(n, 0) + 1
    return count, verses


def place(code, c, v, shown=None):
    """A verse. `shown` is its number in English and Korean Bibles, where the Hebrew one differs."""
    b = BOOKS[code]
    en = "Psalm" if code == "Ps" else b["en"]
    shown = shown or f"{c}:{v}"
    return {"en": f"{en} {shown}", "ko": f"{b['ko']} {shown}", "href": f"/bible/{b['slug']}/{c}"}


def notes(text):
    """What each word can teach: how it is made, where it comes from, how its people used it."""
    verses = {**text["hebrew"][1], **text["greek"][1]}
    out = {}
    for level in LEVELS:
        for key, checks, ko, en in read_rows(f"notes_{level}.txt"):
            for check in filter(None, checks.split(";")):
                ref, n = check.rsplit(" ", 1)
                if n not in verses.get(ref, ()):
                    sys.exit(f"note on {key}: {n} is not in {ref}")
            out[key] = {"en": en, "ko": ko}
    return out


def words():
    """84 pairs: 28 basic, 28 intermediate, 28 advanced."""
    rows = read_rows("words.txt")
    text = {"hebrew": survey("wlc"), "greek": survey("rp2018")}
    note = notes(text)
    origins = json.loads((ROOT / "data/bible/origins-greek.json").read_text(encoding="utf-8"))
    lexicon = {n: json.loads((ROOT / f"data/bible/strongs-{n}.json").read_text(encoding="utf-8")) for n in text}
    for at in (1, 4):
        if len(rows) != 84 or len({r[at] for r in rows}) != 84:
            sys.exit(f"{len(rows)} pairs, {len({r[at] for r in rows})} different words")

    out = []
    for i, (kind, *row) in enumerate(rows):
        pair = {}
        for name, (n, read, ref) in (("hebrew", row[:3]), ("greek", row[3:6])):
            count, verses = text[name]
            ref, _, shown = ref.partition("=")
            if n not in verses[ref]:
                sys.exit(f"{lexicon[name][n]['lemma']} ({n}) is not in {ref}")
            word, translit = FORMS.get((name, n)) or (lexicon[name][n]["lemma"], lexicon[name][n]["translit"])
            code, cv = ref.split(" ")
            key = name[0].upper() + n
            if key not in note:
                sys.exit(f"{word} ({key}) has no note")
            pair[name] = {
                "level": LEVELS[i // 28], "word": word, "translit": translit, "read": read,
                "times": count[n], "verse": place(code, *cv.split(":"), shown),
                "note": note[key],
            }
            if name == "greek":
                if n not in origins:
                    sys.exit(f"{word} ({key}) is not in scripts/bible/origins_greek.txt")
                pair[name]["origin"] = origins[n]
        h, g, rest = pair["hebrew"], pair["greek"], row[6:]
        if kind == "only":
            h["ko"], h["en"], g["ko"], g["en"], *rest = rest
        else:
            h["ko"], h["en"], *rest = rest
            g["ko"], g["en"] = h["ko"], h["en"]
            h["mate"], g["mate"] = g["word"], h["word"]
        if kind == "quote":
            h["bond"] = {"en": f"Quoted in {g['verse']['en']}", "ko": f"{g['verse']['ko']}에 인용"}
            g["bond"] = {"en": f"Quotes {h['verse']['en']}", "ko": f"{h['verse']['ko']} 인용"}
        elif kind == "sense":
            h["bond"] = {"en": "Same sense in Greek", "ko": "같은 뜻의 헬라어"}
            g["bond"] = {"en": "Same sense in Hebrew", "ko": "같은 뜻의 히브리어"}
        elif kind in ("note", "only") and len(rest) == 4:
            h["bond"], g["bond"] = {"en": rest[1], "ko": rest[0]}, {"en": rest[3], "ko": rest[2]}
        else:
            sys.exit(f"line for {h['word']}: {kind}, {len(rest)} notes")
        out.append(pair)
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
    pairs = words()
    lessons = {name: grammar(name) for name in ("hebrew", "greek")}
    days = [
        {name: {"words": [pairs[d + at][name] for at in (0, 28, 56)], "grammar": lesson[d]} for name, lesson in lessons.items()}
        for d in range(28)
    ]
    (ROOT / "data/paper/study/days.json").write_text(json.dumps(days, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(len(days), "days")
