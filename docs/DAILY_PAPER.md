# Making one day's paper

The paper prints `data/paper/latest.json`. Each day a new one is written, with its own `date`, and then `python3 scripts/paper/file_edition.py` files a copy in `data/paper/archive/` and adds it to the list that opens from the date on the front page. Never delete or rewrite a filed paper of an earlier day; a correction to the newest one is made in `latest.json` and filed again. `/?date=YYYY-MM-DD` opens a filed paper.

## Sources
`data/paper/sources.json` lists them with the rule for what belongs. `daily` is read every day, `weekly` once a week (Mondays), `blocked` only through search. When a source outside the list is used, check it against the rule first. Correct the list when a source stops working.

## The clock
The owner reads the paper at 9:00 in the morning, US Central time. Work starts at 5:13 there (`America/Chicago`, so it follows summer time), and the paper should be on the site by 8:15. If time runs short, print fewer stories, all of them checked. The paper's `date`, and which day is a Monday, go by that clock: `TZ=America/Chicago date +%F`, never by UTC or Korea.

## Stories
- Read the original before writing. Every fact in the summary must be in it. Leave a story out when the original cannot be read.
- Write in our own words, 2 to 5 sentences in each language, English and Korean. Quote a short phrase at most. Never copy a paragraph, never use a source's photograph.
- `source.url` is the article itself, `source.date` its own date (`2026-09` when only the month is known).
- An opinion piece or a review says so in its kicker, and the text says whose view it is.
- Report disputes with both sides. Take no side for a church, a party or a politician.
- Plain full sentences. Korean news in 한다체. No pictures or films made with AI. Large type (`art`) stands in for a picture; its figure must come from the story.
- `video.id` only for a film on the publisher's own YouTube channel, checked to exist.
- Stories older than two weeks leave, except journals, which stay until the next issue. If there is little news, print less; do not fill.

## Pages
`pages` says where each story stands: `front` (lead and three teasers), `korea`, `northAmerica`, `europe`, `world`, `theology`, `journals`, `culture`. Every id used there exists in `stories`, and every story is placed once. Sizes: `l` opens a page, `m` follows, `s` in rows of two.

Keep the id of a story that stays from one day to the next only if its text stays the same.

## Study pages
Weeks (`data/paper/study/weeks.json`) and days (`days.json`) are written ahead. When fewer than four weeks are left, add the next questions of the Shorter Catechism and sections of the Confession, checked against the text at opc.org. Each week needs a commentary (`guide`, about 100 words) and an account of its words (`terms`: three for the question, two for the section). Read an old commentary first (Vincent on the Catechism, Shaw on the Confession), name it where it is followed, and give both sides where Reformed churches differ. Days are built by `scripts/paper/build_days.py` from `words.txt`, where the Hebrew and the Greek word of a line carry the same sense. Tie them by a New Testament verse that quotes the Hebrew one, never by the Septuagint. Every word also needs a line in `notes_basic.txt`, `notes_intermediate.txt` or `notes_advanced.txt`: how it is made, where it comes from, how its people used it. Say so where the origin is unknown or disputed. Greek words also need an entry in `scripts/bible/origins_greek.txt` (origin after Beekes, *Etymological Dictionary of Greek*, 2010, always in our own words because the dictionary is under copyright). Run `scripts/bible/build_origins.py` first, then `build_days.py`; the second stops if a Greek word has no origin. Do not repeat the origin in the note. A word with no partner in the other Testament shares its line with one that has none either.

## Before finishing
`npx tsc --noEmit`, then open `/` at 1440px and at 390px in both languages: no text cut off, nothing overflowing. Commit to the working branch and check the preview. Nothing goes to the live site without the owner's yes.
