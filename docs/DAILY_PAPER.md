# Making one day's paper

The paper prints `data/paper/latest.json`. Each day a new one is written, with its own `date`, and then `python3 scripts/paper/file_edition.py` files a copy in `data/paper/archive/` and adds it to the list that opens from the date on the front page. Never delete or rewrite a filed paper of an earlier day; a correction to the newest one is made in `latest.json` and filed again. `/?date=YYYY-MM-DD` opens a filed paper.

## The newsroom
The owner directs the paper from the newsroom page, "BTTB 편집국": https://claude.ai/artifact/FZe3uaryNwTqbhDz8QNzMp (its data is read and written with the artifact database tools, slug `75ee9327-a925-4bfd-aaf3-4f13dc9d2913`). Each department answers for its own pages:

| `desks/` id | Department | Pages |
| --- | --- | --- |
| `editor` | Editor's office and press: the lead story, the whole paper, putting it on the site | 1 |
| `news` | News: Korea, North America, Europe, Africa, Latin America, Middle East, Asia, Oceania | 2–5 |
| `theology` | Theology, journals, Calvin and Bavinck, Westminster Standards | 6–7, 12–13 |
| `translation` | Counter for the owner's column and translation room (the newsroom page, not the runs) | 8 |
| `culture` | Culture, groups and advertisements | 9–11 |
| `languages` | Hebrew, Greek, the Word for today | 14–16 |

The owner joined the departments to these six on 25 December 2026. The older documents `foreign`, `westminster`, `groups` and `column` carry `into` and are not shown; write nothing there, but read their wishes too, in case one was written from a page left open.

1. Before reading any source, list `desks`. `standing` holds for every paper; `next` is for this one paper only. They are the owner's wishes for the content. A line that begins with a reporter's name was given to that reporter in the page's chat. Where a line asks to change a story, correct it in the newest paper only. The rules in this file still hold; where a wish breaks one, leave it undone and say so in the report.
2. Work through the departments in the order of the table, then let the editor's office read the whole paper once more.
3. When the preview is ready, write `editions/YYYY-MM-DD`: `{date, state: "ready", lead, preview, desks: {<id>: one Korean sentence on what it did}, missed: [sources that could not be read]}`. `lead` is the Korean title of the lead story and `preview` the https address of the preview.
4. The page draws the departments as an office, and the owner watches it to see who is doing what. Each reporter is a document in `reporters/` (`desk`, `title`, `beat`, `name`, `manner`; only the owner changes these). While working:
   - When you start on a reporter's beat, merge `now: {text, at}` into the reporter: one Korean sentence on what is being done, `at` in milliseconds. For the editor's office merge it into `desks/editor` as well. The page stops showing a `now` after 45 minutes. When the beat is done, set `now` to null.
   - When a beat is done, add one document to `work/` with an id such as `YYYY-MM-DD-africa`: `{at, date, desk, reporter, line, read: [{name, url}], wrote: [{title, url}]}`. `at` is the real time in milliseconds, `date` the paper's date, `line` one or two Korean sentences on what was really done, `read` the sources really opened, `wrote` the stories written, with their originals.
   - Write only what happened. A reporter who found nothing new says so ("새 소식을 찾지 못했습니다"); one whose sources were not due that day gets no document. Never write a record to fill a room.
   - Say who really worked. `run: "morning"` marks a record of the run in which one Claude makes the whole paper and sorts the records by beat. Work of a department's own agent at noon is one document, `YYYY-MM-DD-noon-<desk>`, with `run: "noon"` and no `reporter`.
   - Every beat outside Korea and North America is read at least on Mondays, and a story from any of them goes on page 4 (Europe) or 5 (the rest).
5. After `file_edition.py`, run `python3 scripts/paper/newsroom_stories.py OUT` and write each file it names to its path in the database (`set`), so that the owner can read a story beside the reporter who wrote it and talk about it. Give a story `"reporter"` in `latest.json` where its page does not say whose it is. When a printed story is corrected, write its document again.
6. In each desk that had work, write `last: {date, line}`, and empty `next` once it is carried out (merge these fields only; keep `standing`). To one who took an order in the chat, add the answer to `reporters/<id>/talk/<date>-report`: `{at, who: "them", text}`, a sentence or two in Korean on what was done with it, or why not. Never touch `reporters/<id>/memory`.
7. Once the paper is on the live site (see "Going live"), set the edition's `state` to `"live"`. If a check failed and the paper stayed off the site, set it to `"held"` with `why`: one Korean sentence.

Theological terms in both languages follow `settings/glossary` in the same database.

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
`npx tsc --noEmit`, then open `/` at 1440px and at 390px in both languages: no text cut off, nothing overflowing. Commit to the working branch and check the preview.

## Going live
The owner reads the paper on the site over his morning coffee, so each day's paper goes live without waiting for his yes (his rule of 2026-12-25).
- Only when every check above has passed and the preview build has succeeded, merge the paper to `main`, wait for the production build, and open the live front page to see the new date.
- This holds for the day's paper only: `data/paper/` and what the scripts build from it. A change to the design, the code or the Studio still waits for his yes.
- If a check fails, leave yesterday's paper on the site and tell him what failed.
