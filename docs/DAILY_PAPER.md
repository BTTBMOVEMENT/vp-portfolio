# Making one day's paper

The paper prints `data/paper/latest.json`. Each day a new one is written, with its own `date`, and then `python3 scripts/paper/file_edition.py` files a copy in `data/paper/archive/` and adds it to the list that opens from the date on the front page. Never delete or rewrite a filed paper of an earlier day; a correction to the newest one is made in `latest.json` and filed again. `/?date=YYYY-MM-DD` opens a filed paper.

## The newsroom
The owner directs the paper from the newsroom page, "BTTB 편집국": https://claude.ai/artifact/FZe3uaryNwTqbhDz8QNzMp (its data is read and written with the artifact database tools, slug `75ee9327-a925-4bfd-aaf3-4f13dc9d2913`). Each department answers for its own pages:

| `desks/` id | Department | Pages |
| --- | --- | --- |
| `editor` | Editor's office and press: the lead story, the whole paper, putting it on the site | 1 |
| `news` | News: North America, Latin America, Asia (with Korea), Europe, the rest of the world | 2–5 |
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
   - Every beat outside Korea and North America is read at least on Mondays. A story goes under its region ("The order of the news" below); the Korea and the Asia reporter both write for `asia`, so give each story there its `reporter` (`korea` or `asia`).
5. After `file_edition.py`, run `python3 scripts/paper/newsroom_stories.py OUT` and write each file it names to its path in the database (`set`), so that the owner can read a story beside the reporter who wrote it and talk about it. Give a story `"reporter"` in `latest.json` where its page does not say whose it is. When a printed story is corrected, write its document again.
6. In each desk that had work, write `last: {date, line}`, and empty `next` once it is carried out (merge these fields only; keep `standing`). To one who took an order in the chat, add the answer to `reporters/<id>/talk/<date>-report`: `{at, who: "them", text}`, a sentence or two in Korean on what was done with it, or why not. Never touch `reporters/<id>/memory`.
7. Once the paper is on the live site (see "Going live"), set the edition's `state` to `"live"`. If a check failed and the paper stayed off the site, set it to `"held"` with `why`: one Korean sentence.

Theological terms in both languages follow `settings/glossary` in the same database.

## Sources
`data/paper/sources.json` lists them with the rule for what belongs. The source of every story is Reformed: it holds the Westminster Standards or the Three Forms of Unity (the owner, 2027-01-01: "그 출처가 반드시 개혁주의 기반이어야해"). Another outlet may be opened only to check a fact that the Reformed source already gives; it is never the source of a story or of anything in it. Reformed sources are gathered widely, in every region. What has been read once is not read again, and each source has one `desk`, the only department that opens it at noon. `daily` is read every day, `weekly` once a week (Mondays), `blocked` only through search. A source outside the list is checked against the rule first and then added to it. Correct the list when a source stops working.

## The clock
The owner reads the paper at 9:00 in the morning, US Central time. Work starts at 5:13 there (`America/Chicago`, so it follows summer time), and the paper should be on the site by 8:15. If time runs short, print fewer stories, all of them checked; the deep story is the last to go. The paper's `date`, and which day is a Monday, go by that clock: `TZ=America/Chicago date +%F`, never by UTC or Korea.

## Stories
- Read the original before writing. Every fact in the summary must be in it. Leave a story out when the original cannot be read.
- Write in our own words, in English and Korean, at the length the story deserves (see "How long a story is"). Quote a short phrase at most. Never copy a paragraph, never use a source's photograph.
- `source.url` is the article itself, `source.date` its own date (`2026-09` when only the month is known).
- An opinion piece or a review says so in its kicker, and the text says whose view it is.
- Report disputes with both sides. Take no side for a church, a party or a politician.
- Plain full sentences. Korean news in 한다체. No pictures or films made with AI. Large type (`art`) stands in for a picture; its figure must come from the story.
- `video.id` only for a film on the publisher's own YouTube channel, checked to exist. English-language films only, from Reformed bodies only (RUN_RULES.md, "Films").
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

**How it is set.** The report stands on the front page as the lead (300 to 350 words, `columns` 3, no `art`). Its further parts go into `more` (below), so no other story has to leave (Adam's choice, 2026-12-31). The lead's last sentence says what the full report holds. A deep story that moves inside on a later day keeps its `more`; shorten only its `body` there. The model is `bcovotes` in the edition of 2026-12-30.

**The full report.** A story may carry `more`: a list of `{head: {ko, en}, body: {ko: [], en: []}, source: {name, url, date}}`. The page prints `body` with a button under it ("Read the full report"), and the clipping opens the whole story, part after part, each with its own source.

**Following it up.** A deep story stays while it is news. When the figures move, correct the figures in every part. A new report on the same matter says what is new and does not start from nothing.

## Pages
`pages` says where each story stands: `front` (lead and teasers), `news` (pages 2 to 5), `theology`, `journals`, `culture`. Every id used there exists in `stories`, and every story is placed once; `file_edition.py` stops if not. Sizes: `l` opens a page, `m` follows, `s` in rows of two.

### The order of the news (Adam, 2026-12-31: "북미 신문 먼저들어가고, 그다음 남미, 그다음 아시아, 유럽, 전세계")
Pages 2 to 5 follow this order in every edition, dawn and noon:

1. `northAmerica`: the United States and Canada.
2. `latinAmerica`: Mexico, Central America, the Caribbean and South America. Its name in Korean is 중남미.
3. `asia`: all of Asia as one region: Korea, Japan, China, Taiwan, Mongolia, Southeast Asia, South and Central Asia. Korea has no section of its own ("굳이 한국만 따로 하는게 아니라"). Within Asia weight decides the order, not the country.
4. `europe`.
5. `world`: Africa, the Middle East, Oceania, and stories about the whole world.

- `pages.news` is a list of four pages; each page is a list of `{"region": ..., "stories": [...]}`. The regions run on from one page to the next: a short one shares its page with its neighbour, a long one goes on to the next page (the same `region` again). Move the page breaks to balance the heights, never the order. Pages are named after the regions they hold by themselves.
- **Latin America has a page of its own, page 3, whenever it can fill one** (Adam, 2027-01-01: "근데 중남미랑 아시아가 왜 하나야?"): about 450 words or more in several stories. The model is the edition of 2026-12-31: page 2 North America, 3 Latin America, 4 Asia, 5 Europe and the rest of the world. On a day when its real news does not fill a page it shares one with its neighbour, and the reply to Adam says so in one line. With no news at all it is left out. Look at its sources first (IPB, Brasil Presbiteriano, APMT, Igrejas Reformadas do Brasil, Mexico), and never stretch or invent.
- **Monthly church papers** (Brasil Presbiteriano and the like): items carry the month of the issue as their date and may stay until the next issue comes, like journals. Print them over several days and do not use them all at once.
- A region without real news that day is left out. Never write or stretch a story to fill one.
- Asia is not Korea alone: look at the Japanese, Chinese, Taiwanese and Southeast Asian sources too, and do not let small Korean items crowd out real news from the rest of Asia.
- The lead on the front page is still chosen by weight, whatever its region. It stands on the front page only.
- `file_edition.py` refuses a paper whose regions are out of order. Papers up to 30 December 2026 keep the old pages.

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
