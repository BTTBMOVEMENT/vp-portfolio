"""Files the paper of the day, so that readers can open it later.

Run after data/paper/latest.json is written. Copies it to data/paper/archive/<date>.json and
rebuilds data/paper/archive/index.json, the list behind the date on the front page.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2] / "data" / "paper"
ARCHIVE = ROOT / "archive"

latest = json.loads((ROOT / "latest.json").read_text(encoding="utf-8"))
assert re.fullmatch(r"\d{4}-\d{2}-\d{2}", latest["date"]), latest["date"]

# Pages 2 to 5: the regions stand in the order the owner set on 31 December 2026, and every story is placed once.
ORDER = ["northAmerica", "latinAmerica", "asia", "europe", "world"]


def ids(rows):
    return [i for row in rows for i in (ids(row["items"]) if "items" in row else [row["id"]])]


pages = latest["pages"]
assert "news" in pages and not {"korea", *ORDER} & set(pages), "news stories go into pages.news, region by region"
assert len(pages["news"]) == 4 and all(pages["news"]), "pages.news holds pages 2 to 5, none of them empty"
sections = [section for page in pages["news"] for section in page]
order = [ORDER.index(section["region"]) for section in sections]
assert order == sorted(order), f"regions out of order, must be {ORDER}"
assert all(section["stories"] for section in sections), "a region without news is left out, not left empty"
placed = [pages["front"]["lead"]["id"], *(i for s in sections for i in ids(s["stories"])), *(i for name in ("theology", "journals", "culture") for i in ids(pages[name]))]
assert sorted(placed) == sorted(latest["stories"]), f"placed twice, not placed or not written: {sorted(set(placed) ^ set(latest['stories'])) or sorted(i for i in placed if placed.count(i) > 1)}"
assert set(pages["front"]["teasers"]) <= set(placed), "a teaser names a story that is not in the paper"

ARCHIVE.mkdir(exist_ok=True)
(ARCHIVE / f"{latest['date']}.json").write_text((ROOT / "latest.json").read_text(encoding="utf-8"), encoding="utf-8")

index = []
for file in sorted(ARCHIVE.glob("????-??-??.json"), reverse=True):
    edition = json.loads(file.read_text(encoding="utf-8"))
    assert edition["date"] == file.stem, file
    lead = edition["pages"]["front"]["lead"]["id"]
    index.append({"date": edition["date"], "lead": lead, "title": edition["stories"][lead]["title"]})
assert index[0]["date"] == latest["date"], "an archived paper is newer than latest.json"
(ARCHIVE / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
print(f"{len(index)} papers, newest {index[0]['date']}")
