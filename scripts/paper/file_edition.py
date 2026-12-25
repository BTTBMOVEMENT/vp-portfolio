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
