<p align="center"><img src="icon-512.png" alt="CP Rehearsal icon" width="128" height="128"></p>

# CP Rehearsal

A study console for **6SENG006C Concurrent Programming, Weeks 1–10**, built the same way as FM Rehearsal.
Open `index.html` through any local web server (for example `python -m http.server` in this folder) and visit it in a browser.

## Modes

| Mode | What it does |
|---|---|
| Lessons / Recall | 35 topics, 296 points. Every point links to the PDF page it comes from, and 151 of them have a folding **Code example** (a small Java program with comments in English, or casual Sinhala in සිං mode). Recall hides each point until you've said it. A search box in the top bar (press `/`, works from any tab) finds any keyword across all lessons and jumps to the matching point (`search.js`, shared with FM Rehearsal). |
| Cheat sheets | 10 reference posters (Weeks 1–10) plus a "big picture" map of how they connect (`tools/mapcheat.py`), in a gallery. Each lesson and drill question also has a "Show cheat sheet" button. The posters are drawn in code: `tools/<name>cheat.py` (shared layout in `tools/cheatlib.py`) → `img/cheat/<name>.webp`. |
| Practice drill | 65 questions from the tutorials, revision Q&As and exam sheets, with a typing + sketch pad per question. Mark each *Nailed it* or *Practise again*. |
| Code walkthroughs | 9 programs from your week-code folders, explained piece by piece. Red pieces are real bugs in the files. |
| Playground | 6 simulators: race condition, thread life cycle, semaphore, producer–consumer, dining philosophers (deadlock), ThreadPoolExecutor. |
| Long questions | 15 long questions with the sheets' marking points as a tick list, and a self-marked score. |
| Words | 61 terms; dotted words anywhere in the app show the same explanation. |

The header has three themes (white, blue, OLED), read-aloud, a study timer and an Eng | සිං switch.

## Files

- `data-lessons.js`, `data-lessons-2.js`, `data-drill.js`, `data-code.js`, `data-exam.js`, `data-words.js`: all the English content.
  `FLAGS` in `data-lessons.js` lists six pages with mistakes; the viewer shows the note on those pages.
- `data-w9-10.js`: everything added for the extra Week 8 notes/exercise/code, Week 9 (synchronizers, virtual threads tutorial) and Week 10 (concurrent collections). It only appends to the arrays, so existing Sinhala paths keep their numbers. No Sinhala yet for these items: they show in English in සිං mode.
- `data-examples.js`: the code examples, keyed `"<lesson id>:<point index>"`. Comments are written `// English ¦ Sinhala`; the code is the same in both languages, so no translation step is needed. Add a point's example there, not in the lesson files.
- `dup: true` on a lesson point hides it (it repeated another point). Points are never deleted, because the Sinhala text, bookmarks, the casual explainers and the game all refer to points by their index.
- `data-si.js`: Sinhala text (generated, don't edit by hand).
- `app.js`, `play.js`, `i18n.js`, `index.html`: the app.
- `slides/`: every PDF page as an image (`<deck>-<page>.webp`). `text/`: the extracted text the content was written from.
- `img/`: one picture per lesson (AI illustrations, plus the Week 3 life-cycle diagram). `img/PROMPTS.md` lists each file and the prompt that made it.

## Checking that blocks stand on their own

`node tools/block-audit.js --summary` (or a lesson id such as `semaphore`) lists blocks that need the PDF to make sense (unexplained tutorial references, "So…/This…" openers, `→` shorthand, lists with no intro) and hard words with no popup. Glossary words get their popup automatically (`autolink` in `app.js`); add a `WORDS` entry, or an `AUTO_ALIAS` spelling, to cover a new one.

`node tools/mcq-length.js` checks that the right drill option can't be spotted by its length, in English and Sinhala (it should be the longest in about a quarter of the questions, and never by a wide margin). When you add or edit options in `data-mcq.js` or `data-w9-10.js`, give the wrong ones the same level of detail as the right one, then run it. `--dump` lists every question with its options.

## Updating the Sinhala text

After changing English content:

1. `node i18n-work/extract.js` then `node i18n-work/chunk.js` (makes `i18n-work/chunks/*.txt`).
2. Translate each batch in Gemini (3.8 Flash, medium thinking) with the rules in `i18n-work/prompt.txt`, and download each reply's code block.
3. `node i18n-work/collect.js` moves the downloads into `i18n-work/out/`.
4. `node i18n-work/build-si.js` checks every block (code, links, bold, script) and writes `data-si.js`. Re-translate any block it lists in a `chunks/fixN.txt` batch.

After **rewriting** existing English (not just adding), run `node i18n-work/add-rework.js` instead of step 1: it compares against `i18n-work/en.si.json` (the English the Sinhala was made from) and writes `chunks/rNN.txt` with every changed or new block plus new interface labels. Translate, `collect.js`, then `build-si.js` as above. Don't run `build-si.js` before the r batches are translated: it drops older Sinhala whose code no longer matches the new English.

**Lessons tab (casual style, 2026-12-01).** The Lessons Sinhala is made separately, in a casual "like a friend explaining it" style, with the `gemini-translate` skill (Gemini in Chrome at gemini.google.com/u/1). The work folder is `i18n-work/casual/` (`extract-casual.js` also reads `data-w9-10.js`, so Weeks 9–10 are covered). `build-si.js` applies `casual/si.json` over the older Lessons text, and `overrides.json` still wins. To redo it: run the skill on `i18n-work/casual`, then `build-si.js`. The previous Sinhala is kept in `i18n-work/data-si.before-casual.js`.

`node i18n-work/check.js` confirms every page reference and glossary link in the content resolves.

## Ask the explainer (AI)

Highlight any text, tap ✨ on a lesson point, or tap **Ask about this question** in the drill, and an AI explains it.
`ask.js` (browser) sends the highlighted text, its block and the best-matching lesson points and drill answers from the
data files to `api/ask.js` (a Vercel function), which asks Gemini and falls back to Pollinations (free, no key) when
Gemini is missing or busy. In the drill it gives hints until the answer is revealed; in සිං mode it answers in casual Sinhala.
Set `GEMINI_API_KEY` (free, https://aistudio.google.com/apikey) in the Vercel project's environment variables.
`window.REHEARSAL_ASK` in `app.js` tells it which lesson or question is on screen. It only answers on the live site
(the local Python server has no `/api/ask`).

**Usage counts.** Each browser gets a random ID (`ak:uid` in localStorage); `api/_usage.js` counts questions per ID, per day
and per provider in Upstash Redis (Vercel → Storage), and stops an ID after `DAILY_CAP` (40) questions a day. Questions
themselves are never stored. See the numbers at `/api/stats?key=STATS_KEY` (the key is in `.env.local` and Vercel;
add `&format=json` for raw data). With no database connected, counting is simply off.

## Publishing

Live at https://concurrentprogramming.vercel.app (Vercel project `cp-rehearsal`). To redeploy after changes, run this in this folder:

```bash
npx vercel@latest --prod --yes
```

The globally installed Vercel CLI (43.x) is too old to upload, so use `npx vercel@latest`. `.vercelignore` keeps `text/` and `i18n-work/` off the site.

## Cheat sheets PDF

The **Download all (PDF)** button on the Cheat sheets tab links to `img/cheat/cheat-sheets.pdf`: every sheet in `CHEATS` order (app.js), one per page. `python tools/cheat-pdf.py` rebuilds it, but only when a sheet or `app.js` is newer than the PDF (`--force` to rebuild anyway). The ship script runs it before every deploy, so a new or redrawn sheet is picked up automatically.
