"""Hands the day's stories to the newsroom page, so that the owner can read them there beside the reporter who wrote them.

    python3 scripts/paper/newsroom_stories.py OUT        what is new in latest.json
    python3 scripts/paper/newsroom_stories.py OUT --all  everything the paper prints now

Writes one JSON file a story into the folder OUT and prints, for each, the path of its document
(`stories/<id>`) and the file. A story belongs to the reporter of its section; give it `"reporter": "africa"`
in latest.json where the section does not say who wrote it (the lead, Asia, the rest of the world).
"""
import json
import sys
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "data" / "paper"
out, everything = Path(sys.argv[1]), "--all" in sys.argv
out.mkdir(parents=True, exist_ok=True)


def read(name):
    return json.loads((ROOT / name).read_text(encoding="utf-8"))


paper, voices, groups = read("latest.json"), read("voices.json"), read("groups.json")
weeks, days = read("study/weeks.json"), read("study/days.json")
day = date.fromisoformat(paper["date"])
REGIONS = {"northAmerica": "namerica", "latinAmerica": "latam", "asia": None, "europe": "europe", "world": None}
SECTIONS = {"theology": ("theology", 6), "journals": ("journals", 7), "culture": ("culture", 9)}
DESKS = {"korea": "news", "namerica": "news", "theology": "theology", "journals": "theology", "culture": "culture", "groups": "culture", "westminster": "theology", "hebrew": "languages", "greek": "languages", "editor": "editor"}
# the words of a kicker that tell where a story of the front or the world page comes from
PLACES = {
    "africa": ["Africa", "Kenya", "Uganda", "Congo", "Sudan", "Nigeria", "Malawi", "Ethiopia"], "latam": ["Brazil", "Mexico", "Colombia", "Chile", "Peru", "Argentina", "Latin America", "Cuba"],
    "mideast": ["Middle East", "Egypt", "Lebanon", "Israel", "Iran", "Iraq", "Syria", "Turkey", "Cyprus"], "asia": ["Japan", "India", "Indonesia", "Philippines", "Taiwan", "China", "Myanmar", "Asia"],
    "oceania": ["Australia", "New Zealand"], "europe": ["Scotland", "Highlands", "England", "Wales", "Ireland", "Netherlands", "Hungary", "Ukraine", "Spain", "Germany", "France"],
    "korea": ["Korea", "Seoul", "Busan"], "namerica": ["United States", "Canada", "U.S."],
}


def ids(rows):
    for row in rows:
        yield from ids(row["items"]) if "items" in row else [row["id"]]


def side(ko, en):
    return {"ko": ko, "en": en}


made = []


def put(key, reporter, page, kind, text, source=None):
    row = {"date": paper["date"], "page": page, "order": len(made), "kind": kind, "reporter": reporter, "desk": DESKS.get(reporter, "news"), **text}
    if source:
        row["source"] = source
    file = out / f"{paper['date']}-{key}.json"
    file.write_text(json.dumps(row, ensure_ascii=False), encoding="utf-8")
    made.append(f"stories/{file.stem}")
    print(made[-1], file.resolve())


# a story printed before under the same id and title was handed over that day
before = set()
for file in (ROOT / "archive").glob("????-??-??.json"):
    if file.stem < paper["date"]:
        before |= {(k, s["title"]["en"]) for k, s in json.loads(file.read_text(encoding="utf-8"))["stories"].items()}

pages, front = paper["pages"], paper["pages"]["front"]["lead"]["id"]
where = {front: (None, 1), **{k: (REGIONS[s["region"]], n) for n, page in enumerate(pages["news"], 2) for s in page for k in ids(s["stories"])}, **{k: SECTIONS[name] for name, rows in pages.items() if name in SECTIONS for k in ids(rows)}}
for key, (reporter, page) in where.items():
    story = paper["stories"][key]
    if not everything and (key, story["title"]["en"]) in before:
        continue
    said = " ".join([story["kicker"]["en"], story["source"]["name"], *story["body"]["en"]])
    reporter = story.get("reporter") or reporter or next((r for hay in (story["kicker"]["en"], said) for r, names in PLACES.items() if any(n in hay for n in names)), "editor")
    text = {lang: {"kicker": story["kicker"][lang], "title": story["title"][lang], "deck": story.get("deck", {}).get(lang, ""), "body": story["body"][lang] + [p for part in story.get("more", []) for p in (part["head"][lang], *part["body"][lang])]} for lang in ("ko", "en")}
    put(key, reporter, page, "story", text, story["source"])

sunday = (day - date(2026, 12, 27)).days
week = max(0, sunday // 7)
if everything or sunday % 7 == 0:
    voice = voices[week % len(voices)]
    put("voice", "theology", 7, "voice", {lang: {"kicker": voice["who"][lang], "title": voice["title"][lang], "deck": voice["quote"][lang], "body": [voice["text"][lang]]} for lang in ("ko", "en")}, {"name": voice["ref"]["en"], "url": voice.get("url", ""), "date": ""})
    if week < len(weeks):
        w = weeks[week]
        c = w["confession"]
        put("catechism", "westminster", 12, "study", {lang: {"kicker": side("웨스트민스터 소요리문답", "Westminster Shorter Catechism")[lang] + f" {week + 1}", "title": w["question"][lang], "deck": w["answer"][lang], "body": [w["note"][lang], w["guide"][lang], w["proofs"][lang]]} for lang in ("ko", "en")})
        put("confession", "westminster", 13, "study", {lang: {"kicker": side("웨스트민스터 신앙고백서", "Westminster Confession")[lang] + f" {c['chapter']}.{c['section']}", "title": c["title"][lang], "deck": "", "body": [c["text"][lang], c["guide"][lang]]} for lang in ("ko", "en")})
lesson = days[(day - date(2026, 12, 25)).days % len(days)]
for tongue, page, name in (("hebrew", 14, side("히브리어", "Hebrew")), ("greek", 15, side("헬라어", "Greek"))):
    words, grammar = lesson[tongue]["words"], lesson[tongue]["grammar"]
    body = {lang: [f"{x['word']} ({x['read'] if lang == 'ko' else x['translit']}) {x[lang]}. {x['note'][lang]}" + (f" {x['origin']['text'][lang]}" if x.get("origin", {}).get("text") else "") for x in words] + [f"{grammar['title'][lang]}. {grammar['body'][lang]} {grammar['text']} “{grammar['meaning'][lang]}”"] for lang in ("ko", "en")}
    put(tongue, tongue, page, "study", {lang: {"kicker": name[lang], "title": ", ".join(x["word"] for x in words), "deck": grammar["title"][lang], "body": body[lang]} for lang in ("ko", "en")})
if everything:
    for g in groups:
        put(f"group-{g['key']}", "groups", 10, "group", {lang: {"kicker": g["place"][lang], "title": g["name"][lang], "deck": "", "body": [g["about"][lang]]} for lang in ("ko", "en")}, {"name": g["name"]["en"], "url": g.get("url", ""), "date": ""})
print(len(made), "for the newsroom")
