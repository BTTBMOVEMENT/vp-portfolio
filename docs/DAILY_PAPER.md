# Making one day's paper

The paper prints `data/paper/latest.json`. Each day a new one is written, with its own `date`, and then `python3 scripts/paper/file_edition.py` files a copy in `data/paper/archive/` and adds it to the list that opens from the date on the front page. Never delete or rewrite a filed paper of an earlier day; a correction to the newest one is made in `latest.json` and filed again. `/?date=YYYY-MM-DD` opens a filed paper.

## Sources
`data/paper/sources.json` lists them with the rule for what belongs. `daily` is read every day, `weekly` once a week (Mondays), `blocked` only through search. When a source outside the list is used, check it against the rule first. Correct the list when a source stops working.

## The clock
The owner reads the paper at 9:00 in the morning, US Central time. Work starts at 5:13 there (`America/Chicago`, so it follows summer time), and the paper should be on the site by 8:15. If time runs short, print fewer stories, all of them checked; the deep story is the last to go. The paper's `date`, and which day is a Monday, go by that clock: `TZ=America/Chicago date +%F`, never by UTC or Korea.

## Stories
- Read the original before writing. Every fact in the summary must be in it. Leave a story out when the original cannot be read.
- Write in our own words, in English and Korean, at the length the story deserves (see "How long a story is"). Quote a short phrase at most. Never copy a paragraph, never use a source's photograph.
- `source.url` is the article itself, `source.date` its own date (`2026-09` when only the month is known).
- An opinion piece or a review says so in its kicker, and the text says whose view it is.
- Report disputes with both sides. Take no side for a church, a party or a politician.
- Plain full sentences. Korean news in 한다체. No pictures or films made with AI. Large type (`art`) stands in for a picture; its figure must come from the story.
- `video.id` only for a film on the publisher's own YouTube channel, checked to exist.
- Stories older than two weeks leave, except journals, which stay until the next issue. If there is little news, print less; do not fill.

## How long a story is (Adam, 2026-12-31: "이런 중요한 정보는 짧게 하지말고 길고 자세히 다뤄야돼")
Length follows weight. The old rule of 2 to 5 sentences for every story is void.

| Kind | Words in English, Korean to match | What it is |
| --- | --- | --- |
| Deep story | 700 to 1,200 over its parts | The weightiest news of the day |
| Page opener | 150 to 300 | The first story of each news page |
| Brief | 40 to 90 | Real news with little behind it |

**Which story goes deep.** Before writing, the editor ranks the day's new items by what they change for churches. These go deep unless there is a stated reason not to: a change to a church's constitution or confession and every vote on it; decisions of a general assembly or synod; union, division or discipline; a judicial ruling of a church; persecution or arrest; a major report on doctrine. The PCA is Adam's own denomination: its constitutional news always goes deep. One deep story a day is the aim, two at most. A day with none has none: say so in the reply, never stretch a small story.

**What it must answer.** What happened, with every figure. What exactly would change, item by item, in the terms of the document, each term explained once. Why it was proposed and by whom. The strongest argument on each side, with names. How it stands now. What must happen next and when it takes effect. What it means for an ordinary congregation, where a source says so. What the sources do not say.

**How it is read.** The news report is where the work starts. Open the primary documents behind it (overture, text of the amendment, minutes, ruling, the body's own tracker) and at least one serious voice on each side; the limits on reading in RUN_RULES.md do not apply to it, up to about 20 documents. Compare the figures between sources; where they differ, print both and say who says which. WebFetch answers with a summary, so ask again with exact questions, and quote only words it gave as a quotation. A document that cannot be read is named as unread. If only one side has published, say that no other was found. Depth comes from more sources, never from a longer paraphrase of one article.

**How it is set.** The report stands on the front page as the lead (300 to 350 words, `columns` 3, no `art`). Its parts, each a story with its own id, title and source, stand on the story's own page (`size` m, `columns` 3), and the lead's last sentence names that page. Together they fit under 1,400 px (tested 2026-12-30: 340 words on page 1, 800 on page 3). Make room by dropping the oldest and the lightest stories, never by cutting the deep one. The model is the edition of 2026-12-30: `bcovotes`, `bcoitem5`, `bcoitems`.

**The full report.** A story may carry `more`: a list of `{head: {ko, en}, body: {ko: [], en: []}}`. The page prints `body` with a button under it, and the clipping opens the whole story, part after part. Use it when the parts would push other good stories off their page.

**Following it up.** A deep story stays while it is news. When the figures move, correct the figures in every part. A new report on the same matter says what is new and does not start from nothing.

## Pages
`pages` says where each story stands: `front` (lead and three teasers), `korea`, `northAmerica`, `europe`, `world`, `theology`, `journals`, `culture`. Every id used there exists in `stories`, and every story is placed once. Sizes: `l` opens a page, `m` follows, `s` in rows of two.

Keep the id of a story that stays from one day to the next only if its text stays the same.

## Study pages
Weeks (`data/paper/study/weeks.json`) and days (`days.json`) are written ahead. When fewer than four weeks are left, add the next questions of the Shorter Catechism and sections of the Confession, checked against the text at opc.org. Each week needs a commentary (`guide`, about 100 words) and an account of its words (`terms`: three for the question, two for the section). Read an old commentary first (Vincent on the Catechism, Shaw on the Confession), name it where it is followed, and give both sides where Reformed churches differ. Days are built by `scripts/paper/build_days.py` from `words.txt`, where the Hebrew and the Greek word of a line carry the same sense. Tie them by a New Testament verse that quotes the Hebrew one, never by the Septuagint. Every word also needs a line in `notes_basic.txt`, `notes_intermediate.txt` or `notes_advanced.txt`: how it is made, where it comes from, how its people used it. Say so where the origin is unknown or disputed. Greek words also need an entry in `scripts/bible/origins_greek.txt` (origin after Beekes, *Etymological Dictionary of Greek*, 2010, always in our own words because the dictionary is under copyright). Run `scripts/bible/build_origins.py` first, then `build_days.py`; the second stops if a Greek word has no origin. Do not repeat the origin in the note. A word with no partner in the other Testament shares its line with one that has none either.

## Before finishing
`npx tsc --noEmit`, then open `/` at 1440px and at 390px in both languages: no text cut off, nothing overflowing. Commit to the working branch and check the preview. Nothing goes to the live site without the owner's yes.
